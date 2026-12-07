# Arquitetura — contratos-aluguel

## Complexidade: Complexo (pelo critério de irreversibilidade)

Critério: 0 tabelas de banco, 0 integrações externas, **2 decisões IRREVERSÍVEIS** (envelope do backup; snapshot no histórico) — mais 3 do alvo Android desde 03/12/2026 (`appId`, origem do WebView, keystore; decisão 9). O esforço de implementação é de projeto pequeno; a classificação Complexo vem só das decisões caras de reverter e dispara a pausa recomendada ao mantenedor antes do @sm.

## Exceção de capacidade (registrada no PRD §"Exceções ao DNA do squad")

Os 4 números (QPS, payload, latency budget, tenant model) **não se aplicam**: site estático, 1 casal, zero requisição de API em runtime. Nenhum componente de infra entra — não há número que o justifique. Supabase, RLS, `organization_id` e auth não se aplicam pela mesma exceção.

## Stack do projeto (decisão 1)

- **Vite 8 + React 19 + TypeScript ~5.9 + Tailwind 4 + Vitest 5 + vite-plugin-pwa 2** `[DADO: npm view em 2026-11-26 — vite 8.4.0, react 19.3.1, vitest 5.1.2, tailwindcss 4.3.5, vite-plugin-pwa 2.0.0, zod 4.6.7; peers conferidos: @vitejs/plugin-react 6.3.0 exige vite ^8, vite-plugin-pwa e vitest aceitam vite ^8]`. TypeScript fica em ~5.9 (não 7.0.2) por maturidade do toolchain typescript-eslint `[PREMISSA: npm, 2026-11-26]`.
- **Next.js 14/16 `output: 'export'` descartado** — a favor: DNA do squad, time já domina. Descartado porque a doc oficial lista como não suportados em export estático: Route Handlers com `Request`, cookies, rewrites, redirects, headers, proxy, ISR, Image Optimization default, Server Actions, Intercepting Routes `[PREMISSA: nextjs.org/docs/app/guides/static-exports, lida em 2026-11-26]` — ou seja, quase tudo que o Next adiciona sobre o Vite não existe aqui; sobra superfície de servidor num produto 100% client-side, sem SEO e sem rota dinâmica.
- **HTML/JS sem framework descartado** — a favor: superfície mínima absoluta. Descartado porque o motor do contrato exige typecheck e testes unitários estruturados (critério do projeto: menor superfície **que ainda dá** lint, typecheck, testes).
- **shadcn/ui descartado** — a favor: componentes prontos. Descartado: meia dúzia de componentes grandes/alto contraste para idosos; Radix adiciona superfície e o DNA já proíbe shadcn puro. Componentes próprios com Tailwind.
- **Sem biblioteca de rotas** — navegação própria sobre a History API, sincronizada com o hash (`#/imoveis`, `#/contrato/garantia`): o botão Voltar do navegador volta uma tela ou um passo do assistente em vez de sair do site, o que este público faz por hábito. O hash carrega só o nome da tela/passo, nunca dado digitado nem id de contrato (segurança, item 7). As telas são as 10 de `docs/UX.md`, que é a fonte de fluxo e microcopy; `docs/DESIGN.md` é a fonte visual.
- **Rótulo: REVERSÍVEL** — o motor e o domínio são TS puro sem import de React/Vite; trocar o shell depois não toca o núcleo. Reavaliar se: o produto ganhar páginas públicas indexáveis.

## Entidades e relações (passos 1–2)

