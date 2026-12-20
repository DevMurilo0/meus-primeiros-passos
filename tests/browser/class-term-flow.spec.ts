import {test,expect} from "@playwright/test";
for(const width of [320,390,1366]){
  test(`turma exige bimestre antes dos módulos (${width}px)`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto("/portal/turmas");
    await page.getByRole("button",{name:/Marina Oliveira/}).click();
    await page.getByRole("button",{name:"Entrar",exact:true}).click();
    await expect(page.locator(".class-card")).toHaveCount(1);
    await expect(page.locator(".class-term-card")).toHaveCount(0);
    await page.getByRole("link",{name:"Acompanhar turma"}).click();
    await expect(page.getByRole("heading",{name:"Bimestres",exact:true})).toBeVisible();
    await expect(page.locator(".class-term-card")).toHaveCount(4);
    await expect(page.getByRole("link",{name:"Abrir registros",exact:true})).toHaveCount(0);
    await expect(page.getByRole("region",{name:"Lista de alunos da turma"})).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.getByRole("link",{name:"II Bimestre",exact:true}).click();
    await page.locator(".work-grid").getByRole("link",{name:"Notas"}).click();
    await page.getByRole("button",{name:"Matemática",exact:true}).click();
    await expect(page.locator(".panel-title")).toContainText("2º bimestre");
    await page.getByRole("link",{name:"Voltar aos módulos"}).click();
    await page.getByRole("link",{name:"Atividades",exact:true}).click();
    await expect(page.locator("main")).toContainText("II Bimestre");
    await page.getByRole("link",{name:/Voltar aos módulos/}).click();
    await page.getByRole("link",{name:"Trocar bimestre"}).click();
    await page.getByRole("link",{name:"Resultado final",exact:true}).click();
    await expect(page.getByRole("heading",{name:"Resultados finais",exact:true})).toBeVisible();
    await expect(page.locator("main")).toContainText("Girassol");
    await page.getByRole("link",{name:/Voltar aos bimestres/}).click();
    await expect(page.locator(".class-term-card")).toHaveCount(4);
  });
}

test("pendências e ficha pedagógica",async({page})=>{
 await page.goto("/portal/pendencias");
 await page.getByRole("button",{name:/Marina Oliveira/}).click();
 await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await page.locator(".work-tabs").getByText(/^Notas/).click();
 await expect(page.locator(".work-tabs [aria-pressed=true]")).toContainText("Notas");
 await page.goto("/portal/turmas/c1");
 if(await page.getByRole("button",{name:/Marina Oliveira/}).count()){
 await page.getByRole("button",{name:/Marina Oliveira/}).click();
 await page.getByRole("button",{name:"Entrar",exact:true}).click();}
 await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
 await page.locator(".work-grid").getByText("Observações",{exact:true}).click();
 await page.locator(".student-name").first().click();
 await page.getByLabel("Observações pedagógicas",{exact:true}).fill("Exemplo de acompanhamento");
 await page.getByText("Salvar ficha",{exact:true}).click();
 await expect(page.getByText("Ficha salva nesta sessão.")).toBeVisible();
});
