import {readFile,writeFile} from "node:fs/promises";
import {resolve,dirname} from "node:path";
const root=resolve("offline"),index=resolve(root,"index.html");
let html=await readFile(index,"utf8");
const script=html.match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/);
if(!script)throw Error("Bundle offline não encontrado");
const code=await readFile(resolve(root,script[1]),"utf8");
if(/\bimport\.meta\b|\bimport\s*\(/.test(code))throw Error("Bundle contém imports incompatíveis com file://");
html=html.replace(script[0],`<script defer src="${script[1]}"></script>`);
for(const match of [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)]){
 const file=resolve(root,match[1]);let css=await readFile(file,"utf8");
 for(const font of [...css.matchAll(/url\(["']?([^)"']+\.(?:woff2|ttf))["']?\)/g)]){
  const path=font[1].startsWith("/")?resolve(root,"."+font[1]):resolve(dirname(file),font[1]);const data=await readFile(path);
  css=css.replace(font[0],`url(data:font/${path.endsWith(".ttf")?"ttf":"woff2"};base64,${data.toString("base64")})`);
 }
 await writeFile(file,css);
}
html=html.replace(/<link\b[^>]*rel="preload"[^>]*>/g,"");
await writeFile(index,html);
