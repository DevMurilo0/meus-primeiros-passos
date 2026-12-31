# MPP — diário de implementação do backend

**Última atualização: 31/12/2026 — etapa 2 preparada e validada em PostgreSQL local alternativo; validação da stack Supabase pendente.** Este é o primeiro arquivo que outro agente deve ler, junto com AGENTS.md. Especificação detalhada: [BACKEND_ARQUITETURA.md](BACKEND_ARQUITETURA.md).

## Ponto de partida

- Repo `DevMurilo0/meus-primeiros-passos`, branch de trabalho `backend/mpp` a partir da main `8b52410090bed5b9868bf37b1a99279da69df131`.
- Supabase exclusivo da MPP `rovvkmykqqbihfaimdlf` confirmado ativo (PostgreSQL 17, região us-west-2), sem tabelas em public na leitura de 31/12/2026. Não confundir com Escola Peralta. Não guardar chaves/credenciais aqui.
- Site institucional e demonstração: `https://escolampp-phi.vercel.app/`. Vercel deploy/preview não alterados por este trabalho; main intocada. Trabalhar na branch de backend até aprovação final.
- Demo preservado: quatro contas fictícias no professor; 3 turmas, 54 alunos, 7 disciplinas; família aberta e fictícia distinta; memória React e sessão da conta em sessionStorage. Nenhum fixture tem permissão sobre Supabase real.
- Seleção turma/bimestre e tela anterior aprovada; manter central de pendências e nova grade de oito módulos desativadas; código guardado em Work.tsx e branch histórica backup/modulos-e-pendencias.
- Repositório público. Não pôr documentos, contatos, dados reais de alunos, chaves privadas, senha ou outros segredos em código, SQL de seed ou Git.

## Andamento

| Etapa | Estado | Entrega |
|---|---|---|
| 1. Análise e arquitetura | Concluída | Inventário do código, fronteiras demo/real, modelo relacional, integridade/índices, proposta Auth/RLS, integração progressiva, teste e decisões da escola |
| 2. Migrations e relacionamentos | Código e testes SQL preparados; stack Supabase pendente | 30 tabelas, migrations, seed local opt-in, RLS/grants restritos, testes SQL em PostgreSQL 17.5 e tipos provisórios |
| 3. Autenticação e permissões | Pendente | Supabase Auth real, convites e políticas por papel/vínculo, testes negativos |
| 4. Administração e cadastros | Pendente | Direção, professor, aluno, vínculos, matrículas, turmas, períodos |
| 5. Notas, chamada e planejamento | Pendente | Persistência, ficha, resultados, calendário, validação e concorrência |
| 6. Família | Pendente | Login, aluno(s) vinculado(s), acesso somente a dados publicados do diário real |
| 7. Validação e entrega | Pendente | Segurança, privacidade, backup, aprovação, publicação e demo preservado |

### O que foi feito na etapa 1

- Leitura da árvore exata da main pelo GitHub; comparação por SHA Git dos arquivos de código locais e obtenção dos arquivos divergentes. Revisão de rotas, estado, tipos, fixtures, gestão, registros, família, configuração Vite/Vercel, testes e documentação. A pasta local de revisão não é clone Git; as fontes relevantes foram conferidas contra o commit remoto. Sem editar fontes, CSS ou bundles.
- Consulta somente leitura ao Supabase da MPP (list_projects/list_tables); não foram executados SQL, migrations, seeds, criação de contas, alteração de Auth, configuração de Vercel ou deploy.
- Leitura de documentação e changelog oficiais Supabase sobre Data API, Auth, React, RLS, ambientes e pgTAP. Arquitetura planejada sem depender de regra acadêmica ainda não validada pela escola.
- Proposta conservadora: demonstração local sem cliente Supabase, stack local de teste e build real em origem/ambiente separado; usuário sem papel/vínculo ativo não acessa dados reais; matrículas históricas; planejamento interno separado de tarefas divulgadas; notas publicadas e presença finalizada vindas da mesma origem do diário. São decisões propostas, não implementadas.

### Validação da base (antes de mudanças de código)

Na cópia local das fontes de main indicada acima, com dependências disponíveis e Node v24.24.0:

| Comando | Resultado |
|---|---|
| npm run typecheck | OK |
| npm run lint | OK |
| npm test | OK — 18 testes, 2 arquivos |
| npm run build | OK — aviso existente de configuração futura do Vite/import sem extensão |
| Playwright (demo, login, family-portal, records-picker) | Inconclusivo por ambiente: Vite falhou ao enumerar interfaces de rede; nova tentativa somente local com bind 127.0.0.1 iniciou servidor, mas o Chromium instalado era apenas wrapper sem binário. 24 casos interrompidos no launch; nenhum resultado funcional. Não foram alterados testes ou configuração do GitHub |

Achado por inspeção: `tests/browser/class-term-flow.spec.ts` ainda espera .work-grid e central de pendências (funcionalidades removidas a pedido de Murilo). Não reintroduzir para passar testes. Atualizar asserções quando tratar os testes do fluxo atual, preservando seleção obrigatória de turma/bimestre, ficha e redirecionamento das pendências. Também há bypass de bimestre em atalhos de Records.tsx e preseleção em AcademicOverview.tsx; documentado para validação futura do fluxo real.

