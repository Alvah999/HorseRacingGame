import {mkdir,copyFile} from 'node:fs/promises';
const source=new URL('../node_modules/three/examples/jsm/libs/basis/',import.meta.url);
const output=new URL('../public/basis/',import.meta.url);
await mkdir(output,{recursive:true});
for(const name of ['basis_transcoder.js','basis_transcoder.wasm'])await copyFile(new URL(name,source),new URL(name,output));
