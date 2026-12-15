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