- `MeusDados` (1) — contém 1–2 `Locador` + endereço, cidade de assinatura, recebimento
- `Imovel` (N) — tipo casa|kitnet, endereço, descrição, aluguel de referência, imposto do imóvel (`impostoTerritorial`: `IPTU` urbano | `ITR` rural, desde a v2), contas (luz, água, lixo e o imposto; cada uma `inquilino-individual` | `rateada` | `dono` | `nao-se-aplica`, este desde a v2). A chave da conta do imposto continua `contas.iptu` para IPTU e ITR: renomear obrigaria reescrever toda cópia do imóvel sem ganho para quem usa
- `Padroes` (1) — prazo, vencimento, multa/juros, índice, garantia habitual, regras, foro. Regras de animais e de veículo de visitante (`animais`, `veiculoVisitante`) são opcionais desde a v2: `nao-mencionar` (padrão) | `proibido` | `permitido`; o mesmo vale para `regrasEfetivas` do contrato
- `ContratoGerado` (N) — **snapshot imutável** de tudo que entrou no texto + `templateVersion`
- `Rascunho` (0..1) — contrato em andamento, salvo a cada passo (RF-12)
- `Inquilino`, `Fiador` (+cônjuge), `Testemunha` (0..2) — vivem dentro do contrato/rascunho, não têm cadastro próprio
- `Clausula` (conteúdo, no código) — estrutura condicional versionada, não é dado do usuário

## Modelo de dados local (decisão 3)

Chave única `contratos-aluguel.v1` no `localStorage`, JSON com `schemaVersion` na raiz:

```ts
type Store = {
  schemaVersion: 2
  meusDados: MeusDados | null
  imoveis: Imovel[] // id: crypto.randomUUID()
  padroes: Padroes | null
  contratos: ContratoGerado[] // { id, geradoEm, templateVersion, dados: SnapshotContrato }
  rascunho: Rascunho | null // { passoAtual, dados parciais }
}
```

- **Snapshot**: `ContratoGerado.dados` copia locadores, imóvel, padrões efetivos e inquilino no momento da geração; editar "Meus dados" nunca altera contrato do histórico; renovar/duplicar (RF-07) partem do snapshot, menos a data de assinatura. `dataAssinatura` é opcional: snapshot antigo (até `templateVersion` 2) tem a data e o fecho a imprime; snapshot novo (`templateVersion` 3) não tem, e o fecho sai com lacunas para a data à mão (`DATA_EM_BRANCO`, `src/conteudo/adaptador.ts`; `docs/UX.md` §7). Ficou opcional na v2 sem subir `schemaVersion`: todo arquivo v2 já gravado continua válido como está, sem migração. **IRREVERSÍVEL**: não guardar desde a v1 = perda irrecuperável (dados já editados não se reconstroem).
- **Migração**: `migracoes: Array<(antigo: unknown) => unknown>` aplicadas em sequência no load quando `schemaVersion` < atual (`migracoes[0]` leva da v1 para a v2); `schemaVersion` maior que o do app → aviso "arquivo de versão mais nova" e aborta sem tocar nos dados. Valor ou campo que a versão de origem não conhecia (ex.: conta `nao-se-aplica`, `impostoTerritorial`, `animais` ou `veiculoVisitante` num arquivo v1) recusa o arquivo como inválido em vez de passar como se fosse da versão nova ou ser sobrescrito.
- **v1 → v2** (`src/armazenamento/migracoes.ts`): toda cópia do imóvel (lista, contratos gerados, rascunho) recebe `impostoTerritorial: 'IPTU'`; `animaisPermitidos`/`veiculoVisitantePermitido` (booleanos) viram `animais`/`veiculoVisitante` com o mesmo significado (true → `permitido`, false → `proibido`) nos padrões, nos contratos gerados e no rascunho. A migração nunca cria `nao-mencionar`. Lida do `localStorage`, a v1 é migrada em memória e só é regravada como v2 na próxima gravação.
- **Backup/configuração inicial (RF-01, RF-09)**: mesmo formato, com envelope `{ app: "contratos-aluguel", tipo: "backup", schemaVersion, exportadoEm, dados: Store }`, download como `.json`. Import confere a versão do envelope antes de tudo (mais nova que o app → versão futura; diferente da versão de `dados` → arquivo inválido), valida com Zod, roda migrações, pede confirmação antes de substituir. **IRREVERSÍVEL**: arquivos de backup ficam fora do app, nas mãos do casal — o envelope é contrato externo permanente; o importador mantém leitura de toda versão já publicada.
- Tamanho: snapshot ~5 KB; 100 contratos ≈ 500 KB, folga ampla na cota de ~5 MB do `localStorage` `[INFERÊNCIA sobre PREMISSA: cota típica 5 MB/origem, MDN]`.

## Motor do template do contrato (decisão 2)

