import {test,expect} from "@playwright/test";
test("direção escolhe turma, tipo de registro e disciplina explicitamente",async({page})=>{
 await page.clock.setFixedTime(new Date("2026-12-16T12:00:00-03:00"));
 await page.goto("/portal/notas");await page.getByRole("button",{name:/Direção.*Perfil de demonstração/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Escolha uma turma",exact:true})).toBeVisible();await expect(page.locator(".student-choice-card")).toHaveCount(3);
 await page.getByLabel("Turno",{exact:true}).selectOption("Tarde");await expect(page.locator(".student-choice-card")).toHaveCount(1);
 await page.getByLabel("Série / etapa",{exact:true}).selectOption("1º ano");await expect(page.locator(".student-choice-card")).toHaveCount(0);
 await page.getByRole("button",{name:"Limpar filtros"}).click();await page.getByRole("textbox",{name:"Pesquisar turma",exact:true}).fill("camila");
 await page.getByRole("link",{name:/Abrir registros de.*Semente/}).click();await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
 await expect(page.getByRole("heading",{level:1})).toContainText("Semente");await expect(page.locator(".record-mode-card")).toHaveCount(2);
 await expect(page.locator(".grades-table")).toHaveCount(0);await expect(page.locator(".attendance-list")).toHaveCount(0);
 await page.getByRole("button",{name:"Notas",exact:true}).click();await expect(page.locator(".record-subject-card")).toHaveCount(7);await expect(page.getByRole("combobox",{name:"Componente curricular",exact:true})).toHaveCount(0);await expect(page.locator(".grades-table")).toHaveCount(0);
 await page.getByRole("button",{name:"Matemática",exact:true}).click();await expect(page.getByRole("heading",{name:"Matemática",exact:true})).toBeVisible();await expect(page.locator(".record-subject-card")).toHaveCount(0);await expect(page.locator(".grades-table tbody tr")).toHaveCount(16);await expect(page.getByRole("combobox",{name:"Turma",exact:true})).toHaveCount(0);
 await page.getByRole("tab",{name:"Frequência",exact:true}).click();await expect(page.locator(".attendance-row")).toHaveCount(16);await expect(page.getByLabel("Data da chamada")).toHaveValue("2026-12-16");
 await page.getByRole("link",{name:"Escolher outra turma"}).click();await page.getByRole("link",{name:/Abrir registros de.*Girassol/}).click();await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
 await page.getByRole("button",{name:"Frequência",exact:true}).click();await expect(page.locator(".attendance-row")).toHaveCount(18);await expect(page.getByLabel("Data da chamada")).toHaveValue("2026-12-16");
});
test("atalhos mantêm contexto e chamada usa data real",async({page})=>{
 await page.clock.setFixedTime(new Date("2026-12-16T12:00:00-03:00"));await page.setViewportSize({width:390,height:844});await page.goto("/portal/notas?aba=frequencia");await page.getByRole("button",{name:/Marina Oliveira/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(page.locator(".student-choice-card")).toHaveCount(1);await page.getByRole("link",{name:/Abrir registros de.*Girassol/}).click();await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
 await expect(page.locator(".record-mode-card")).toHaveCount(2);await page.getByRole("button",{name:"Frequência",exact:true}).click();
 await expect(page.getByLabel("Data da chamada")).toHaveValue("2026-12-16");await expect(page.getByLabel("Data da chamada")).toHaveAttribute("max","2026-12-16");
 await page.goto("/portal/notas?turma=c1&aba=frequencia&data=2026-10-20");await expect(page.getByLabel("Data da chamada")).toHaveValue("2026-10-20");await page.getByRole("button",{name:"Hoje",exact:true}).click();await expect(page.getByLabel("Data da chamada")).toHaveValue("2026-12-16");
 await page.goto("/portal/notas?turma=c1&bimestre=2&disciplina=matematica");await expect(page.getByRole("combobox",{name:"Período"})).toHaveValue("2");await expect(page.getByRole("heading",{name:"Matemática",exact:true})).toBeVisible();await page.getByRole("button",{name:"Escolher outra disciplina"}).click();await expect(page.locator(".record-subject-card")).toHaveCount(7);await expect(page.locator(".grades-table")).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.goto("/portal/notas?turma=c1");await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();await expect(page.locator(".record-mode-card")).toHaveCount(2);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.goto("/portal/notas?turma=c2");await expect(page.getByRole("heading",{name:"Escolha uma turma"})).toBeVisible();await expect(page.locator(".student-choice-card")).toHaveCount(1);
});

for (const [profile,width] of [["Marina Oliveira",390],["Direção",1366]] as const) {
  test(`visão geral de ${profile} usa os cartões grandes de registro`,async({page})=>{
    await page.setViewportSize({width,height:844});
    await page.goto("/portal");await page.getByRole("button",{name:new RegExp(profile)}).click();
    await page.getByRole("button",{name:"Entrar",exact:true}).click();
    await page.getByRole("link",{name:"Registrar frequência",exact:true}).click();
    await expect(page.getByRole("heading",{name:"Escolha uma turma",exact:true})).toBeVisible();
    await expect(page.locator(".student-choice-card")).toHaveCount(profile==="Direção"?3:1);
    await expect(page.locator(".class-term-card")).toHaveCount(0);
    await page.getByRole("link",{name:/Abrir registros de.*Girassol/}).click();
    await expect(page.locator(".class-term-card")).toHaveCount(4);
    await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
    await expect(page.locator(".record-mode-card")).toHaveCount(2);
    await expect(page.getByRole("button",{name:"Notas",exact:true})).toBeVisible();
    await expect(page.getByRole("button",{name:"Frequência",exact:true})).toBeVisible();
    await expect(page.locator(".attendance-list")).toHaveCount(0);
    await page.getByRole("button",{name:"Notas",exact:true}).click();
    await page.getByRole("button",{name:"Língua Portuguesa",exact:true}).click();
    await expect(page.getByRole("columnheader",{name:"Registro",exact:true})).toHaveCount(0);
    await expect(page.getByRole("combobox",{name:"Filtrar registro de notas"})).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}

test("justificativa de uma linha acompanha a chamada e some ao mudar a situação",async({page})=>{
 await page.clock.setFixedTime(new Date("2026-12-16T12:00:00-03:00"));
 await page.setViewportSize({width:390,height:844});
 await page.goto("/portal/notas?turma=c1");await page.getByRole("button",{name:/Marina Oliveira/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
 await page.getByRole("button",{name:"Frequência",exact:true}).click();
 const alice=page.locator(".attendance-row").filter({hasText:"Alice Almeida"});
 const note=alice.getByRole("textbox",{name:"Justificativa de Alice Almeida"});
 await page.getByRole("button",{name:"Todos presentes"}).click();
 await expect(note).toHaveCount(0);
 await alice.getByRole("radio",{name:"Justificada"}).check();
 await expect(note).toBeVisible();await expect(note).toHaveAttribute("type","text");
 expect((await note.boundingBox())!.height).toBeLessThanOrEqual(40);
 await note.fill("Consulta informada pela família");
 await page.getByRole("button",{name:"Salvar nesta sessão"}).click();
 await expect(page.getByRole("status")).toContainText("Frequência salva");
 await page.getByRole("tab",{name:"Notas"}).click();
 await page.getByRole("tab",{name:"Frequência"}).click();
 await expect(note).toHaveValue("Consulta informada pela família");
 await note.fill("Comprovante entregue");
 await page.getByRole("button",{name:"Salvar nesta sessão"}).click();
 await page.getByLabel("Data da chamada").fill("2026-12-15");
 await expect(note).toHaveCount(0);
 await page.getByLabel("Data da chamada").fill("2026-12-16");
 await expect(note).toHaveValue("Comprovante entregue");
 await alice.getByRole("radio",{name:"Presente"}).check();
 await expect(note).toHaveCount(0);
 await page.getByRole("button",{name:"Salvar nesta sessão"}).click();
 await alice.getByRole("radio",{name:"Justificada"}).check();
 await expect(note).toHaveValue("");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
