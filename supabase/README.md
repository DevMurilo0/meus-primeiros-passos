# MPP — Supabase local (etapa 2)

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

As quatro migrations são a estrutura prevista, com RLS sem policies, nenhum grant escolar a anon, apenas SELECT nas tabelas public para authenticated (que ainda vê zero linhas), sem grants sobre private e sem escrita a clientes. Login, papéis, convites, permissões/RPC, operações de auditoria de negócio, publicação e fechamento oficial são etapas posteriores. Não usar service_role em navegador.

Em etapa 2, regras acadêmicas ficam draft e sem pesos/mínimos oficiais. A aprovação, a política de calendário/chamada, correções administrativas, a consolidação de transferência/resultado e o bloqueio transacional completo de fechamento e reabertura devem ser implementados e testados nas etapas 3–5, após validação institucional. Restrições estruturais preservam registros e impedem alterações comuns de escopo; não representam backup ou autorização de produção.

A coluna ends_on em matrículas/atribuições é o primeiro dia excluído (obrigatória e limitada ao ano), termos/anos usam datas civis inclusivas. Mudança de calendário já utilizado requer procedimento revisto; não se alteram dados históricos silenciosamente. Grading weights são colunas numéricas tipadas e inicialmente nulas; não há média oficial. Não se calcula resultado final automaticamente.

## Verificação alternativa desta etapa

O stack completo não iniciou por falta de Docker/Podman. As migrations, o seed e o teste SQL foram executados em PGlite 0.6.4 (PostgreSQL 19) e PGlite 0.3.14 (PostgreSQL 17.5) com extensão btree_gist e um stub mínimo de auth.users/auth.uid e roles — não é Supabase Auth nem validação do Data API. Os tipos provisórios em src/types/database.generated.ts foram gerados do catálogo desse banco executado, com Row/Insert/Update e relações intra-schema; não são saída oficial da CLI. Regenerar na stack local antes de integrar o frontend. Consulte [BACKEND_STATUS.md](../docs/BACKEND_STATUS.md).
