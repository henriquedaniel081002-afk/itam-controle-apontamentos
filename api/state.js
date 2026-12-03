import {neon} from '@neondatabase/serverless';
import {gunzipSync} from 'node:zlib';
export default async function handler(req,res){
res.setHeader('Cache-Control','no-store');
try{
const sql=neon(process.env.DATABASE_URL);
if(req.method==='GET'){
 const since=String(req.query?.since??''),base=String(req.query?.base??'');
 const [meta]=await sql`SELECT revision,base_revision FROM app_state WHERE id=1`;
 if(since===String(meta.revision)&&base===String(meta.base_revision))return res.status(200).json({...meta,unchanged:true});
 if(base===String(meta.base_revision)){
 const [row]=await sql`SELECT revision,base_revision,payload->'confirmations' AS confirmations FROM app_state WHERE id=1 AND base_revision=${base}::bigint`;
 if(row)return res.status(200).json(row);
 }
 const [row]=await sql`SELECT revision,base_revision,payload FROM app_state WHERE id=1`;return res.status(200).json(row);
}
const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
if(req.method==='PATCH'){
 if(!body||typeof body.key!=='string'||!/^\d+\|(?:ISOLANTE|BOBINA BT|BOBINA AT|MONTAGEM DO NUCLEO|FERRAGEM|MPA|PINTURA|LABORATÓRIO)$/.test(body.key)||typeof body.stamp!=='string'||body.stamp.length>1000||typeof body.confirmed!=='boolean'||!/^\d+$/.test(String(body.base_revision)))return res.status(400).json({error:'Confirmação inválida'});
 // One atomic update of a single OP/sector; independent concurrent confirmations never overwrite each other.
 const value=JSON.stringify({stamp:body.stamp,at:new Date().toISOString()});
 const [row]=await sql`UPDATE app_state SET payload=jsonb_set(payload,ARRAY['confirmations'],CASE WHEN ${body.confirmed}::boolean THEN coalesce(payload->'confirmations','{}'::jsonb)||jsonb_build_object(${body.key}::text,${value}::jsonb) ELSE coalesce(payload->'confirmations','{}'::jsonb)-${body.key}::text END,true),revision=revision+1,updated_at=now() WHERE id=1 AND base_revision=${body.base_revision}::bigint RETURNING revision,base_revision,payload->'confirmations' AS confirmations`;
 if(!row)return res.status(409).json({error:'Bases atualizadas'});return res.status(200).json(row);
}
if(req.method!=='PUT'){res.setHeader('Allow','GET, PUT, PATCH');return res.status(405).end()}
if(!body||!/^\d+$/.test(String(body.revision))||typeof body.compressed!=='string')return res.status(400).json({error:'Formato inválido'});
const payload=JSON.parse(gunzipSync(Buffer.from(body.compressed,'base64'),{maxOutputLength:32*1024*1024}).toString('utf8'));
if(!payload.bases||!payload.confirmations||Array.isArray(payload.bases)||Array.isArray(payload.confirmations))return res.status(400).json({error:'Base inválida'});
const [row]=await sql`UPDATE app_state SET payload=${JSON.stringify(payload)}::jsonb,revision=revision+1,base_revision=base_revision+1,updated_at=now() WHERE id=1 AND revision=${body.revision}::bigint RETURNING revision,base_revision`;
if(!row)return res.status(409).json({error:'Dados alterados por outro usuário'});return res.status(200).json(row);
}catch(e){console.error('Falha na API',e.name);return res.status(500).json({error:'Falha de comunicação com o banco'})}}