Cláusulas são **dados estruturados**, nunca texto corrido com placeholders:

```ts
type Clausula = {
  id: string // "garantia-caucao" — estável, usado nas refs
  titulo: string
  variante?: 'casa' | 'kitnet' // ausente = ambas (RF-06)
  condicao?: CondicaoId // "temFiador" | "temCaucao" | "contasRateadas" | ...
  paragrafos: Segmento[][] // caput = paragrafos[0]
}
type Segmento =
  | { t: 'texto'; valor: string }
  | { t: 'var'; campo: CampoId } // "inquilino.cpf", "aluguel.extenso"
  | { t: 'ref'; clausula: string } // simbólica; vira "Cláusula Décima" depois
```

**Pipeline** (funções puras, cada etapa testada): `selecionar` (variante + condições) → `numerar` (ordinal por extenso sobre a lista já filtrada — renumeração sem buracos por construção, RF-08) → `resolverRefs` (ref para cláusula excluída = erro) → `resolverVars` (campo vazio = erro apontando o campo, RF-04/RF-11) → `verificar` → AST final só com `{t:"texto"}`.

- **RF-04 por tipo + verificador**: o renderizador aceita apenas o tipo `ClausulaResolvida` (sem `var`/`ref` no tipo); `verificar` ainda varre a saída por padrões de marcador (`{{`, `[`, campo vazio) e falha a geração — cinto e suspensório, coberto por teste.
- **Partes ⟺ assinaturas (RF-05/RF-08)**: bloco de assinatura é derivado do mesmo estado que liga as condições; `verificar` cruza toda parte citada no AST contra as linhas de assinatura e falha se divergir.
- **Refs × condições**: cláusula só pode referenciar cláusula incondicional ou de condição implicada pela sua; validado por teste de conteúdo no CI (lint de conteúdo), não em runtime.
- **Conteúdo jurídico separado da lógica**: `src/conteudo/contrato-residencial.ts` tipado (typecheck pega campo inexistente). Para o advogado: **modo revisão** — tela que renderiza todas as cláusulas (ambas variantes, todas as condições ligadas) com variáveis destacadas, imprimível; a revisão jurídica vale sobre esse texto renderizado.
- `templateVersion` (inteiro) incrementa a cada mudança de conteúdo e entra no snapshot. Versão 2: ITR no lugar do IPTU em imóvel rural, conta sem cobrança fora das listas e regras de animais/veículo que podem não ser mencionadas. Com dados equivalentes aos da v1 o texto é idêntico byte a byte (`src/conteudo/__snapshots__/contrato-residencial.test.ts.snap`, gerado com o código da versão 1). Versão 3: contrato novo sem data de assinatura, com lacunas no fecho; snapshot com `dataAssinatura` continua idêntico ao da 1 e da 2.
- **Rótulo: REVERSÍVEL** — trocar o formato depois reaproveita o texto; o diff do texto renderizado contra o render aprovado prova que a revisão jurídica continua valendo. Reavaliar se: surgir terceiro tipo de contrato (comercial/temporada).

## Funções puras críticas (decisão 6) — todas implementação própria

| Função                              | Por que própria, não lib                                                                                                                                 | Testes mínimos                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `valorPorExtenso` (0,01–999.999,99) | lib `extenso@3` existe `[DADO: npm]`, mas ~80 linhas auditáveis com domínio limitado valem mais que dependência de manutenção incerta num texto jurídico | cem/cento, mil sem "um", regras do "e", centavos, 1,00/1.000,00/999.999,99 |
| `ordinalPorExtenso` (1–50)          | tabela + composição trivial                                                                                                                              | PRIMEIRA…QUINQUAGÉSIMA, feminino                                           |
| `somarMeses` + término              | aritmética própria sobre `{ano, mes, dia}` civis — nunca `Date` (timezone)                                                                               | 31/01+1, 29/02 bissexto, 31/08+6                                           |
| `validarCPF`                        | algoritmo público de DV, ~15 linhas                                                                                                                      | válidos, DV errado, dígitos repetidos, curto                               |

- Regra de término: **início + N meses − 1 dia**, com clamp para fim de mês `[INFERÊNCIA — prática contratual comum; validar com advogado na revisão do modelo]`.

