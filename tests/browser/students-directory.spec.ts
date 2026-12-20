import {test,expect} from "@playwright/test";
test("direção escolhe turma ou todos os alunos e consulta aniversários",async({page})=>{
 await page.clock.setFixedTime(new Date("2026-12-16T12:00:00-03:00"));
 await page.goto("/portal/alunos");await page.getByRole("button",{name:/Direção.*Perfil de demonstração/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Escolha uma turma"})).toBeVisible();await expect(page.locator(".student-directory-table")).toHaveCount(0);
 await page.getByRole("textbox",{name:"Pesquisar turma"}).fill("semente");await expect(page.locator(".student-choice-card")).toHaveCount(1);await page.getByRole("link",{name:/Ver alunos de.*Semente/}).click();await expect(page.locator(".student-directory-table tbody tr")).toHaveCount(16);
 await page.getByRole("link",{name:"Ver todos os alunos",exact:true}).click();await expect(page.locator(".student-directory-table tbody tr")).toHaveCount(54);
 await page.getByRole("combobox",{name:"Aniversários"}).selectOption("hoje");await expect(page.locator(".student-directory-table tbody tr")).toHaveCount(1);
 const row=page.locator(".student-directory-table tbody tr");await expect(row).toContainText("Alice Almeida");await expect(row).toContainText("7 anos");await expect(row).toContainText("16/12/2019");await expect(row).toContainText("Aniversário hoje");
 await page.getByRole("button",{name:"Alice Almeida",exact:true}).click();await expect(page.getByRole("dialog")).toContainText("Hoje é aniversário de Alice");await page.keyboard.press("Escape");
 await page.getByRole("link",{name:"Escolher outra turma"}).click();await expect(page.getByRole("heading",{name:"Escolha uma turma"})).toBeVisible();
});
test("aniversários no painel e sino, apenas turmas vinculadas, com lista mobile",async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.clock.setFixedTime(new Date("2026-12-16T12:00:00-03:00"));
 await page.goto("/portal");await page.getByRole("button",{name:/Marina Oliveira/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(page.getByRole("region",{name:"Aniversariantes de hoje"})).toContainText("Alice Almeida");
 await page.getByRole("button",{name:"Notificações"}).click();await expect(page.locator(".notifications")).toContainText("1 aniversariante hoje");await page.locator(".notifications").getByRole("link",{name:"Ver aniversariantes"}).click();
 await expect(page.locator(".student-directory-table tbody tr")).toHaveCount(1);await expect(page.locator(".student-directory-table")).toContainText("Alice Almeida");expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.goto("/portal/alunos?turma=c2");await expect(page.getByRole("heading",{name:"Escolha uma turma"})).toBeVisible();await expect(page.locator(".student-choice-card")).toHaveCount(1);
});

for(const [profile,count,width] of [["Marina Oliveira",18,390],["Direção",54,1366]] as const){
 test(`atalho de Minhas turmas abre todos os alunos pesquisáveis: ${profile}`,async({page})=>{
  await page.setViewportSize({width,height:844});await page.goto("/portal/turmas");await page.getByRole("button",{name:new RegExp(profile)}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
  await expect(page.getByRole("textbox",{name:"Pesquisar turmas"})).toBeVisible();
  await page.getByRole("link",{name:"Ver todos os meus alunos",exact:true}).click();
  await expect(page.locator(".student-directory-table tbody tr")).toHaveCount(count);
  await page.getByRole("textbox",{name:"Pesquisar aluno pelo nome"}).fill("alice");
  await expect(page.locator(".student-directory-table tbody tr")).toHaveCount(count===18?1:3);
  await expect(page.locator(".student-directory-table")).toContainText("Alice Almeida");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole("link",{name:"Voltar para Minhas turmas"}).click();await expect(page.getByRole("heading",{name:"Minhas turmas",exact:true})).toBeVisible();
 });
}

test("filtros por turno e série nas turmas, escolha de alunos e lista geral",async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto("/portal/alunos");await page.getByRole("button",{name:/Direção.*Perfil de demonstração/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await page.getByLabel("Turno",{exact:true}).selectOption("Manhã");await expect(page.locator(".student-choice-card")).toHaveCount(2);
 await page.getByLabel("Série / etapa",{exact:true}).selectOption("2º ano");await expect(page.locator(".student-choice-card")).toHaveCount(1);
 await page.getByRole("link",{name:"Ver todos os alunos",exact:true}).click();await expect(page.locator(".student-directory-table tbody tr")).toHaveCount(54);
 await page.getByLabel("Turno",{exact:true}).selectOption("Tarde");await expect(page.locator(".student-directory-table tbody tr")).toHaveCount(20);
 await page.getByLabel("Série / etapa",{exact:true}).selectOption("Jardim I");await expect(page.locator(".student-directory-table tbody tr")).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.goto("/portal/turmas");await page.getByLabel("Série / etapa",{exact:true}).selectOption("2º ano");await expect(page.locator(".class-card")).toHaveCount(1);
 await page.getByRole("button",{name:"Limpar filtros"}).click();await page.getByRole("button",{name:"Criar turma"}).click();await page.getByText("Personalizar nome (opcional)",{exact:true}).click();await page.getByLabel("Nome da turma",{exact:true}).fill("Jardim Teste");await page.getByRole("dialog",{name:"Criar turma"}).getByRole("combobox",{name:"Série / etapa",exact:true}).selectOption("Jardim I");await page.getByLabel("Professor responsável",{exact:true}).selectOption("t1");await page.getByRole("button",{name:"Salvar turma"}).click();
 await page.getByLabel("Série / etapa",{exact:true}).selectOption("infantil");await expect(page.locator(".class-card")).toHaveCount(1);
 await page.getByRole("link",{name:"Acompanhar turma"}).click();await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();await page.getByRole("link",{name:"Abrir registros"}).click();await page.getByRole("button",{name:"Notas",exact:true}).click();await expect(page.getByText("Educação Infantil: avaliação descritiva a definir, sem notas numéricas.")).toBeVisible();
});

test("filtro Turma aparece somente na lista geral de alunos",async({page})=>{
 await page.goto("/portal/alunos");await page.getByRole("button",{name:/Direção.*Perfil de demonstração/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await page.getByRole("link",{name:/Ver alunos de.*Girassol/}).click();
 await expect(page.getByRole("combobox",{name:"Turma",exact:true})).toHaveCount(0);
 await expect(page.getByRole("textbox",{name:"Pesquisar aluno pelo nome"})).toBeVisible();
 await expect(page.getByRole("combobox",{name:"Situação",exact:true})).toBeVisible();
 await expect(page.getByRole("combobox",{name:"Aniversários",exact:true})).toBeVisible();
 await expect(page.locator(".student-directory-table tbody tr")).toHaveCount(18);
 await page.getByRole("link",{name:"Ver todos os alunos",exact:true}).click();
 await expect(page.getByRole("combobox",{name:"Turma",exact:true})).toBeVisible();
 await page.getByRole("combobox",{name:"Turma",exact:true}).selectOption("c2");
 await expect(page.getByRole("combobox",{name:"Turma",exact:true})).toHaveCount(0);
 await expect(page.locator(".student-directory-table tbody tr")).toHaveCount(16);
});
