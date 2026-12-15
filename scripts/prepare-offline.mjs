import {readFile,writeFile} from "node:fs/promises";
import {resolve} from "node:path";

const root=resolve("offline");
const html=await readFile(resolve(root,"index.html"),"utf8");
const script=html.match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/);
const styles=[...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)];
if(!script||!styles.length)throw Error("Entradas compiladas ausentes");
function relative(path){return path.startsWith("./")?path:"./"+path.replace(/^\//,"");}
await writeFile(resolve(root,"entry.js"),`// Gerado pelo build:live. Não editar.\nimport ${JSON.stringify(relative(script[1]))};\n`);
await writeFile(resolve(root,"entry.css"),styles.map(m=>`@import url(${JSON.stringify(relative(m[1]))});`).join("\n")+"\n");
console.log("Entrada estática pronta para o index.html da raiz.");
