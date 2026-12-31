import {rm,mkdir,cp,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const dest=new URL('../dist/',import.meta.url),publicDir=new URL('../public/',import.meta.url);
await rm(dest,{recursive:true,force:true});await mkdir(dest,{recursive:true});await cp(publicDir,dest,{recursive:true});
const names=['index.html','style.css','model.js','app.js','sw.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
const assets=Object.fromEntries(await Promise.all(names.map(async name=>[name,createHash('sha256').update(await readFile(new URL(name,dest))).digest('hex')])));
await writeFile(new URL('build-manifest.json',dest),JSON.stringify(assets,null,2)+'\n');console.log('Static production build:',names.length,'assets');
