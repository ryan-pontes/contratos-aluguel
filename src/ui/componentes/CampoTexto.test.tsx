import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import CampoTexto from './CampoTexto'

describe('CampoTexto', () => {
  it('rótulo sempre visível e associado ao input por <label for>', () => {
    render(<CampoTexto rotulo="Nome completo" valor="" aoMudar={() => {}} />)
    const campo = screen.getByLabelText('Nome completo')
    expect(campo).toBeInstanceOf(HTMLInputElement)
  })

  it('chama aoMudar com o novo valor digitado', () => {
    const aoMudar = vi.fn()
    render(<CampoTexto rotulo="Nome" valor="" aoMudar={aoMudar} />)
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Maria' } })
    expect(aoMudar).toHaveBeenCalledWith('Maria')
  })

  it('ajuda liga por aria-describedby', () => {
    render(<CampoTexto rotulo="CPF" valor="" aoMudar={() => {}} ajuda="Só números" />)
    const campo = screen.getByLabelText('CPF')
    const idAjuda = campo.getAttribute('aria-describedby')
    expect(idAjuda).toBeTruthy()
    expect(document.getElementById(idAjuda!)).toHaveTextContent('Só números')
  })

  it('erro marca aria-invalid, liga por aria-describedby e anuncia em aria-live="assertive"', () => {
    render(
      <CampoTexto
        rotulo="CPF"
        valor="123"
        aoMudar={() => {}}
        erro="Esse CPF não confere. Confira os números."
      />,
    )
    const campo = screen.getByLabelText('CPF')
    expect(campo).toHaveAttribute('aria-invalid', 'true')

    const alerta = screen.getByRole('alert')
    expect(alerta).toHaveAttribute('aria-live', 'assertive')
    expect(alerta).toHaveTextContent('Esse CPF não confere. Confira os números.')

    const idsDescritos = campo.getAttribute('aria-describedby')?.split(' ') ?? []
    expect(idsDescritos).toContain(alerta.id)
  })

  it('campo de número abre o teclado numérico; percentual pode pedir o decimal', () => {
    render(
      <>
        <CampoTexto rotulo="Dia" type="number" valor="" aoMudar={() => {}} />
        <CampoTexto rotulo="Multa" type="number" inputMode="decimal" valor="" aoMudar={() => {}} />
        <CampoTexto rotulo="Nome" valor="" aoMudar={() => {}} />
      </>,
    )
    expect(screen.getByLabelText('Dia')).toHaveAttribute('inputmode', 'numeric')
    expect(screen.getByLabelText('Multa')).toHaveAttribute('inputmode', 'decimal')
    expect(screen.getByLabelText('Nome')).not.toHaveAttribute('inputmode')
  })

  it('sem token, o navegador não sugere preenchimento (dado de outra pessoa)', () => {
    render(<CampoTexto rotulo="Nome" valor="" aoMudar={() => {}} />)
    expect(screen.getByLabelText('Nome')).toHaveAttribute('autocomplete', 'off')
  })

  it('sem erro não marca aria-invalid nem mostra alerta', () => {
    render(<CampoTexto rotulo="Nome" valor="Ana" aoMudar={() => {}} />)
    expect(screen.getByLabelText('Nome')).not.toHaveAttribute('aria-invalid')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  describe('multilinha (texto livre longo)', () => {
    it('vira área de texto ligada ao rótulo, que quebra a linha em vez de esconder o fim', () => {
      render(
        <CampoTexto
          rotulo="Nome completo"
          valor="Maria Aparecida dos Santos Fictícia de Oliveira"
          aoMudar={() => {}}
          multilinha
        />,
      )
      const campo = screen.getByLabelText('Nome completo')
      expect(campo).toBeInstanceOf(HTMLTextAreaElement)
      expect(campo).toHaveAttribute('rows', '1')
      expect(campo).toHaveValue('Maria Aparecida dos Santos Fictícia de Oliveira')
    })

    it('continua sendo um dado de uma linha: Enter não quebra e quebra colada vira espaço', () => {
      const aoMudar = vi.fn()
      render(<CampoTexto rotulo="Chave Pix" valor="" aoMudar={aoMudar} multilinha />)
      const campo = screen.getByLabelText('Chave Pix')
      expect(fireEvent.keyDown(campo, { key: 'Enter' })).toBe(false)
      fireEvent.change(campo, { target: { value: 'chave@exemplo\n.br' } })
      expect(aoMudar).toHaveBeenCalledWith('chave@exemplo .br')
    })

    it('tecla de ação "Próximo": Enter leva ao próximo campo; no último, fecha o teclado', () => {
      render(
        <>
          <CampoTexto rotulo="Nome completo" valor="" aoMudar={() => {}} multilinha />
          <button type="button">não é campo</button>
          <CampoTexto rotulo="Profissão" valor="" aoMudar={() => {}} multilinha />
        </>,
      )
      const nome = screen.getByLabelText('Nome completo')
      const profissao = screen.getByLabelText('Profissão')
      expect(nome).toHaveAttribute('enterkeyhint', 'next')

      nome.focus()
      fireEvent.keyDown(nome, { key: 'Enter' })
      expect(profissao).toHaveFocus()

      fireEvent.keyDown(profissao, { key: 'Enter' })
      expect(profissao).not.toHaveFocus()
    })

    it('repassa os atributos que valem para área de texto e deixa de fora os só de input', () => {
      const aoTeclar = vi.fn()
      render(
        <CampoTexto
          rotulo="Rua"
          valor=""
          aoMudar={() => {}}
          multilinha
          maxLength={120}
          name="rua"
          inputMode="text"
          spellCheck={false}
          data-teste="rua"
          min={1}
          onKeyDown={aoTeclar}
        />,
      )
      const campo = screen.getByLabelText('Rua')
      expect(campo).toHaveAttribute('maxlength', '120')
      expect(campo).toHaveAttribute('name', 'rua')
      expect(campo).toHaveAttribute('inputmode', 'text')
      expect(campo).toHaveAttribute('spellcheck', 'false')
      expect(campo).toHaveAttribute('data-teste', 'rua')
      expect(campo).not.toHaveAttribute('min')
      fireEvent.keyDown(campo, { key: 'a' })
      expect(aoTeclar).toHaveBeenCalled()
    })

    it('sem field-sizing no navegador (WebView antigo), a altura acompanha o conteúdo', () => {
      vi.stubGlobal('CSS', { supports: () => false })
      try {
        render(<CampoTexto rotulo="Bairro" valor="Centro" aoMudar={() => {}} multilinha />)
        const campo = screen.getByLabelText('Bairro') as HTMLTextAreaElement
        expect(campo.style.height).toMatch(/^\d+px$/)
      } finally {
        vi.unstubAllGlobals()
      }
    })

    it('com field-sizing, o navegador cuida da altura e o script não mexe', () => {
      vi.stubGlobal('CSS', { supports: () => true })
      try {
        render(<CampoTexto rotulo="Bairro" valor="Centro" aoMudar={() => {}} multilinha />)
        expect((screen.getByLabelText('Bairro') as HTMLTextAreaElement).style.height).toBe('')
      } finally {
        vi.unstubAllGlobals()
      }
    })

    it('mantém erro, aria-invalid e saída do campo', () => {
      const aoSair = vi.fn()
      render(
        <CampoTexto
          rotulo="Rua"
          valor=""
          aoMudar={() => {}}
          onBlur={aoSair}
          erro="Falta preencher este campo para continuar."
          multilinha
        />,
      )
      const campo = screen.getByLabelText('Rua')
      expect(campo).toHaveAttribute('aria-invalid', 'true')
      expect(campo.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id)
      fireEvent.blur(campo)
      expect(aoSair).toHaveBeenCalled()
    })
  })
})