### Arquivos alterados nesta etapa (somente documentação)

- `docs/BACKEND_ARQUITETURA.md` (novo): especificação completa.
- `docs/BACKEND_STATUS.md` (novo): diário, checagens e ponto de retomada.
- `AGENTS.md`: distinguir demo e backend autorizado por etapas; branch e restrição de operações.
- `PRODUCT.md`: atualizar autorização de backend, sem afirmar que o modo real está disponível.
- `README.md`: links para arquitetura e status.
- `docs/INTEGRACOES_PENDENTES.md`: esclarecer caráter histórico da documentação anterior.

### Instrução original da etapa 2 (histórico)

1. Continuar **na branch backend/mpp**, ler AGENTS.md e arquitetura §§2–4,7. Confirmar projeto MPP e ambiente local; se conexão indisponível, preparar tudo local, sem atingir outros projetos.
2. Conferir Supabase CLI / Docker disponíveis e versão (`--help`); inicializar stack local. Não criar projeto hospedado adicional sem autorização. Se não houver Docker/CLI adequados, elaborar migrations no fluxo suportado e documentar limitação; não reportar testes SQL não executados.
3. Implementar migrations na ordem identidade/catálogos → períodos/turmas/vínculos/matrículas → notas/chamada → planejamento/ficha/avisos. Usar FKs compostas, restrições temporais, índices, grants mínimos e RLS desde a criação (sem policies amplas; negar por padrão até etapa 3). Campos/DDL finais ajustáveis mediante justificativa no status. Regras acadêmicas pendentes ficam desabilitadas, não inventar aprovação oficial.
4. Criar testes SQL locais de integridade e seeds sintéticos isolados (nunca banco real); gerar tipos TypeScript. Verificar migrations e advisors. Preparar RLS para próxima etapa. Sem dados reais, sem merge/deploy de produção. Não aplicar schema remoto até haver validação local e autorização de execução na etapa correspondente.
5. Registrar os arquivos, decisões, comandos executados, resultados e eventuais bloqueios neste diário. Se surgir uma dúvida de regra escolar, prosseguir com estrutura que não presuma a resposta.

### Decisões que dependem da direção

Matriz curricular, avaliações e pesos, datas oficiais de períodos, frequência diária/aulas, justificativas/recuperação, transferência, política de publicação, poderes administrativos/delegação, verificação de responsáveis e contas dos alunos, privacidade/retenção/backup e região. Confirmar também a origem real e endereço estável da demonstração antes da publicação. Não reutilizar credenciais institucionais. Avaliação descritiva infantil e central de pendências/oito módulos continuam adiados.


## Etapa 2 — 31/12/2026

Base Git: branch `backend/mpp` no commit `393b8c66b71fd27459b66881beffd5215892fbc1`. `main` permanece em `8b52410090bed5b9868bf37b1a99279da69df131`. Consulta list_projects retornou exatamente o projeto MPP ref `rovvkmykqqbihfaimdlf` ACTIVE_HEALTHY. Nenhuma operação no banco hospedado, no Auth remoto, na Peralta, em Vercel, em merge/deploy ou em main.

### Entregas

- `supabase/config.jsonc`, `supabase/.gitignore`, `supabase/README.md`: projeto local exclusivo `mpp-backend-local`, CLI 3.8.0, PG17, auto-exposição desligada, cadastro público/anônimo desligado, seed automático desligado. Configuração local, não enviada para projeto hospedado.
- `supabase/migrations/20261231204958_identity_catalogs.sql`: identidade/perfis, professores, alunos, responsáveis, papéis e catálogos, auditoria append-only, funções internas de timestamps/autor e grants.
- `supabase/migrations/20261231205005_academic_structure.sql`: anos/regras versionadas, bimestres, turmas, componentes, atribuições e matrículas com exclusão de sobreposição, FKs compostas.
- `supabase/migrations/20261231205012_grades_attendance.sql`: notas (NULL distinguível de zero), resultados, sessões/itens de chamada e justificativas privadas, validações de contexto e integridade.
- `supabase/migrations/20261231205019_planning_records_notices.sql`: planos, tarefas, estados, eventos do calendário, avisos, ficha/observações privadas; proteção de alterações de escopo e histórico.
- `supabase/seed.sql`: fixtures novas exclusivamente sintéticas (não são os exemplos do site); sem credenciais, contas Auth ou dados reais. Opt-in por reset local descartável com --sql-paths seed.sql, nenhum seed no remoto.
- `supabase/tests/01_integrity.sql`: assertions SQL dentro de transação e saída TAP; testa RLS deny-by-default, ausência de grants privados/anon/mutação, notas inválidas/NaN/infantil, duplicidade, FKs cross-class, sobreposição, datas, ausência de regra aprovada, justificativa, preservação de histórico/transferência e acessos anon/authenticated.
- `src/types/database.generated.ts`: tipos provisórios extraídos do catálogo PostgreSQL 17.5 executado, não de estimativas nem da CLI oficial; Row/Insert/Update e relações intra-schema. Sem import pela UI. Regenerar pela CLI depois de subir stack real local.
- Este diário atualizado. Nenhum arquivo de UI, fixture demo, CSS, pacote npm do frontend ou bundle versionado alterado.