## Saída em PDF (decisão 4)

**`window.print()` + CSS `@page { size: A4 }`**, componente de impressão dedicado (`ContratoImpresso`) renderizado sem nenhum elemento de interface (RF-08).

- Descartadas: `jsPDF`/`pdf-lib` — a favor: PDF sem diálogo de impressão. Descartadas porque paginação, fontes e quebra viram responsabilidade manual (qualidade tipográfica pior) e somam centenas de KB ao bundle; o print nativo tem fidelidade tipográfica do navegador de graça. `paged.js` — a favor: controle fino de página; descartada pelo peso e superfície.
- Paginação: `break-inside: avoid` em parágrafo e no bloco de assinatura (nunca órfão), `orphans/widows: 3` nas cláusulas longas (que podem quebrar entre parágrafos, não no meio de um).
- Idosos × diálogo de impressão: tela "Gerar" com instrução ilustrada em 2 passos ("escolha **Salvar como PDF**; desligue cabeçalhos e rodapés"), botão único que chama `window.print()`. Risco residual aceito; primeiro uso acompanhado pelo mantenedor (PRD §Riscos 3).
- **Rótulo: REVERSÍVEL** — reavaliar se os 2 primeiros PDFs reais falharem no guardrail de forma do PRD.

## Offline (decisão 5)

**`vite-plugin-pwa` (Workbox), precache do app inteiro, `registerType: 'autoUpdate'`** — cumpre o RNF "abre e gera sem internet após a primeira visita".

- Custo assumido: depois de um deploy que corrige texto do contrato, um aparelho offline ainda gera com o texto antigo até reconectar. Mitigações: autoUpdate ativa a versão nova na visita seguinte com rede; versão do app + `templateVersion` visíveis no rodapé da interface (não no contrato); snapshot grava `templateVersion`, então dá para auditar com qual texto cada contrato saiu.
- Descartado "sem service worker" (cache HTTP não garante offline) e "cache-first manual" (reinventar Workbox).
- **Rótulo: REVERSÍVEL**. Gatilho de reavaliação: casal gerar contrato com texto desatualizado após correção jurídica → trocar para prompt bloqueante de atualização.

## Distribuição Android (decisão 9, 03/12/2026)

**APK avulso com Capacitor 9** (`android/`, versionado), instalado por arquivo mandado no WhatsApp: sem loja, sem site, sem internet. O site estático continua o alvo principal (`npm run build`, Vercel, PWA); o Android empacota o mesmo `dist/` num WebView. Comandos e instalação no `README.md` §App Android.

