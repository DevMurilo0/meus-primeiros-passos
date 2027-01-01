# MPP — Supabase local (etapas 2 e 3)

Projeto local identificado como `mpp-backend-local`, PostgreSQL 17, CLI fixada em **3.8.0**. O único projeto hospedado da MPP autorizado para etapas futuras é `rovvkmykqqbihfaimdlf`. **Não linkar, aplicar migrations, resetar, seedar ou executar SQL em remoto nesta etapa.** Não tocar na Escola Peralta. A aplicação demo não importa nenhuma integração Supabase.

## Preparar e validar (máquina com Docker ou Podman)

Execute na raiz da branch `backend/mpp`. A CLI é utilizada por npm exec, não é dependência do frontend. Confirme a versão e o alvo local. Não execute reset se o stack já contiver dados úteis; faça backup e confirme que é descartável antes.

```sh
npm exec --yes --package=supabase@3.8.0 -- supabase --version
npm exec --yes --package=supabase@3.8.0 -- supabase start
# Somente stack local nova/descartável. Na CLI v3 o alvo padrão é local.
npm exec --yes --package=supabase@3.8.0 -- supabase db reset --no-seed
# Exclusivamente para os testes sintéticos locais, repita em stack descartável:
npm exec --yes --package=supabase@3.8.0 -- supabase db reset --sql-paths seed.sql
npm exec --yes --package=supabase@3.8.0 -- supabase test db
npm exec --yes --package=supabase@3.8.0 -- supabase db advisors --type all --level warn
# Conferir o --help e gerar tipos oficiais a partir da stack local, nunca da remota.
npm exec --yes --package=supabase@3.8.0 -- supabase gen types --lang typescript --schema public,private > /tmp/mpp-db-types.ts
# Só substituir src/types/database.generated.ts após sucesso e revisar diff.
```

O seed automático foi desabilitado. O arquivo seed.sql é exclusivamente sintético, não contém contas Auth, e-mails, senhas, pessoas reais nem regras acadêmicas aprovadas. O teste SQL pressupõe esse seed e reverte o próprio conjunto de alterações no final. O arquivo contém assertions SQL e saída TAP simples para execução pelo runner. Não exponha a stack local a redes externas. Nenhum arquivo de estado da CLI, env, segredo ou dump deve ser versionado.

## Segurança e limites

As quatro migrations iniciais criam a estrutura com RLS negando por padrão. As duas migrations seguintes adicionam helpers de autorização privados, policies SELECT por escopo e RPCs controladas; a sétima adiciona gestão administrativa auditada e leitura específica de professor. Nenhum grant escolar a anon, nenhuma escrita direta de cliente, nenhuma permissão de tabela ou USAGE do schema private ao navegador. Colunas públicas são concedidas explicitamente; consultar somente as colunas permitidas, não usar select=* (campos internos/IDs de auditoria e dados demográficos são deliberadamente restritos). Não usar service_role em navegador. Login, REST e as configurações reais de Auth ainda não foram verificados na stack completa; nunca aplicar estas migrations remotamente sem autorização e validação.

Em etapa 2, regras acadêmicas ficam draft e sem pesos/mínimos oficiais. A aprovação, a política de calendário/chamada, correções administrativas, a consolidação de transferência/resultado e o bloqueio transacional completo de fechamento e reabertura devem ser implementados e testados nas etapas 3–5, após validação institucional. Restrições estruturais preservam registros e impedem alterações comuns de escopo; não representam backup ou autorização de produção.

A coluna ends_on em matrículas/atribuições é o primeiro dia excluído (obrigatória e limitada ao ano), termos/anos usam datas civis inclusivas. Mudança de calendário já utilizado requer procedimento revisto; não se alteram dados históricos silenciosamente. Grading weights são colunas numéricas tipadas e inicialmente nulas; não há média oficial. Não se calcula resultado final automaticamente.

## Verificação alternativa desta etapa

O stack completo não iniciou por falta de Docker/Podman. As migrations, o seed e o teste SQL foram executados em PGlite 0.6.4 (PostgreSQL 19) e PGlite 0.3.14 (PostgreSQL 17.5) com extensão btree_gist e um stub mínimo de auth.users/auth.uid e roles — não é Supabase Auth nem validação do Data API. Os tipos provisórios em src/types/database.generated.ts foram gerados do catálogo desse banco executado, com Row/Insert/Update e relações intra-schema; não são saída oficial da CLI. Regenerar na stack local antes de integrar o frontend. Consulte [BACKEND_STATUS.md](../docs/BACKEND_STATUS.md).


## Etapa 3 — contas de teste e autorização

Depois de subir a stack local, resetar apenas a instância descartável confirmada e carregar seed sintético, execute também `supabase test db` (agora inclui 02_authorization.sql). Este arquivo usa identidades fictícias e SET LOCAL ROLE/claims, não credenciais nem JWT assinado. A configuração Auth mantém cadastro público/anônimo desligados. Para o smoke test separado via Auth/REST de verdade, na raiz do repo:

```sh
# Não exportar chaves remotas. Consulte supabase status (na raiz com project_id=mpp-backend-local)
# SOMENTE da stack local; não copie a saída para chat, logs ou Git.
read -rs -p 'Local ANON_KEY: ' MPP_LOCAL_ANON_KEY; echo
read -rs -p 'Local SERVICE_ROLE_KEY: ' MPP_LOCAL_SERVICE_ROLE_KEY; echo
export MPP_LOCAL_ANON_KEY MPP_LOCAL_SERVICE_ROLE_KEY
MPP_CONFIRM_DISPOSABLE=mpp-backend-local node scripts/mpp-auth-local.mjs
unset MPP_LOCAL_ANON_KEY MPP_LOCAL_SERVICE_ROLE_KEY
```

