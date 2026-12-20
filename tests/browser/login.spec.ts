import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("login manual, rota protegida, sessão e logout",async({page})=>{
 await page.goto("/portal/notas");
 await expect(page.getByRole("heading",{name:"Portal do Professor"})).toBeVisible();
 await page.getByLabel("E-mail",{exact:true}).fill("camila@email.exemplo");
 await page.getByLabel("Senha",{exact:true}).fill("errada");
 await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(page.getByRole("alert")).toBeVisible();
 await page.getByLabel("Senha",{exact:true}).fill("senha123");
 await page.getByRole("button",{name:"Mostrar senha"}).click();
 await expect(page.getByLabel("Senha",{exact:true})).toHaveAttribute("type","text");
 await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(page).toHaveURL(/portal\/notas/);
 await expect(page.locator(".teacher-button")).toContainText("Camila Santos");
 await page.reload();await expect(page.locator(".teacher-button")).toContainText("Camila Santos");
 await page.goto("/portal/admin");await expect(page).toHaveURL(/portal\/painel/);
 await page.getByRole("button",{name:"Sair da conta"}).click();
 await expect(page.getByRole("heading",{name:"Portal do Professor"})).toBeVisible();
});
test("quatro perfis rápidos e escopo demonstrativo das turmas",async({page})=>{
 for(const [name,cls] of [["Marina Oliveira","Girassol"],["Camila Santos","Semente"],["Beatriz Lima","Horizonte"]]){
  await page.goto("/portal");await page.getByRole("button",{name:new RegExp(name)}).click(); await page.getByRole("button",{name:"Entrar",exact:true}).click();
  await expect(page.locator(".teacher-button")).toContainText(name);
  await page.getByRole("link",{name:"Minhas turmas"}).click();
  await expect(page.locator(".class-card")).toHaveCount(1);
  await expect(page.locator(".class-card")).toContainText(cls);
  await expect(page.getByRole("link",{name:"Administração"})).toHaveCount(0);
  await page.getByRole("button",{name:"Sair da conta"}).click();
 }
 await page.getByRole("button",{name:/Direção.*Perfil de demonstração/}).click(); await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(page.locator(".teacher-button")).toContainText("Direção");
 await expect(page.locator(".teacher-button")).toContainText("Perfil de demonstração");
 await page.getByRole("link",{name:"Minhas turmas"}).click();
 await expect(page.locator(".class-card")).toHaveCount(3);
 await page.getByRole("link",{name:"Administração"}).click();
 await expect(page.getByRole("heading",{name:"Administração"})).toBeVisible();
});
test("login responsivo e acessível",async({page})=>{
 for(const width of [320,390,768,1366]){
  await page.setViewportSize({width,height:844});await page.goto("/portal");
  await expect(page.getByRole("button",{name:/Direção.*Perfil de demonstração/})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 const audit=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();expect(audit.violations).toEqual([]);
});

test("seleção preenche campos, aguarda Entrar e abre cenário do primeiro bimestre",async({page})=>{
 await page.goto("/portal");await expect(page.getByLabel("E-mail",{exact:true})).toHaveAttribute("placeholder","exemplo@gmail.com");
 const profile=page.getByRole("button",{name:/Beatriz Lima.*1º bimestre/});await profile.click();
 await expect(profile).toHaveAttribute("aria-pressed","true");
 await expect(page.getByLabel("E-mail",{exact:true})).toHaveValue("beatriz@email.exemplo");
 await expect(page.getByLabel("Senha",{exact:true})).toHaveValue("senha123");
 await expect(page.getByRole("heading",{name:"Portal do Professor"})).toBeVisible();
 await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(page.locator(".teacher-button")).toContainText("1º bimestre");
 await page.getByRole("link",{name:"Notas e frequência"}).click();await page.getByRole("link",{name:/Abrir registros de.*Horizonte/}).click();await page.getByRole("link",{name:"I Bimestre",exact:true}).click();await page.getByRole("button",{name:"Notas",exact:true}).click();await page.getByRole("button",{name:"Língua Portuguesa",exact:true}).click();
 const period=page.getByRole("combobox",{name:"Período"});await expect(period).toHaveValue("1");
 const grade=page.getByRole("textbox",{name:"Atividade de Alice Costa",exact:true});await expect(grade).not.toHaveValue("");
 for(const term of ["2","3","4"]){await period.selectOption(term);await expect(grade).toHaveValue("");}
 await page.getByRole("link",{name:"Resultados finais"}).click();await expect(page.getByRole("row",{name:/Alice Costa/})).toContainText("Pendente");
 await page.getByRole("link",{name:"Conteúdos e atividades"}).click();
 await expect(page.getByRole("heading",{name:"Planejamento de aulas"})).toBeVisible();
 await expect(page.getByRole("combobox",{name:"Período"})).toHaveValue("1");
 await page.getByRole("button",{name:"Concluir O pequeno jardim da turma"}).click();
 await expect(page.getByRole("button",{name:"Reabrir O pequeno jardim da turma"})).toBeVisible();
 await page.getByRole("textbox",{name:"Pesquisar atividades"}).fill("inexistente");
 await expect(page.getByRole("heading",{name:"Um espaço para novas ideias."})).toBeVisible();
});