- **Por que Capacitor** `[DADO: npm view em 2026-12-03 — @capacitor/core, cli e android 9.0.0; @capacitor/filesystem 9.0.0; @capacitor/share 9.0.2]`: o app já é web; o Capacitor só embrulha o `dist/` e dá plugins oficiais para o que o WebView não faz (compartilhar arquivo). Descartados: TWA (exige site publicado e Chrome; o casal usa sem internet e sem site), React Native/Kotlin (reescrever a UI inteira).
- **Origem do WebView — IRREVERSÍVEL**: `server.androidScheme: 'https'` + `server.hostname: 'localhost'` em `capacitor.config.ts` → origem `https://localhost`. O `localStorage` é guardado por origem: mudar esquema ou hostname faz o app abrir vazio (os dados antigos ficam inacessíveis). Os dois estão fixos por extenso, mesmo iguais ao padrão do Capacitor 9, para uma mudança de padrão numa versão futura não trocar a origem por baixo.
- **`appId` `com.nodechat.aluguel` — IRREVERSÍVEL**: outro `appId` é outro app; o antigo segue instalado com os dados e o novo nasce vazio.
- **Keystore — IRREVERSÍVEL na prática**: `~/.android-keystores/aluguel-release.jks` (PKCS12, alias `aluguel`, RSA 4096, validade de 100 anos), senha no Keychain (`aluguel-android-keystore`), nada no repositório. O Android só instala por cima um APK assinado pela mesma chave: perder a keystore ou a senha obriga a desinstalar, o que apaga os dados. O Gradle gera o APK sem assinatura; `scripts/apk.mjs` assina com `apksigner` (senha por variável de ambiente, nunca em argumento). Assinaturas v2 + v3.
- **Versão**: `versionName` = `version` do `package.json`; `versionCode` = `maior × 10000 + menor × 100 + correção`, calculado em `android/app/build.gradle` (o build falha com menor ou correção ≥ 100). Subir: `npm version patch|minor|major` + `npm run apk`. `minSdkVersion` 26 (Android 8), `targetSdkVersion` 37 (padrão do Capacitor 9).
- **Web × nativo** (`src/plataforma/`): `ehAppNativo()` (`Capacitor.isNativePlatform()`) decide; todo o resto do bundle é o mesmo.
  - **Impressão e PDF**: `window.print()` não faz nada no WebView. Plugin local `Impressao` (`android/app/src/main/java/com/nodechat/aluguel/ImpressaoPlugin.java`, ~90 linhas) entrega a página ao `PrintManager` por `WebView.createPrintDocumentAdapter`, com A4 pré-escolhido e o nome "Contrato - <inquilino> - <dd-mm-aaaa>"; o diálogo do sistema já tem impressora e "Salvar como PDF". A promessa só resolve no `onFinish` do adaptador, então "Deu tudo certo?" aparece depois que o diálogo fecha, como no navegador. Comparado com `@capgo/capacitor-printer` 9.0.0 (mantido pela Capgo, não pela Ionic; código lido em 2026-12-03): o `printWebView()` dele faz a mesma coisa (adaptador do WebView + resposta no `onFinish`), mas não pré-escolhe A4 (`PrintAttributes` vazio) e traz mais superfície que o app não usa (`printFile`, `printBase64`, `printPdf`, `printImage`, com `androidx.print` e `androidx.documentfile`). O plugin local faz uma coisa só, é auditável e não depende de um terceiro acompanhar o Capacitor. Os que imprimem HTML passado como texto (`printHtml`, `@bcyesil/capacitor-plugin-printer`) foram descartados: renderizam num WebView novo, sem o contrato já montado nem o `print.css`. Na web, continua `window.print()`.
  - **O WebView imprime cor de fundo** (o Chrome do computador não, por padrão): `print.css` força fundo branco em `html`/`body` e o `Layout` usa `print:bg-white`. Sem isso o papel-marfim (ou o fundo escuro, no tema escuro) saía em volta do contrato.
  - **"Página X de Y"** (`@bottom-center` do `@page`) depende do Chromium do WebView: o WebView 124 da imagem de teste não desenha caixas de margem, e o PDF sai sem a numeração; WebView atualizado pela Play Store (Chromium 131+) desenha. Sem regressão no site.
  - **Cópia de segurança**: `<a download>` com `blob:` não baixa no WebView. No app, `guardarArquivo` grava o JSON em `cache/copias/` (`@capacitor/filesystem`, a pasta é apagada antes de cada gravação: só a última cópia fica no aparelho) e abre o "Compartilhar" (`@capacitor/share`). O `FileProvider` expõe só `cache/copias/` (`res/xml/file_paths.xml`; o template também expunha a raiz do armazenamento externo). O "Compartilhar" responde assim que um app é escolhido, mesmo que a pessoa desista depois; por isso `guardarArquivo` devolve `'compartilhado'` (não "guardado") e a tela pergunta "A cópia chegou onde você mandou?": só o "Sim, chegou" grava a data da última cópia (UX §9 e §12). Fechar o "Compartilhar" sem escolher (`'cancelado'`) não grava nada. Envelope, migração e validações de `backup.ts` não mudaram.
  - **"Trazer de volta"**: `<input type="file">` funciona no WebView do Capacitor 9 (`BridgeWebChromeClient.onShowFileChooser` abre o seletor do sistema com o `accept` convertido em MIME). Nenhum plugin a mais.
  - **Service worker**: não é registrado no app (`main.tsx`): os arquivos já vêm no APK e um SW só serviria cache antigo depois de uma atualização por cima.
  - **Link externo** ("Desenvolvido por nodechat"): o Capacitor abre no app do sistema toda URL de host diferente da origem do app (`Bridge.launchIntent`, `Intent.ACTION_VIEW`); com `target="_blank"` o WebView navega no mesmo frame, passa por esse filtro e abre o navegador. Conferido no emulador.
