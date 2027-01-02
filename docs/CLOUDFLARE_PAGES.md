# Cloudflare Pages — MPP

**Escopo:** homologação exclusivamente sintética para a apresentação de 06/01/2027. Não usar alunos, responsáveis ou contatos reais. O modo demo permanece padrão e separado na Vercel ([Portal Escolar](https://escolampp-phi.vercel.app/portal-escolar)). Não alterar a Escola Peralta.

## Estado confirmado em 02/01/2027

- Portal de homologação: [mpp-homologacao.pages.dev](https://mpp-homologacao.pages.dev/), projeto Pages `mpp-homologacao`, branch de origem `backend/mpp`, deploy do commit `10754c0` (projeto/branch/commit confirmados por Murilo). As rotas `/portal-escolar`, `/portal` e `/portal-aluno` foram abertas no navegador e exibiram a seleção de acesso restrito e os formulários de login real. A prova Auth/REST completa com as três contas sintéticas consta no diário; o carregamento dos formulários não equivale a uma nova prova autenticada da UI.
- **Supabase correto e exclusivo da MPP: `rovvkmykqqbihfaimdlf`. URL: `https://rovvkmykqqbihfaimdlf.supabase.co`.** Usar somente a chave Publishable pertencente a esse mesmo projeto, configurada na Cloudflare conforme confirmado por Murilo. Nenhuma chave é registrada no Git. Não usar URL/chave de outro projeto.
- O plano B permanece na [Vercel](https://escolampp-phi.vercel.app/portal-escolar), confirmado com aviso de demonstração. A publicação real não autoriza usar dados reais.

## Criar projeto separado (roteiro de referência)

1. Acessar o painel Cloudflare da conta de Murilo, em **Workers & Pages → Create → Pages → Connect to Git**. Autorizar somente o GitHub/repositório `DevMurilo0/meus-primeiros-passos`. Criar projeto Pages exclusivo da MPP (sugestão: `mpp-homologacao`); não reutilizar projetos existentes. A URL final será a exibida pelo painel.
2. Configurar branch de produção inicialmente `backend/mpp`, framework Vite/React (ou None), diretório raiz padrão, **build command `npm run build:pages`**, **build output directory `dist`**. Desativar deploy automático de previews de outras branches se não necessário.
3. Em variáveis de ambiente do projeto Pages para Production, configurar:

| Nome | Valor |
|---|---|
| `NODE_VERSION` | `24.24.0` (Node usado na validação local; mínimo do projeto 22.18.0) |
| `VITE_MPP_MODE` | `real` |
| `VITE_SUPABASE_URL` | `https://rovvkmykqqbihfaimdlf.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave atual **Publishable** (`sb_publishable_…`) do projeto MPP, copiada do painel Supabase; não registrar neste repositório. |

Nunca usar chave secret, service_role, JWT administrativo ou senha no Vite/Pages/Git. O prefixo VITE_ é público no bundle. Deixar a Vercel em demo (sem variável real). Não cadastrar usuários reais.
4. Deploy. O build valida modo, URL exclusiva e formato da chave antes de compilar, sem fallback demo. A saída contém `dist/index.html` e não contém `dist/404.html`: o Pages usa seu fallback SPA padrão para rotas BrowserRouter, inclusive /portal, /portal-escolar e /portal-aluno. Não criar um redirect genérico que possa interferir nos assets. O build também cria `dist/_headers` com `X-Robots-Tag: noindex, nofollow` para a homologação (não substitui autenticação).
5. Anotar URL e commit efetivamente publicados. Abri-los diretamente e recarregar /portal-escolar, /portal, /portal-aluno; verificar console/rede sem erros, indicação de homologação real, logout/estado vazio/erro, e login das três contas sintéticas existentes (credenciais fora do Git). Conferir direção (cadastros e publicação), professor (turma, bimestre, notas/chamada) e responsável (nota 7 e frequência justificada 100% já publicadas no fluxo Auth/REST). Não reabrir ou alterar dados publicados só para demonstrar. Verificar demo na Vercel separadamente.
6. **Somente após prova no ar**, realizar merge autorizado de backend/mpp para main. A configuração do Pages pode continuar na branch já comprovada; para adotar main como branch de produção futuramente, confirmar no painel a mesma URL e chave publicável, validar novo deploy no mesmo projeto e revalidar portal real e demo. Se falhar, manter deploy real comprovado, não tocar no banco; usar a demo Vercel como plano B. Registrar hash/URL/resultados no diário.

## Validação local sem publicar

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build # demo, sem VITE_MPP_MODE=real
# Configure as três VITE_* da tabela na sessão de shell, fora do Git.
npm run build:pages
```

`build:pages` exige as variáveis explícitas no ambiente de execução (não lê credenciais de arquivos locais). O build comum e offline continuam demo por padrão. O deploy é realizado pelo Pages a partir do Git, sem credencial Cloudflare no código.

Referências oficiais: [Configuração de build](https://developers.cloudflare.com/pages/configuration/build-configuration/), [Integração Git](https://developers.cloudflare.com/pages/configuration/git-integration/), [Servir páginas e fallback SPA](https://developers.cloudflare.com/pages/configuration/serving-pages/), [Headers](https://developers.cloudflare.com/pages/configuration/headers/).
