# MPP — diário de implementação do backend

**Última atualização: 31/12/2026 — etapa 3 preparada; integridade e autorização validadas em PostgreSQL local alternativo, Auth/Data API oficiais pendentes.** Este é o primeiro arquivo que outro agente deve ler, junto com AGENTS.md. Especificação detalhada: [BACKEND_ARQUITETURA.md](BACKEND_ARQUITETURA.md).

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
| 3. Autenticação e permissões | SQL e smoke test local preparados; testes de claims simuladas passaram | RLS por papel/vínculo, projeções mínimas, RPCs de provisão/revogação/rascunhos; Auth/REST reais ainda pendentes |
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


## Etapa 3 — 31/12/2026

Base Git verificada: `backend/mpp` em `46827195452b5c475992efd7377e393ad9445635`; main em `8b52410090bed5b9868bf37b1a99279da69df131`. Conferido o ref MPP `rovvkmykqqbihfaimdlf` em AGENTS/arquitetura/status/README, os SHAs Git dos documentos e das migrations da etapa 2 na árvore dessa branch. Nenhuma chamada ao banco hospedado ou Auth remoto nesta etapa (nem listagem nem alteração); nenhum link, seed, reset, deploy, merge ou alteração da Peralta/main. Ambiente local `mpp-backend-local`, PG17, sem Docker/Podman; a apresentação de 06/01/2027 continua dependente da demo intacta ou da validação local do backend real antes de receber dados reais.

### Arquivos

- `supabase/migrations/20261231210311_auth_authorization.sql` (novo): 23 policies SELECT específicas por recurso, helpers de papel/vínculo e vigência por auth.uid(), projeções via grants por coluna; 30/30 tabelas com RLS, nenhuma policy privada para acesso direto do navegador.
- `supabase/migrations/20261231210316_authorized_rpc.sql` (novo): 9 RPCs públicas invoker com corpos SQL estáticos e implementações internas definer de retorno/efeito estritamente autorizado; provisão de conta/vínculo preparado, revogação, projeções privadas mínimas, notas e chamada draft transacionais com version, locks, request ID e auditoria. Sem nova tabela ou dados reais.
- `supabase/tests/01_integrity.sql`: mantém assertions de integridade e negação sem identidade, remove apenas a assertiva histórica de que não poderia existir policy na etapa 2.
- `supabase/tests/02_authorization.sql` (novo): fixtures transacionais de ano sintético vigente, SET ROLE/claims, casos positivos/negativos para direção, docentes, responsáveis, aluno, sem papel/vínculo, multi-papel, revogação com claims idênticas e RPCs. Regras numéricas exclusivamente sintéticas e revertidas ao fim.
- `scripts/mpp-auth-local.mjs` (novo): teste de Auth/REST real **a executar** só na stack local descartável; cria contas sintéticas aleatórias via Auth Admin, login individual, bootstrap operador, vínculos pela sessão da direção, isolamento e revogação com token idêntico, logout. Segredos só em variáveis de ambiente, senhas geradas em memória, endereço fixo loopback e confirmação do stack; nenhum dado real nem senha/chave versionados.
- `supabase/tools/verify-local-pg.mjs` (novo): reproduz a rota alternativa em PGlite com extensão btree_gist e stub mínimo de Auth; catálogo/RLS/índices/ACL de helpers.
- `src/types/database.generated.ts`: mantém tipos de tabelas provenientes do catálogo etapa 2; adiciona assinaturas provisórias das RPCs públicas testadas. Não é typegen oficial e não afirma acesso a todas as colunas. Nenhum uso pela UI.
- `supabase/README.md` e este diário: comandos e limites atualizados. Não modificado config de Auth (cadastro público/anônimo já desativados), seed, dependências frontend, componentes, CSS, fixtures, fluxo nem design demo.

### Decisões e limites de segurança

- Papéis e vínculos ativos são consultados no banco a cada operação; nenhum uso de metadata, e-mail ou ID do solicitante recebido como parâmetro. Múltiplos papéis somam apenas escopos efetivos. Professor exige atribuição vigente e registros na janela autorizada; notas exigem disciplina e período relevante da matrícula coberto integralmente. Família exige aluno ativo + vínculo atual/verificado e vê somente registros publicados/finalizados pertinentes; ano anterior negado até confirmação institucional. Professor desvinculado não lê catálogo/perfil escolar; usuário sem papel/vínculo vê zero registros. Contatos, justificativas, notas privadas e IDs de auditoria não recebem SELECT de cliente. Leitura parcial via RPC autorizada.
- Tabelas privadas não expostas e sem USAGE para browser; helpers definer no schema private, owner original das tabelas (necessário para lookup sem recursão RLS), search_path vazio, retorno mínimo/SQL fixo; EXECUTE pontual, sem função definer exposta em public. Fachadas SQL invoker compiladas referenciam helpers por OID. A estratégia de owner ainda deve passar revisão de privilégios e advisors na stack oficial. Nenhuma permissão de escrita direta de cliente, nem DELETE/TRUNCATE. Direção não pode autoatribuir papel de direção por RPC.
- Provisão exige conta Auth pré-existente, cadastro e vínculo preparados e verificação pela direção com sua sessão. A função é transacional, não reativa revogados/reassocia conta ocupada e não duplica provisionamento idêntico. Revogação mantém registros e invalida autorização consultando DB, mesmo com token não expirado; revogar sessões Auth remotamente (refresh/access token lifecycle) requer integração de servidor na etapa posterior. A escolha da primeira direção real e a verificação institucional de responsáveis/alunos seguem pendentes. Não há convite real público.
- RPC draft de notas/chamada é núcleo de autorização, sem publicação/finalização/reabertura nem definição de critérios. Versões esperadas, locks do ator/escopo/linha, chamada com roster completo e calendário elegível, auditoria por request UUID; repetição do mesmo request rejeitada com 40001, sem repetir gravação. Cliente deve recarregar; replay devolvendo resposta prévia e teste concorrente de duas conexões ficam etapa 5. Alteração de justificativa privada existente fica negada até procedimento aprovado (não é apagada). RPCs de gestão de turma/matrícula, planejamento/ficha/escrita de observações, auditoria de leitura administrativa, publicação, transferência, calendários retroativos, fechamento/correções continuam etapas 4–5. Nenhum peso/mínimo/política de histórico ou delegação real aprovado foi inventado. A proteção de schema não substitui backup restaurável.

