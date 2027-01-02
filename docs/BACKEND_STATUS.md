# MPP — diário de implementação do backend

**Última atualização: 02/01/2027 — etapa 13: homologação real publicada na Cloudflare Pages; rotas de login verificadas no ar, backend/mpp integrado à main sem conflito e testes/build locais aprovados. Uso exclusivo de dados sintéticos; produção com dados reais continua bloqueada.** Este é o primeiro arquivo que outro agente deve ler, junto com AGENTS.md. Especificação detalhada: [BACKEND_ARQUITETURA.md](BACKEND_ARQUITETURA.md).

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
| 4. Administração e cadastros | Núcleo implementado; validação oficial pendente | RPCs auditadas, login e cadastros reais opt-in, seleção turma/bimestre, gestão de vínculos; convite/primeira direção/MFA ainda pendentes |
| 5. Notas, chamada e planejamento | Núcleo implementado; stack oficial pendente | Lote de notas/chamada draft, ficha restrita, resultados existentes, plano interno, calendário/tarefas em leitura; sem publicação/fechamento |
| 6. Família | Núcleo implementado; stack oficial pendente | Seleção de filho, notas/frequência/resultado/tarefas/avisos e calendário publicados, leitura restrita e sem escrita |
| 7. Validação e entrega | Validação alternativa e preparação concluídas; produção NÃO liberada | Suítes locais, audit de dependências, revisão de segurança, roteiros oficiais/remoto/apresentação; gates pendentes |
| 8. Correções e decisões | Correções conservadoras e material de reunião preparados; produção NÃO liberada | Histórico reforçado, leitura anual uniforme, testes 01–07, decisões e roteiro 06/01 |
| 9. Regras escolares | Implementação local e testes alternativos; produção NÃO liberada | Configuração versionada, recuperação, médias, frequência, fechamento/publicação/reabertura e resultado anual |
| 10. Homologação sintética remota | 11 migrations aplicadas e correção local da chamada validada | Três logins sintéticos com novas senhas verificados, nota draft e privacidade provadas |
| 11. Prova remota e publicação | Fluxo backend completo provado; deploy real bloqueado por Vercel 403 | Backup lógico/restauração isolada, migration 12, chamada, nota, fechamento/publicação e leitura familiar via Auth/REST real; demo no ar |
| 12. Cloudflare Pages | Build real preparado e verificado; bloqueio de login superado por Murilo em 02/01 | Script exige URL/chave publicável MPP; fallback SPA nativo, roteiro de deploy e validações locais |
| 13. Publicação e integração | Homologação Pages no ar; main integrada e testes/build locais aprovados | URL real, login real carregando, demo Vercel preservada, documentação e gates de uso real |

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


## Etapa 4 — 31/12/2026 — ponte para o funcionamento real

Base Git: `backend/mpp` em `92fdcbf66bb392b8561189ac0a4f6ceeb9c5a911`; ref exclusivo MPP confirmado na documentação: `rovvkmykqqbihfaimdlf`. Alterações desenvolvidas e testadas em cópia local conferida com a árvore GitHub. Nenhuma consulta/escrita ao Supabase remoto, à Escola Peralta, a Vercel ou à main, nenhum deploy/merge. A apresentação em 06/01/2027 permanece prioridade, não autoriza pular testes e backup.

### Entregas e decisões

- `supabase/migrations/20261231212113_administration.sql`: `admin_save`, `admin_end`, `admin_snapshot`, `my_teacher_classes`, `my_teacher_terms` públicas invoker, com implementações definer privadas, search_path vazio, autorização por auth.uid(), grants EXECUTE mínimos, sem escrita direta, sem SQL dinâmico. Administração somente direção ativa. Payload de campos exatos, UUID de request, locks, revisão updated_at monotônica e conflito 40001; auditoria na mesma transação. Leitura administrativa com projeção explícita.
- Cadastros de ano/bimestre, séries/turnos (FKs obrigatórias, sem predefinir lista escolar), turma, disciplina, professor, aluno e responsável; disciplina por turma, atribuições professor/turma/disciplinas e matrícula, vínculo familiar pendente de verificação. Encerramento de matrícula/atribuição e revogação familiar preservam registros. Atribuição de professor encerra como um conjunto (as linhas de disciplinas são preservadas; nova atribuição para outro escopo). Sem exclusão, reativação de revogado, correção retroativa ou fechamento/reabertura de ano/bimestre. Abertura explícita de período; sem pesos, aprovações, publicação, transferência histórica ou delegação de publicação inventados.
- `supabase/tests/03_administration.sql`: fixtures sintéticas transacionais, cria/edita, matrícula e sobreposição, disciplina fora da turma, campos forjados, versão e replay, provisão, acesso por papel (direção/professor/responsável/anon), turma e bimestre do professor, revogação com mesmas claims, preservação de vínculo e auditoria. Não utiliza JWT assinado. Runner existente percorre os três arquivos automaticamente.
- `package.json`, `package-lock.json`: SDK @supabase/supabase-js 2.121.0 fixado (somente nove entradas de dependências adicionadas, sem mudança de versão das existentes). `src/types/database.generated.ts`: assinaturas provisórias das cinco RPCs; typegen oficial ainda pendente.
- `.gitignore`, `.env.example`, `src/vite-env.d.ts`, `vite.config.ts`, `src/app/App.tsx`, `src/pages/SchoolPortal.tsx`: modo compilado demo por padrão e offline forçado demo. Plugin de build impede a inclusão dos módulos SDK/real no demo e dos módulos/fixtures demo no real; não há toggle por URL ou fallback. Frontend institucional, fixtures, portais demo e bundles Live Server versionados intocados; o build offline foi feito em diretório temporário. Regenerar pacote Live Server e conferir regressões antes de futura integração em main.
- `src/lib/supabase/client.ts`: URL permitida somente MPP exclusiva ou loopback local; chave publishable (anon JWT legado somente local), respectivos valores de ambiente vazios no exemplo. Vite rejeita chave administrativa ou URL incorreta no build real; runtime real sem configuração bloqueia acesso. Sessão/tokens em memória (reload exige login), sem dados acadêmicos em localStorage, sem service_role no frontend.
- `src/features/academic/repository.ts`, `src/features/auth/session.ts`: contratos tipados, validação de autorização pelo banco, login/logout Supabase, estados de erro/negação, recuperação da leitura após conflito. O SDK não é importado em runtime demo.
- `src/features/real/RealPortal.tsx`, `Admin.tsx`, `Teacher.tsx`, `real.css`: login real com componentes e identidade visual existentes; perfil autorizado, logout, telas mínimas de gestão e vínculo de uma conta Auth já existente, professor seleciona turma e bimestre obrigatoriamente (mesmo uma opção); leituras específicas de professor mesmo em conta com mais de um papel. Sem integração de notas/chamada/planejamento, sem liberar portal familiar de dados nem módulos adiados. O login da família pode reconhecer vínculo; consulta acadêmica real segue etapa 6. Criação Auth de conta/convite/recuperação via servidor ainda não implementada; não confundir pré-cadastro escolar ou vínculo com criação de senha/conta Auth.
- `tests/mpp-real.test.ts`: testes Vitest com mocks do cliente/auth, sem rede, incluindo configuração, papel, login, erro, logout, leitura, gravação, conflito e vínculo.

### Como rodar (somente local nesta etapa)

`npm ci`; `npm run dev` abre demo sem configuração Supabase. Para real, após preparar a stack local e uma conta sintética de teste (ver supabase/README.md), copiar .env.example para .env.local ignorado pelo Git, colocar `VITE_MPP_MODE=real`, `VITE_SUPABASE_URL=http://127.0.0.1:54321`, `VITE_SUPABASE_PUBLISHABLE_KEY` somente com chave publicável/anon **local**. Nunca usar service_role no navegador. Sem stack, o modo real não retorna demonstração automaticamente. O modo real de produção exige origem separada e aprovação futura. Não copiar valores reais para logs ou Git.

### Comandos e resultados reais

| Verificação | Resultado |
|---|---|
| Leitura AGENTS.md, status, arquitetura §§4,5,7 e documentação Supabase; ref MPP conferido no documento | OK, sem contato com Supabase remoto |
| CLI 3.8.0: `supabase migration new administration`; `npm install --ignore-scripts` | OK |
| `node verify-local-pg.mjs "$PWD"` em PGlite 0.3.14/PG17.5 e 0.6.4/PG19 | OK: sete migrations, seed, 01/02/03, 30/30 tabelas com RLS, todos FKs indexados, nenhuma definer em public nem EXECUTE de definer por anon. Claims simuladas, não Auth real |
| `npm run typecheck`; `npm run lint`; `npm test` | OK, 29 testes em 3 arquivos (11 novos) |
| `npm run build` (sem flag); `VITE_MPP_MODE=real npm run build -- --outDir /tmp/mpp-real-build4-final`; `VITE_MPP_MODE=real npm exec vite -- build --mode offline --outDir /tmp/mpp-offline-build4-final` | OK; plugin verificou módulos dos chunks (demo/offline sem integração Supabase; real sem módulos/fixtures da demonstração). Aviso preexistente Vite. Busca de marcadores SDK/host nos JS demo/offline não encontrou nenhuma ocorrência; JS real contém SDK. Não foi ativado login real |
| Build real com VITE_SUPABASE_PUBLISHABLE_KEY=invalid-test-value e loopback local | Rejeitado antes da geração do bundle (exit 1), como esperado. |
| supabase db push --help | OK; confirmou opções --remote=ref, --dry-run e --skip-vault; nenhum push executado |
| Chromium/Playwright | Wrapper /usr/bin/chromium sem binário; tentativa npm exec playwright -- install chromium bloqueada por download indisponível; fluxo visual E2E e breakpoints NÃO validados |
| Docker/Podman e stack oficial | Continuam indisponíveis; não executar reset/test db/advisors/typegen/smoke oficial nem substituir por remoto; nenhum teste de Auth/REST oficial nesta etapa |

Permanecem pendentes: exercício da stack oficial, advisors e typegen; login com JWT assinado, provisionamento de Auth/convite via servidor, primeira direção (identidade aprovada), MFA/AAL para operações privilegiadas antes de dados reais, SMTP/recuperação, anti-abuso, revogação de refresh sessions, testes de concorrência entre conexões, verificação E2E visual/responsiva, backup/restauração e persistência após reinício. Em especial, a validação SQL em memória não prova durabilidade nem disponibilidade do banco hospedado. Gestão de notas, fechamento/publicação, ficha e planejamento reais, calendário e portal familiar ainda precisam ser integrados. Nenhuma política escolar não definida foi presumida.

### Roteiro obrigatório e próxima instrução

