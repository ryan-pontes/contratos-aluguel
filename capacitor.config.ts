import type { CapacitorConfig } from '@capacitor/cli'

/**
 * Alvo Android (APK instalado por arquivo, sem loja). O site estático continua sendo o alvo
 * principal; o Android empacota o mesmo `dist/` num WebView. Ver `docs/ARCHITECTURE.md`
 * §Distribuição Android.
 *
 * IRREVERSÍVEL — três valores abaixo nunca mudam depois que o casal instalar o app:
 * - `appId`: trocar vira outro app no Android; o antigo continua instalado com os dados e o
 *   novo nasce vazio.
 * - `server.androidScheme` + `server.hostname`: formam a origem do WebView
 *   (`https://localhost`). O `localStorage` é guardado por origem; mudar qualquer um dos dois
 *   faz o app abrir vazio, como se fosse a primeira vez (os dados antigos ficam inacessíveis).
 * Eles estão fixos por extenso, mesmo iguais ao padrão do Capacitor 9, para que uma mudança de
 * padrão numa versão futura do Capacitor não mude a origem por baixo.
 */
const config: CapacitorConfig = {
  appId: 'com.nodechat.aluguel',
  appName: 'Aluguel',
  webDir: 'dist',
  // Cor do fundo do WebView antes da primeira pintura: o mesmo papel do app (--color-bg).
  backgroundColor: '#f9f6f2',
  server: {
    androidScheme: 'https',
    hostname: 'localhost',
  },
  // `android.webContentsDebuggingEnabled` fica no padrão do Capacitor: ligado só no build debug
  // (CapConfig lê o FLAG_DEBUGGABLE). No APK release ninguém lê os dados pelo chrome://inspect.
}

export default config