### Comandos e resultados reais

| Checagem | Resultado |
|---|---|
| Revisão AGENTS.md, docs/BACKEND_STATUS.md, supabase/README.md, arquitetura §§4,6,7 e contratos §5; documentação oficial RLS, Auth, changelog e CLI | OK |
| CLI 3.8.0 via npm exec --yes --package=supabase@3.8.0 -- supabase --version; start --help, migration new --help, db query --help, status --help | OK |
| supabase start | Falhou: docker e podman não encontrados |
| supabase db reset --no-seed / --sql-paths seed.sql; supabase test db | NÃO executados: não existe stack local oficial disponível; sem reset destrutivo |
| supabase db advisors --type all --level warn | Falhou ECONNREFUSED 127.0.0.1:54322 |
| supabase gen types --lang typescript --schema public,private | Falhou ContainerRuntimeNotFoundError; nenhum tipo oficial substituído |
| supabase migration new auth_authorization; supabase migration new authorized_rpc | OK, nomes gerados pela CLI |
| node verify-local-pg.mjs (PGlite 0.3.14/PG17.5 e 0.6.4/PG19) | OK nos dois: 6 migrations, seed, assertions 01 e 02, 30/30 RLS, zero FKs sem índice B-tree prefixo, nenhuma função definer public, nenhuma definer executável por anon |
| SQL 02: direção/professor A/B/responsável A/B/aluno, sem papel, sem atribuição, metadata de direção falsa, coluna/ID forjado, role e vínculo revogados com mesmas claims, multi-papel, acesso privado negado, provisão e revogação, grade e presença draft, lote incompleto/forjado/rollback | OK nas duas engines. Teste de todas as tabelas para usuário sem papel encontrou falta de EXECUTE no helper de data da policy de aviso; correção aplicada e suite completa reexecutada com sucesso |
| node --check scripts/mpp-auth-local.mjs e supabase/tools/verify-local-pg.mjs | OK (sintaxe) |
| npm run typecheck, npm run lint, npm test, npm run build | OK; 18 testes, 2 arquivos, aviso preexistente do Vite |
| scripts/mpp-auth-local.mjs (login, signup, admin Auth, REST, signout real) | NÃO executado: sem stack oficial. Por design, não enviar credencial nem request remoto |
| Playwright, MFA, SMTP/convites reais, recuperação de senha, proteção anti-abuso, revogação de refresh sessions de contas reais, backup/restore, concorrência real, advisors oficiais, tipos oficiais | NÃO testados; bloqueiam produção com dados reais |

O runner alternativo simula o papel PostgreSQL authenticated e claims do JWT que PostgREST normalmente injeta. Os testes executaram SQL real em PostgreSQL WASM, mas não autenticaram um JWT assinado, nem rodaram GoTrue, PostgREST, Supabase CLI test db ou produção. Não prometer login real ou durabilidade após reinício. Sem credenciais/dados reais. Sem alteração de fluxo visual.

### Próxima instrução (antes de avançar com dados reais)

1. Continuar em `backend/mpp` e seguir supabase/README.md em máquina com Docker/Podman. Confirmar stack local exclusiva e descartável, manter remoto intocado; reset local somente após aviso/backup apropriado. Executar test db, advisors, typegen oficial, depois smoke test Auth/REST local com chaves LOCAIS e contas sintéticas. Corrigir qualquer erro, revisar grants/owner/REST explicit select e confirmar revogação com JWT assinado, sem LDAP/metadata, registrar resultado. Para validação oficial da etapa 3 ainda testar REST/RPC por papel incluindo fixtures publicadas/rascunhos, múltiplos filhos, IDs forjados e toda matriz; comparar com assertions SQL.
2. Não confundir smoke local com frontend real: ligar Auth e repositório real em build/origem separados só após validação, preservar demo atual e não fallback para fixtures no modo real.
3. Etapa 4: administração/cadastros e vínculos, revisão institucional do primeiro administrador e verificação familiar, convite server-side com reconciliação, revogação Auth, MFA, SMTP/recuperação/anti-abuso pendentes. Etapa 5: concluir mutações acadêmicas e concorrência, sem escolher política escolar ainda não aprovada. Antes de produção: aprovar privacidade/região, backups e restauração isolada, MFA e E2E; autorização específica de Murilo para remoto, merge e deploy. A apresentação de 06/01/2027 não autoriza pular essas verificações.
