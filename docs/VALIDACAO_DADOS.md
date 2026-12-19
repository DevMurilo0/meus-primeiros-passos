# Validação de dados institucionais

Consulta em 21/10/2026. Esta é uma proposta comercial independente, não um site oficial aprovado.

## Dados identificados em fontes públicas

| Informação                                              | Evidência e fonte                                                                                                     | Limite da verificação                                                                               |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Nome: Escola Meus Primeiros Passos                      | Briefing e [perfil informado](https://www.instagram.com/escola_meus_primeiros_passos/)                                | Nome fornecido pelo solicitante e presente no resultado indexado do perfil exato.                   |
| Gravatá — PE                                            | Biografia indexada do mesmo perfil: “Gravatá - PE”                                                                    | Confirmar diretamente com a direção antes da publicação. Não foi possível ler o perfil completo.    |
| Educação Infantil ao 5º ano                             | Biografia indexada: “Educação Infantil ao 5º ano”                                                                     | Fundamenta somente as etapas, não a disponibilidade, idades, horários ou turmas reais.              |
| “Aprender com amor e propósito”                         | Biografia indexada do perfil exato                                                                                    | Mensagem transcrita da fonte; não representa uma metodologia verificada.                            |
| Comunicação sobre experiências, aprendizagem e memórias | Trecho público indexado do perfil exato                                                                               | Inspiração para a redação editorial; não prova uma metodologia.                                     |
| Evento familiar                                         | [Publicação indexada: Corrida do Dia dos Pais](https://www.instagram.com/escola_meus_primeiros_passos/p/DcHTwb2JL3T/) | Apenas título/trecho acessível; não há galeria local ou afirmação de calendário recorrente no site. |
| Canal de contato                                        | URL do Instagram e WhatsApp fornecidos pelo solicitante                                                                           | Contato pelo WhatsApp informado (81 99421-9573); publicações e conteúdo pelo Instagram.                                   |

A primeira consulta foi feita com pesquisa pública indexada; uma investigação posterior encontrou mídias servidas nos embeds públicos das publicações do perfil exato da escola. Os arquivos selecionados foram convertidos para WebP e registrados em inventário local. Foram descartados perfis `@escolaempp`, páginas de Salvador e de Saúde/BA: não há vínculo comprovado com o perfil fornecido.

## Pendências de confirmação

- Razão social, endereço completo da unidade 02, e-mail, responsáveis e canais adicionais.
- Etapas efetivamente oferecidas no período de implantação, idades, horários, vagas e serviços.
- História institucional, equipe, documentos pedagógicos, metodologia e características dos espaços.
- O logotipo foi fornecido diretamente pelo solicitante e está incorporado em `public/assets/brand/logo-mpp.png`. Permanecem pendentes um manual de marca, versão vetorial/alta resolução e confirmação da paleta e tipografia institucionais. A composição do site segue sendo uma proposta visual independente.
- Aprovação da redação editorial. Imaginar, explorar e conviver são temas conceituais, não serviços ou métodos afirmados.
- Confirmar com a instituição a disponibilidade de arquivos originais de maior qualidade e os termos de uso final. O solicitante informou autorização institucional para o projeto, mas autorizações individuais de imagem de pessoas identificáveis, especialmente crianças, devem ser confirmadas antes de divulgação pública.

## Imagens e direitos

**Fotografias reais de publicações públicas da instituição foram incorporadas.** Há nove arquivos WebP principais, com versões menores, em `public/assets/school/`. A galeria institucional exibe seis; outros três apoiam o hero e a seção de descobertas. A origem, o slide, os recortes e o contexto estão em `public/assets/school/inventory.json`. Não há hotlinks, fotografias da Escola Peralta ou imagens genéricas apresentadas como sendo da escola.

As ilustrações SVG são autorais, produzidas em código em `src/components/Illustration.tsx`, com legenda conceitual. Não representam os espaços reais. O símbolo em `Brand.tsx` e o favicon são criações provisórias para a proposta. Os arquivos de fontes ficam em `public/fonts`, com licenças OFL.

Para qualquer imagem adicional, registrar fonte, autoria, autorização e escopo no inventário, gerar formatos responsivos e revisar os recortes. O responsável pelo projeto informou que possui autorização institucional para uso do material; isso não substitui a conferência das autorizações individuais das pessoas identificáveis, sobretudo crianças, antes de publicar o site ou o PDF. Evitar subir originais ao repositório sem necessidade.

### Publicações de origem confirmadas

- Semana Maluca: https://www.instagram.com/p/DeeZjW_IN4A/ — colagens, cabelo criativo e mochilas.
- Corrida do Dia dos Pais: https://www.instagram.com/p/DcHT8nZCUxI/ — crianças e famílias em atividade.
- Atividade Cor Azul, Infantil I: https://www.instagram.com/p/DJ6myLjgebw/ — capa indexada.

**Ainda pendente:** confirmação de logotipo/manual de marca, endereço exato, contatos adicionais e liberação das imagens para distribuição pública.

## Dados demonstrativos

54 alunos, três turmas (1º, 2º e 3º anos), professora Marina Oliveira, notas, frequências e atividades são inteiramente fictícios. Nomes das turmas e distribuição de turnos não descrevem a operação real. A média aritmética simples é apenas ilustrativa e não constitui regra acadêmica da escola. O painel usa a data de referência fixa 21/10/2026 e a identifica como agenda ilustrativa. Os dados ficam em `src/features/demo/data.ts` e as informações institucionais em `src/config/school.ts`.


## Localização e mapa incorporado — verificação adicional (21/10/2026)

- Diretório [Locais do Brasil — Boa Vista, Gravatá](https://www.locaisdobrasil.com.br/bairro/boa-vista/gravata-pe?pagina=5) divulga **Rua São Sebastião, 59 — Boa Vista, Gravatá — PE, CEP 55644-130** para a Escola Meus Primeiros Passos.
- [Varejão do Estudante](https://www.varejao.com.br/ListaEscolas.aspx?argumento=Escola) confirma a **Rua São Sebastião** para a escola em Gravatá, sem número.
- A ficha de localização do provedor de mapas consultado também menciona **Rua Manoel Bezerra de Lima, 59** na linha principal, divergente dos diretórios. Há ainda registro de unidade **anexo** em Rua Djalma Pereira de Lima em listagem distinta, que não deve ser confundida com o endereço principal.
- O rodapé exibe o endereço corroborado pelos diretórios, **com aviso para confirmar a visita**. O iframe e o link externo pesquisam o nome completo da escola e Gravatá, sem fixar coordenadas supostamente exatas.
- Não converter esses dados em informação institucional definitivamente validada sem confirmação da escola.

### Revisão de nitidez da marca
O original versionado tem 130 × 107 px e entrou no commit `53bbf95445165aa2936233e81221e749615eed7a`. A comparação incluiu o PNG, o WebP bicúbico de 390 × 321 px e ampliações de 260 × 214 px com filtros Mitchell e Lanczos. No tamanho exibido no rodapé, a leitura dos pequenos dizeres apresentou diferenças discretas. A página usa o PNG fornecido. A versão institucional vetorial ou de alta resolução continua pendente.

### Perfil da direção na demonstração
O portal usa “Direção · perfil de demonstração”, sem nome real ou atribuição de cargo pedagógico. O perfil e suas credenciais são fictícios.

### Nomenclatura de séries (16/12/2026)
- Lista de materiais da unidade Boa Vista, https://www.varejao.com.br/ListaEscolas.aspx?argumento=Escola : Jardim I, II, III e 1º ao 5º ano. A listagem do anexo https://varejao.com.br/escola.aspx?esc_id=11353 utiliza os mesmos nomes.
- Portaria SEE nº 5247, de 10/10/2014, publicada em 11/10/2014: autorização do 1º ao 5º ano, mesmo endereço; https://www.escavador.com/diarios/550139/DOEPE/poder-executivo/2014-10-11?page=14 . Cadastro https://www.escol.as/328187-instituto-educacional-alfredo-ricardo-do-nascimento indica pré-escola e anos iniciais.
- O inventário anterior registra publicação institucional com a expressão Infantil I. Não foi possível reabrir o Instagram nesta consulta. Jardim I–III é a nomenclatura de referência no cadastro e filtros, aceitando Infantil I–III como variação. Confirmar nomenclatura interna atual, turnos, quantidade de turmas e eventual creche com a direção. Não foram criados novos registros fictícios nesta revisão.

### Conferência de oferta escolar
Varejão, unidade Boa Vista (https://varejao.com.br/escola.aspx?esc_id=72) e anexo (https://varejao.com.br/escola.aspx?esc_id=11353), indexam os nomes Jardim I–III e anos iniciais. Não foi possível abrir integralmente as páginas nesta consulta. O cadastro escolar INEP 26351625, reproduzido em https://www.escol.as/328187-instituto-educacional-alfredo-ricardo-do-nascimento (Censo 2024) e https://www.infoschools.net/brasil/gravata/instituto-educacional-alfredo-ricardo-do-nascimento-gravata-pe (Censo 2025), aponta Educação Infantil e Ensino Fundamental. A Portaria SEE 5247/2014 confirma 1º ao 5º ano. A nomenclatura de referência é provisória; turnos e turmas paralelas reais não foram confirmados. Não se adicionaram turmas reais ficticiamente.

### Decoração do hero (dezembro de 2026)

- `public/assets/decorations/{rainbow,kite,pencils,stars}.webp`: ilustrações conceituais originais geradas para o projeto com ImageGen (arco-íris, pipa, lápis e estrelas em papel recortado, paleta institucional, fundo transparente). Não são fotografias ou registros da escola; são decorativas, com texto alternativo vazio.
- A fotografia real da Semana Maluca foi preservada, usando somente uma moldura circular responsiva em CSS. Nenhum arquivo fotográfico da escola foi alterado.

### Duas unidades — confirmação por material da escola
- Captura do destaque de Instagram “Localizações”, datado de 15/09/2025, fornecida pelo responsável em 18/12/2026: Escola 01 — Rua São Sebastião nº 59, Boa Vista; Escola 02 — Loteamento Village da Serra, próximo ao Bar da Salada, em Gravatá. Substitui a apresentação de uma única unidade.
- A Escola 02 não tem número ou coordenadas no material. O mapa pesquisa a referência divulgada, sem fixar um pino exato como se fosse o prédio da escola. Os links utilizam os dados de cada unidade, e o mapa interativo é carregado sob demanda.
- `public/assets/brand/logo-mpp-colorido.webp`: imagem em alta definição (1465 × 1073 px, fundo transparente) enviada pelo solicitante em 18/12/2026. Substitui a restauração anterior e foi incorporada sem modificação dos pixels. O arquivo de 130 × 107 px original e o favicon foram preservados.

### Canais de comunicação e conteúdo — 18/12/2026
- WhatsApp informado diretamente pelo solicitante: (81) 99421-9573. Os atalhos de conversa, contato, visita e informações sobre turmas abrem `https://wa.me/5581994219573`. Registros, fotos e vídeos abrem o perfil ou a publicação original no Instagram. Rotas físicas continuam no Google Maps.
- O perfil do Instagram exigiu login nesta consulta. O solicitante optou por aproveitar o acervo local já verificado, sem novos downloads ou imagens de outras escolas. A capa da atividade Cor Azul (Infantil I), já existente no projeto, agora integra a galeria sob “Atividades em sala”, com link direto para a publicação original. A capa é divulgada como vídeo externo, não arquivo de vídeo local. Não foram acrescentadas alegações sobre programas ou atividades não verificadas.


### Renovação do acervo fotográfico — 18/12/2026
- O perfil incorporado público oficial permitiu verificar seis novas publicações. Foram incorporadas cinco fotografias e uma fotografia extraída da capa do reel de confraternização; todas as fontes individuais estão no inventário. A foto do abraço deixa de ser exibida na homepage, galeria e cartão Open Graph. A galeria mantém seis fotos, com duas novas atividades em sala. Validar autorizações individuais das pessoas identificáveis antes da divulgação pública.

### Portal Escolar — 19/12/2026
- A seleção de acesso em `/portal-escolar` oferece professor (rota histórica `/portal`) e aluno/responsável (`/portal-aluno`). As rotas de gestão dos professores são preservadas.
- O perfil do aluno, notas, frequência, atividades e avisos são dados fictícios independentes em `src/features/family/data.ts`. As médias e porcentagens são calculadas sobre os valores de exemplo; não representam critérios de aprovação, eventos reais ou dados de crianças matriculadas. Não há autenticação, persistência, vinculação de responsáveis ou integração com os lançamentos do professor nesta etapa.
