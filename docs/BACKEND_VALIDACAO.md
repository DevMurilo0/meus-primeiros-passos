# MPP — roteiro de validação final e apresentação

**31/12/2026 — etapa 7. Plano, não autorização nem certificação de produção.** O único projeto hospedado previsto é `rovvkmykqqbihfaimdlf`; stack local `mpp-backend-local`. A etapa 7 não operou no Supabase remoto, na Escola Peralta, na main ou na Vercel. Nenhum dado real deve ser usado. O modo demo é padrão e o real não tem fallback. Consulte [diário](BACKEND_STATUS.md), [arquitetura](BACKEND_ARQUITETURA.md) e [README do Supabase](../supabase/README.md).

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

## B. Remoto — somente roteiro, NÃO executar agora

Nenhum comando abaixo foi executado. Nem leitura do dashboard remoto nesta etapa. **Todo acesso remoto depende de autorização expressa de Murilo**, em particular inventário, backup, dry-run, aplicação e configuração. Não presumir autorização de merge/deploy. Não executar seed, reset, reparo de migration history, downgrade destrutivo ou restore sobre produção. Nunca Escola Peralta.

1. Gate: A concluído e registrado, nenhum achado crítico/alto sem tratamento, regras/autorização institucional, ambiente separado, primeira direção verificada, MFA para direção e operações privilegiadas, convites/reset/revogação/anti-abuso, privacidade e região aprovadas. Confirmar plano e recursos de backup; se não há restore isolado viável, parar.
2. Com autorização **de leitura/backup**, conferir organização/nome e ref exato **rovvkmykqqbihfaimdlf** no Dashboard MPP. Não usar projeto selecionado implicitamente. Conferir versão PG, Auth (signup/anonymous desativados), Data API (private nunca exposto; auto-grant desativado), tabela de migrations, schemas e infraestrutura; registrar contagens não sensíveis, RLS, grants, owners e views; não copiar dados de alunos/chaves. `sb migration list --remote=rovvkmykqqbihfaimdlf` e consulta somente leitura após autorização. Se já houver dados/schema ou divergência de history, parar e perguntar; a consulta anterior do diário é histórica, não prova estado atual.
3. Backup prévio com acesso restrito: inspecionar backups mantidos pelo plano, gerar backup lógico protegido do banco/roles/dados incluindo Auth e histórico de migrations, configuração Auth/Vault/Storage separados quando existirem. Seguir [guia oficial de backups](https://supabase.com/docs/guides/platform/backups) e [backup/restore por CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore). A CLI db dump padrão não é backup completo: por padrão é schema, pode excluir schemas gerenciados, segredos e dados; não presumir que Auth ou Storage estão recuperáveis. Com ref explícito e autorização, conferir `sb db dump --help`, usar `sb db dump --remote=rovvkmykqqbihfaimdlf --role-only --file <arquivo-protegido>`, dump schema e `--data-only` separados, verificar alcance e complementar por método suportado para Auth, histórico, objetos Storage e configurações. Não guardar dumps/credenciais no Git. Testar restauração isolada autorizada, nunca no remoto MPP; não criar hospedagem adicional sem autorização. Restaurar, conferir checksum, registros, contas, permissões e smoke; registrar RPO/RTO/resultados antes de pedir aplicação.
4. Após backup validado e autorização de dry-run, executar `sb db push --remote=rovvkmykqqbihfaimdlf --dry-run --skip-vault`. Conferir que não usa include-seed, include-all nem include-roles, nenhuma alteração em Vault, e que as únicas migrations faltantes são o sufixo esperado da lista, sem lacunas:

   1. 20261231204958_identity_catalogs.sql
   2. 20261231205005_academic_structure.sql
   3. 20261231205012_grades_attendance.sql
   4. 20261231205019_planning_records_notices.sql
   5. 20261231210311_auth_authorization.sql
   6. 20261231210316_authorized_rpc.sql
   7. 20261231212113_administration.sql
   8. 20261231214117_academic_records.sql
   9. 20261231215208_family_reads.sql
   10. 20270101014811_protect_academic_history.sql
   11. 20270101043348_school_rules.sql

   Testes 01–08 e seed.sql **não são migrations**. Revisar saída com Murilo. Somente se ele autorizar expressamente a aplicação do conjunto apurado, em janela aprovada e sem uso real concorrente, confirmar ref/dry-run novamente e executar `sb db push --remote=rovvkmykqqbihfaimdlf --skip-vault`. Não executar nesta etapa. CLI executa o sufixo faltante em ordem; não manipular history para forçar.

5. Pós-aplicação autorizada: conferir migration list e resultados com consultas somente leitura abaixo (A1/A2/06 são verificações locais; não rodar fixtures/test db no remoto). Esperado: 30 tabelas escolares com RLS, nenhum definer público, nenhum EXECUTE anon para funções escolares, nenhuma coluna/tabela acadêmica acessível anon ou escrita direta autenticada, private sem USAGE. Conferir com inventário dos objetos criados pelas migrations, pois Supabase pode incluir objetos gerenciados adicionais; investigar qualquer diferença em vez de revogar permissões de extensões inadvertidamente.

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

   Advisors remotos somente com autorização; nenhum seed, fixture ou script auth-local no remoto. Smoke em origem de teste separada com contas autorizadas especificamente e sem dados reais; confirmar permissão negativa com JWT, sem expor chaves. Antes de habilitar usuário ou dados reais, gates de privacidade/MFA/contas/backups. Configuração Vercel, merge, deploy e domínio real exigem autorização **separada**; não mudar o site demo.

6. Contingência: falha em qualquer gate/SQL → parar, impedir novas gravações/ativação do real, manter demo independente, registrar migration aplicada e erro sem PII, inventariar estado somente se autorizado. Não repetir automaticamente, não apagar tabelas, não resetar, não reparar history sem diagnóstico. Preferir migration corretiva aditiva revisada e testada local. Se for necessário restaurar, testar cópia isolada do backup, comparar diferenças desde o backup, planejar reconciliação das gravações posteriores; restauração/roll-forward em produção só após autorização específica, janela e validação da direção/Murilo. Retorno ao frontend anterior não reverte dados. Se houver suspeita de vazamento, acionar responsável pelo incidente, preservar evidências e rotacionar credenciais/sessões conforme plano aprovado.

## C. Apresentação — 06/01/2027 (demo)

**Objetivo:** apresentar experiência de uso, não simular que o backend real já está publicado. Não usar credenciais institucionais, dados de alunos reais ou liberar inscrições.

- [ ] Antes: fazer ensaio no notebook e celular, carregar portal em desktop/mobile e conferir fotos/fontes, preparar fonte íntegra da branch e build demo local (sem env real), carregar bateria e deixar alternativa offline/rede. No dia anterior, testar `npm ci`, `VITE_MPP_MODE=demo npm run build`, `VITE_MPP_MODE=demo npm exec vite -- preview --host 127.0.0.1` na raiz; também preparar uma cópia portátil via `npm run build:live` em uma cópia **fora do repositório de trabalho**, e abrir com `python -m http.server 4178 --bind 127.0.0.1` (não file://). Verificar todos os fluxos nos dois. Guardar capturas antigas/novas sem dados reais como plano C. Não expor dev server a rede.
- [ ] Mostrar site institucional e escolha do Portal Escolar; explicar que site público e portais são separados.
- [ ] Professor demo: selecionar conta fictícia e turma mesmo quando única; escolher bimestre; abrir notas por disciplina, demonstrar lançamento fictício e chamada coletiva preservando faltas/justificativa e desfazer; ficha do aluno, resultado ilustrativo, planejamento/calendário. Não usar central de pendências nem grade removida.
- [ ] Direção demo: mostrar cadastros e acompanhamento disponíveis na demonstração; se alguma ação não tiver equivalente demo, explicar como escopo real preparado e não improvisar em produção.
- [ ] Família demo: quatro ações Notas/Faltas/Tarefas/Avisos; dados fictícios e navegação intuitiva; explicar que no modo real será exigida conta/vínculo verificado e somente publicações serão visíveis. Sem promessa de status de tarefa editável.
- [ ] Explicar segurança sem exagero: onze migrations, RLS, RPC auditada, testes locais; real ainda não publicado nem verificado com Auth/REST oficial, backup/durabilidade não comprovados. Dados demo não persistem como banco real.
- [ ] Plano B: se site estiver sem rede, usar o build demo local/portátil previamente ensaiado; se alguma tela falhar, voltar ao Portal Escolar, usar nova sessão e mostrar capturas previamente verificadas. Não trocar para real, não aplicar migrations, nem introduzir dados reais para consertar em reunião.
- [ ] Registrar decisões da direção: regras oficiais de nota, pesos, recuperação, aprovação, frequência/justificativas, fechamento, calendário e transferências; publicação e visibilidade, parecer infantil, administrador inicial, MFA/convites/recuperação/revogação, política de privacidade e gestão de dados (retenção, incidentes, região, imagens), backup/restore, RPO/RTO. Sem estas decisões não prometer boletim oficial, acesso real, persistência garantida, prazo de deploy ou conformidade de privacidade.

Referências oficiais consultadas: [CLI](https://supabase.com/docs/reference/cli/introduction), [Data API e grants](https://supabase.com/docs/guides/api/securing-your-api), [backups](https://supabase.com/docs/guides/platform/backups), [changelog](https://supabase.com/changelog.md). As opções da CLI 3.8.0 acima foram conferidas via --help; nenhum comando de acesso remoto foi executado.
