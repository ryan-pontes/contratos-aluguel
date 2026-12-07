import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'
import LimiteDeErro from './ui/componentes/LimiteDeErro'
import { ehAppNativo } from './plataforma/nativo'

/**
 * Registro do service worker (story 13, ARCHITECTURE §Offline decisão 5) — via import do
 * módulo virtual do vite-plugin-pwa, nunca `<script>` inline: respeita a CSP sem
 * 'unsafe-inline' (ver comentário em `vite.config.ts`). `registerType: 'autoUpdate'` já
 * recarrega a página sozinho quando há versão nova; por isso não há callback aqui (sem
 * prompt de atualização, fora do escopo desta story). Em `npm run dev` e nos testes isto
 * é um no-op (o plugin só gera/registra o SW em build).
 *
 * No app Android não há service worker: os arquivos já vêm dentro do APK, e um SW ali só
 * serviria versões antigas do cache depois de instalar uma atualização por cima.
 */
if (!ehAppNativo()) registerSW()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LimiteDeErro>
      <App />
    </LimiteDeErro>
  </StrictMode>,
)
