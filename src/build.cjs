const fs=require('fs'),z=require('zlib');
const raw=fs.readFileSync('../水城苏州.glb');
const js=require('esbuild').buildSync({bundle:true,entryPoints:['viewer.js'],minify:true,write:false}).outputFiles[0].text;
const html=fs.readFileSync('template.html','utf8').replace('__DATA__',()=>z.gzipSync(raw,{level:8}).toString('base64')).replace('__JS__',()=>js);
fs.writeFileSync('../index.html',html);
require('gltf-validator').validateBytes(raw).then(r=>{fs.writeFileSync('validation.json',JSON.stringify(r,null,2));console.log(r.issues.numErrors,r.issues.numWarnings,r.info.totalTriangleCount,html.length)})
