# Revisão da navegação e performance

- Cabeçalho horizontal: cinco destinos institucionais, acesso ao portal e menu oculto acima de 1000 px. O diálogo mobile usa semântica nativa, trava de rolagem, foco, Escape, clique externo, fechamento por seleção e saída animada.
- Marca: preservado o original de 130 × 107 px. A ampliação de 390 × 321 px é derivada, com filtro de nitidez moderado; não é fonte vetorial ou nova arte.
- Performance: portal em chunk sob demanda, loops fora da tela pausados, entradas fotográficas usando transformação e opacidade, prioridade de rede concentrada na foto principal, efeitos de ponteiro limitados a um frame.
- Validação: testes de cabeçalho nas nove larguras solicitadas, interação e axe no menu, testes do index.html em servidor estático e navegação do portal. Capturas existentes de 1440/390 px permanecem automatizadas.
- O workflow coleta auditoria npm sem atualizar dependências e medições de laboratório antes/depois em Chromium, cache frio, perfil desktop e mobile com CPU 4× e rede limitada. Também tenta Lighthouse mobile. Consulte os artefatos do workflow. A maior interação observada não equivale ao INP de campo; nenhuma meta é considerada atingida sem medição.
- Não foram alterados backend, dados demonstrativos ou Escola Peralta.

## Primeira medição (workflow 49503512211)
- Desktop, rede local: LCP 264 → 284 ms; CLS 0,0287 → 0,0285.
- Mobile, CPU 4× e rede 1,6 Mbps: LCP 4.888 → 4.872 ms; CLS 0,0431 → 0,0430; carregamento 3.447 → 3.006 ms; JS transferido 363.775 → 304.941 bytes; maior interação observada 56 → 80 ms (não INP).
- Lighthouse mobile: performance 75, acessibilidade 100, LCP 6,46 s, CLS 0,043, TBT 66 ms. LCP ainda não atende à meta. A foto principal foi o elemento LCP; a descoberta tardia e a espera de renderização foram os maiores fatores. A revisão seguinte antecipa essa foto, elimina a animação de entrada dela, substitui o preload de Fraunces por Red Hat Display e otimiza a logo em WebP.
- Auditoria npm: 10 alertas (7 moderados, 2 altos, 1 crítico). Crítico: cross-spawn transitivo, avisos relativos a execução de comandos no Windows. Altos: react-router e react-router-dom (avisos incluindo SSR e desserialização). Não se presume ausência de risco; nenhuma atualização automática foi aplicada. O portal é uma SPA sem SSR/backend e a investigação/atualização compatível das dependências permanece necessária.
- 34/35 testes browser passaram; a falha era a contagem de links do rodapé após adição redundante de contato. O link duplicado foi removido do rodapé, preservando o novo destino no cabeçalho e no menu.

Ajuste de inspeção visual: botão mobile com dimensões intrínsecas para manter o texto e o ícone dentro da borda; teste de contenção em todas as larguras móveis. A flor interativa recebe nome acessível que inclui o texto visível. A foto principal recebe variantes de 400 e 900 px derivadas do mesmo WebP, antecipadas pelo preload responsivo correspondente.

## Revisão de 15 de dezembro de 2026

A cópia aberta localmente estava em `a4c0740`, 12 commits atrás da `main`, e continha uma pasta `offline/` não rastreada. O módulo antigo abriu em Chromium sem erro de console, mas mostrou quatro destinos institucionais e o hambúrguer ao lado do botão do portal em 1366 × 768. O Live Server retornou respostas revalidáveis. Um problema de cache, por si só, não foi necessário para reproduzir a diferença.

O commit remoto `7bbc4dd` só trazia documentação, capturas e relatórios. Os bundles que ele servia chegaram em `0bbbf80`. A inspeção da prévia remota confirmou navegação horizontal em 1280/1366 px, cinco links institucionais, diálogo mobile, ícones contextuais, preload responsivo e portal sob demanda. Ainda havia um efeito de recorte e desfoque no próprio elemento da foto LCP, mesmo com a animação da moldura desativada. As animações do menu também retinham a transformação final e interferiam no hover.

A revisão concentrou as regras do cabeçalho em `navigation.css`, validou o corte de 960 px e refez o painel mobile. Removeu o arquivo intermediário de CSS e o de JavaScript. O HTML institucional agora é gerado durante o build, com referências diretas aos bundles com hash e hidratação das interações em React. A navegação estática do portal continua por hash e foi testada ao entrar, recarregar e navegar entre telas. O fluxo de CI compara os compilados versionados com o resultado do build. Isso permite publicar fonte e saída estática no mesmo commit.

A foto da corrida preserva o arquivo WebP original e usa variantes AVIF no hero, com fallback WebP. A Red Hat Display usa WOFF2, com preload da URL efetivamente usada pelo CSS. O título e a foto principal aparecem sem animação de entrada. O movimento decorativo continua com a pausa fora da tela, e os links usam feedback de cor e fundo sem deslocar o layout.

