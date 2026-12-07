import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import ModoRevisao from './ModoRevisao'

/**
 * Modo revisão (story 03, passo 9): renderiza as duas variantes com todas as condições
 * ligadas; variáveis e trechos condicionais ficam destacados, sem resolver dado real
 * (não há dado real aqui — é o conteúdo fictício de `src/conteudo/`).
 *
 * `afterEach(cleanup)` explícito: `vite.config.ts` (fora do escopo desta story) não
 * liga `test.globals`, então o auto-cleanup do `@testing-library/react` entre `it()`s não
 * dispara (ele depende de um `afterEach` global) — sem isso, cada `render()` deste
 * arquivo empilha no `document.body` e consultas por texto passam a achar "elementos
 * demais", vindos de testes anteriores. `App.test.tsx` (story 01) nunca expôs isso por
 * ter um único `it()`.
 */
afterEach(cleanup)

describe('ModoRevisao', () => {
  it('renderiza as duas variantes (casa e kitnet)', () => {
    render(<ModoRevisao />)
    expect(screen.getByText('Variante: casa')).toBeInTheDocument()
    expect(screen.getByText('Variante: kitnet')).toBeInTheDocument()
  })

  it('cada variante lista todas as cláusulas que se aplicam a ela (CLÁUSULA + título em maiúsculas)', () => {
    render(<ModoRevisao />)
    // "Do Objeto do Contrato" não tem variante — aparece nas duas (casa e kitnet).
    expect(screen.getAllByText('CLÁUSULA PRIMEIRA – DO IMÓVEL')).toHaveLength(2)
    // "areas-comuns" é exclusiva de kitnet (RF-06) — só aparece 1 vez.
    expect(screen.getAllByText(/DAS ÁREAS COMUNS/)).toHaveLength(1)
    // "fiador" é condicional (temFiador) mas, em Modo revisão, toda condição está ligada
    // — aparece nas duas variantes.
    expect(screen.getAllByText(/DA FIANÇA/)).toHaveLength(2)
  })

  it('destaca variáveis pelo nome do campo (ex.: "{imovel.endereco}")', () => {
    render(<ModoRevisao />)
    expect(screen.getAllByText('{imovel.endereco}').length).toBeGreaterThan(0)
    expect(screen.getAllByText('{fiador.qualificacao}').length).toBeGreaterThan(0)
  })

  it('identifica cada trecho condicional pela condição (ex.: "temGaragem")', () => {
    render(<ModoRevisao />)
    expect(screen.getAllByText('temGaragem').length).toBeGreaterThan(0)
    expect(screen.getAllByText('temCaucao').length).toBeGreaterThan(0)
    expect(screen.getAllByText('temFiador').length).toBeGreaterThan(0)
  })

  it('resolve referência cruzada ("infracoes" → "rescisao") para o ordinal real da variante', () => {
    const { container } = render(<ModoRevisao />)
    // "infracoes" cita "rescisao": na casa ela é a 15ª; na kitnet, com "areas-comuns"
    // antes dela, passa a ser a 16ª.
    expect(container.textContent).toContain(
      'prevista na Cláusula Décima Quinta: cada falta tem uma única penalidade.',
    )
    expect(container.textContent).toContain(
      'prevista na Cláusula Décima Sexta: cada falta tem uma única penalidade.',
    )
  })

  it('rotula parágrafo único quando a cláusula tem só 1 parágrafo extra', () => {
    render(<ModoRevisao />)
    // "prazo" tem 1 parágrafo extra (a referência à garantia) nas duas variantes.
    expect(screen.getAllByText('Parágrafo único.', { exact: false }).length).toBeGreaterThan(0)
  })

  it('rotula parágrafo primeiro/segundo quando a cláusula tem 2 parágrafos extras', () => {
    render(<ModoRevisao />)
    // "garantia" tem 2 parágrafos extras (caução, fiador) — todas as condições ligadas.
    expect(screen.getAllByText('Parágrafo primeiro.', { exact: false }).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Parágrafo segundo.', { exact: false }).length).toBeGreaterThan(0)
  })

  it('mostra o preâmbulo com as partes destacadas', () => {
    render(<ModoRevisao />)
    expect(screen.getByText('Preâmbulo')).toBeInTheDocument()
    expect(screen.getAllByText('[LOCADOR]').length).toBeGreaterThan(0)
    expect(screen.getAllByText('[LOCATARIO]').length).toBeGreaterThan(0)
  })
})