### Decisões técnicas (sem instituir regra acadêmica)

- 30 tabelas, públicas e private, todas RLS sem nenhuma policy na etapa 2. SELECT apenas para authenticated nas tabelas públicas (sem policy, zero linhas); nenhuma escrita para browser e nenhum grant a anon ou em private. Helpers internos invoker, sem EXECUTE público. Não há autenticação real ainda: políticas, provisionamento de contas e mutações autorizadas são etapa 3.
- Datas de ano/term inclusivas; matrícula e atribuição [início,fim), com fim obrigatório e limitado ao ano (primeiro dia excluído). Exclusões GiST via btree_gist impedem sobreposições concorrentes, inclusive número de chamada quando informado. FKs RESTRICT, escopo composto e guards de alterações históricas.
- Configuração de regra: activity_weight e exam_weight como frações numéricas tipadas, mínimos/rounding_policy e pesos inicialmente nulos; aprovação requer preenchimento. Nenhum valor oficial foi definido. Resultado anual exige regra aprovada e quatro períodos publicados sem ambiguidade; não calcula nem consolida automaticamente. Sem nota numérica infantil.
- Chamada diária draft permite preparo por data do bimestre; finalização exige regra aprovada, dia letivo publicado, ausência de feriado e roster completo; não há liberação por interface nesta etapa. Para a etapa 5 ainda definir/validar procedimentos completos de correção e reabertura, proteção de resultados contra alterações de fonte, alterações retroativas de roster/calendário, regra de transferências e critérios oficiais, com autorização, locks, auditoria e testes concorrentes. Sem adotar regra institucional não aprovada.
- Parecer descritivo, publicação de ficha interna, teacher_contacts opcional e módulos adiados não foram adicionados. Não implementar expurgo de dados, nem registros reais, até decisão e backup aprovado. A proteção do esquema não é garantia de backup/recuperação.

### Comandos e resultados reais

| Checagem | Resultado |
|---|---|
| Supabase CLI 3.8.0 via npm exec --yes --package=supabase@3.8.0 -- supabase --version; --help, init --help, migration new --help, start --help, db reset --help, db advisors --help, gen types --help, test db --help | OK. Referências oficiais e changelog revisados |
| supabase init; supabase migration new identity_catalogs, academic_structure, grades_attendance, planning_records_notices | OK. Arquivos numerados pela CLI, não manualmente |
| supabase start | Falhou: Docker e Podman ausentes |
| Supabase db reset / test db | Não executados: stack não iniciou; não há banco local Supabase para resetar. Sem operação destrutiva |
| supabase db advisors --type all --level warn | Falhou com ECONNREFUSED em 127.0.0.1:54322 (local) |
| supabase gen types --local --lang typescript --schema public,private | Falhou localmente por falta de container runtime. Arquivo de erro não foi versionado |
| PostgreSQL binário embutido 17.12 (pacote temporário) | Não iniciou: dependência libicuuc.so.60 ausente; abandonado |
| PGlite 0.6.4 (PG19) e 0.3.14 (PG17.5), memória descartável, extensão btree_gist | OK em ambos: aplicar 4 migrations em ordem, seed, teste SQL transacional, checar catálogo: 30 tabelas/30 RLS/zero FKs sem cobertura de índice B-tree de prefixo |
| Tipos TypeScript | Gerados do catálogo PG17.5, provisórios. npm run typecheck passou |
| npm run typecheck, npm run lint, npm test, npm run build | OK; 18 testes unitários. Aviso Vite já conhecido. Navegador não reexecutado (nenhuma alteração de fluxo/visual) |

Limite de validação: o PGlite usou uma simulação mínima de auth.users/auth.uid e roles anon/authenticated/service_role, não o Auth real, PostgREST ou o PostgreSQL 17.12 hospedado. Não afirmar teste de login, conexões reais, RLS por papel, advisors oficiais, backup/restore ou reset Supabase. O seed/teste SQL foi aplicado em instâncias novas, sem apagar dados existentes. A tentativa de PG19 detectou diferença de SQLSTATE de RESTRICT; teste ajustado para ambas e reexecutado com sucesso.

### Próxima instrução

Continuar na `backend/mpp`. Antes de considerar etapa 2 totalmente validada, executar o roteiro do [supabase/README.md](../supabase/README.md) em máquina com Docker/Podman: stack local PG17, reset **só descartável após aviso/backup se necessário**, seed sintético explícito, test db, advisors e tipos CLI oficiais. Corrigir eventuais falhas e registrar. Não usar uma instância remota como alternativa. Em seguida, iniciar etapa 3 (Auth real local, RLS e provisão de contas/vínculos, testes positivos/negativos com JWT). Não começar a publicação real nem inserir dados reais; demo segue independente. A apresentação está marcada para 06/01/2027; preservar demonstração enquanto backend real é validado. Dúvidas institucionais/decisões faltantes devem ser apresentadas a Murilo, sem inventar regras.