1. Na branch backend/mpp, máquina com Docker/Podman, conferir ref/documentos e CLI 3.8.0. `supabase start` somente na stack local mpp-backend-local; confirmar que portas/alvo são locais. Antes de qualquer reset, confirmar instância descartável e backup de eventual informação útil; não resetar se não for descartável.
2. Conforme supabase/README.md, CLI local: `supabase db reset --no-seed` e, só na mesma instância descartável, `supabase db reset --sql-paths seed.sql`. `supabase test db` (01/02/03), `supabase db advisors --type all --level warn`; corrigir falhas e revisar grants/owner/exposição.
3. `supabase gen types --lang typescript --schema public,private > /tmp/mpp-db-types.ts`; comparar e substituir tipos somente após sucesso. Reexecutar typecheck/lint/tests/build e verificar ambos os bundles.
4. Seguir script `scripts/mpp-auth-local.mjs` do README (chaves locais apenas, confirmação descartável), smoke Auth/REST com JWT real e contas sintéticas. Exercitar todas as RPCs administrativas pelo Data API, revogação, RLS/escopo; abrir build real local e testar login, erro/negação, logout, cadastros, matrícula/vínculos e seleção turma/bimestre em desktop/mobile. Verificar transações concorrentes, reinício/persistência e restauração em instância isolada. Não liberar dados reais se houver falhas.
5. Concluir etapa 5/6 conforme arquitetura e decisão da escola; primeira direção, MFA/AAL, convites/reconciliação servidor, SMTP/recuperação, anti-abuso, revogação, política de privacidade e backup/restore. Solicitar autorização específica de Murilo para qualquer operação no **projeto MPP remoto** e para cada publicação. Não usar Peralta, não usar seed/reset remoto.
6. **Somente após autorização do remoto:** confirmar ref `rovvkmykqqbihfaimdlf` no Dashboard/CLI; inventariar estado e migrations existentes via leitura; se houver divergência exigir decisão. Fazer backup protegido do banco e Auth, validar restauração em ambiente isolado, registrar plano de rollback não destrutivo. Revisar `supabase db push --help`, rodar `supabase db push --remote=rovvkmykqqbihfaimdlf --dry-run --skip-vault` e conferir apenas as migrations previstas, sem seeds. Apresentar plano e resultados para autorização expressa de aplicação; não executar push antes. Depois da autorização, aplicar somente migrations aprovadas, conferir tabelas/RLS/grants/advisors, smoke sem dados reais e habilitar MFA/contas autorizadas. Sem reset, seed, merge ou deploy prematuro.
7. Separar origem demo da real, configurar somente variáveis publicáveis de ambiente real autorizado, testar preview com stack de teste (nunca produção), e solicitar autorização explícita de merge/deploy. Manter site publicado demonstrativo até então.


## Etapa 5 — 31/12/2026 — registros acadêmicos

Base `backend/mpp` = `1a904c4c955a78c4e3905d6108c2aebc6443d979`. MPP exclusivo ref `rovvkmykqqbihfaimdlf` conferido no documento. Lidos AGENTS.md, status e arquitetura §§3.3, 3.4, 5, 7; consultados changelog e guias Supabase de funções e segurança da API. Docker/Podman continuam ausentes, sem tentativa de reset/stack oficial. Nenhuma operação no Supabase remoto/Peralta/main, nenhum merge/deploy solicitado, nenhum dado real.

### Arquivos e contratos

- `supabase/migrations/20261231214117_academic_records.sql`: gerada pela CLI 3.8.0. Reutiliza as RPCs `save_grade_batch` e `save_attendance_draft` da etapa 3. Acrescenta projeções professor-only `teacher_records(c,t)` e `teacher_attendance(c,t,d)`, autorização por auth.uid()/vínculo vigente/escopo temporal, funções públicas invoker e helpers definer em private, search_path vazio, grants EXECUTE pontuais; sem escrita direta de tabela. Projeção de notas/roster/bimestre, frequência, observações só com capacidade notes, calendário, planos e tarefas em objetos separados; resultado final apenas existente publicado e do escopo autorizado. A justificativa textual aparece somente na chamada para professor com capacidade attendance na data; nunca na ficha ou família. A ficha lê cadastro mínimo, matrícula, notas, chamadas, observações permitidas, sem contatos ou justificativas privadas. A frequência acumulada considera somente sessões finalizadas, justificativa não é presença e ausência de chamadas = sem percentual.
- A migration acrescenta version ao plano e prior_values privado à auditoria. Triggers append-only preservam scores e status anteriores quando RPCs corrigem registros, sem copiar texto sensível da justificativa. `save_teacher_plan(c,t,target,expected,payload,request)` permite criar/editar/concluir apenas plano interno próprio, escopo de turma/disciplina/data/termo e ano aberto; version, lock/actor, request contra repetição, auditoria transacional. Não altera tarefa/publicação; disciplina original não muda. Não há DELETE, fechamento, publicação, média oficial, regra de recuperação nem mutação de observação privada nesta etapa.
- `src/types/database.generated.ts`: tipos provisórios das novas colunas/RPCs, sem substituir typegen oficial. `src/features/academic/records.ts` e `repository.ts`: contratos tipados, RPCs, validação de null versus zero, preenchimento só de pendentes, chamadas finalizadas para percentuais e tratamento de conflito.
- `src/features/real/Teacher.tsx`, `RecordsPanel.tsx`, `real.css`: após seleção obrigatória turma/bimestre (inclusive rota direta), seis entradas reais — notas, frequência, ficha, resultado, planejamento e calendário. Nota numérica bloqueada para infantil; lote de mudanças salvas como rascunho; chamada por data e matrícula vigente com undo local, preservação de falta/justificativa, sem chamada = pendentes/ausência de dado; conflito conserva formulário e exige reconciliação consciente. Sem fixture, localStorage, módulos adiados ou fallback. Planejamento editável pelo autor com conclusão interna, tarefa e calendário só leitura. Demo não alterado, CSS real isolado; bundles portáteis versionados intocados.
- `supabase/tests/04_academic_records.sql`: fixtures exclusivamente sintéticas em transação que reverte, lote de nota inválido e rollback, null/zero, infantil, conflito/replay nota/chamada/plano, outro professor negado, chamada ausente distinta de falta, histórico de versões, plano separado de tarefa. Transferência simples simulada por encerramento da matrícula antiga + nova matrícula pelo admin dentro da transação, com chamada histórica intacta. Não implementa RPC/UI de transferência atômica entre turmas ainda; transferência retroativa/intrabimestre com notas e procedimento de correção seguem bloqueados até decisão escolar (não consolidar origens). O runner percorre todos os quatro arquivos.
- `tests/mpp-records.test.ts`: nove testes mockados adicionais (38 testes no total), sem rede; lote e request/versão, leitura escopada, ausência/negação, justificativa, undo por snapshot, null/zero, plano e cálculo apenas de frequência finalizada.
- `docs/BACKEND_STATUS.md`: diário, resultados e pendências atualizados. Dez arquivos na entrega incluindo este diário.

### Resultados reais

| Comando | Resultado |
|---|---|
| CLI local `npm exec --yes --package=supabase@3.8.0 -- supabase migration new academic_records` | OK, criou a oitava migration |
| `node verify-local-pg.mjs "$PWD"` PGlite 0.3.14/PG17.5 e 0.6.4/PG19 | OK nos dois: 8 migrations, seed, assertions 01–04, 30/30 tabelas RLS, todos FKs indexados, nenhuma definer pública/EXECUTE anon em definer. Claims simuladas, não JWT Auth. Falha inicial da fixture (atribuição default false) corrigida para ativa e suite reexecutada |
| `npm run typecheck`, `npm run lint`, `npm test` | OK; 38 testes em quatro arquivos (nove novos) |
| `npm run build -- --outDir /tmp/mpp5-demo-final` sem flag; `VITE_MPP_MODE=real npm run build -- --outDir /tmp/mpp5-real-final`; `VITE_MPP_MODE=real npm exec vite -- build --mode offline --outDir /tmp/mpp5-offline-final` | OK, plugin de isolamento conferiu módulos chunks; real sem fixtures demo, demo/offline sem SDK. Avisos preexistentes Vite e outDir temporário |
| Docker/Podman, CLI test db/advisors/typegen, smoke Auth/REST | NÃO executados: stack oficial indisponível; não usar remoto como substituto |
| Concorrência entre conexões, E2E e breakpoints | NÃO executados; PGlite é memória e Chromium instalado continua apenas wrapper sem binário. Não garante durabilidade após reinício |

### Limites e próxima instrução

1. A etapa conserva o bloqueio de publicação/fechamento/finalização até regra acadêmica aprovada. Inexistência de calendário letivo publicado bloqueia lançamento da chamada (requer datas oficiais da escola; nenhuma publicação ou data inventada). Corrigir presença/falta já salva produz nova revisão auditada; alteração/remoção de justificativa existente segue bloqueada até procedimento sensível aprovado. Nenhum resultado anual é calculado. Planejamento interno não vira tarefa publicada; agenda/tarefas são consulta nesta etapa. Ficha individual não cria/edita observações internas.
2. Rodar roteiro local oficial enumerado na etapa 4 em máquina Docker: stack exclusiva descartável, backup e confirmação antes de reset, seed exclusivamente sintético, `supabase test db` incluindo 04, advisors, typegen oficial, smoke Auth/REST e testes RPC de todos os escopos, concorrência e backup/restore. Testar desktop/mobile, inclusive rota direta, preencher pendentes/undo/conflito e tela infantil.
3. Etapa 6: portal familiar lê somente publicações liberadas da mesma origem do diário; selecionar aluno vinculado, sem acesso a rascunhos, plano interno, notas/justificativas privadas. Dependências anteriores (MFA/AAL, primeira direção, convites/recuperação/SMTP, revogação de sessões, anti-abuso, definição institucional de calendário, regras e privacidade) permanecem. Não usar dados reais antes de testes oficiais e backup restaurável. Remoto somente roteiro da etapa 4, ref conferido, backup e autorização expressa de Murilo; sem main/merge/deploy. Apresentação 06/01/2027 não elimina estes critérios.


## Etapa 6 — 31/12/2026 — portal familiar real

Base Git conferida: `backend/mpp` = `208183f5bad06984e1c12efffcb8356775edbd2e`; main = `8b52410090bed5b9868bf37b1a99279da69df131`. Lidos AGENTS.md, diário e arquitetura §§3.3, 3.4, 4.2 e 5; ref exclusivo MPP `rovvkmykqqbihfaimdlf` confirmado na documentação. Nenhuma operação no Supabase remoto, Escola Peralta ou Vercel, nenhum merge/deploy. Demo padrão e fontes demo intactos. Cópia local conferida com árvore GitHub; retomada da etapa após interrupção, sem mudança de escopo.

### Arquivos e decisões

