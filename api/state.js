import {neon} from '@neondatabase/serverless';
import {gunzipSync} from 'node:zlib';
export default async function handler(req,res){
res.setHeader('Cache-Control','no-store');
try{const sql=neon(process.env.DATABASE_URL);
if(req.method==='GET'){const [row]=await sql`SELECT revision,payload FROM app_state WHERE id=1`;return res.status(200).json(row)}
if(req.method!=='PUT'){res.setHeader('Allow','GET, PUT');return res.status(405).end()}
const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
if(!body||!/^\d+$/.test(String(body.revision))||typeof body.compressed!=='string')return res.status(400).json({error:'Formato inválido'});
const payload=JSON.parse(gunzipSync(Buffer.from(body.compressed,'base64'),{maxOutputLength:32*1024*1024}).toString('utf8'));
if(!payload.bases||!payload.confirmations||Array.isArray(payload.bases)||Array.isArray(payload.confirmations))return res.status(400).json({error:'Base inválida'});
const [row]=await sql`UPDATE app_state SET payload=${JSON.stringify(payload)}::jsonb,revision=revision+1,updated_at=now() WHERE id=1 AND revision=${body.revision}::bigint RETURNING revision`;
if(!row)return res.status(409).json({error:'Dados alterados por outro usuário'});return res.status(200).json(row);
}catch(e){console.error('Falha na API',e.name);return res.status(500).json({error:'Falha de comunicação com o banco'})}}
