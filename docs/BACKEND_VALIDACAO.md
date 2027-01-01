# MPP — roteiro de validação final e apresentação

**01/01/2027 — etapa 10. Roteiro A pendente; homologação sintética B autorizada e aplicada parcialmente validada; não é certificação de produção.** O único projeto hospedado previsto é `rovvkmykqqbihfaimdlf`; stack local `mpp-backend-local`. A etapa 7 não operou no Supabase remoto, na Escola Peralta, na main ou na Vercel. Nenhum dado real deve ser usado. O modo demo é padrão e o real não tem fallback. Consulte [diário](BACKEND_STATUS.md), [arquitetura](BACKEND_ARQUITETURA.md) e [README do Supabase](../supabase/README.md).

## A. Validação oficial local (a executar)

Use uma cópia integral da branch `backend/mpp`, incluindo assets, em máquina com Docker/Podman funcional, Node >=22.18, PostgreSQL client 17, e Chromium Playwright. Não use máquinas compartilhadas, rede externa ou stack de outro projeto. Registre comandos, versão, hora, status e resultados sem credenciais ou PII. Cada passo é um gate: se falhar, pare/corrija antes do próximo. O runner PGlite não substitui nenhuma destas verificações.

### A1. Identidade e dependências

Na raiz, conferir:

```sh
git branch --show-current
git log -1 --oneline
git status --short
grep '"project_id"' supabase/config.jsonc
node --version
docker info # ou podman info com socket compatível para a CLI
npm ci
npm audit
npm run typecheck
npm run lint
npm test
sb() { npm exec --yes --package=supabase@3.8.0 -- supabase "$@"; }
sb --version
sb start --help
sb db reset --help
sb test db --help
sb db advisors --help
sb gen types --help
```

Esperado: branch correta, commit revisado, árvore sem mudanças inesperadas, projeto local `mpp-backend-local`, CLI 3.8.0, 50 testes, audit sem alertas conhecidos na data; nenhum segredo no Git. Verificar as portas 54320–54329 e 8083 antes de iniciar: não devem pertencer a outra escola ou stack. Verificar `SUPABASE_STACK` e quaisquer envs remotos/links antigos; não linkar projeto. A versão fixada declara alvo local padrão em db reset/test/advisors/gen types; use seletor explícito de stack onde aceito.

### A2. Stack e schema

```sh
sb start
sb status
sb migration list --stack mpp-backend-local
```

Esperado: stack saudável, API 127.0.0.1:54321, DB local 54322, project_id correto, Auth e PostgREST ativos. A saída status contém chaves; NÃO copie para chat, logs compartilhados ou Git. Se o stack já existe ou tem informação útil, **não resetar**. Somente depois de avisar Murilo, obter confirmação de que é descartável e realizar backup protegido de qualquer dado útil antes de reset, executar em stack exclusiva:

```sh
sb db reset --stack mpp-backend-local --no-seed
sb migration list --stack mpp-backend-local
sb db reset --stack mpp-backend-local --sql-paths seed.sql
sb test db --stack mpp-backend-local
sb db advisors --stack mpp-backend-local --type all --level warn --fail-on warn
sb gen types --stack mpp-backend-local --lang typescript --schema public,private > /tmp/mpp-db-types.ts
```

Esperado: onze migrations em ordem, sem seed automático; segundo reset coloca apenas fixtures sintéticas; oito suítes 01_integrity, 02_authorization, 03_administration, 04_academic_records, 05_family_reads, 06_security_catalog, 07_academic_history e 08_school_rules aprovadas (se CLI/TAP não aceitar algum arquivo, corrigir o harness e repetir; não reportar sucesso antes). Advisors sem alerta sem tratamento. Typegen bem-sucedido e arquivo não vazio; comparar com os tipos provisórios, revisar diferença e substituir somente com sucesso. Repetir typecheck/lint/test/build após typegen. Uma nova migration corretiva exige revisão própria.

### A3. Auth e REST (JWT assinado)

Com o stack confirmado descartável e seed fresco, em terminal privado:

```sh
read -rs -p 'ANON_KEY local: ' MPP_LOCAL_ANON_KEY; echo
read -rs -p 'SERVICE_ROLE_KEY local: ' MPP_LOCAL_SERVICE_ROLE_KEY; echo
export MPP_LOCAL_ANON_KEY MPP_LOCAL_SERVICE_ROLE_KEY
MPP_CONFIRM_DISPOSABLE=mpp-backend-local node scripts/mpp-auth-local.mjs
unset MPP_LOCAL_ANON_KEY MPP_LOCAL_SERVICE_ROLE_KEY
```