O script é exclusivo de execução de operador local, exige confirmação explícita, valida o identificador do config e fixa a origem em 127.0.0.1:54321. Cria e autentica contas sintéticas em memória com senhas aleatórias, sem persistir credenciais; usa a API administrativa Auth apenas para criar contas, verifica que essas contas inicialmente não têm acesso, prepara direção sintética por SQL local via CLI, vincula teacher/guardian usando JWT individual da direção, testa REST/negações e revogação com o MESMO token, depois faz logout. Nenhuma conta de direção é criada pela RPC pública; a primeira direção real precisa de identidade aprovada pela escola, MFA e procedimento de bootstrap. O script deixa somente fixtures locais, não deleta contas/dados. Se falhar, não usar remoto nem copiar chaves, revisar a stack local; arquitetura de convite real/reconciliação e revogação de sessões administrativas ainda pendentes. O smoke test foi escrito e verificado sintaticamente, **não executado** sem stack.

### Contrato inicial de RPC

- `my_access()`: papéis efetivamente autorizados; retorna vazio sem papel/vínculo vigente. `student_details(e)`, `read_student_notes(e)`, `read_justification(s,e)`: projeções mínimas condicionadas ao escopo; família sem acesso.
- `provision_verified_account(target,wanted,person,pupil,name)`: direção autenticada, conta Auth existente, pessoa/vínculo pré-cadastrados e confirmados pela direção. Para teacher, pupil=null; guardian, person=guardian e pupil=student; student, person=pupil=student. Sem autoatribuição de direção, sem reativar revogados, sem confiar em metadata. Retry idêntico não duplica papel/vínculo/auditoria.
- `revoke_account_role(target,wanted)`, `revoke_guardian_link(guardian,pupil)`: direção, mantém histórico; autorização é retirada antes da expiração de JWT. Revogação real de refresh sessions via serviço Auth ainda precisa ser integrada.
- `save_grade_batch(c,t,s,changes,request)`: rascunhos em ano/bimestre aberto, turma/disciplina e vigência autorizadas. Cada item contém enrollment_id, expected_version (0 para criar), activity_score, exam_score (null permitido). Não altera publicados.
- `save_attendance_draft(c,d,records,expected,request)`: sessão de chamada draft completa e dia letivo publicado, sem feriado; expected=0 para criar ou versão atual; cada item tem enrollment_id, status, reason (null exceto justified). Não reabre/finaliza nem remove justificativas. Não há gravação parcial; cada request UUID auditado não pode repetir gravação (40001 exige recarregar e reconciliar a resposta). Fluxo completo de reenvio idempotente com resultado anterior, publicação/fechamento, correções, alterações retroativas e testes concorrentes ainda são etapa 5.

Só leitura familiar publicada do aluno vinculado no ano civil vigente; anos anteriores e histórico fora da atribuição do professor ficam fechados enquanto aguardam autorização institucional. Professor lê notas quando o período relevante da matrícula está integralmente contido na atribuição atual da disciplina. Permissões sem decisão da escola ficam negadas, inclusive delegação de publicação, contato opcional e ficha à família.

### Reproduzir a verificação alternativa sem Docker

```sh
REPO="$PWD"
TMP="$(mktemp -d)"
npm install --prefix "$TMP" --no-save --no-package-lock @electric-sql/pglite@0.3.14
cp supabase/tools/verify-local-pg.mjs "$TMP/"
node "$TMP/verify-local-pg.mjs" "$REPO"
```

O runner abre PostgreSQL em memória, sem conexão remota, aplica todas as migrations em ordem, seed sintético, assertions 01–07, verifica RLS, índices FKs e grants de funções. Não testa assinatura de JWT, Auth, Data API, advisors oficiais, concorrência entre conexões, persistência após reiniciar ou backup. Os tipos da CLI continuam pendentes; o arquivo TypeScript contém o catálogo anterior e assinaturas RPC provisórias, não permissões do cliente.


## Etapa 4 — portal real opt-in e gestão

O build padrão e Live Server continuam demo. Para a validação local da etapa 4, depois de executar a stack, seed, testes e smoke de Auth acima, copie `.env.example` para `.env.local` (ignorado), selecione `VITE_MPP_MODE=real`, defina `VITE_SUPABASE_URL=http://127.0.0.1:54321` e `VITE_SUPABASE_PUBLISHABLE_KEY` somente com chave publicável/anon local. Execute `npm run dev`. Não copie service_role, valores do projeto remoto ou credenciais para o frontend. O build demo não inclui o SDK e o real não inclui fixtures demo. A sessão é mantida em memória; recarregar requer autenticação novamente. Login/REST oficial ainda pendente.

Direção: `admin_snapshot()` lista cadastros e vínculos; `admin_save(kind,target,expected,payload,request)` cria/edita campos permitidos (expected=null só para criar, update exige updated_at); `admin_end(kind,target,expected,payload,request)` encerra/revoga matrícula ou vínculo preservando histórico. UUID de request auditado; conflito 40001 exige recarregar/reconciliar. `my_teacher_classes()` e `my_teacher_terms(c)` retornam somente o vínculo vigente do professor. A relação responsável/aluno nasce pendente, e a conta Auth precisa existir e ser vinculada via provisão verificada. Convite real, primeira direção, recuperação, MFA e demais etapas continuam pendentes. Para produção, seguir roteiro do diário, backup e autorização expressa — nunca executar seed/reset remotamente.

## Etapa 7 — procedimentos de verificação

Ver [roteiro de validação local, publicação futura e apresentação](../docs/BACKEND_VALIDACAO.md). A etapa 7 não aplica nenhuma migration remota. O smoke foi ampliado para aluno, responsável e negações de RPC familiar com o mesmo JWT; continua pendente de execução oficial.