- `supabase/migrations/20261231215208_family_reads.sql`: gerada pela CLI 3.8.0. Duas RPCs públicas invoker, `get_family_students(wanted)` e `get_family_summary(s,wanted,wanted_term)`, com helpers privados definer, search_path vazio, EXECUTE somente autenticado e autorização por auth.uid() e papel/vínculo vigente e verificado. Papel explícito estreita consulta de contas multipapel, nunca substitui identidade. Projeções mínimas por matrícula do aluno escolhido, sem escrita direta, sem nova tabela nem nova regra de publicação. Bimestre opcional validado no servidor; ano civil atual conforme family_enrollment existente (anos anteriores mantidos bloqueados até política autorizada). Aluno vinculado sem matrícula do ano recebe dados acadêmicos vazios.
- Notas numéricas apenas publicadas, null = “—” e zero preservado; histórico de transferências não consolidado. Frequência exclusivamente finalizada, justificadas não são presença, ausência de chamadas não é falta nem porcentagem zero. Resultado anual apenas se publicado, independente do bimestre; sem média, aprovação ou arredondamento escolar inventados. Tarefa publicada e status somente do próprio aluno (null = sem status); calendário publicado no intervalo da matrícula e comunicados no escopo vigente. Nenhuma projeção de plano interno, observação, texto de justificativa, contatos, colegas ou auditoria.
- `src/types/database.generated.ts`: assinaturas provisórias das duas RPCs; typegen oficial pendente.
- `src/features/academic/family-records.ts` e `src/features/academic/repository.ts`: contratos tipados, validação da identidade/matrícula/período da resposta e helpers de seleção, frequência e exibição. Nenhum fallback ou cache persistido.
- `src/features/real/FamilyReal.tsx`, `src/features/real/RealPortal.tsx` e `src/features/real/real.css`: substituição do placeholder guardian/student por área read-only com as quatro ações aprovadas (Notas/Faltas/Tarefas/Avisos, calendário integrado). Lista somente alunos autorizados, seleção explícita se mais de um, sem vínculo = acesso negado; único aluno pode abrir diretamente. Nova consulta na troca de filho, bimestre, seção e atualização; resultados de requisições anteriores descartados, estado do filho desmontado na troca/logout. Carregamento, vazio, erro e negação tratados. Reuso de estilos existentes com CSS real dedicado, sem alteração da demo.
- `supabase/tests/05_family_reads.sql`: fixtures sintéticas em transação revertida. Responsável com múltiplos filhos isolados, colega não vinculado, aluno só próprio, vínculo pendente/revogado com as mesmas claims, anon negado, matrícula/termo fora do escopo, histórico de ano anterior bloqueado, publicação versus rascunho, chamada finalizada versus draft, zero/null, status de tarefa só próprio, confidencialidade de observação/justificativa/plano e ausência de escrita familiar.
- `tests/mpp-family.test.ts`: 12 testes novos de seleção, representação de null/zero, cálculo de frequência somente pelos registros, troca de aluno, RPCs escopadas, resposta inválida, revogação e ausência de fallback. Mocks sem rede.
- `docs/BACKEND_STATUS.md`: atualização do diário. Dez arquivos no commit; sem alteração de arquivos auxiliares locais ou de pendências acadêmicas.

### Comandos e resultados reais

| Verificação | Resultado |
|---|---|
| CLI 3.8.0 `supabase migration new family_reads` | OK, nona migration |
| Runner local `node verify-local-pg.mjs /caminho/mpp-review` com PGlite 0.3.14 (PostgreSQL 17.5) e 0.6.4 (PostgreSQL 19) | OK nos dois, inclusive reexecução na retomada: nove migrations, seed sintético, assertions 01–05, 30/30 tabelas RLS, todos FKs indexados, nenhuma definer pública ou EXECUTE anon em definer. Claims simuladas, não JWT real |
| `npm run typecheck`, `npm run lint`, `npm test` | OK na retomada, 50 testes em cinco arquivos |
| `npm run build -- --outDir /tmp/mpp6-demo`; `VITE_MPP_MODE=real npm run build -- --outDir /tmp/mpp6-real`; `VITE_MPP_MODE=real npm exec vite -- build --mode offline --outDir /tmp/mpp6-offline` | OK nos três; plugin de isolamento verificou chunks demo/offline sem SDK e real sem fixtures; busca por marcadores SDK/host no JS demo/offline sem ocorrências, JS real com SDK; avisos preexistentes do Vite/outDir temporário |
| Docker/Podman e Chromium | Indisponíveis; nenhum reset, test db oficial, advisors, typegen oficial, smoke Auth/REST real ou E2E visual executado. Não substituir pelo remoto |

### Próxima instrução — etapa 7

1. Em máquina com Docker/Podman, seguir roteiro local da etapa 4 e supabase/README.md, confirmar stack exclusiva e descartável, backup de informação útil antes de reset, seed exclusivamente sintético, test db incluindo 05, advisors e typegen oficial.
2. Smoke Auth/REST com JWT assinado e contas exclusivamente sintéticas locais: todos os papéis, aluno(s), troca de filho, vínculo pendente/revogado com token ainda válido, projeções publicadas/privadas, sem escrita familiar; E2E desktop/mobile, logout e isolamento demo/real. Testar concorrência real, persistência após reinício e backup/restauração em ambiente isolado. PostgreSQL em memória não prova durabilidade.
3. Continuam bloqueados publicação/fechamento e decisões acadêmicas sem aprovação da direção, além de primeiro administrador aprovado, MFA/AAL, convite/recuperação seguro via servidor, SMTP, anti-abuso, revogação de refresh sessions, privacidade e backup restaurável. Não liberar dados reais antes de verificação oficial. Apresentação de 06/01/2027 mantém demo como padrão e não autoriza pular segurança.
4. Remoto somente com roteiro da etapa 4, ref MPP conferido, backup protegido com restauração validada, dry-run revisado e autorização expressa de Murilo. Não seed/reset remoto; não tocar Peralta, main, merge ou deploy sem autorização.


## Etapa 7 — 31/12/2026 — validação, segurança e preparação (sem publicação)

Base conferida: `backend/mpp` = `7a2e0ee8225f925194c94562c589b56cebb24237`; main = `8b52410090bed5b9868bf37b1a99279da69df131`. Ref exclusivo da MPP `rovvkmykqqbihfaimdlf` conferido somente na documentação; nenhum acesso ao Supabase remoto (nem leitura), Escola Peralta ou Vercel; nenhum merge/deploy. Árvore GitHub conferida por SHA contra fontes locais (pasta de revisão não é clone); assets públicos conferidos seguindo symlink, arquivos de apresentação/offline ausentes deixados intactos no Git. AGENTS.md, arquitetura, status e supabase/README.md revisados; changelog/CLI/segurança Data API/backup oficiais consultados. A apresentação de 06/01/2027 continua demo como padrão.

### Pronto/provado nesta etapa

| Verificação | Resultado real |
|---|---|
| `npm run typecheck`; `npm run lint`; `npm test` | OK antes e depois de atualização pontual de dependências; 50 testes em 5 arquivos |
| `npm run build -- --outDir /tmp/mpp7-demo-fixed`; `VITE_MPP_MODE=real npm run build -- --outDir /tmp/mpp7-real-fixed`; `VITE_MPP_MODE=real npm exec vite -- build --mode offline --outDir /tmp/mpp7-offline-fixed` | OK nos três, Vite 8.3.7, plugin de fronteira; grep de marcadores SDK/host não encontrou ocorrências em demo/offline; real contém SDK e sem fixtures demo. Aviso conhecido de import sem extensão/configLoader futuro e outDir temporário |
| `VITE_MPP_MODE=real npm run build:live` em cópia isolada temporária | OK, HTML pré-renderizado nos dois arquivos e nenhum marcador SDK no bundle portátil. Não regenerou arquivos portáteis versionados nesta branch. Não é teste de navegador |
| Builds real com URL sintética não autorizada e chave sintética inválida | Ambos rejeitados antes do bundle, como esperado. Nenhuma request remota |
| `node verify-local-pg.mjs /caminho/mpp-review` com PGlite 0.3.14 / PG17.5 e 0.6.4 / PG19 | OK nas duas engines: nove migrations, seed sintético, seis suítes 01–06, 30/30 tabelas com RLS, todo FK com índice prefixo, definer somente private com search_path vazio, nenhum EXECUTE anon de funções escolares, sem grants diretos anon, sem escrita direta/USAGE private autenticado, colunas sensíveis restritas. Nova suíte 06 executada depois de corrigir alias ambíguo de sua primeira versão |
| `npm audit --json`, `npm audit --omit=dev --json`, atualização pontual, `npm ci --ignore-scripts --no-audit --no-fund`, `npm audit --json` | Inicial: 1 crítico, 1 alto, 3 moderados; runtime inicial 0. Após correções: 0 vulnerabilidades reportadas pelo registry. Não equivale a ausência garantida de vulnerabilidade |
| CLI via npm exec 3.8.0 --version e --help de start/status/stop/db reset/test db/db advisors/gen types/db query/db push/db dump/migration list; `node --check scripts/mpp-auth-local.mjs` | OK. Confirmado status local sem --stack; flags do roteiro verificadas. Nenhum comando remoto executado |
| Inspeção estática de RLS, grants, definer, projeções, RPCs, modo compilado, Auth, armazenamento e segredos | Sem credenciais reais detectadas por busca heurística nas fontes locais verificadas; 35 arquivos textuais restantes de apresentação/offline/documentação consultados no GitHub, sem padrões de chave privada, secret key, JWT ou URI com senha detectados. .env.example vazio para real, fixtures identificadas como sintéticas; sem dados acadêmicos reais introduzidos. Não é varredura de história Git, esteganografia, imagens nem auditoria de origem/consentimento das fotos públicas. Não se afirma que todo histórico do repo é livre de segredos |
| Docker/Podman e navegador | Docker/Podman não encontrados; Chromium wrapper sem binário; tentativa Playwright install chromium falhou por download. Não executados stack oficial, test db/advisors/typegen, smoke Auth/REST, E2E visual ou test:live. Nenhum remoto usado como substituto |

### Correções pontuais e arquivos

- `package.json` / `package-lock.json`: Vite 8.3.5 → 8.3.7 (patch de segurança compatível), dependências de build requeridas pelo patch; npm audit fix --package-lock-only sem --force corrigiu js-yaml 4.3.2 → 4.3.3, semver 6.3.1 → 6.3.2, minimatch 11.0.13 → 11.0.33 e auxiliares brace-expansion/@isaacs/nonrecursive-glob-match. Sem alteração de código/estilo demo ou SDK. Lock verificado por npm ci e todos os checks. ESLint 9 tem aviso de suporte encerrado; futuro upgrade separado.
- `supabase/tests/06_security_catalog.sql`: suíte de regressão de catálogo, em transação revertida, verifica RLS, zero grants de anon até colunas/EXECUTE, ausência de escrita direta e acesso private, policies SELECT por authenticated, restrição de colunas e definer com search_path vazio. Nenhuma migration nova.
- `scripts/mpp-auth-local.mjs`: corrigida invocação status (CLI 3.8.0 não admite --stack nesse subcomando local; configuração mpp-backend-local já verificada). Acrescenta conta aluno, resumos/lista familiar, acesso alheio/sem papel negado e revogação com mesmo token; somente sintaxe validada, execução oficial ainda pendente.
- `.gitignore`: exclusão adicional de dumps e material de assinatura Auth; backup sempre em volume protegido fora do repositório, não confiar apenas em ignore.
- `supabase/README.md`: comando status ajustado, suítes 01–06 e link para roteiro.
- `docs/BACKEND_VALIDACAO.md`: roteiro A Docker local (comandos/resultados), B remoto (apenas documento, backup+restore/dry-run/aplicação/pós/contingência com autorização), C checklist/Plano B em 06/01.
- `docs/BACKEND_STATUS.md`: diário e gates. Oito arquivos no commit; nenhum arquivo acadêmico ou fonte de aplicação alterado; sem migration remota ou operação de produção.