Esperado: login por senha de direção, professor, responsável, aluno e usuário sem papel (contas sintéticas aleatórias criadas pelo operador); cadastro público e anônimo rejeitados; metadata forjada não dá papel; provisão com JWT da direção, negação de outro aluno, lista/resumo familiar, revogação sem esperar expiração, logout. O script retém fixtures e revoga contas/vínculos de teste, não cria contas reais; não fornece senhas para E2E. Qualquer erro HTTP 5xx ou falha de autenticação é falha do gate. Chave administrativa é exclusiva do terminal local e nunca do navegador.

Complementar manualmente com JWT de contas sintéticas criadas no Auth local e vinculadas por direção; usar `/rest/v1/rpc/<nome>` com chave publicável local e bearer individual, sem registrar tokens. Replicar fixtures publicadas/draft de 04/05 **apenas** no ambiente descartável, não implementar regra de publicação real. Identidades independentes: direção, professor A e B, responsável A com dois filhos, responsável B, aluno separado, sem papel, pendente/revogado; anon sem JWT. Conferir:

| Operação | Resultado esperado |
|---|---|
| my_access; admin_snapshot/save/end; provision_verified_account | direção somente para gestão; sem papel/vínculo ativo nenhum acesso; sem elevação por metadata/IDs |
| my_teacher_classes/terms; teacher_records/attendance; save_grade_batch/save_attendance_draft/save_teacher_plan | turma/bimestre/disciplina autorizados; alheios negados; lote inválido não grava; conflitos 40001; replay não duplica |
| get_family_students; get_family_summary | somente filhos vinculados; aluno só próprio; outro filho, vínculo pendente/revogado e termo forjado negados; múltiplos filhos isolados |
| REST SELECT direto (colunas permitidas) | mesmo escopo que as policies, rascunho/finalizado/publicado corretamente filtrados para família |
| REST colunas sensíveis / schema private / read_student_notes / read_justification / plano interno | família sem conteúdo; consulta direta a coluna restrita rejeitada; private não exposto; anon rejeitado |
| POST/PATCH/DELETE de tabelas, status de tarefa pela família | negados, nenhuma mudança |
| Token anterior após revogação e logout | revogação do papel/vínculo impede leitura/escrita mesmo com JWT válido; testar refresh e Auth session revocation separadamente |

Se houver divergência entre RPC e REST direto, corrigir antes da produção. Testar publicação sintética e o ano civil vigente, inclusive transferência histórica sem sobrescrever registros.

### A4. E2E desktop/mobile e isolamento

```sh
npx playwright install --with-deps chromium
VITE_MPP_MODE=demo npm run build -- --outDir /tmp/mpp-demo-verified
VITE_MPP_MODE=real npm run build -- --outDir /tmp/mpp-real-verified
VITE_MPP_MODE=real npm exec vite -- build --mode offline --outDir /tmp/mpp-offline-verified
VITE_MPP_MODE=demo npm run test:browser
```

Esperado: plugin rejeita módulos de outro modo; demo/offline sem SDK, real sem fixtures. Os testes browser existentes são principalmente demo; `class-term-flow.spec.ts` ainda possui asserções dos módulos/pendências removidos. Tratar regressões/as asserções desatualizadas sem reintroduzir as funções. Não considerar E2E aprovado só porque build passou.

Executar real somente em origem separada/local: em terminal privado copiar .env.example para arquivo ignorado ou exportar VITE_MPP_MODE=real, VITE_SUPABASE_URL=http://127.0.0.1:54321 e VITE_SUPABASE_PUBLISHABLE_KEY **local** (nunca service_role), iniciar `npm exec vite -- --host 127.0.0.1 --port 5174`. Em outra origem, demo `VITE_MPP_MODE=demo npm exec vite -- --host 127.0.0.1 --port 5173`. Usar contas sintéticas próprias obtidas no item A3. Abrir Chrome desktop 1366x844 e mobile 390x844 e 320px. Testar foco/teclado, scroll, erro de rede (desconectar stack apenas na cópia controlada), seleção obrigatória turma/bimestre inclusive URL direta, salvar e recarregar, chamada coletiva+undo, ficha, cadastro, troca de filho/portal, revogação, logout e limpeza de estado/Storage. Verificar network e localStorage/sessionStorage sem dados acadêmicos no real; sem chamadas Supabase no demo. Confirmar login real falha fechado quando stack/config ausentes. Não registrar screenshots com dados reais. Build portátil e prévia estática somente em cópia descartável: `npm run build:live && npm run test:live`; esse comando modifica index.html/offline localmente, não commitar esses bundles sem revisão.

