import { describe, expect, it } from 'vitest'
import indexHtml from '../../index.html?raw'
import { manifesto } from './manifesto'

/** Arquivos de `public/` que o Vite copia para a raiz do `dist`. */
const publicos = Object.keys(import.meta.glob('../../public/*.{svg,png}')).map((caminho) =>
  caminho.replace('../../public', ''),
)

describe('manifesto do PWA', () => {
  it('mostra "Aluguel" embaixo do ícone e mantém o nome completo e o tema do design', () => {
    expect(manifesto.short_name).toBe('Aluguel')
    expect(manifesto.name).toBe('Contratos de Aluguel')
    expect(manifesto.theme_color).toBe('#003e31')
    expect(manifesto.background_color).toBe('#f9f6f2')
  })

  it('cada ícone listado existe em public/', () => {
    for (const icone of manifesto.icons) {
      expect(publicos).toContain(icone.src)
    }
  })

  it('tem ícone maskable para o recorte do Android, além dos "any"', () => {
    const propositos = manifesto.icons.map((icone) => icone.purpose)
    expect(propositos).toContain('maskable')
    expect(propositos).toContain('any')
  })

  it('o favicon e o ícone do iOS citados no index.html existem em public/', () => {
    const doc = new DOMParser().parseFromString(indexHtml, 'text/html')
    const links = doc.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')
    const hrefs = Array.from(links, (link) => link.getAttribute('href'))
    expect(hrefs).toEqual(['/icon.svg', '/apple-touch-icon.png'])
    for (const href of hrefs) expect(publicos).toContain(href)
  })

  it('a cor da barra do sistema no tema claro é o theme_color do manifesto', () => {
    const doc = new DOMParser().parseFromString(indexHtml, 'text/html')
    const cor = (tema: string) =>
      doc
        .querySelector(`meta[name="theme-color"][media="(prefers-color-scheme: ${tema})"]`)
        ?.getAttribute('content')
    expect(cor('light')).toBe(manifesto.theme_color)
    // --color-bg do tema escuro, oklch(17% 0.012 265), convertido para sRGB.
    expect(cor('dark')).toBe('#0d0f15')
  })

  it('o título da tela inicial do iOS é o mesmo nome curto do manifesto', () => {
    const doc = new DOMParser().parseFromString(indexHtml, 'text/html')
    const titulo = doc.querySelector('meta[name="apple-mobile-web-app-title"]')
    expect(titulo?.getAttribute('content')).toBe(manifesto.short_name)
    expect(doc.title).toBe(manifesto.name)
  })
})