### Achados de segurança e integridade (severidade operacional)

| Severidade | Achado e ação |
|---|---|
| Crítica — corrigida localmente | Vite 8.3.5: advisory GHSA-p4f5-76q4-ffq7, execução remota de código no servidor dev exposto. Patch 8.3.7 + nova instalação/audit/checks, zero alertas reportados. Para apresentação, bind loopback e não expor dev server a redes externas |
| Alta — corrigida localmente | js-yaml consumo de recurso (GHSA-2xrw-5p2q-h55j); patch compatível. Também três alertas moderados em glob/minimatch/semver corrigidos sem --force |
| Alta — gate aberto | Auth oficial, Data API real (inclusive grants/owners padrão gerenciado), revogação de refresh sessions, MFA/AAL, first admin, convite e recuperação/anti-abuso não validados/implementados completamente; não abrir contas reais antes |
| Alta — gate aberto | Backups e restore, persistência após reinício e concorrência entre conexões não provados; PGlite em memória não prova durabilidade. Necessário testar em instância isolada e aprovar política de cópias/RPO/RTO |
| Alta — integridade a revisar | RPC admin_save permite editar grade_level/evaluation_mode ou grade_level_id da turma em ano aberto/draft; restrição de nota numérica atua em gravação de notas, mas alteração retroativa de catálogo/turma pode mudar interpretação de registros previamente existentes. Preservação de histórico exige procedimento escolar, bloqueio/versionamento revisado e testes antes de dados reais. Sem correção nesta etapa por envolver decisões de correção de cadastro e migrations, não apagar dados nem mudar regra |
| Média — revisar antes de publicar | RPC teacher_records restringe resultado anual a publicado, mas RLS read_annual de REST direto permite professor escopado consultar rascunho quando todos os registros da disciplina estão em seu escopo. Família permanece restrita a publicado. Alinhar política de revisão/visibilidade da direção e testar antes de uso real. Planejamento com componente nulo é permitido pelo schema e teacher_scope; escola precisa definir escopo de plano sem disciplina no fundamental antes da adoção |
| Média — hardening de publicação | index.html tem noindex, real não armazena dados acadêmicos em localStorage e não usa HTML prerenderizado privado; cabeçalhos de origem real (CSP/cache privado/HTTPS), logs e monitoramento, limites de requests e políticas da plataforma precisam de verificação oficial. Separar origens real/demo, não configurar cache de resposta privada. Prévia visual e testes E2E não executados; browser class-term-flow ainda tem asserções antigas dos módulos removidos. Não reintroduzir módulos para passar testes |
| Média — privacidade/repo | Imagens institucionais existentes e eventual histórico anterior exigem revisão de autorização, identificação/consentimento quando aplicável, retenção e gestão de incidentes; scanner de padrão não é certificação. Credencial institucional reutilizada deve ser trocada e protegida por MFA antes de uso real. Não publicar dados pessoais nem armazenar credenciais no Git |

### Pendente de validação oficial

Executar A de [BACKEND_VALIDACAO.md](BACKEND_VALIDACAO.md) com Docker/Podman, backup/confirmar stack descartável, reset local, seed sintético, test db 01–06, advisors, typegen oficial, smoke de Auth/REST com JWT assinado, E2E desktop/mobile, concorrência, reinício e restauração verificada. Tratar achados de integridade e segurança antes da produção. A aprovação SQL alternativa e audit de dependências não demonstram login real, persistência ou disponibilidade de produção.

### Bloqueado aguardando decisão/autorização

Direção: calendário real, critérios avaliação/recuperação/aprovação/frequência e fechamento, transferência/correções, publicação, primeiro administrador verificado, MFA, convite/recuperação/revogação, região, privacidade/retencão e backups. Murilo: autorizar separadamente acesso remoto, roteiro/backup/restore, dry-run e aplicação expressa (somente ref MPP) e cada eventual preview/merge/deploy. Não existe autorização de publicação nesta etapa. A apresentação usa demo e plano offline ensaiado, nunca real por fallback; roteiro C deve ser seguido. Próximo passo: validar em ambiente com Docker e navegador, obter decisões escolares e autorizações específicas, sem declarar backend pronto para produção.

## Etapa 8 — correções conservadoras e reunião (31/12/2026)

Base conferida: backend/mpp d672c21ed75f9ffd2e6aa99aead313fd76d1e0c9. Main permanece na base aprovada; ref da MPP lido na arquitetura: rovvkmykqqbihfaimdlf. Nenhuma ação no Supabase hospedado (inclusive leitura), Escola Peralta, Vercel ou deploy. Nenhum dado real, segredo, alteração destrutiva ou regra acadêmica presumida. Demo, CSS e bundles versionados preservados.

### Corrigido/provado no fluxo alternativo

- Reavaliado o achado alto: os triggers da migration 04 já bloqueavam mudar evaluation_mode/education_stage de uma série referenciada por qualquer turma, e mudar o ano/série de turma com matrícula, docente, disciplina ou plano. Não eram permissões irrestritas do admin_save. A migration 10 mantém o bloqueio de série referenciada (inclusive turma vazia), amplia os registros protegidos da turma para sessões de chamada, tarefas, calendário e comunicados, mantém a possibilidade de corrigir turma sem dependências/série não referenciada e alterar nomes. Locks de linha explícitos, helper privado volátil e invoker, search_path vazio e sem novos grants ao cliente; não modifica registros existentes. Precisão concorrente multidispositivo ainda requer teste com conexões reais. Nenhum processo excepcional de reclassificação foi inventado.
- Visibilidade anual: a leitura por RLS direta agora também exige publicação para professor escopado, em conformidade com teacher_records; direção mantém revisão de rascunhos, família não muda. Testes de professor autorizado, professor de outra turma, direção e família. Uma futura revisão docente de rascunhos deverá ser aprovada.
- Planejamento nulo: o achado da etapa 7 estava incompleto; a migration 04 já impõe disciplina para planos/tarefas no Fundamental em check_planning_dates (inclusive via save_teacher_plan) e a UI exige disciplina. Testado plano nulo rejeitado no Fundamental e aceito no Infantil. Sem alteração de autorização ou de modelo de planejamento.
- Revisão dos fluxos Admin, AccountLink, Teacher, RecordsPanel, FamilyReal e repositório: corrigidos controles que aceitavam edição enquanto uma gravação assíncrona estava pendente, podendo descartar novas alterações ao concluir; campos de administração/vínculos/planejamento agora bloqueados durante seu salvamento. Família sem mudança de comportamento; nenhuma nova escrita ou publicação. Teste visual da interação pendente; não se presume cobertura dos cliques pelo Vitest.
- SQL 07 usa apenas fixtures sintéticas, transação rollback: bloqueio retroativo via admin_save, preservação de matrícula e revisão, reutilização de request de mutação rejeitada, mudança legítima sem dependências, renomeação e proteção em turma com calendário e currículo.

Arquivos:
- supabase/migrations/20270101014811_protect_academic_history.sql (gerada via CLI local, substituição de funções existentes e helper privado)
- supabase/tests/04_academic_records.sql, 05_family_reads.sql, 07_academic_history.sql
- src/features/real/Admin.tsx, src/features/real/RecordsPanel.tsx
- supabase/README.md, docs/BACKEND_VALIDACAO.md, docs/DECISOES_DIRECAO_0601.md, docs/BACKEND_STATUS.md

### Comandos e resultados reais

| Comando / verificação | Resultado |
|---|---|
| supabase migration new protect_academic_history (binário CLI local) | Criou a migration 10; nenhum link ou comando de banco remoto |
| node /tmp/mpp7-pg17/verify-local-pg.mjs e node /tmp/mpp7-pg19/verify-local-pg.mjs com path da cópia verificada | PostgreSQL 17.5 e 19.0/PGlite: 10 migrations, seed sintético, 7 suítes 01–07 aprovadas em ambos, 30/30 RLS, FKs indexadas, catálogo sem EXECUTE anon e sem definer público. Claims simuladas, não autenticação real |
| npm run typecheck; npm run lint; npm test | OK, 50 testes em 5 arquivos, Node 24.24.0 |
| npm run build -- --outDir /tmp/mpp8-demo; VITE_MPP_MODE=real npm run build -- --outDir /tmp/mpp8-real; VITE_MPP_MODE=real npm exec vite -- build --mode offline --outDir /tmp/mpp8-offline | OK nos três; plugin de fronteira passou, marcador SDK presente no real e ausente demo/offline |
| VITE_MPP_MODE=real npm run build:offline em cópia temporária separada | OK, HTML pré-renderizado nas duas entradas e SDK ausente; não regenerou pacote versionado. Teste offline no navegador pendente |
| chromium --version; command -v docker podman | Chromium wrapper sem binário /usr/lib/chromium/chromium; Docker/Podman ausentes. E2E visual não executado; nenhum reset oficial ou teste Auth/REST real |

### Decisão da direção

Material de 06/01 em [DECISOES_DIRECAO_0601.md](DECISOES_DIRECAO_0601.md): perguntas, opções, impacto e bloqueios (avaliação, recuperação, frequência, fechamento, calendário, publicação, primeiro administrador, MFA/convites/recuperação, privacidade, backups, correção histórica, revisão anual docente e plano geral Fundamental). Inclui ordem da demo e contingência offline. Sem prometer que a segurança operacional, persistência ou restauração foram provadas.

### Bloqueado aguardando Docker/autorização do Murilo

Executar roteiro A de BACKEND_VALIDACAO.md em stack local descartável com as 10 migrations e 7 suítes; advisors, typegen oficial, Auth/REST JWT real para os papéis, verificação visual e de interação (incluindo campos desabilitados), concorrência real (reclassificação versus novas dependências, locks/conflitos), reinício, backup/restauração. PGlite não prova durabilidade. Gates da etapa 7 de MFA/anti-abuso/hardening/privacidade permanecem. Usar demo para apresentação; ensaiar pacote offline no computador da reunião. Roteiro B permanece exclusivamente documental, nenhuma permissão de executar operação remota, merge ou deploy. Próxima instrução: conseguir ambiente Docker e navegador funcional, executar A e colher decisões, obter autorização específica para roteiro B somente após validação/backup restaurável.

## Etapa 9 — regras confirmadas por Murilo (01/01/2027)

Base conferida: backend/mpp ef7a104423c78cf03a2b8bcc0b18cad2d27f1f33. Ref exclusivo MPP rovvkmykqqbihfaimdlf conferido na documentação. Nenhuma consulta ou mudança no Supabase hospedado, Escola Peralta, Vercel ou deploy. Main preservada. Sem dado real, segredo, operação destrutiva ou fixture real. Documentação oficial Supabase de RLS, funções e changelog consultada; sem alteração de serviços.

### Entrega

