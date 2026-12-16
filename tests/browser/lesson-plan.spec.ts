import {test,expect} from "@playwright/test";
test("planejamento detalhado, pesquisa de conteúdo, edição e duplicação",async({page})=>{
 await page.goto("/portal/conteudos");await page.getByRole("button",{name:/Marina Oliveira/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await page.getByRole("button",{name:"Nova atividade",exact:true}).click();
 const dialog=page.getByRole("dialog");await dialog.getByLabel("Título da atividade").fill("Somar com jogos");await dialog.getByLabel("Descrição",{exact:true}).fill("Adição de números pequenos");
 await dialog.getByLabel("Tipo de atividade",{exact:true}).selectOption("Atividade prática");await dialog.getByLabel("Duração (minutos)").fill("45");
 await dialog.getByLabel("Objetivos de aprendizagem").fill("Resolver adições");
 await dialog.getByLabel("Materiais e recursos").fill("Dados coloridos");
 await dialog.getByLabel("Etapas da aula").fill("Explicar.\nJogar em duplas.");
 await dialog.getByLabel("Acompanhamento e avaliação").fill("Conferir os registros");
 await dialog.getByLabel("Tarefa de casa / continuidade").fill("Praticar cinco adições");
 await dialog.getByLabel("Observações e adaptações").fill("Apoio visual");
 await dialog.getByRole("button",{name:"Criar atividade"}).click();
 await page.getByRole("textbox",{name:"Pesquisar atividades"}).fill("dados coloridos");
 await expect(page.locator(".activity-card")).toHaveCount(1);
 await page.getByRole("button",{name:"Somar com jogos",exact:true}).click();
 await expect(dialog).toContainText("Jogar em duplas.");await expect(dialog).toContainText("45 min");await expect(dialog).toContainText("Apoio visual");
 await dialog.getByRole("button",{name:"Editar atividade",exact:true}).click();await dialog.getByLabel("Registro após a aula").fill("Retomar na próxima aula");await dialog.getByRole("button",{name:"Salvar atividade"}).click();
 await expect(dialog).toContainText("Retomar na próxima aula");
 await dialog.getByRole("button",{name:"Duplicar atividade"}).click();await expect(dialog.getByLabel("Registro após a aula")).toHaveValue("");await dialog.getByRole("button",{name:"Criar atividade"}).click();
 await expect(page.getByRole("heading",{name:"Somar com jogos (cópia)",exact:true})).toBeVisible();
});
test("criação de turma com séries disponíveis, turno e nome automático",async({page})=>{
 await page.goto("/portal/turmas");await page.getByRole("button",{name:/Eridiana Maria/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await page.getByRole("button",{name:"Criar turma"}).click();const dialog=page.getByRole("dialog");
 await dialog.getByLabel("Etapa / ano").selectOption("Jardim II");await dialog.getByLabel("Turno",{exact:true}).selectOption("Tarde");await dialog.getByRole("button",{name:"Salvar turma"}).click();
 await expect(page.getByRole("heading",{name:"Jardim II · Tarde",exact:true})).toBeVisible();
});