A auditoria de dependências passou de 10 alertas para zero. Foram resolvidos `cross-spawn` 7.1.2 no ambiente de lint (avisos de injeção de comandos e argumentos no Windows), `react-router-dom` e `react-router` 7.18.7 (avisos de SSR e desserialização) e `typescript-eslint` 8.76.0 com seus subpacotes e `minimatch` 11.0.13 (problemas no processamento de padrões). A atualização respeitou as versões principais do projeto.

As [capturas e verificações por largura](apresentacao/revisao-live-server/) foram feitas na implementação de Live Server da extensão instalada. A inspeção incluiu o menu em telas estreitas, a galeria com todas as fotos carregadas, o cartão original da marca e a demonstração do portal.

### Performance antes e depois

Comparação entre a prévia de `7bbc4dd` e o build de publicação. Cada coluna representa uma execução local por perfil no Chromium, servida pelo Live Server. O Lighthouse 12.8.2 usou o perfil mobile padrão simulado. A medição separada via CDP usou cache frio, CPU 4×, latência de 100 ms e 1,6 Mbps de download no mobile.

| Métrica | Antes | Publicação |
| --- | ---: | ---: |
| Performance Lighthouse mobile | 73 | 86 |
| Acessibilidade Lighthouse mobile | 100 | 100 |
| FCP Lighthouse mobile | 2,16 s | 1,22 s |
| LCP Lighthouse mobile | 5,43 s | 3,82 s |
| TBT Lighthouse mobile | 236 ms | 187 ms |
| CLS Lighthouse mobile | 0 | 0 |
| LCP Chromium mobile com CDP | 4,24 s | 1,22 s |
| CLS Chromium mobile com CDP | 0,0414 | 0 |
| LCP Chromium desktop local | 784 ms | 324 ms |
| JS inicial transferido, Chromium mobile | 305.035 B | 305.961 B |
| Requisições, Chromium mobile | 13 | 9 |

O objetivo de 2,5 s foi atingido no perfil Chromium com CDP. No Lighthouse simulado, a pontuação ficou em 86 e o LCP em 3,82 s. O volume de JavaScript inicial ficou praticamente estável. O maior ganho veio de antecipar a primeira renderização da página e reduzir custo, tamanho e espera da foto principal.

[Lighthouse](apresentacao/revisao-live-server/lighthouse.json) · [Chromium antes](apresentacao/revisao-live-server/performance-antes.json) · [Chromium publicação](apresentacao/revisao-live-server/performance-depois.json) · [npm audit](apresentacao/revisao-live-server/npm-audit.json)

## Ajustes pontuais de movimento e trilhas

Removidos da home o controle de pausa e a chamada “O próximo passo é descobrir” (era um link HTML legítimo para #escola, não Markdown no código). As faixas decorativas ficam estáticas e os demais ciclos decorativos automáticos da home terminam em até 4,5 segundos; a preferência por movimento reduzido continua respeitada. A ponta das quatro trilhas usa o mesmo ponto final e a direção da curva, com margem interna no viewBox. O painel mobile conserva o layout, com entrada pela direita, balanço curto e saída pela mesma lateral; a duração do fallback de fechamento acompanha a animação. O teste estático gera capturas em 1366 e 390 px, incluindo entrada e saída do menu.

### Refinamento da animação do menu

Entrada lateral de 760 ms com aceleração inicial gradual, desaceleração e balanço reduzido; saída de 560 ms com pequena antecipação e transição suave. Links entram em sequência com deslocamento curto. O fechamento mantém o evento animationend, fallback de 680 ms e movimento reduzido sem animação. Layout e demais seções preservados.

### Correção do movimento lateral

Em `cd719af`, o menu assentava na posição aprovada. O deslocamento lateral de `064e45b` passou a mover o painel para fora de um diálogo que ainda podia rolar horizontalmente por ação do navegador. Em `44fb65e`, o foco inicial chegou a gerar 408 px de rolagem interna. O painel aparecia quase inteiro antes de efetivamente deslizar, e os atrasos ocultavam os links. Escape durante a entrada iniciava a saída no quadro de menu aberto e produzia um salto.

O diálogo agora mantém o foco e a rolagem vertical interna em telas curtas. A entrada usa 420 ms, com uma inclinação leve e acomodação. A saída parte da transformação visível, dura até 290 ms e termina na borda direita. Os links continuam visíveis durante todo o movimento. A animação nativa controla o fechamento e libera a rolagem da página ao terminar ou quando o diálogo é descartado na mudança de largura.

Gravações pelo Live Server do VS Code: [390 × 844](apresentacao/ajustes-menu/movimento-390.webm) e [320 × 480 com CPU 4×](apresentacao/ajustes-menu/movimento-320.webm). Os vídeos incluem abertura, saída, interrupção por Escape e clique externo.