- Migration 11 (criada via CLI local): configuração de direção versionada e imutável após aprovação, pesos 50/50, média 6, recuperação maior nota, frequência 75%, justificada conta como presença (status continua justificado). Valores iniciais no formulário para direção salvar explicitamente por ano; nenhuma regra real inserida automaticamente. Mudança gera nova versão, nunca atualiza regra antiga. Vínculo de versão no primeiro registro de recuperação ou fechamento do bimestre; mantém pin inclusive após reabertura. Chamada fixa versão na finalização e conserva ao reabrir. Notas incompletas não viram zero; cálculo no servidor; infantil sem nota numérica. Nenhuma tabela adicional.
- Recuperação em campo separado vinculado ao lançamento; correções versionadas e auditadas (não tentativas adicionais). Quando recuperação existir, alteração das notas originais exige anulação explícita pela direção com trilha de auditoria. Professor só registra na própria turma/disciplina autorizada. Direção pode registrar/corrigir/anular pela lista dos bimestres abertos.
- Fechamento global por ano/bimestre conforme schema existente, apenas direção, fim do período, regra aprovada e chamadas existentes finalizadas. Congela notas completas e incompletas, com locks e proteção de escrita; publicação explícita separada libera somente notas completas. Reabertura exige motivo, retira notas e resultados anuais dependentes da família, preserva valores e versões anteriores em auditoria; republicação explícita. Sessão finalizada pode ser reaberta com motivo pela direção em bimestre aberto; justificativa sensível continua protegida.
- Percentual de frequência usa chamadas finalizadas e crédito pinado da justificativa; zero chamadas = sem percentual. Alertas de mínima para direção (por aluno/bimestre) e professor autorizado. Frequência e notas não duplicam fontes. Resultados anuais por disciplina exigem quatro notas congeladas/publicadas, ausência de transferência intrabimestre ambígua, frequência registrada e escolha explícita da versão de critérios anuais pela direção. Média simples, aprovação requer os dois mínimos; abaixo da média/frequência insuficiente distintos; recuperação pendente bimestral, não inventada recuperação anual. Resultado publicado não é sobrescrito por nova regra; após reabertura fica retirado, e eventual recálculo/publicação usa nova aprovação auditada.
- Nenhuma regra de arredondamento oficial, segunda chamada, teto adicional de recuperação, calendário, consolidação ambígua ou política de publicação de tarefas/avisos foi inventada. Comparação numérica sem arredondar; só apresentação percentual pode arredondar para leitura. Notas incompletas ficam ocultas na família até corrigidas/republicadas (constraint de publicação preexistente). Registros sintéticos antigos das suítes podem ser inseridos diretamente pelo proprietário para testar autorização; clientes continuam sem permissão de escrita. Sem operação remota.

### Arquivos

- supabase/migrations/20270101043348_school_rules.sql; supabase/tests/08_school_rules.sql; supabase/tests/04_academic_records.sql e 05_family_reads.sql (corrigidos fixtures de calendário quando o ano civil muda, com quatro termos e intervalos válidos).
- src/features/academic/records.ts, family-records.ts, repository.ts; src/types/database.generated.ts (tipos provisórios compatíveis; typegen oficial continua pendente).
- src/features/real/SchoolRules.tsx, Admin.tsx, RecordsPanel.tsx, FamilyReal.tsx: interface real, regras/fechamento/recuperação/frequência, sem alterar demo ou CSS.
- tests/mpp-records.test.ts, tests/mpp-family.test.ts: mocks sem rede, contrato dos novos RPCs e frequência configurável.
- docs/BACKEND_ARQUITETURA.md (adendo datado), docs/DECISOES_DIRECAO_0601.md (seis respostas e quatro confirmações, ainda revisáveis), docs/BACKEND_VALIDACAO.md, supabase/README.md, docs/BACKEND_STATUS.md.

### Validação local

| Comando | Resultado |
|---|---|
| supabase migration new school_rules (CLI local 3.8.0) | Migration 11 gerada; nenhuma conexão remota |
| npm run typecheck; npm run lint; npm test | OK, 54 testes em cinco arquivos |
| npm run build -- --outDir /tmp/mpp9-demo; VITE_MPP_MODE=real npm run build -- --outDir /tmp/mpp9-real; VITE_MPP_MODE=real npm exec vite -- build --mode offline --outDir /tmp/mpp9-offline | OK, plugin de isolamento passou; SDK presente no real, ausente no demo/offline; sem fixture demo no real |
| node verify-local-pg.mjs (PGlite 0.3.14, PostgreSQL 17.5; PGlite 0.6.4, PostgreSQL 19.0) | 11 migrations, seed sintético, 8 suítes 01–08; 30/30 RLS, FKs indexadas, nenhum definer público e EXECUTE anon. Suíte 08 usa claims e relógio sintéticos, transação revertida, incluindo originais/recuperação baixa e alta, incompleto, professor de outra turma, fechamento/publicação/reabertura/republicação, frequência justificada e abaixo do mínimo, resultado anual e nova versão sem reinterpretação |
| command -v docker podman; chromium --version | Docker/Podman ausentes; wrapper Chromium sem binário. E2E visual e stack oficial não executados |

### Pendências/próximo passo

Regras fornecidas por Murilo podem mudar e precisam de confirmação institucional/operacional. Calcular somente com calendário real aprovado, cadastro e contas verificadas. Validação A em Docker: reset local descartável, seed, test db 01–08, advisors, typegen oficial, smoke Auth/REST com JWT real, E2E desktop/mobile, concorrência entre conexões (travas de fechamento, regra e recuperação), persistência após reinício e backup/restauração. PGlite não prova login real, isolamento via PostgREST, persistência ou durabilidade. MFA/convites/recuperação de conta e privacidade/backup continuam pendentes. Sem publicação real, merge ou deploy. Demo fica padrão para 06/01; próximo passo é validar a stack local oficial e colher as decisões restantes; remoto somente com roteiro/backup e autorização específica.


## Etapa 10 — tentativa de preparação remota (01/01/2027)

**Autorização:** Murilo autorizou expressamente em 01/01/2027 a aplicação das migrations de `backend/mpp` base `6e90941970c6eb3a476fb2870a8c63a891af0a8c` no projeto exclusivo MPP, backup antes e contas sintéticas de direção, professor e responsável para exercício do fluxo. A autorização é condicionada ao roteiro B de BACKEND_VALIDACAO.md, parada em divergência/erro e ausência de dados reais; não abrange merge, deploy, seed/reset remoto, operações destrutivas, alteração na Peralta ou abertura para alunos reais. O roteiro B também exige revisão do conjunto após dry-run, antes da aplicação.

### Inventário autorizado — somente leitura

Lidos AGENTS.md, este diário e roteiro B de BACKEND_VALIDACAO.md no commit exato; ref também conferido em BACKEND_ARQUITETURA.md. Heads conferidos: backend/mpp `6e90941970c6eb3a476fb2870a8c63a891af0a8c`, main `8b52410090bed5b9868bf37b1a99279da69df131`. Todas as chamadas Supabase usaram explicitamente o ref MPP `rovvkmykqqbihfaimdlf`.

| Verificação executada | Resultado real |
|---|---|
| get_project pelo ref documentado | Identidade corresponde à MPP, ACTIVE_HEALTHY, região us-west-2, PostgreSQL 17.12.0.012 |
| list_tables (public, private) | Zero tabelas |
| list_migrations | Zero migrations registradas |
| SELECT somente de contagens | auth.users = 0; storage.buckets = 0; storage.objects = 0; public = 0 tabelas; private ainda não existe; zero views escolares |
| SELECT de catálogo pg_namespace/pg_class | Somente schemas gerenciados/padrão (auth, extensions, graphql, graphql_public, pgbouncer, public, realtime, storage, vault); nenhum schema escolar adicional. Não consultado conteúdo/segredos de Vault |
| command -v docker podman supabase psql pg_dump pg_dumpall pg_restore e busca por socket Docker | Ferramentas indisponíveis no ambiente atual, nenhum socket encontrado |

Não foram detectados dados acadêmicos/reais nos escopos consultados; não se certifica ausência de todo dado interno em schemas gerenciados. Configurações Auth signup/anonymous, Data API, grants e backups do plano ainda não foram comprovadas no remoto.

### Ponto de parada e proteção do banco

Roteiro B.1 exige A concluído e registrado, validação oficial Auth/REST/advisors/typegen/E2E/concorrência/persistência, tratamento dos gates operacionais e restauração isolada viável. O diário da etapa 9 comprova apenas validação alternativa PGlite com claims simuladas, não o gate A. Também não há ferramenta de exportação de backup no conector Supabase disponível nem pg_dump/CLI/stack isolada disponíveis neste ambiente. Portanto **interrompido após a leitura explícita da ordem 1, antes de iniciar o backup da ordem 2**. Backup não gerado nem restaurado; não afirmar falha de um comando de dump que não foi executado. Não substituir backup por inventário vazio ou simplesmente por migrations do Git.

- Migrations aplicadas: **0**; as 11 do roteiro permanecem pendentes. Dry-run não executado porque falta backup verificável/restaurável. Nenhuma escrita no banco ou Auth, nenhuma conta criada, nenhum seed/reset ou mudança de configuração.
- Pós-aplicação, advisors, RLS remoto escolar e fluxo real de login/cadastro/notas/presença/fechamento/publicação/família: não executados; não declarar aprovados. As tabelas escolares ainda não existem.
- Sem alteração de fontes/fixtures/CSS/demo ou Vercel; main intacta, sem merge/deploy e sem contato com Escola Peralta. Somente este diário atualizado no GitHub. Não foi necessário retestar build/código, pois nenhuma alteração de fluxo.

### Próximo passo

Solicitar a Murilo ambiente com Docker/Podman e clientes PostgreSQL/Supabase CLI, concluir roteiro A e obter backup protegido fora do Git, legível com checksum e restauração comprovada em destino isolado (sem restore no remoto MPP). Validar Auth/Data API e configuração do ambiente, decisões de primeira direção/MFA/privacidade e demais gates de B. Se desejar uma homologação remota limitada a contas sintéticas antes de concluir A, solicitar decisão expressa de revisão do roteiro (não presumir exceção; backup e restauração continuam obrigatórios). Só retomar B após tratar bloqueios, repetir inventário, realizar backup e dry-run, revisar conjunto apurado com Murilo e aplicar por ordem após a autorização correspondente. Manter demo padrão para 06/01/2027 enquanto bloqueado; nenhum dado real ou credencial no Git.


### Etapa 10 — retomada e aplicação autorizada (01/01/2027)

Murilo autorizou expressamente a exceção única para homologação exclusivamente sintética: dispensar prévia conclusão completa de A e dump/restauração de estado vazio, após registrar evidência verificável; nenhum dado real. Backup/restauração verificável antes de **qualquer mudança estrutural futura** permanece obrigatório. Git base `f40b9b8c8956e04514223800d5ca7256165e5228` (migrations idênticas a 6e909419); projeto MPP ref `rovvkmykqqbihfaimdlf`, organização Escola MPP, PostgreSQL 17.12.0.012, região us-west-2. Confirmada identidade pela API e, posteriormente, pelo Dashboard autenticado. Nenhum acesso à Peralta. AGENTS.md/diário/roteiro B/arquitetura do commit conferidos; changelog e documentação oficiais Supabase consultados.

