/**
 * Web × app Android (ARCHITECTURE §Distribuição Android). O mesmo bundle roda nos dois: no
 * site, `Capacitor.isNativePlatform()` é `false` (o `@capacitor/core` cai na plataforma
 * "web"); dentro do APK, o bridge nativo injetado no WebView faz a mesma chamada responder
 * `true`. Toda escolha entre caminho web e caminho nativo passa por aqui.
 */
import { Capacitor } from '@capacitor/core'

export function ehAppNativo(): boolean {
  return Capacitor.isNativePlatform()
}