- **Sem permissão de internet**: o manifesto final não pede `android.permission.INTERNET` (`tools:node="remove"` no `AndroidManifest.xml`, para nenhuma biblioteca devolver no merge; conferido com `aapt2 dump permissions`). Nenhum fluxo usa rede: o WebView carrega dos assets pelo servidor local do Capacitor, a impressão usa o `PrintManager`, o compartilhar usa URI do `FileProvider` e o link externo sai por `ACTION_VIEW` para o navegador. Sem a permissão, nem um bug futuro consegue mandar dado para fora.
- **CSP sem ajuste**: a mesma política do site vale no app. O bridge do Capacitor entra por `WebViewCompat.addDocumentStartJavaScript` (WebView com `DOCUMENT_START_SCRIPT`), que não é script da página e não passa pela CSP; zero violação no carregamento conferida pelo DevTools do WebView, com controle positivo (script inline injetado de propósito foi bloqueado). Risco residual: WebView antigo sem `DOCUMENT_START_SCRIPT` faz o Capacitor injetar `<script>` inline, que a CSP bloqueia; aí o app roda como site (sem impressão nativa nem compartilhar). Aceito: a Play Store atualiza o WebView de qualquer Android 8+ com Google.
- **Backup do Android — nada na nuvem** (PRD §Privacidade: os dados ficam no aparelho). Sem regras, o Auto Backup levava o `app_webview/` (com o `localStorage`: documentos do casal e dos inquilinos) para o backup do Google; conferido no emulador (backup de 4,4 MB que restaurava tudo). Agora:
  - Android 12+: `android:dataExtractionRules="@xml/data_extraction_rules"`. `<cloud-backup>` exclui todos os domínios (`path="."`, recursivo); `<device-transfer>` inclui o domínio `root`, então a troca de celular por cabo ou Wi-Fi direto, que não passa por nuvem, leva os dados.
  - Android 11 e anteriores: `android:fullBackupContent="@xml/backup_rules"` exclui os nove domínios, inclusive os quatro `device_*` do armazenamento protegido pelo dispositivo. Nessas versões a mesma regra vale para nuvem e transferência; não há como separar, então nada sai.
  - `android:allowBackup` continua `true`: é ele que permite a transferência direta; as regras é que tiram a nuvem.
  - Conferido no emulador (Android 15) com o transporte local do `bmgr`. Modo nuvem: o pacote saiu com 0 bytes (o transporte recusou com erro -1002, "sem dados"), e reinstalar trouxe o app vazio. Modo transferência (`backup_local_transport_parameters=is_device_transfer=true`): o pacote saiu com 4,4 MB e o arquivo do transporte tem `app_webview/Default/Local Storage/` com a chave `contratos-aluguel.v1`. A restauração da transferência direta só acontece na configuração do celular novo e não dá para reproduzir no emulador (a restauração na reinstalação usa as regras de nuvem e volta vazia). Por isso **o caminho garantido na troca de celular é a cópia de segurança do app**.
  - `npm run apk` confere no APK assinado (`aapt2 dump`) as regras que o **manifesto** aponta: lê os IDs de `android:fullBackupContent` e `android:dataExtractionRules` e acha o arquivo de cada ID na tabela de recursos (procurar pelo nome validaria o XML errado se o manifesto mudasse de regra e o antigo seguisse no APK). Falha se faltar um dos atributos, se o `<full-backup-content>` ou o `<cloud-backup>` não excluírem os nove domínios com `path="."`, ou se tiverem `<include>`; nesse caso apaga o APK. Parsing em funções puras (`scripts/regras-backup.mjs`), testado com saídas reais do aapt2 (`scripts/regras-backup.test.mjs`).
  - Regras conferidas no APK final com `aapt2 dump xmltree` (o R8 renomeia os arquivos de `res/`; o ID do atributo no manifesto aponta para eles).