**Pré-aplicação:** get_project, list_tables(public/private) e list_migrations: ativo, arrays vazios. SELECT de contagens: 0 auth.users, auth.identities, storage.buckets, storage.objects, vault.secrets (só contagem), public tables e public/private views/funções; private ausente. Sem schemas escolares adicionais nem dados reais detectados. Inventário e nomes/blobs Git exatos das 11 migrations registrados *antes* de qualquer escrita no commit `4622c0bfbea240b5436f232710784977f53a59fa` de docs/BACKEND_VALIDACAO.md. Não há dump ou restauração deste estado; exceção explicitamente aceita para esta aplicação em banco vazio. Docker/Podman, CLI e clientes PG indisponíveis. Listagem prévia pelo conector, não CLI --dry-run.

**Aplicação:** onze chamadas apply_migration, conteúdo original sem alterações, ref explícito; cada resposta success=true e list_migrations conferido antes da próxima. Não houve reset, seed.sql, suites 01–08 remotas, reparo de history, migration adicional ou operação destrutiva. Supabase MCP atribuiu versões próprias aos registros. Mapeamento definitivo (arquivos/blobs no roteiro B):

| Ordem | Arquivo Git | Versão registrada remota | Nome remoto |
|---|---|---|---|
| 1 | `20261231204958_identity_catalogs.sql` | `20270101154057` | `identity_catalogs` |
| 2 | `20261231205005_academic_structure.sql` | `20270101154115` | `academic_structure` |
| 3 | `20261231205012_grades_attendance.sql` | `20270101154121` | `grades_attendance` |
| 4 | `20261231205019_planning_records_notices.sql` | `20270101154126` | `planning_records_notices` |
| 5 | `20261231210311_auth_authorization.sql` | `20270101154132` | `auth_authorization` |
| 6 | `20261231210316_authorized_rpc.sql` | `20270101154138` | `authorized_rpc` |
| 7 | `20261231212113_administration.sql` | `20270101154143` | `administration` |
| 8 | `20261231214117_academic_records.sql` | `20270101154148` | `academic_records` |
| 9 | `20261231215208_family_reads.sql` | `20270101154153` | `family_reads` |
| 10 | `20270101014811_protect_academic_history.sql` | `20270101154201` | `protect_academic_history` |
| 11 | `20270101043348_school_rules.sql` | `20270101154206` | `school_rules` |

**Atenção:** a CLI comparará timestamps diferentes; não executar db push futuro às cegas nem manipular history. Planejar reconciliação e backup validado primeiro.

#### Verificações realmente executadas após aplicação

| Verificação | Resultado |
|---|---|
| list_migrations | 11/11, ordem e nomes conferidos |
| list_tables + catálogo PG | 30 tabelas: 23 public e 7 private, 30/30 RLS; 23 policies, zero views escolares |
| ACL e funções | 0 SECURITY DEFINER em public; 0 EXECUTE anon em funções escolares; 0 definer privado com search_path não vazio; private sem USAGE anon/authenticated, 0 grants diretos anon ou escrita direta authenticated |
| Advisors security | 7 INFO rls_enabled_no_policy, somente tabelas private (negação de acesso direto deliberada); nenhum WARN/ERROR. [Referência](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy) |
| Advisors performance | 126 INFO unused_index, banco recém-instalado/vazio quando verificado; conservar índices, não remover. [Referência](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index) |
| Advisors health | 0 findings |
| REST anônimo com chave publicável | SELECT profiles e RPC my_access: HTTP 401 / 42501 (negados), sem sessão |
| Auth /settings e Dashboard Sign In / Providers | Inicialmente signup permitido; desativado pelo Dashboard MPP conforme configuração prevista (API GET /settings confirmou disable_signup=true); anonymous sign-ins já desligados; confirmação de e-mail mantida. Nenhuma outra configuração alterada |

#### Contas e prova parcial ponta a ponta (JWT assinado; sem service_role)

- Três contas Auth criadas no Dashboard via Create new user, auto-confirmadas sem e-mail enviado, identificadores claramente fictícios sob `example.invalid` com prefixo `mpp-homolog-20270106-`. Papéis: direção, professor e responsável. Senhas aleatórias geradas localmente, transferidas cifradas para o runner temporário e não registradas em Git, resposta, logs ou frontend. Nenhuma credencial institucional usada no portal; login do painel foi pelo fluxo seguro de autorização do proprietário.
- Os três logins Auth por senha retornaram HTTP 200 e IDs conferidos; my_access devolveu [] antes do vínculo em todas as contas. Bootstrap da direção exclusivamente sintética pelo operador (SQL transacional, verificação de estado e auditoria); depois, my_access retornou direction.
- Sessão REST da direção criou ano 2027 e quatro termos, abriu ano e termos 1/2, série/turno/disciplina/turma, professor, aluno, responsável, componente, matrícula, atribuição e vínculo familiar por admin_save. provision_verified_account vinculou professor e responsável. JWTs próprios retornaram teacher e guardian. save_school_rule aprovou versão 1 com 50/50, média 6, frequência 75%, recuperação maior nota e justificativa conta como presença.
- Para possibilitar teste de fechamento em 01/01 sem alterar relógio/funcões, **calendário exclusivamente fictício**: termo 1 de um único dia (01/01/2027), termo 2 de 02/01 a 30/06, demais trimestrais; não é calendário da escola. Um evento school_day publicado foi inserido pelo operador com verificação de escopo e registro de auditoria, pois não existe RPC de edição/publicação de calendário nesta versão. Cadastros/nota foram pelas RPCs autorizadas, não escrita direta de cliente.
- Professor consultou somente a turma vinculada e bimestre 1; responsável consultou somente o aluno vinculado. Data API recusou schema private (HTTP 406); RPC admin_snapshot e get_family_summary de aluno não vinculado foram negadas ao responsável. Antes de lançamento, grades=[] na RPC familiar e SELECT direto. save_grade_batch do professor gravou atividade 8, avaliação 6, média calculada 7 (teacher_records); família continuou com grades=[] e SELECT direto vazio depois do draft.
- **Ponto exato de interrupção:** chamada `POST /rest/v1/rpc/save_attendance_draft` com JWT professor, roster único, data 01/01 e status justified retornou HTTP **403**, SQLSTATE **42501**, mensagem **permission denied for schema private**. A transação da chamada não persistiu sessões, registros ou justificativa. Parada conforme B.6; nenhuma nova gravação para contornar falha. Não finalizei chamada, não fechei bimestre, não publiquei nota, não validei família após publicação nem bloqueio pós-fechamento remoto. Não confundir teste alternativo anterior com esta prova real.
- Diagnóstico somente leitura: grants EXECUTE autenticado em ambas fachadas/implementações save_attendance_draft e save_grade_batch, private USAGE continua negado. O catálogo confirma que os triggers deferrable initially deferred `justification_status` e `record_justification` executam `private.check_justification` como security invoker, e a função consulta tabela private. Hipótese forte: constraint disparada no commit do REST após sair do definer, sob authenticated (sem USAGE); não confirmado por teste de correção. Não conceder USAGE em private ao cliente, não liberar escrita direta ou desabilitar trigger. Reproduzir na stack oficial, revisar correção mínima para a verificação diferida sob privilégio estritamente necessário, testar rollback, justificativa/presença e escopo; migration corretiva **somente após backup protegido restaurável e autorização específica**.

#### Estado remoto na parada (SELECT de contagens)

- 3 Auth users, 3 profiles, 3 papéis ativos; 1 aluno, 1 turma, 1 disciplina, 1 matrícula, 1 regra aprovada, 1 calendário sintético, 25 eventos de auditoria.
- 4 termos: 1/2 abertos, 3/4 rascunhos, nenhum publicado. 1 nota draft activity 8/exam 6, version=1, frozen=null. 0 attendance_sessions, 0 attendance_records e 0 attendance_justifications. Sem dado real.
- Não houve logout global dos tokens de teste após a falha por parada de gravações. Não há refresh tokens em arquivo de teste; credenciais temporárias em ambiente restrito não são cofre permanente. Para recuperar acesso, proprietário MPP localiza as três contas em Authentication > Users no projeto exclusivo, e redefine senha por mecanismo administrativo suportado (Auth Admin `updateUserById`, em ambiente servidor privado com chave administrativa e nova senha fornecida sem histórico; revogar sessões antigas). Endereços fictícios não recebem recuperação por e-mail. Não publicar senhas no Git ou compartilhar chave administrativa no frontend.
- Roteiro B e checklist C atualizados, diário atualizado. Nenhum código/fixture/demo/estilo/build/arquivo SQL alterado nesta retomada. Main preservada, sem merge/deploy/configuração Vercel. Não rodar tests/build novamente por documentação apenas; os 54 Vitest/8 suítes anteriores não substituem estas verificações.

#### Pendências e próxima instrução

O sistema está parcialmente funcional em homologação, não pronto para produção; não usar dados de alunos reais. Prioridade: corrigir o problema de permissão da chamada preservando a integridade; conseguir backup protegido e restaurado em destino isolado antes de qualquer mudança estrutural futura, autorização para correção, testes de regressão com JWT real, retomar do estado existente sem reset/reseed ou duplicar contas/migrations. Confirmar fluxo chamada → finalização → fechamento → família sem nota → publicação → família com nota, revogação/logout e segurança, e mapear history para CLI. Validação A completa, persistência/concorrência, typegen oficial, E2E desktop/mobile, MFA, recuperação/convites/anti-abuso e demais decisões institucionais ainda pendentes. Demo padrão para 06/01 permanece intacto; publicação frontend exige autorização separada.


### Etapa 10 — retomada: credenciais de apresentação e correção local da chamada (01/01/2027)

Base verificada `e1bfa3556787713a2647a30501efb70b7573879d`. Murilo pediu continuar a homologação exclusivamente sintética, com credenciais fáceis de digitar. Releitura de AGENTS.md, diário e roteiro B. Projeto confirmado `rovvkmykqqbihfaimdlf`, ACTIVE_HEALTHY, PostgreSQL 17.12; sem contato com Escola Peralta.

- Inventário por list_migrations e SELECT: as 11 migrations remotas originais, 30/30 tabelas RLS, 3 usuários Auth/3 perfis/3 papéis ativos, 1 aluno, 1 turma, 1 nota, 0 sessões/registros de chamada e 0 termos publicados. Sem dados reais. Não duplicar os cadastros, usuários ou migrations. O estado vazio da aplicação anterior não é backup válido do estado atual.
- Auth GET /settings confirmou cadastro público desativado e anonymous desligado. Reutilizadas as mesmas três contas, sem alterar UUID, papéis ou vínculos. Após login de cada conta, atualizada sua própria senha pelo endpoint Auth suportado PUT /auth/v1/user; novo login com senha retornou HTTP 200 e my_access correto (direction, teacher, guardian) para todas. As senhas seguem o padrão combinado por Murilo, exclusivamente sintéticas, não versionadas. Endereços:
  - Direção: `mpp-homolog-20270106-direcao@example.invalid`
  - Professor: `mpp-homolog-20270106-professor@example.invalid`
  - Responsável: `mpp-homolog-20270106-responsavel@example.invalid`
