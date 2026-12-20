import {test,expect} from "@playwright/test";
test("notas por disciplina, frequência acumulada e boletim refletem registros salvos",async({page})=>{
 await page.goto("/portal/notas");await page.getByRole("button",{name:/Marina Oliveira/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();await page.getByRole("link",{name:/Abrir registros de.*Girassol/}).click();await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
 await page.getByRole("button",{name:"Notas",exact:true}).click();await page.getByRole("button",{name:"Língua Portuguesa",exact:true}).click();
 const choose=async(name:string)=>{await page.getByRole("button",{name:"Escolher outra disciplina"}).click();await page.getByRole("button",{name,exact:true}).click();};const score=page.getByRole("textbox",{name:"Atividade de Alice Almeida",exact:true});const exam=page.getByRole("textbox",{name:"Avaliação de Alice Almeida",exact:true});
 await choose("Matemática");const original=await score.inputValue();await choose("Língua Portuguesa");await score.fill("10");await exam.fill("10");await page.getByRole("button",{name:"Salvar nesta sessão"}).click();await choose("Matemática");await expect(score).toHaveValue(original);await choose("Língua Portuguesa");await expect(score).toHaveValue("10");
 await page.getByRole("tab",{name:"Frequência",exact:true}).click();await page.getByRole("button",{name:"Todos presentes"}).click();await page.getByRole("button",{name:"Salvar nesta sessão"}).click();
 await page.getByText("Frequência acumulada da turma",{exact:true}).click();await page.getByRole("textbox",{name:"Pesquisar aluno na frequência acumulada"}).fill("alice");await expect(page.locator(".accumulated-table tbody tr")).toHaveCount(1);
 await page.getByRole("link",{name:"Alunos",exact:true}).click();await page.getByRole("link",{name:"Ver todos os alunos",exact:true}).click();await page.getByRole("button",{name:"Alice Almeida",exact:true}).click();await page.getByRole("button",{name:"Boletim individual",exact:true}).click();
 const report=page.locator(".report-table");await expect(report.locator("tbody tr")).toHaveCount(7);await expect(report.getByRole("row",{name:/Língua Portuguesa/}).locator("td").nth(3)).toHaveText("10,0");
 await page.evaluate(()=>{window.print=()=>{document.body.dataset.printed="true";};});await page.getByRole("button",{name:"Imprimir / salvar PDF"}).click();await expect(page.locator("body")).toHaveAttribute("data-printed","true");
 await page.getByRole("button",{name:"Voltar ao perfil"}).click();await expect(page.getByRole("button",{name:"Editar aluno / matrícula"})).toBeVisible();
});
test("boletim de primeiro bimestre não inventa médias anuais",async({page})=>{
 await page.goto("/portal/resultados");await page.getByRole("button",{name:/Beatriz Lima/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await page.getByRole("button",{name:"Boletim de Alice Costa",exact:true}).click();const row=page.locator(".report-table").getByRole("row",{name:/Matemática/});await expect(row.locator("td").nth(0)).not.toHaveText("—");await expect(row.locator("td").nth(1)).toHaveText("—");await expect(row.locator("td").nth(4)).toHaveText("—");await expect(row).toContainText("Pendente");
});
