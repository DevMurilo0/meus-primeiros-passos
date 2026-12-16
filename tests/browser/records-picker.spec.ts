import {test,expect} from "@playwright/test";
test("direção escolhe turma antes dos registros e pode trocar de turma",async({page})=>{
 await page.goto("/portal/notas");await page.getByRole("button",{name:/Eridiana Maria/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Escolha uma turma",exact:true})).toBeVisible();
 await expect(page.getByRole("tablist")).toHaveCount(0);
 await expect(page.locator(".student-choice-card")).toHaveCount(3);
 await page.getByLabel("Turno",{exact:true}).selectOption("Tarde");await expect(page.locator(".student-choice-card")).toHaveCount(1);
 await page.getByLabel("Série / etapa",{exact:true}).selectOption("1º ano");await expect(page.locator(".student-choice-card")).toHaveCount(0);
 await page.getByRole("button",{name:"Limpar filtros"}).click();
 await page.getByRole("textbox",{name:"Pesquisar turma",exact:true}).fill("camila");
 await expect(page.locator(".student-choice-card")).toHaveCount(1);await page.getByRole("link",{name:/Abrir registros de.*Semente/}).click();
 await expect(page.getByRole("heading",{level:1})).toContainText("Semente");await expect(page.locator(".grades-table tbody tr")).toHaveCount(16);
 await expect(page.getByRole("combobox",{name:"Turma",exact:true})).toHaveCount(0);
 await page.getByRole("tab",{name:"Frequência",exact:true}).click();await expect(page.locator(".attendance-row")).toHaveCount(16);
 await page.getByRole("link",{name:"Escolher outra turma"}).click();await page.getByRole("link",{name:/Abrir registros de.*Girassol/}).click();
 await expect(page.getByRole("tab",{name:"Frequência",exact:true})).toHaveAttribute("aria-selected","true");await expect(page.locator(".attendance-row")).toHaveCount(18);
});
test("professora precisa escolher mesmo com uma turma e atalhos diretos mantêm o contexto",async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto("/portal/notas?aba=frequencia");await page.getByRole("button",{name:/Marina Oliveira/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(page.locator(".student-choice-card")).toHaveCount(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole("link",{name:/Abrir registros de.*Girassol/}).click();await expect(page.getByRole("tab",{name:"Frequência",exact:true})).toHaveAttribute("aria-selected","true");
 await page.goto("/portal/notas?turma=c1&aba=frequencia&data=2026-10-20");await expect(page.getByLabel("Data da chamada")).toHaveValue("2026-10-20");
 await page.goto("/portal/notas?turma=c1&bimestre=2");await expect(page.getByRole("combobox",{name:"Período"})).toHaveValue("2");
 await page.goto("/portal/notas?turma=c2");await expect(page.getByRole("heading",{name:"Escolha uma turma"})).toBeVisible();await expect(page.locator(".student-choice-card")).toHaveCount(1);
});