- Os e-mails anteriores foram mantidos: a interface de usuários não permite renomear a conta diretamente e não foi autorizada a extração/exportação da chave administrativa para usar Auth Admin. Não enfraquecer confirmação de e-mail, não criar duplicatas. Recuperação administrativa futura por procedimento servidor privado, endereços fictícios não recebem e-mails. As novas senhas são temporárias para homologação, não reutilizar na produção. Entrega ao Murilo nesta conversa a seu pedido. Não registrar valores, tokens ou chave em Git.
- Prova real novamente com JWT de cada conta: professor lê somente turma e bimestres vinculados; responsável vê somente o aluno vinculado; no professor, nota atividade 8, avaliação 6 e média 7 persistem; no responsável, grades=[] pela RPC familiar e SELECT REST direto. Logout global das três contas HTTP 204. Não tentada nova chamada remota nem fechamento/publicação, porque o erro da etapa anterior permanece sem correção remota. Nenhuma mudança estrutural aplicada.
- Backup: painel Database > Backups mostra explicitamente que o plano Free não inclui backup de projeto. Docker/Podman e pg_dump não encontrados. CLI 3.8.0 agora obtida via npm exec somente para gerar migration local; sem banco isolado oficial nem backup restaurado. Não existe exceção ao backup para alterações futuras de estado não vazio. Não executar migration corretiva sem backup protegido, restauração em destino isolado e procedimento B. Não fazer upgrade de plano sem decisão do proprietário.

#### Correção preparada e provada apenas localmente

- Causa reproduzida: código exato das 11 migrations (blobs conferidos) em PGlite 0.3.14/PG17.5 com identidade simulada. Chamada válida retorna dentro da transação, mas COMMIT sob authenticated dispara constraints diferidas e falha SQLSTATE 42501, private schema; nenhuma sessão persistida. As suítes antigas terminavam em rollback, por isso não capturavam o erro.
- Migration criada pela CLI 3.8.0 (`npm exec --yes --package=supabase@3.8.0 -- supabase migration new validate_attendance_constraints_before_commit`): `supabase/migrations/20270101161546_validate_attendance_constraints_before_commit.sql`. CREATE OR REPLACE apenas na RPC privada já autorizada: depois dos registros/justificativa e auditoria, SET CONSTRAINTS dos dois triggers específicos IMMEDIATE, em seguida DEFERRED. Verificações ocorrem no contexto existente do helper, antes de retornar ao client role; mantém triggers, RLS, search_path vazio, auth.uid, audit, locks, grants e demais código. Nenhuma concessão de USAGE em private, nenhum definer público, nenhuma escrita direta do cliente ou alteração retroativa. Commit `eba0bdb3a7247648fbfa83c91b2cc1c11953883d`.
- Novo runner independente `supabase/tools/verify-attendance-commit.mjs` (commit `a27d0332ed7157cf1d1f5d77ef68226393b560da`). Aplica base e seed/fixtures sintéticos em memória, reproduz COMMIT 42501, testa rollback, aplica migration local; novo COMMIT authenticated persiste 3 status e uma justificativa privada, professor alheio negado, edição privilegiada inconsistente falha no commit com 23514 e rollback, justificativa original preservada, sem USAGE private/EXECUTE anon/escrita direta. Regressão real no Postgres WASM, não JWT assinado nem REST real.

Comandos locais e resultados (cópia mpp-review conferida; sem alterações frontend):
- `npm install --prefix "$TMP" --no-save --no-package-lock @electric-sql/pglite@0.3.14`, cópia dos dois scripts de verificação para o TMP e `node "$TMP/verify-attendance-commit.mjs" "$REPO"`: todos os checks acima passaram. `node "$TMP/verify-local-pg.mjs" "$REPO"`: 12 migrations, seed e 8 suítes SQL (01–08) OK, 30/30 RLS, FKs indexadas, sem definer público/EXECUTE anon em helpers definer.
- `npm run typecheck`, `npm run lint`, `npm test`: OK, 54 Vitest em 5 arquivos; `VITE_MPP_MODE=demo npm run build` e `VITE_MPP_MODE=real npm run build`: OK, aviso existente Vite configLoader. Sem env/chaves reais no build. Não houve deploy, merge ou mudança na main/demo.
- Os arquivos Git da correção e runner foram conferidos por blob SHA contra o local: `8a4d199b81de488cb0698255c0ed6f0f967032db` e `f55b676c11245b927e5028e981a07c12c974ecdf`. Roteiro B original de 11 migrations permanece como registro; a 12ª está **somente na branch**, pendente de backup/restauração, revisão e aplicação futura. Nunca db push às cegas: reconciliar versões registradas.

**Próxima instrução:** obter backup atual protegido e legível, restaurá-lo em ambiente isolado (não MPP hospedado), comprovar restauração de dados/Auth/migrations/configuração conforme roteiro B; usar CLI/PG clientes de ambiente adequado com acesso seguro e sem transmitir segredo em chat/Git. Depois aplicar somente a migration corretiva revisada, verificar history/RLS/advisors e repetir chamada real, finalização, fechamento, ocultação antes da publicação, publicação e novo login familiar. Não contornar por SQL privilegiado ou desativar constraints para parecer aprovado. Remoto continua na base de 11 migrations, 3 contas sintéticas funcionais, nota 7 em rascunho, 0 chamada/0 publicação. E2E Auth/REST do fluxo completo e validação oficial ainda pendentes; apresentação 06/01 demo padrão continua disponível, não prometer homologação completa nem uso real.


### Etapa 11 — homologação remota completa (01/01/2027)

Murilo autorizou expressamente backup lógico verificável do estado atual (plano Free), aplicar somente a migration corretiva `20270101161546` da base `f6d889ff97d9d1a1b8a51afe507e5259c6de51b9`, provar o fluxo real com as contas existentes e, depois, merge/deploy real de homologação preservando demo separado. Nenhum aluno real, não tocar Peralta, sem segredo no Git, não resetar/apagar. A autorização de publicação não é autorização de uso produtivo com dados reais.