### A5. Concorrência e durabilidade

Com dois terminais psql 17 conectados **somente** a 127.0.0.1:54322, criar fixtures sintéticas com versão conhecida e capturar snapshot/contagem de auditoria antes. Usar JWTs reais via duas sessões REST independentes (ou dois psql com SET LOCAL ROLE/claims para isolar os locks adicionais; isto não substitui JWT). Disparar simultaneamente duas chamadas ao save_grade_batch (mesma versão, requests distintos), repetir para chamada, plano e admin_save, testar request id igual e revogação concorrente. Esperado: um commit, outro conflito/negação; lote inválido inteiro revertido, nenhum registro/auditoria duplicado; revogação serializada com mutação, resultado verificado por consulta. Testar encerramento/transferência sem mover histórico (transferência atômica avançada segue pendente). Exemplo: em dois consoles autenticados enviar os mesmos dados/expected_version alterando somente valor e request UUID, usar Promise.allSettled em duas conexões, reconsultar registros; guardar somente status/contagens. Não usar service role como prova de permissão.

Antes de restart criar registro sintético marcador por RPC e consultar tabelas/versões. `sb stop --project-id mpp-backend-local` (SEM --no-backup ou --all); `sb start`; autenticar de novo e verificar marcador, vínculos, auditoria e versões preservados. Esperado: dados persistem. Não executar reset como teste de persistência.

Backup local: usar armazenamento protegido fora do Git (umask 077, volume criptografado) e cliente PG17, conexão local confirmada com senha fornecida interativamente/arquivo de credenciais protegido, sem URI com senha no histórico. Exemplos somente local:

```sh
umask 077
# Definir BACKUP_DIR em volume criptografado fora do repositório.
mkdir -p "$BACKUP_DIR"
pg_dump -h 127.0.0.1 -p 54322 -U postgres -d postgres -Fc -f "$BACKUP_DIR/mpp-local.dump"
pg_dumpall -h 127.0.0.1 -p 54322 -U postgres --globals-only > "$BACKUP_DIR/globals.sql"
pg_restore --list "$BACKUP_DIR/mpp-local.dump" > "$BACKUP_DIR/catalog.txt"
sha256sum "$BACKUP_DIR/mpp-local.dump" "$BACKUP_DIR/globals.sql" > "$BACKUP_DIR/checksums.txt"
```

Esperado: backup inclui public/private, Auth e histórico de migrations; inventário também inclui configurações/roles necessárias; hash validado. Restore **apenas em instância nova e isolada** PG17/Supabase compatível, nunca no stack original: provisionar roles/extensões adequadas, conferir host/porta diferentes, revisar globals sem sobrescrever papéis gerenciados. Usar `pg_restore --exit-on-error -h 127.0.0.1 -p <porta-isolada> -U <operador> -d <banco-vazio> <dump>` apenas após confirmar destino vazio e pré-requisitos. Em stack Supabase nova, restaurar conforme guia oficial de backup/restore compatível com schemas gerenciados (não recriar por cima do Auth existente). Comparar contagens de dados, FK, RLS, permissões, versões e marcador, recuperar conta sintética e repetir Auth/REST no destino isolado. Registrar tempo, checksum e lacunas; se restore não funcionar ou for incompleto, **não avançar**. Definir RPO/RTO e retenção somente com direção.

## B. Remoto — homologação sintética exclusiva MPP (autorização de 01/01/2027)

**Decisão expressa de Murilo em 01/01/2027:** autorizado aplicar as 11 migrations da base `6e90941970c6eb3a476fb2870a8c63a891af0a8c` mais o registro `f40b9b8c8956e04514223800d5ca7256165e5228` no projeto exclusivo MPP, para homologação com contas e dados claramente sintéticos e apresentação 06/01/2027. A etapa A completa não é pré-requisito para esta homologação, mas continua obrigatória para uso real. Proibido inserir dados/alunos reais, abrir cadastro público de usuários reais, expor secrets, seed automático, reset, reparo de history, operação destrutiva, merge/deploy ou acessar Escola Peralta. O demo padrão permanece isolado.

