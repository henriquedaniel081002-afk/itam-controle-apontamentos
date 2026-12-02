import React,{useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import shell from './shell.html?raw';
import './style.css';
function App(){useEffect(()=>{import('./legacy.js')},[]);return <div className="min-h-screen" dangerouslySetInnerHTML={{__html:shell}}/>}
createRoot(document.getElementById('root')).render(<App/>);