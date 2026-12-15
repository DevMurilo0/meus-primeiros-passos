import {chromium} from "@playwright/test";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
const browser=await chromium.launch();
try{
 const page=await browser.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(pathToFileURL(resolve("offline/index.html")).href);
 await page.getByRole("heading",{level:1}).waitFor();
 await page.getByRole("link",{name:"Portal do Professor",exact:true}).first().click();
 await page.getByRole("link",{name:"Entrar na demonstração"}).click();
 await page.getByRole("heading",{level:1}).filter({hasText:"Marina"}).waitFor();
 await page.getByRole("link",{name:"Alunos",exact:true}).click();
 await page.getByRole("button",{name:"Cadastrar aluno"}).click();
 await page.getByLabel("Nome completo").fill("Aluno Teste Offline");
 await page.getByRole("button",{name:"Salvar aluno"}).click();
 await page.getByRole("button",{name:"Aluno Teste Offline",exact:true}).waitFor();
 if(errors.length)throw Error(errors.join("\n"));
}finally{await browser.close();}