1. Ref exato `rovvkmykqqbihfaimdlf` em toda operação. Antes de escrever, repetir inventário de projeto, schemas, tabelas, migrations e contagens não sensíveis. Se houver dado real ou divergência inesperada, parar. A configuração Auth e Data API deve ser verificada antes das contas; nenhuma alteração fora do escopo autorizado.
2. Exceção única ao backup: Murilo aceitou registrar o estado comprovadamente vazio em vez de dump/restauração (Docker/pg_dump/CLI ausentes). Este registro não é backup restaurável de infraestrutura gerenciada. Desde a primeira aplicação, qualquer futura alteração estrutural exige backup protegido e validado, conforme A5 e [guia oficial](https://supabase.com/docs/guides/platform/backups), incluindo Auth, histórico, configuração e Storage/Vault quando aplicável. Nunca guardar dump, conta/senha ou segredo no Git.
3. Evidência pré-aplicação de 01/01/2027: get_project retorna ACTIVE_HEALTHY, região us-west-2, PostgreSQL 17.12.0.012; list_tables(public/private) e list_migrations retornam arrays vazios. SELECT de catálogo no banco postgres (server_version 17.12) retorna zero auth.users, auth.identities, storage.buckets, storage.objects, vault.secrets (só contagem), public tables, public/private views e funções; schema private ausente. Schemas presentes: auth, extensions, graphql, graphql_public, pgbouncer, public, realtime, storage, vault. Consultas repetidas após f40b9b8; nenhum conteúdo sensível lido. Resultado verificável por repetição antes da aplicação, e este commit registra a linha de base histórica. Não há dump ou teste de restore nesta exceção.
4. Como CLI continua indisponível, listagem prévia pelo conector Supabase MCP, confrontada com os blobs Git exatos abaixo; não equivale a CLI --dry-run. Não executar SQL adicional de seed, testes ou comandos destrutivos. Aplicar cada migration original com apply_migration, na ordem, conferindo registro após cada operação. O MCP pode atribuir timestamp próprio ao histórico: registrar correspondência nome/hash ↔ versão remota; não reparar history, alterar arquivo ou repetir SQL para igualar timestamps. Antes de futura utilização da CLI, reconciliar a estratégia de migrations por procedimento revisado e backup, não rodar push às cegas.

   1. `20261231204958_identity_catalogs.sql` — blob Git `c7caf10d982b41413fe6b27a7cdbefad926fcaef`
   2. `20261231205005_academic_structure.sql` — blob Git `afa5929bfff07d93ca5e3e7b4309c9ae98697ab4`
   3. `20261231205012_grades_attendance.sql` — blob Git `2a3d4cf17320bffddc9626f71128757b7b4460a2`
   4. `20261231205019_planning_records_notices.sql` — blob Git `218b0a07d6e2f5a3d27d8c3e5cf997145e82b67d`
   5. `20261231210311_auth_authorization.sql` — blob Git `da494028fc2262e3de1b5b529746bcd10c45173b`
   6. `20261231210316_authorized_rpc.sql` — blob Git `27d18ae11655aacfc9d0c769a19f161f74cb1426`
   7. `20261231212113_administration.sql` — blob Git `95e60542373126aaad4a099bb90d2af76d010edb`
   8. `20261231214117_academic_records.sql` — blob Git `f33d0488cb992133ec6b7877765e254d857b6103`
   9. `20261231215208_family_reads.sql` — blob Git `bec28ea995c8c0ea2de5053bc151aac08e4a3801`
   10. `20270101014811_protect_academic_history.sql` — blob Git `672f1dab7014173e544f25d58c76b466535de3a8`
   11. `20270101043348_school_rules.sql` — blob Git `4afab3e79c9afe234ad56a6ef8fe3b5c0fce9b6d`

5. Pós-aplicação: validar 11 registros, 30 tabelas escolares/30 RLS, ausência de acesso direto anon, escrita direta autenticada, definer público ou private exposto; conferir owners/grants/views e advisors security/performance/health. Somente leitura, sem executar fixtures SQL 01–08 no remoto. Consultas de referência:

```sql
select schemaname, count(*) as tables, count(*) filter (where rowsecurity) as rls
from pg_tables where schemaname in ('public','private') group by schemaname;
select n.nspname, p.proname, p.prosecdef, p.proconfig,
       has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname in ('public','private') and p.prokind='f'
and (p.prosecdef or has_function_privilege('anon',p.oid,'EXECUTE'));
select has_schema_privilege('authenticated','private','USAGE') as private_usage,
       has_schema_privilege('anon','private','USAGE') as anon_private_usage;
select n.nspname,c.relname
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('public','private') and c.relkind in ('r','p')
  and (has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    or has_any_column_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,REFERENCES')
    or has_table_privilege('authenticated',c.oid,'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    or has_any_column_privilege('authenticated',c.oid,'INSERT,UPDATE,REFERENCES'));
```

   Validar Auth/REST com JWT real e três contas sintéticas de teste por procedimento administrativo suportado (não usar seed.sql/ script auth-local no remoto). Vincular somente identidade/aluno/turma/disciplina/calendário explícitos fictícios; cadastro/lançamento/chamada/fechamento/publicação pela RPC autorizada, família não vê nota antes de publicar e vê depois, com login separado. Usar chave publicável no cliente e credenciais somente em canal protegido; nunca service_role no frontend, nunca tokens/senhas no Git. Não inventar calendário oficial: usar período/datas sintéticas elegíveis. Registrar resultados reais, não confundir smoke com produção validada.
6. Contingência: falha em qualquer migration/verificação/fluxo → parar, não tentar operação destrutiva, registrar precisamente o último passo concluído e estado somente leitura. Nenhuma restauração/push corretivo sem planejamento, backup e autorização conforme regras acima. Não ativar frontend real publicado. Uso real depende de A completa, segurança operacional (MFA/primeira direção/convites/recuperação/revogação/anti-abuso), privacidade/retenção/região, calendário e decisões da direção, backup com restauração verificada, e autorização separada para merge/deploy/origem real.

## C. Apresentação — 06/01/2027 (demo)

**Objetivo:** apresentar experiência de uso, não simular que o backend real já está publicado. Não usar credenciais institucionais, dados de alunos reais ou liberar inscrições.

- [ ] Antes: fazer ensaio no notebook e celular, carregar portal em desktop/mobile e conferir fotos/fontes, preparar fonte íntegra da branch e build demo local (sem env real), carregar bateria e deixar alternativa offline/rede. No dia anterior, testar `npm ci`, `VITE_MPP_MODE=demo npm run build`, `VITE_MPP_MODE=demo npm exec vite -- preview --host 127.0.0.1` na raiz; também preparar uma cópia portátil via `npm run build:live` em uma cópia **fora do repositório de trabalho**, e abrir com `python -m http.server 4178 --bind 127.0.0.1` (não file://). Verificar todos os fluxos nos dois. Guardar capturas antigas/novas sem dados reais como plano C. Não expor dev server a rede.
- [ ] Mostrar site institucional e escolha do Portal Escolar; explicar que site público e portais são separados.
- [ ] Professor demo: selecionar conta fictícia e turma mesmo quando única; escolher bimestre; abrir notas por disciplina, demonstrar lançamento fictício e chamada coletiva preservando faltas/justificativa e desfazer; ficha do aluno, resultado ilustrativo, planejamento/calendário. Não usar central de pendências nem grade removida.
- [ ] Direção demo: mostrar cadastros e acompanhamento disponíveis na demonstração; se alguma ação não tiver equivalente demo, explicar como escopo real preparado e não improvisar em produção.
- [ ] Família demo: quatro ações Notas/Faltas/Tarefas/Avisos; dados fictícios e navegação intuitiva; explicar que no modo real será exigida conta/vínculo verificado e somente publicações serão visíveis. Sem promessa de status de tarefa editável.
- [ ] Explicar segurança sem exagero: onze migrations aplicadas à homologação MPP, 30/30 RLS, login real de três contas fictícias, cadastros/vínculos e notas draft verificados com JWT real; chamada falhou por permissão, fechamento/publicação e visão pós-publicação pendentes; backup restaurável/durabilidade continuam não comprovados. O real não foi publicado no frontend. Dados demo não persistem como banco real.
- [ ] Plano B: se site estiver sem rede, usar o build demo local/portátil previamente ensaiado; se alguma tela falhar, voltar ao Portal Escolar, usar nova sessão e mostrar capturas previamente verificadas. Não trocar para real, não aplicar migrations, nem introduzir dados reais para consertar em reunião.
- [ ] Registrar decisões da direção: regras oficiais de nota, pesos, recuperação, aprovação, frequência/justificativas, fechamento, calendário e transferências; publicação e visibilidade, parecer infantil, administrador inicial, MFA/convites/recuperação/revogação, política de privacidade e gestão de dados (retenção, incidentes, região, imagens), backup/restore, RPO/RTO. Sem estas decisões não prometer boletim oficial, acesso real, persistência garantida, prazo de deploy ou conformidade de privacidade.

Referências oficiais consultadas: [CLI](https://supabase.com/docs/reference/cli/introduction), [Data API e grants](https://supabase.com/docs/guides/api/securing-your-api), [backups](https://supabase.com/docs/guides/platform/backups), [changelog](https://supabase.com/changelog.md). As opções da CLI 3.8.0 acima foram conferidas via --help na etapa 7. Na etapa 10, usou-se o conector MCP e Auth/REST real, não CLI; resultados e mapeamento no diário.
