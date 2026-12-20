import {test,expect} from "@playwright/test";
test("direção pesquisa turmas e alunos, filtra e consulta média individual",async({page})=>{
 await page.goto("/portal");await page.getByRole("button",{name:/Direção.*Perfil de demonstração/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 const stat=page.locator(".class-average-stat");
 await expect(stat).toContainText("Selecione uma turma para consultar");
 await stat.getByLabel("Turma",{exact:true}).selectOption("c3");
 await stat.getByLabel("Bimestre",{exact:true}).selectOption("4");
 await expect(stat).toContainText("Nenhuma nota completa neste bimestre");
 await stat.getByLabel("Bimestre",{exact:true}).selectOption("1");
 await expect(stat).toContainText("20 de 20 alunos com notas completas");
 await stat.getByRole("link",{name:"Ver notas"}).click();
 await expect(page.getByRole("combobox",{name:"Período"})).toHaveValue("1");
 await page.getByRole("link",{name:"Minhas turmas",exact:true}).click();
 const search=page.getByRole("textbox",{name:"Pesquisar turmas"});
 await search.fill("camila");await expect(page.locator(".class-card")).toHaveCount(1);await expect(page.locator(".class-card")).toContainText("Semente");
 await search.fill("girassol");await page.getByLabel("Turno",{exact:true}).selectOption("Tarde");await expect(page.getByRole("heading",{name:"Nenhuma turma encontrada"})).toBeVisible();
 await page.getByRole("button",{name:"Limpar filtros"}).click();await expect(page.locator(".class-card")).toHaveCount(3);
 await page.getByLabel("Turno",{exact:true}).selectOption("Manhã");await expect(page.locator(".class-card")).toHaveCount(2);
 await page.getByLabel("Situação",{exact:true}).selectOption("archived");await expect(page.locator(".class-card")).toHaveCount(0);
 await page.getByRole("button",{name:"Mostrar todas"}).click();await search.fill("girassol");await page.getByRole("link",{name:"Acompanhar turma"}).click();await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
 await page.locator(".work-grid").getByText("Alunos",{exact:true}).click();
 await page.getByRole("textbox",{name:"Pesquisar aluno nesta turma"}).fill("alice");await expect(page.locator("tbody tr")).toHaveCount(1);
});
test("busca do painel e média da professora no primeiro bimestre",async({page})=>{
 await page.goto("/portal");await page.getByRole("button",{name:/Beatriz Lima/}).click();await expect(page.getByLabel("Senha",{exact:true})).toHaveValue("senha123");await page.getByRole("button",{name:"Entrar",exact:true}).click();
 const stat=page.locator(".class-average-stat");await expect(stat.getByLabel("Turma",{exact:true})).toHaveValue("");await expect(stat.getByRole("link",{name:"Ver notas"})).toHaveCount(0);await stat.getByLabel("Turma",{exact:true}).selectOption("c3");await expect(stat.getByLabel("Bimestre",{exact:true})).toHaveValue("1");
 await expect(stat).toContainText("20 de 20 alunos com notas completas");
 await page.getByRole("textbox",{name:"Pesquisar minhas turmas"}).fill("semente");await expect(page.locator(".class-row")).toHaveCount(0);
 await page.getByRole("textbox",{name:"Pesquisar minhas turmas"}).fill("horizonte");await expect(page.locator(".class-row")).toHaveCount(1);
});
test("filtros de turmas no mobile",async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto("/portal/turmas");await page.getByRole("button",{name:/Direção.*Perfil de demonstração/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();await page.getByRole("textbox",{name:"Pesquisar turmas"}).fill("horizonte");await expect(page.locator(".class-card")).toHaveCount(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test("buscas acadêmicas preservam alterações ocultas e ajudam a direção",async({page})=>{
 await page.goto("/portal/notas");await page.getByRole("button",{name:/Marina Oliveira/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();await page.getByRole("link",{name:/Abrir registros de.*Girassol/}).click();await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
 await page.getByRole("button",{name:"Notas",exact:true}).click();await page.getByRole("button",{name:"Língua Portuguesa",exact:true}).click();
 const alice=page.getByRole("textbox",{name:"Atividade de Alice Almeida",exact:true});await alice.fill("8.2");
 const search=page.getByRole("textbox",{name:"Pesquisar aluno nas notas"});await search.fill("arthur");
 await expect(page.locator(".grades-table tbody tr")).toHaveCount(1);await page.getByRole("button",{name:"Salvar nesta sessão"}).click();await search.fill("alice");await expect(alice).toHaveValue("8.2");
 await page.getByRole("tab",{name:"Frequência"}).click();await page.getByRole("textbox",{name:"Pesquisar aluno na frequência"}).fill("alice");await expect(page.locator(".attendance-row")).toHaveCount(1);
 await page.getByRole("button",{name:"Todos presentes"}).click();await page.getByRole("button",{name:"Salvar nesta sessão"}).click();await page.getByRole("textbox",{name:"Pesquisar aluno na frequência"}).fill("");await expect(page.locator("input[type=radio]:checked")).toHaveCount(18);
 await page.getByRole("link",{name:"Resultados finais"}).click();await page.getByRole("textbox",{name:"Pesquisar aluno nos resultados"}).fill("alice");await expect(page.locator("tbody tr")).toHaveCount(1);
 await page.getByRole("button",{name:"Sair da conta"}).click();await page.getByRole("button",{name:/Direção.*Perfil de demonstração/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await page.getByRole("link",{name:"Administração",exact:true}).click();await page.getByRole("textbox",{name:"Pesquisar professores"}).fill("camila");await expect(page.getByText("Camila Santos",{exact:true})).toBeVisible();await expect(page.getByText("Marina Oliveira",{exact:true})).toHaveCount(0);
});