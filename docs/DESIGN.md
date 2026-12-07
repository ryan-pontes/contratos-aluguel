# Design System — Contratos de Aluguel

> Referências não consultadas via ferramenta (21st-magic indisponível nesta sessão) — proposta de repertório interno **[INFERÊNCIA]**. Referências abaixo com extração nomeada, nenhuma genérica de SaaS.
>
> - Ref: contrato cartorial impresso tradicional brasileiro — extração: margem generosa, numeração de cláusula recuada em caixa alta, bloco de assinatura com linha + cidade/data centralizados.
> - Ref: design system gov.br (padrão de acessibilidade do governo federal) — extração: corpo de texto grande por padrão, foco de teclado com contorno sólido de alto contraste, componentes dimensionados para público amplo e pouco familiarizado com telas.
> - Ref: ficha/formulário de banco físico (abertura de conta, caderneta) — extração: rótulo do campo sempre impresso acima, nunca dentro do campo; seções separadas por linha horizontal, não por cartão flutuante.
> - Ref: papelaria fina (convite, certificado, diploma) — extração: papel off-white quente (nunca branco #fff puro em tela), serifada reservada para o documento, nunca para a interface de uso corrente.

## Conceito

Uma interface de formulário comedida que se comporta como uma mesa de cartório bem cuidada: pergunta uma coisa por vez, em letra grande, sem pressa e sem decoração que compita com o campo a preencher. O contrato gerado é a prova de que aquilo é documento sério — papel branco, tipografia de livro de direito, nada de interface sangrando para o PDF. A confiança do casal vem da ausência de esforço visual, não de enfeite.

## Direção escolhida: papel de cartório

Três direções foram avaliadas: **(A) papel de cartório** — serifada reservada ao documento, sans humanista na interface, acento verde-petróleo de carimbo, risco de parecer "datada" se a serifada vazar para a interface (mitigado: serifada só no contrato); **(B) caderno de contabilidade** (ledger, pauta horizontal, papel oliva) — boa affordance para tabelas de valores, descartada porque remete a controle financeiro, que o PRD explicitamente tira de escopo (não é app de cobrança); **(C) swiss/grid financeiro clínico** (sans geométrica, cinza-azulado, grid rígido) — ótima legibilidade, descartada pelo checklist anti-vibe: aproxima demais de "dashboard institucional", exatamente a "cara de SaaS" que o briefing pede para evitar num produto que precisa parecer documento, não aplicativo.

**Teste do default:** um modelo default responderia a "formulário jurídico" com `#0F172A` + accent `#2563EB` (azul corporativo) + Inter + card com sombra genérica e ícones de check verde neon. Esta proposta usa papel marfim quente `oklch(97.5% 0.006 85)` em vez de fundo escuro corporativo; acento verde-petróleo escuro `oklch(32% 0.07 175)` (tom de carimbo/selo, não azul SaaS); Public Sans (feita para serviço público, não Inter) na interface e Spectral (serifada editorial) só no contrato; radius contido em 4-8px (retângulo de papel, não bolha de app); hover é escurecimento de cor, não glow nem scale. Distância: tema claro em vez de escuro, acento terroso/institucional em vez de azul-SaaS, serifada reservada ao documento em vez de ausente, radius pequeno em vez de 16px+.

### Checklist anti-vibe (item a item)

- Gradiente roxo/azul/ciano em fundo escuro? NÃO — tema principal é claro, acento é verde-petróleo sólido.
- Glassmorphism? NÃO — superfícies têm fundo opaco e borda sólida 1,5px, zero blur.
- Glow em botões/títulos? NÃO — hover escurece a cor (-8% L), sem sombra colorida.
- Orbitron/Exo/Rajdhani ou fonte "tech"? NÃO — Public Sans (interface) e Spectral (documento), nenhuma com conotação futurista.
- Partículas animadas de fundo? NÃO — fundo é cor plana, zero canvas decorativo.
- Gradiente de texto em título? NÃO — todo título é cor sólida de texto.
- Paleta neon sem identidade? NÃO — paleta de 1 acento dominante (verde-petróleo) + neutros de papel.
- Layout 100% simétrico sem tensão? NÃO — cartão de superfície mais claro que o fundo cria leve relevo, não é chapado.
- Loop infinito de flutuação/pulse? NÃO — única animação contínua é o spinner de carregamento, com propósito funcional.

## Paleta de cores (OKLCH)

```css
:root {
  /* tema claro — principal */
  --color-bg: oklch(97.5% 0.006 85);
  --color-surface: oklch(99% 0.003 85);
  --color-surface-2: oklch(94% 0.008 85);
  --color-border: oklch(58% 0.015 265);
  --color-text: oklch(22% 0.012 265);
  --color-text-muted: oklch(45% 0.01 265);
  --color-text-faint: oklch(
    62% 0.008 265
  ); /* nunca em corpo de texto, só divisor/ícone decorativo */
  --color-accent: oklch(32% 0.07 175); /* verde-petróleo, "tinta de carimbo" */
  --color-accent-hover: oklch(26% 0.075 175);
  --color-on-accent: oklch(99% 0.003 85); /* texto sobre o acento (botão primário) */
  --color-success: oklch(45% 0.1 150);
  --color-warning: oklch(50% 0.13 70);
  --color-error: oklch(42% 0.17 25);
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-bg: oklch(17% 0.012 265);
    --color-surface: oklch(22% 0.014 265);
    --color-surface-2: oklch(27% 0.016 265);
    --color-border: oklch(60% 0.016 265);
    --color-text: oklch(94% 0.006 85);
    --color-text-muted: oklch(72% 0.01 85);
    --color-text-faint: oklch(55% 0.01 85);
    --color-accent: oklch(72% 0.1 175);
    --color-accent-hover: oklch(78% 0.1 175);
    --color-on-accent: oklch(
      17% 0.012 265
    ); /* no escuro o acento é claro: texto escuro, nunca branco (branco daria 2,4:1) */
    --color-success: oklch(70% 0.12 150);
    --color-warning: oklch(75% 0.13 70);
    --color-error: oklch(68% 0.16 25);
  }
}
```

**Pares de contraste principais** (calculados pela fórmula WCAG 2.x a partir dos tokens acima, convertidos de OKLCH para sRGB; o axe-core via Playwright confirma no produto montado, conforme `accessibility.md`). O menor valor entre `--color-bg`, `--color-surface` e `--color-surface-2` é o que vale:

| Par                                        | Uso                     | Claro             | Escuro            |
| ------------------------------------------ | ----------------------- | ----------------- | ----------------- |
| `--color-text` sobre os fundos             | corpo de texto          | 14,5:1 (AAA)      | 12,6:1 (AAA)      |
| `--color-text-muted` sobre os fundos       | texto secundário, ajuda | 6,2:1 (AA)        | 6,1:1 (AA)        |
| `--color-accent` sobre os fundos           | link, texto de acento   | 10,2:1 (AAA)      | 6,4:1 (AA)        |
| `--color-on-accent` sobre `--color-accent` | texto do botão primário | 11,8:1 (AAA)      | 8,1:1 (AAA)       |
| `--color-error` sobre os fundos            | texto de erro           | 7,8:1 (AAA)       | 4,9:1 (AA)        |
| `--color-warning` sobre os fundos          | texto de aviso          | 5,2:1 (AA)        | 6,6:1 (AA)        |
| `--color-success` sobre os fundos          | texto de confirmação    | 6,0:1 (AA)        | 5,9:1 (AA)        |
| `--color-border` sobre os fundos           | contorno de campo       | 3,6:1 (não-texto) | 3,8:1 (não-texto) |

`--color-text-faint` fica abaixo de AA para texto (3,1:1 no pior fundo): reservada a traços decorativos e ícones não essenciais, nunca a palavras que precisam ser lidas.

## Tipografia

Duas famílias, papéis que não se misturam: Public Sans conduz a interface, Spectral só existe dentro do documento impresso.

- **Interface — Public Sans** (U.S. General Services Administration, SIL OFL 1.1, via Google Fonts/USWDS). Desenhada para formulário de serviço público de alta legibilidade — exatamente o oposto de "fonte de app". Empacotar `PublicSans-Variable.woff2` (eixo `wght` 400–700, subset latin + latin-ext para acentuação em português), ≈ 48 KB.
- **Contrato — Spectral** (Production Type, SIL OFL 1.1, via Google Fonts). Serifada editorial de leitura longa, tom de livro jurídico. Empacotar três arquivos estáticos, subset latin + latin-ext: `Spectral-Regular.woff2` (≈ 28 KB, corpo de cláusula), `Spectral-SemiBold.woff2` (≈ 28 KB, título de cláusula e nome do documento) e `Spectral-Italic.woff2` (≈ 26 KB, epígrafe "Pelo presente instrumento..."). Total de fontes do projeto ≈ 130 KB, todas em `/public/fonts/`, nenhuma referência a CDN externo.

```css
--font-body: 'Public Sans', system-ui, sans-serif; /* fallback só se o woff2 falhar ao carregar */
--font-display: 'Spectral', Georgia, serif; /* só dentro do componente de contrato */

/* escala da interface — base 18px: acima do mínimo WCAG (16px),
   compensa baixa familiaridade digital e acuidade visual típica da faixa etária,
   e ainda cabe sem quebra em 375px */
--text-sm: 15px / 24px; /* legenda/metadado — nunca corpo nem erro */
--text-base: 18px / 28px; /* corpo padrão de toda a interface */
--text-md: 20px / 32px; /* rótulo de campo, texto de botão */
--text-lg: 24px / 32px; /* subtítulo de passo, nome de imóvel */
--text-xl: 30px / 36px; /* título do passo atual */
--text-2xl: 38px / 44px; /* título de tela, uso raro */

/* escala do documento impresso — pt, convenção de contrato brasileiro */
--print-text-body: 12pt / 1.5; /* corpo de cláusula */
--print-text-clause: 13pt / 1.3; /* título de cláusula, semibold, versalete */
--print-text-title: 16pt / 1.3; /* título do contrato, centrado, maiúsculas */
--print-text-meta: 9pt / 1.3; /* numeração de página/rodapé */
```

Peso mínimo de corpo na interface é sempre 400; negrito (700) só em rótulo de campo, botão e título — nunca itálico fora do contrato.

## Espaçamento e raios

Grid de 4px, sem valor fora da escala:

```css
--space-1: 4px;
--space-2: 8px;
--space-3: 12px;
--space-4: 16px;
--space-6: 24px;
--space-8: 32px;
--space-12: 48px;
--space-16: 64px;

--radius-sm: 4px; /* input, checkbox, badge */
--radius-md: 6px; /* botão */
--radius-lg: 8px; /* cartão */
/* nunca radius acima de 8px: cantos quase retos reforçam "folha de papel", não "app" */

--touch-target-min: 48px; /* mínimo absoluto de qualquer alvo clicável */
```

## Animação

```css
--ease-primary: cubic-bezier(0.22, 1, 0.36, 1); /* ease-out suave, sem bounce */
--duration-micro: 100ms; /* feedback de toque */
--duration-base: 200ms; /* troca de passo, crossfade */
--duration-enter: 240ms; /* entrada de cartão/diálogo */
--duration-exit: 160ms; /* saída, mais rápida que entrada */
```

- **Entrada de passo do assistente**: fade + translateY(4px→0), sem stagger teatral.
- **Hover de botão**: só escurece a cor de fundo (-8% L); sem scale, sem glow — mouse impreciso não deve depender de "acertar" um elemento que se move.
- **Troca de passo/página**: crossfade 200ms; o indicador de passos já comunica progresso, não precisa de slide.
- **Feedback de ação**: ícone de confirmação com fade 150ms + toast entra 4px por baixo, sem bounce.
- `prefers-reduced-motion: reduce`: toda duração cai para 0,01ms (regra padrão do projeto).

## Componentes base

**Botão primário** — fundo `--color-accent`, texto `--color-on-accent` semibold, altura mínima 56px, padding horizontal 24px, `--radius-md`. Hover: `--color-accent-hover`. Active: mesma cor + sombra interna sutil. Foco: anel sólido de 3px em `--color-accent-hover` com 2px de offset (nunca `outline: none`). Loading: spinner + texto muda para "Salvando..." (nunca só o spinner). Disabled: opacidade 50%, cursor `not-allowed`.

**Botão secundário** — fundo transparente, borda 1,5px `--color-border`, texto `--color-text`. Hover: fundo `--color-surface-2`. Mesma altura e foco do primário.

**Botão secundário destacado** — fundo transparente, borda 2px `--color-accent`, texto `--color-accent`. Hover: fundo acento a 10%. Para a primeira ação de cada item de uma lista (ex.: "Ver" no histórico): vários na mesma tela não disputam com o botão principal, que continua um só por tela.

**Campo com rótulo sempre visível** — rótulo acima do input, sempre renderizado (nunca placeholder-only), `--text-md` semibold. Input: borda 1,5px `--color-border`, altura mínima 56px, padding 16px, `--radius-sm`, fundo `--color-surface`. Foco: borda 2px `--color-accent` + anel externo 3px. Texto de ajuda abaixo em `--text-sm` `--color-text-muted`.

**Campo com erro** — borda 2px `--color-error` + ícone de alerta dentro do campo à direita + texto de erro abaixo em `--color-error` com o mesmo ícone repetido (nunca só a cor da borda). `aria-invalid="true"` e `aria-describedby` apontando para o texto de erro. Mensagem em frase do dia a dia, nunca código de erro.

**Cartão de escolha grande** (casa/kitnet; tipo de garantia) — cartão clicável, altura mínima 96px, padding 24px, borda 1,5px `--color-border`, `--radius-lg`. Selecionado: borda 2px `--color-accent` + fundo `--color-surface-2` + ícone de check no canto superior direito (duplo sinal, nunca só a borda). Hover: borda `--color-text-faint`. Grid: 1 coluna no mobile, 2–3 colunas a partir de 768px.

**Indicador de passos** — desktop: trilha horizontal de círculos de 32px ligados por linha `--color-border`; passo atual preenchido em `--color-accent` com número branco e rótulo em `--text-md` semibold abaixo; concluído em `--color-accent-hover` com check; futuro com contorno `--color-border` e número `--color-text-muted`. Mobile (<768px): substitui a trilha por texto "Passo 3 de 6 — Garantia", economizando espaço horizontal.

**Cartão de imóvel** — borda 1px `--color-border`, `--radius-lg`, padding 16–24px. Badge "Casa"/"Kitnet" no topo, endereço em `--text-lg` semibold, descrição em `--color-text-muted`. Ações "Editar" e "Remover" embaixo do texto, cada uma com ícone e palavra, 48px de altura (botão só com ícone exigia adivinhar a ação; ao lado do texto, espremia o endereço no celular). Hover: `--shadow-sm` leve, sem scale.

**Aviso/alerta** — borda esquerda sólida de 4px na cor do tipo (warning/error/success), fundo `--color-surface-2` tingido levemente, ícone + título + texto completo (nunca cor isolada como único sinal).

**Diálogo de confirmação** — modal centrado, max-width 480px, margem 16px no mobile. Overlay opaco a 40% de preto, sem blur. Foco inicial no botão seguro (ex.: "Cancelar"), nunca na ação destrutiva. Ação destrutiva com borda `--color-error` e texto `--color-error`, fundo transparente — nunca preenchida, para não parecer o botão "principal" aos olhos de quem lê rápido. Fecha com Esc; foco retorna ao elemento que abriu o diálogo.

**Estado vazio** — ícone simples de documento/pasta (linha, sem ilustração 3D ou colorida), título `--text-lg`, texto `--text-base` `--color-text-muted`, botão primário de ação. Usado em "Nenhum imóvel cadastrado ainda".

## Ícone do app

Casa na frente de uma folha de contrato. Fundo `--color-accent` (`#003e31`); casa em `--color-bg` (`#f9f6f2`) com porta no acento; folha em `#d8d2c4` com duas linhas grossas no acento. Um contorno de 16 px na cor do fundo separa a casa da folha, que têm tons claros parecidos. Sem texto e com poucos detalhes, para ser achado num relance a 48 px na tela inicial do Android.

| Arquivo (`public/`)     | Uso                                      | Forma                                                       |
| ----------------------- | ---------------------------------------- | ----------------------------------------------------------- |
| `icon.svg`              | favicon e manifesto (`any`)              | quadrado de cantos arredondados (raio 96 em 512)            |
| `icon-192.png`, `-512`  | manifesto (`any`)                        | o mesmo, rasterizado                                        |
| `icon-maskable-512.png` | manifesto (`maskable`), launcher Android | fundo até a borda, desenho dentro do círculo central de 80% |
| `apple-touch-icon.png`  | tela inicial do iOS (180 px)             | fundo até a borda; o iOS arredonda                          |

Todos saem de `scripts/gerar-icones.mjs`, que guarda o desenho e grava os arquivos. Para mudar o ícone, edite o script e rode `NODE_PATH=<node_modules com playwright> node scripts/gerar-icones.mjs --previa /tmp/previa.png`. A prévia mostra 48 e 192 px em recorte quadrado, circular e squircle, mais o círculo da safe zone.

O rótulo embaixo do ícone é **"Aluguel"**: `short_name` do manifesto (`src/pwa/manifesto.ts`) no Android e `apple-mobile-web-app-title` (`index.html`) no iOS. O nome completo, "Contratos de Aluguel", fica no `name` do manifesto e no `<title>`.

A barra do sistema (`theme-color` no `index.html`) usa `--color-accent` `#003e31` no tema claro, igual ao `theme_color` do manifesto, e o `--color-bg` escuro `#0d0f15` no tema escuro: o acento escuro é um verde claro e acenderia a barra sobre a tela escura.

## Especificação da folha A4 (contrato impresso)

Superfície separada da interface: sempre preto no branco, independente do tema (claro/escuro) escolhido na tela.

```css
@page {
  size: A4;
  margin: 3cm 2.5cm 2.5cm 2.5cm; /* topo maior, dá peso ao título do contrato */
}

.documento {
  font-family: var(--font-display); /* Spectral */
  color: oklch(15% 0 0); /* preto quase puro, máxima reprodução em impressora P&B */
  background: #fff; /* sempre branco puro na impressão, nunca o papel-marfim da UI */
  font-size: var(--print-text-body);
  orphans: 3;
  widows: 3;
}

.documento .titulo-contrato {
  font-size: var(--print-text-title);
  font-weight: 600;
  text-align: center;
  text-transform: uppercase;
  break-after: avoid; /* título nunca separado do primeiro parágrafo */
}

.documento .clausula-titulo {
  font-size: var(--print-text-clause);
  font-weight: 600;
  break-after: avoid; /* título de cláusula nunca sozinho no fim da página */
  break-inside: avoid;
}

.documento .bloco-assinatura {
  break-inside: avoid; /* bloco de assinatura nunca se separa entre páginas */
  margin-top: 1.5cm;
}

.documento .bloco-assinatura .linha {
  border-top: 1px solid oklch(15% 0 0);
  margin-top: 2.5cm; /* espaço físico para assinatura a caneta */
  padding-top: 4px;
}
```

Numeração de cláusula gerada pelo sistema (RF-05), nunca digitada; parágrafo roda em `--print-text-body` com entrelinha 1,5 (espaço para anotação manuscrita); rodapé com `--print-text-meta` traz apenas numeração de página, sem marca ou elemento de interface.

## Tailwind config

```javascript
extend: {
  colors: {
    bg: 'var(--color-bg)', surface: 'var(--color-surface)',
    'surface-2': 'var(--color-surface-2)', border: 'var(--color-border)',
    text: 'var(--color-text)', 'text-muted': 'var(--color-text-muted)',
    accent: 'var(--color-accent)', 'accent-hover': 'var(--color-accent-hover)',
    success: 'var(--color-success)', warning: 'var(--color-warning)', error: 'var(--color-error)',
  },
  fontFamily: { display: 'var(--font-display)', body: 'var(--font-body)' },
  borderRadius: { sm: 'var(--radius-sm)', md: 'var(--radius-md)', lg: 'var(--radius-lg)' },
  transitionTimingFunction: { primary: 'var(--ease-primary)' },
}
```

## O que evitar neste projeto

- Spectral fora do componente de contrato — serifada na interface de uso corrente vira "datado", não "sério".
- Qualquer radius acima de 8px — bolha de app quebra a sensação de papel.
- Placeholder como único rótulo de campo — proibido pelo público-alvo e pela acessibilidade.
- Cor isolada como sinal de erro/sucesso — sempre texto + ícone junto.
- Fundo colorido ou marca d'água no `.documento` — a folha impressa é sempre preto no branco puro.
- Animação decorativa contínua (flutuação, pulse) — único elemento em loop permitido é o spinner de carregamento.
