# Contratos de Aluguel

Gerador de contrato de aluguel residencial (casa e kitnet), baseado na Lei do Inquilinato
(Lei nº 8.245/1991). Foi feito para locadores com pouca familiaridade digital: um assistente
passo a passo, PDF pronto para assinar, histórico de contratos e cópia de segurança em arquivo.
Tudo fica no aparelho de quem usa, sem servidor, sem conta, sem analytics e sem internet depois
de instalado. Visão do produto em `PRD.md`, decisões técnicas em `docs/ARCHITECTURE.md`, fluxos
e textos em `docs/UX.md`.

> **Aviso jurídico.** O texto das cláusulas (`src/conteudo/contrato-residencial.ts`) ainda não
> foi revisado por advogado. Este projeto não é assessoria jurídica: antes de usar um contrato
> gerado aqui num caso real, peça a um advogado que revise o modelo. A tela `#/revisao` mostra
> todas as cláusulas e variantes num formato próprio para essa revisão.

O mesmo código sai de dois jeitos:

| Alvo                     | Como gera       | Onde fica                           |
| ------------------------ | --------------- | ----------------------------------- |
| Site estático (PWA)      | `npm run build` | `dist/` (Vercel ou qualquer host)   |
| App Android (APK avulso) | `npm run apk`   | `dist-android/Aluguel-<versão>.apk` |

## Desenvolvimento

```bash
npm install
npm run dev         # site em http://localhost:5173 (sem CSP e sem service worker)
npm run typecheck
npm run lint
npm test            # se o Vitest travar: npx vitest run --pool=threads
npm run build       # site de produção em dist/
```

## App Android

O app é o mesmo site empacotado com o Capacitor 9 num WebView (`android/`, versionado). Não
vai para loja: o arquivo `.apk` é enviado a quem vai usar (por exemplo, pelo WhatsApp) e instalado à mão.

### Pré-requisitos (uma vez, neste Mac)

- Java 21: `brew install openjdk@21`
- Android SDK: `brew install --cask android-commandlinetools` e depois
  `sdkmanager --sdk_root=/opt/homebrew/share/android-commandlinetools "platform-tools" "platforms;android-37.0" "build-tools;37.0.0"`
- A keystore em `~/.android-keystores/aluguel-release.jks` e a senha dela no Keychain
  (serviço `aluguel-android-keystore`, conta `aluguel`). Ver "Assinatura" abaixo.

`npm run apk` usa o `openjdk@21` e o SDK do Homebrew por padrão; `JAVA_HOME` e `ANDROID_HOME`
mudam isso.

### Gerar o APK

```bash
npm run apk
```

Faz o build do site, `cap sync android`, `gradlew assembleRelease`, assina com a keystore e
confere a assinatura e confere que nenhum dado do app vai para o backup do Google (se a regra
estiver incompleta, o APK é apagado e o comando falha). O arquivo final fica em `dist-android/Aluguel-<versão>.apk` (pasta fora
do git).

### Subir a versão

A versão do app é a do `package.json`, a mesma do rodapé do site.

```bash
npm version patch   # 1.0.0 → 1.0.1 (ou minor / major)
npm run apk
```

O Android só aceita instalar por cima se o `versionCode` crescer. Ele é calculado da versão em
`android/app/build.gradle`: `maior × 10000 + menor × 100 + correção` (1.2.3 → 10203). Por isso
menor e correção ficam abaixo de 100; o build falha se passarem disso.

### Instalar no celular do casal

1. Mande o arquivo `Aluguel-<versão>.apk` pelo WhatsApp.
2. No celular, toque no arquivo. Na primeira vez o Android avisa que o WhatsApp (ou o app de
   arquivos) não pode instalar apps: toque em **Configurações** e ligue **Permitir desta
   fonte**. Volte e toque em **Instalar**.
3. O Play Protect pode mostrar "App não reconhecido" ou pedir para verificar o app, porque ele
   não veio da Play Store. Toque em **Mais detalhes** → **Instalar mesmo assim** (o texto muda
   um pouco de marca para marca). Se oferecer "enviar o app para verificação", pode recusar.
4. O ícone **Aluguel** (casa e folha sobre verde) aparece junto dos outros apps.

### Atualizar

Mande o APK novo do mesmo jeito e toque em **Atualizar**. Instalar por cima mantém tudo o que
está salvo. **Nunca desinstale para instalar de novo**: desinstalar apaga os dados do app
(contratos, imóveis, "Meus dados"). Antes de qualquer troca, peça ao casal para guardar uma
cópia de segurança pelo próprio app.

### Assinatura (keystore)

- Fica em `~/.android-keystores/aluguel-release.jks` (PKCS12, alias `aluguel`), fora do
  repositório. A senha fica no Keychain do macOS (`aluguel-android-keystore`). O `.gitignore`
  recusa `*.jks`, `*.keystore` e `keystore.properties`.
- **Perder a keystore ou a senha impede atualizar o app.** O Android só instala por cima um
  APK assinado pela mesma chave; sem ela, a única saída é desinstalar e instalar de novo, o que
  apaga os dados do casal (só volta o que estiver numa cópia de segurança).
- Guarde uma cópia do arquivo `.jks` e da senha num lugar seguro fora deste Mac (por exemplo,
  um gerenciador de senhas com anexo). Para ler a senha:
  `security find-generic-password -s aluguel-android-keystore -a aluguel -w`.

### O que muda no app em relação ao site

- **Impressão e PDF:** "Abrir impressão" (passo 6 e "Ver" do histórico) abre o diálogo de
  impressão do Android, que já tem **Salvar como PDF**.
- **Cópia de segurança:** "Guardar cópia" abre o **Compartilhar** do Android (WhatsApp, Drive,
  e-mail). Na volta, o app pergunta "A cópia chegou onde você mandou?"; só o "Sim, chegou" conta
  como cópia guardada. "Trazer de volta" abre o seletor de arquivos.
- **Link "Desenvolvido por nodechat":** abre no navegador do celular, fora do app.
- **Sem service worker:** os arquivos já estão dentro do APK.
- **Sem internet:** o app não pede permissão de internet; tudo funciona offline.
- **Nada vai para o backup do Google.** Os dados do casal e dos inquilinos ficam só no celular
  (PRD §Privacidade). No Android 12 ou mais novo, a troca de celular por cabo ou Wi-Fi direto
  (sem nuvem) leva os dados junto; no Android 11 ou mais antigo, nem isso. **Na troca de
  celular, o caminho garantido é a cópia de segurança do app:** guardar no celular velho e
  trazer de volta no novo. Detalhes em `docs/ARCHITECTURE.md` §Distribuição Android.

### Ícone e splash

Saem do mesmo desenho do ícone do site (`scripts/desenho-icone.mjs`):

```bash
npm run icones:android   # ícone adaptativo e splash (VectorDrawable, sem dependência)
```

Os ícones do site (`public/`) continuam em `scripts/gerar-icones.mjs` (precisa de Playwright).

## Licença

MIT. Veja `LICENSE`. O software é fornecido "no estado em que se encontra", sem garantia de
nenhum tipo, inclusive de validade jurídica dos contratos gerados.