- Ref MPP `rovvkmykqqbihfaimdlf` confirmou ACTIVE_HEALTHY/PG17.12; 11 migrations, 30/30 RLS, 3 Auth users/3 identities/0 sessões antes do backup, 1 aluno sintético, 1 nota draft, 0 sessões de chamada, 0 publicação, Storage/Vault vazios. Auth settings HTTP 200: signup público e anônimo desligados.
- Backup fora do Git: snapshot em SELECT único às 22:12:23 UTC; 30 tabelas escolares com todas as linhas (51), projeções não secretas de 3 usuários/3 identidades Auth, registro das 11 migrations e SQL Git correspondente, configuração pública Auth e função privada original exata. Arquivo ZIP privado `MPP_backup_homologacao_2027-01-01.zip`, 49.535 bytes, SHA256 `52268bce1e49d3a05676f9d1b43f134c94b3e790cf976ce009fe24bf570ec12b`, guardado na Library privada do Murilo, validado ZIP CRC e SHA256SUMS. Restauração isolada em PGlite 0.3.14/PG17.5: 57 linhas totais exatamente iguais (incluindo as 6 projeções Auth), 122 FKs sem órfãos, 30 RLS, RPC original idêntica. Arquivos de restauração/verificação incluídos. Não é pg_dump ou backup físico do Supabase; não restaura serviço Auth, hashes/senhas/tokens, secrets, configuração privada nem infraestrutura gerenciada. Somente homologação sintética, reaprovisionar Auth administrativamente se necessário; backup oficial/restore integral obrigatório antes de dados reais. Não salvar dados/segredos no Git.
- Migration corretiva aplicada pelo MCP `apply_migration` com SQL exato do Git blob `8a4d199b81de488cb0698255c0ed6f0f967032db`, sucesso. Histórico remoto 12/12: `20270101161546_validate_attendance_constraints_before_commit.sql` -> `20270101221451`. Não execute DB push às cegas nem repare history. Pós-aplicação: função contém as duas constraints no contexto autorizado, 30/30 RLS, 0 definer público, 0 EXECUTE anon, 0 escrita direta authenticated, private USAGE false. Advisors security: INFO rls_enabled_no_policy (private intencional) e WARN auth_leaked_password_protection (proteção de senha vazada não habilitada; pendência antes de uso real), performance INFO unused_index (conservar), health sem achados. [RLS](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy), [índices](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index), [proteção Auth](https://supabase.com/docs/guides/auth/password-security).

#### Prova remota realmente executada (JWT Auth/REST real, sem service_role)

1. Login HTTP 200 nas três contas existentes, papéis direction/teacher/guardian corretos; professor só vê turma e bimestre vinculados; responsável só vê aluno vinculado, admin_snapshot e aluno alheio negados.
2. Família sem notas e frequência antes de lançamento (RPC e REST direto notas vazias).
3. Professor salva chamada de 01/01/2027 com status justificada em draft v1, RPC retorna sucesso, persistência confirmada; família continua sem chamada draft.
4. Professor salva lote atividade 8, avaliação 6, média calculada 7, versão passa de 1 para 2; família continua sem nota draft e sem frequência draft.
5. Direção finaliza a chamada; responsável vê 1 presença justificada que conta como presença e não recebe motivo privado. Frequência é publicada pela finalização da sessão, independentemente da publicação de notas (regra já documentada).
6. Direção fecha bimestre 1 fictício (calendário sintético de um dia), família ainda não vê nota fechada não publicada. Direção publica o bimestre.
7. Novo login HTTP 200 do responsável: RPC e REST direto retornam atividade 8, avaliação 6, média publicada 7, uma chamada justificada com crédito de presença (100% neste conjunto de um dia). Professor tenta modificar nota fechada e é negado; nota permanece 7. Logout global das 3 contas HTTP 204.
8. Estado final por SELECT: 3 Auth users, 0 sessões Auth, 1 chamada finalizada, 1 registro justificado, 1 justificativa privada, 1 termo com published_at, 1 nota publicada com frozen_score 7.0, 33 eventos de auditoria. Sem dado real, sem reset/deleção, sem outra migration.

Fluxo real de backend comprovado. Validação oficial completa, E2E visual, MFA/convites/recuperação, privacidade/retenção, histórico de versões CLI, backup oficial e uso com dados reais continuam pendentes.

#### Publicação

O deploy deve manter o domínio demo atual inalterado e expor real apenas em projeto/URL independente de homologação (VITE_MPP_MODE=real, VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY somente como variáveis Vercel para o projeto MPP; sem chaves no Git, sem fallback). As três contas são sintéticas, não produção. Projeto Vercel existente `escolampp-phi.vercel.app` não apareceu nas consultas de alias/projeto da equipe conectada Murilo (404/nenhum projeto correspondente), e dashboard web pediu login. Namespace GitHub DevMurilo0 identificado no conector. Verificar conexão/possibilidade de projeto separado antes de alterar main para evitar ativar real no demo. Status de publicação será registrado em atualização subsequente; não considerar deployment concluído.


#### Publicação — 01/01/2027, bloqueio de permissão Vercel

- Vercel team conectada Murilo (Hobby), Git namespace DevMurilo0; consultas filtradas do alias e projeto existentes sem resultado. Tentativa de criar projeto independente `mpp-homologacao` via Vercel create_git_project, exclusivamente repo `DevMurilo0/meus-primeiros-passos`, retornou HTTP 403 forbidden (sem permissão para criar projeto). Consulta posterior confirma zero projetos com esse nome. Nenhuma configuração/env/domínio/deploy alterado. Não insistir nem contornar permissão. CLI vercel não instalada/autenticada, painel web pede login.
- Demo vigente verificada no navegador, `https://escolampp-phi.vercel.app/portal-escolar`: página Portal Escolar carregou e mostrou explicitamente "Ambiente de demonstração. Não utilize informações reais.", com professor/aluno. Main continua `8b52410090bed5b9868bf37b1a99279da69df131`. Merge autorizado mas deliberadamente não realizado até confirmar destino/variáveis no projeto real, para não acionar build automático incorreto nem perder a demo. A branch de backend está pronta para merge após resolver acesso.
- Typecheck, lint, 54 Vitest (5 arquivos), build demo e build real com URL MPP e chave publicável atual verificadas em cópia local: OK. A checagem do bundle real confirmou URL e somente a chave publicável esperada; sem padrão de chave secreta. Nenhuma chave no Git. Aviso Vite configLoader já existente. Não confundir build local com deploy.
- Próxima instrução ao Murilo: acessar/conectar a conta Vercel que tenha permissão para criar/administrar projeto; manter `escolampp-phi.vercel.app` demo; importar repo MPP em projeto separado `mpp-homologacao`, configurar framework Vite, branch Production main, build npm run build, output dist. Criar somente no ambiente Production do novo projeto as variáveis `VITE_MPP_MODE=real`, `VITE_SUPABASE_URL=https://rovvkmykqqbihfaimdlf.supabase.co`, `VITE_SUPABASE_PUBLISHABLE_KEY` (copiar chave Publishable do painel exclusivo da MPP, não legacy secret/service_role). Depois conferir projeto/branch/variáveis, merge backend/mpp -> main conforme autorização, deploy e validar login no URL real e demo separado. Não inserir dados reais, não abrir cadastro público e não expor credenciais.
- A 12ª migration e prova Auth/REST real estão concluídas, nenhuma ação remota adicional necessária até preparar UI para apresentação. Sem URL real publicada. Revalidar o URL da demo e os três perfis no deploy real quando o acesso estiver disponível. Para qualquer alteração estrutural futura, novo backup atual (o de 01/01 é pré-correção).


## Etapa 12 — Cloudflare Pages (01/01/2027)

- Murilo autorizou hospedar a homologação sintética real em **Cloudflare Pages**, mantendo a demonstração Vercel como plano B; merge só depois de comprovar o deploy na Cloudflare. Base confirmada `backend/mpp` em `4d79729fa0410bff47ad80f86fdf5071ab235a36`. Main não modificada.
- Arquivos: `scripts/build-pages.mjs` (commit `a467d29113c3e9d87ecb5aff7dd3b977f3451e6c`), `docs/CLOUDFLARE_PAGES.md` (`d498300a9c8e35392df28fe7b73a2525b5bcef00`), `package.json` (`97c54c16938871be2849dfa2dee0a690320425a7`) e este diário. Build Pages exige modo real explícito, URL HTTPS da MPP e chave publishable; valida `dist/index.html` sem `404.html` para fallback SPA nativo, gera `dist/_headers` com noindex/nofollow. Build normal não foi alterado. Não há chave nem senha nova no Git.
- Supabase confirmado por leitura de projeto: ref `rovvkmykqqbihfaimdlf`, projeto MPP ACTIVE_HEALTHY. Somente leitura de identidade e chave publicável para compilar. Nenhuma mudança de Auth, dado acadêmico, migration, backup/restauração, Escola Peralta ou Vercel nesta etapa. A prova Auth/REST da etapa 11 permanece registrada; não é prova de UI publicada.
- Validação na cópia local de revisão (não clone Git; AGENTS, package.json e vite.config.ts iniciais conferidos pelos blobs), Node v24.24.0, npm v11.21.3:
  - `node --check scripts/build-pages.mjs` OK.
  - `npm run build:pages` sem configuração, com URL alheia fictícia e com formato de chave secret fictício: 3 rejeições esperadas, sem compilar.
  - `npm run typecheck`, `npm run lint`, `npm test`: OK, 54 testes/5 arquivos; `npm run build` demo OK (guard Vite sem SDK/real; busca pela URL/chave MPP ausente dos JS).
  - Build `npm run build:pages` com URL e chave publicável atual MPP, passada apenas no ambiente: OK; guard Vite rejeita fixtures demo, bundle real inclui URL/chave publicável esperadas, não encontrado padrão de chave secreta, index presente, 404 raiz ausente, header noindex gerado. Aviso Vite configLoader existente. Não se testou fallback no servidor Pages nem E2E nesta etapa.
- Cloudflare: sem conector apto a criar/deploy Pages, CLI wrangler ausente e sem token/account ID Cloudflare no ambiente. Painel `https://dash.cloudflare.com/` redirecionou para login; formulário exibiu erro de verificação inicialmente e não há sessão autenticada. Nenhum projeto Pages criado, nenhum deploy, domínio ou configuração alterados. Nenhuma URL real disponível. Não tentar contornar verificação ou autenticação; aguardar acesso de Murilo.
- Próximo passo: Murilo deve autenticar a conta Cloudflare com permissão para criar projeto Pages separado e autorizar GitHub somente para repo MPP; seguir [CLOUDFLARE_PAGES.md](CLOUDFLARE_PAGES.md), projeto sugerido `mpp-homologacao`, branch inicial `backend/mpp`, validar três variáveis e o deploy. Conferir rota direta/reload e login dos três papéis sintéticos; confirmar UI da direção, turma/bimestre do professor, nota 7 e frequência justificada 100% na família, sem alterar bimestre publicado. **Só após prova no ar, merge para main e revalidação Pages/Vercel.** Validação oficial Docker e gates de uso de dados reais continuam bloqueados; não prometer produção ou segurança integral. Demo existente na Vercel preservada.


## Etapa 13 — publicação Cloudflare e integração (02/01/2027)

- Murilo confirmou publicação e funcionamento do par URL/chave publicável do projeto exclusivo da MPP `rovvkmykqqbihfaimdlf`, na Cloudflare Pages, projeto `mpp-homologacao`, branch `backend/mpp`, commit `10754c0ef84970b1cc4dc170b32a20623246f65e`. URL pública de homologação: https://mpp-homologacao.pages.dev/. A URL documentada no Git no início da etapa já era a correta; `docs/CLOUDFLARE_PAGES.md` a confirmou em destaque e registrou o deploy (commit `c6e1f4a64f080d8c706c8195a5e1c6e4b80813a9`). Não registrar chave no Git, não usar outro ref.
- Observação própria em navegador: Cloudflare rota direta `/portal-escolar` mostrou “Acesso restrito às contas autorizadas pela escola”; `/portal` e `/portal-aluno` carregaram os formulários reais com e-mail/senha; reload de `/portal` respondeu com a SPA. Vercel `https://escolampp-phi.vercel.app/portal-escolar` mostrou “Ambiente de demonstração. Não utilize informações reais.” Não foram reintroduzidas contas ou dados, não foi feito novo login autenticado pelo navegador nesta etapa, nem verificada configuração privada do painel Pages. A prova backend Auth/REST das três contas, nota 7, chamada justificada e frequência de 100% publicada continua documentada na etapa 11.
- Pré-merge: GitHub compare confirmou `backend/mpp` 22 commits à frente e 0 atrás da main original `8b52410090bed5b9868bf37b1a99279da69df131`. Branch candidata já contém main; integração fast-forward normal, sem force push ou reescrita. Conferidos 25 blobs de arquivos de fonte/config/scripts/testes alterados contra a cópia local de revisão; todos coincidiram. `npm run typecheck`, `npm run lint`, `npm test` (54/54, 5 arquivos), `npm run build` em modo demo limpo: OK. Bundle demo sem SDK real/URL/chaves MPP conforme guard Vite e busca por padrões.
- `npm run build:offline` também compilou e prerenderizou com sucesso, mas alterou os hashes de JS e referências do index em relação aos arquivos offline anteriormente versionados. Resta checagem de reprodutibilidade/atualização dos artefatos offline e E2E visual (CI tem check de `git diff --exit-code -- index.html offline/`; último workflow da main anterior já estava concluído com falha, não foi possível consultar detalhes via conector). Não sobrescrever a demo offline versionada neste trabalho; a divergência não afeta o build Vercel normal ou o deploy Pages. Não confundir testes/build locais aprovados com aprovação de toda a CI.
- Uso real continua **bloqueado**: direção deve ratificar regras configuráveis e decisões complementares de [DECISOES_DIRECAO_0601.md](DECISOES_DIRECAO_0601.md) (calendário, avaliação/segunda chamada/recuperação, fechamento/publicação, frequência e procedimentos excepcionais). Nomear administrador institucional e substituto, aprovar processo de criação/verificação/revogação de contas reais, convites/SMTP, MFA e recuperação; proteger dados de menores, política de minimização/acesso/retenção/descarte e privacidade; implantar rotina de backup protegida com responsável, frequência, retenção e teste de restauração; concluir stack oficial, concorrência, E2E e revisão de segurança/privacidade. Rotacionar/revogar contas de teste em ambiente separado antes de uso de dados reais. Somente após aprovação explícita poderá ocorrer transição de homologação sintética para uso real.
- Não mudar banco, Auth, chaves, Vercel, Escola Peralta ou configuração Pages. Manter projeto Pages na branch publicada já comprovada até uma eventual troca de branch de deploy validada. A demo continua padrão no build comum e offline.


### Integração e verificações pós-merge

- Fast-forward normal (sem force) autorizado por Murilo: main `8b52410090bed5b9868bf37b1a99279da69df131` → `1f5b03f7b2ab42071bed3d46876e8f91f8d7a6ad`. Consulta posterior ao GitHub confirmou compare identical (0 ahead/0 behind) entre main e backend/mpp. Este registro final exclusivamente documental deve acompanhar ambas as branches.
- Depois da integração, os comandos foram repetidos na cópia de revisão das fontes conferidas previamente (mesmos blobs da main integrada; não um clone Git). **OK**: `npm run typecheck`, `npm run lint`, `npm test` (54 de 54, cinco arquivos), `npm run build` (demo, sem URL/chaves MPP) e `npm run build:pages` (real, com URL correta e chave Publishable ativa recuperada somente em memória/ambiente, ref MPP confirmado ACTIVE_HEALTHY). Bundle real conferido com URL e chave publicável esperadas, sem padrão de chave secreta, index presente, 404 raiz ausente e noindex gerado. Build comum preserva demo padrão. Aviso não bloqueante Vite configLoader preexistente.
- Navegador após merge: reload da área familiar Cloudflare exibiu e-mail e senha reais; reload do seletor Vercel exibiu “Ambiente de demonstração. Não utilize informações reais.” Não houve novo login Auth nem mutação do banco, não alteramos configuração da branch de produção do Pages. Não confirmar novo hash implantado pelo provedor sem acesso ao painel.
- GitHub Actions da integração `1f5b03f`, run `53246692102`, em andamento na consulta; aprovação integral do workflow não confirmada. Divergência dos arquivos compilados offline registrada acima, separada do build demo Vercel; checagem de CI/E2E e regeneração verificável do offline continuam pendentes. Não alterar os arquivos demo versionados para mascarar verificação. Manter homologação estritamente sintética até os gates acima serem fechados.