- **Ícone e splash**: ícone adaptativo em VectorDrawable (fundo #003e31, desenho dentro da safe zone de 66 dp) e splash do `androidx.core.splashscreen` com o mesmo desenho, gerados por `scripts/gerar-icones-android.mjs` do mesmo desenho do ícone do site (`scripts/desenho-icone.mjs`). Sem PNG por densidade (minSdk 26).
- **Rótulo: REVERSÍVEL** a escolha de empacotador; **IRREVERSÍVEIS** `appId`, origem e keystore (acima). Gatilho de reavaliação: publicar na Play Store (exige AAB e Play App Signing) ou iOS.

## Segurança do que existe (decisão 7)

- **CSP** sem script externo: header no host (`vercel.json`) `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` + `<meta http-equiv>` com a mesma política, injetada **só no build** por um plugin em `vite.config.ts` (em `npm run dev` o Vite aplica CSS inline, que a política bloquearia; `frame-ancestors` só funciona via header). O host também envia `X-Content-Type-Options`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Strict-Transport-Security` e `Cross-Origin-Opener-Policy`. O Zod roda em modo `jitless` para não sondar `new Function` sob essa política. Fontes **self-hosted** (nada de Google Fonts — LGPD, CSP e offline).
- **Escape**: renderização só via nós React a partir do AST; `dangerouslySetInnerHTML` proibido por ESLint (`react/no-danger: error`); zero `innerHTML`/`eval`.
- **Import de arquivo**: limite 5 MB antes de ler; `JSON.parse` em try/catch; Zod `safeParse` do envelope e do conteúdo; qualquer falha → mensagem amigável ("Este arquivo não parece uma cópia de segurança deste programa.") sem tocar nos dados atuais. Strings validadas por tamanho máximo; conteúdo importado nunca vira HTML.
- **Nenhum dado pessoal** em URL (navegação por estado), em log (sem analytics, sem `console` com dados em produção) ou no repositório (fixtures 100% fictícias, ex.: "Maria Souza", CPF gerado por algoritmo).

## Estrutura de pastas, lint, testes e deploy (decisão 8)

```
src/
├── dominio/            # puro, zero React: extenso.ts, ordinal.ts, datas.ts, cpf.ts
│   └── motor/          # tipos.ts, selecionar.ts, numerar.ts, resolver.ts, verificar.ts
├── conteudo/           # contrato-residencial.ts (texto jurídico), condicoes.ts
├── armazenamento/      # esquema.ts (Zod), store.ts, migracoes.ts, backup.ts
├── plataforma/         # web × app Android: nativo.ts, impressao.ts, guardarArquivo.ts
├── ui/
│   ├── paginas/        # MeusDados, Imoveis, Assistente, Historico, OrientacaoGovBr, ModoRevisao
│   ├── componentes/    # campos com máscara, botões grandes, confirmação
│   └── impressao/      # ContratoImpresso.tsx, print.css (@page A4)
└── main.tsx, App.tsx
```

- Lint/typecheck conforme `skills/linting.md` adaptado a Vite: ESLint 9 flat + typescript-eslint + `eslint-config-prettier`, Prettier + `prettier-plugin-tailwindcss`, `tsc --noEmit`, Husky + lint-staged. Testes: Vitest (domínio e motor ≈ 100% dos casos da tabela acima; armazenamento: migrações e import hostil). CI GitHub Actions: lint + typecheck + test + build.
- **App Android**: `npm run apk` → `dist-android/Aluguel-<versão>.apk` (decisão 9). `android/` é versionado; `android/app/src/main/assets/public` e os JSON gerados pelo `cap sync` ficam fora do git.
- **Deploy**: build estático (`dist/`) serve em qualquer host; recomendação **Vercel** (conta existente do mantenedor) com `vercel.json` para os headers de CSP — endereço final pende decisão 8 do PRD. Sem variável de ambiente, sem segredo.

## Perf-arena (reduzida — "o mais simples que atende")

Carga: 1 casal, uso esporádico, tudo local. Gargalo real: nenhum — o pipeline inteiro do contrato roda em milissegundos sobre dezenas de cláusulas. Descartados por falta de número que os justifique: backend/BFF, banco remoto, IndexedDB (cota de localStorage sobra), web worker, biblioteca de PDF, framework com servidor. Gatilho único de escalonamento: sincronização entre 2+ aparelhos pedida na prática (PRD §Fora do escopo) → aí nasce backend, e esta arquitetura é substituída, não remendada.

## Fases de implementação (passo 7 — ordem por dependência)

1. **Fundação** — scaffold Vite+React+TS+Tailwind, lint/typecheck/Vitest/CI, CSP no index.html, fontes locais.
2. **Domínio puro** — extenso, ordinal, datas, CPF, com as tabelas de teste.
3. **Motor + conteúdo fictício** — tipos, pipeline, verificador RF-04, lint de conteúdo, modo revisão.
4. **Armazenamento** — esquema Zod, store, migrações, backup export/import (RF-01, RF-09, RF-12).
5. **UI** — Meus dados, imóveis, assistente 6 passos, histórico renovar/duplicar, validações/máscaras.
6. **Impressão** — ContratoImpresso + print.css A4, tela de geração com instruções, orientação gov.br.
7. **Offline** — vite-plugin-pwa, autoUpdate, versão no rodapé.
8. **Conteúdo jurídico real** — redigir texto-base, revisão por advogado no modo revisão (gate: sem aprovação, não entra em uso — PRD §Riscos 1).

## Rastreabilidade (RF → módulo)

| RF                       | Domínio/Dados                         | UI                                                         |
| ------------------------ | ------------------------------------- | ---------------------------------------------------------- |
| RF-01 config inicial     | `armazenamento/backup.ts`, `store.ts` | `paginas/MeusDados`                                        |
| RF-02 imóveis            | `Store.imoveis`                       | `paginas/Imoveis` (confirmação de remoção)                 |
| RF-03 assistente         | `Store.rascunho`                      | `paginas/Assistente` (6 passos, override sem mudar padrão) |
| RF-04 template           | `motor/*` + `verificar.ts`            | erro aponta campo no passo                                 |
| RF-05 cálculos           | `dominio/extenso                      | ordinal                                                    | datas.ts`, `motor/numerar | resolver.ts` | —   |
| RF-06 variantes          | `Clausula.variante`, `conteudo/`      | passo imóvel                                               |
| RF-07 histórico          | `Store.contratos` (snapshot)          | `paginas/Historico`                                        |
| RF-08 PDF A4             | AST resolvido                         | `impressao/ContratoImpresso` + `print.css`                 |
| RF-09 backup             | `backup.ts` (envelope versionado)     | botões "Guardar/Trazer cópia"                              |
| RF-10 gov.br             | —                                     | `paginas/OrientacaoGovBr`                                  |
| RF-11 máscaras/validação | `dominio/cpf.ts`, esquema Zod         | `componentes/` campos com máscara                          |
| RF-12 nada se perde      | `rascunho` salvo a cada passo         | aviso "contrato pela metade" no load                       |

## Riscos

1. **Jurídico** (PRD §Riscos 1): gate da fase 8; `templateVersion` no snapshot audita qual texto cada contrato usou.
2. **Perda de dados locais**: lembrete de backup após cada contrato gerado (RF-09) + aviso se `localStorage` indisponível (modo privado).
3. **Cache offline desatualizado**: mitigado na decisão 5; gatilho documentado.
4. **Vite 8/Rolldown recente** `[PREMISSA: npm, 2026-11-26]`: se plugin quebrar, pin em Vite 7 resolve sem tocar o domínio.

## Autoverificação final

- [x] Toda entidade do PRD tem estrutura de dados (8/8 — seção Entidades)
- [x] Todo RF tem módulo + tela (12/12 — rastreabilidade)
- [x] Toda tela do PRD tem página (Meus dados, imóveis, assistente, histórico, gov.br, revisão — 6/6)
- [x] Multi-tenant/RLS: N/A pela exceção registrada no PRD §Exceções
- [x] Fases em ordem topológica (fundação → domínio → motor → dados → UI → impressão → offline → conteúdo)
- [x] `docs/SYSTEM_MAP.md` gerado, fontes citadas, todo nó `[PLANEJADO]`
- [x] Nomes do SYSTEM_MAP = nomes deste documento (motor, armazenamento, impressão, conteúdo)
