/**
 * Formulário de pessoa reutilizável (decisão do coordenador para as stories 06/07, reusado
 * depois por 08/09 — inquilino e fiador também são `Pessoa`). Ordem dos campos, UX §2: tratamento
 * (primeira pergunta — decisão do coordenador, o esquema não tem campo de UX para isso, só
 * `genero` para a concordância do contrato), nome, estado civil, profissão, RG, CPF,
 * nacionalidade (pré-preenchida "brasileiro(a)", recolhida, link "não é brasileiro(a)?").
 *
 * Estado/conversão/validação de `PessoaCampos` vivem em `pessoaCampos.ts` (não aqui — só
 * arquivo de componente pode exportar função solta sem quebrar o Fast Refresh).
 */
import { useState } from 'react'
import CampoMascarado from './CampoMascarado'
import CampoTexto from './CampoTexto'
import EscolhaEmCartoes from './EscolhaEmCartoes'
import Selecao from './Selecao'
import { opcoesEstadoCivil, type ErrosPessoa, type PessoaCampos } from './pessoaCampos'
import type { EstadoCivil, Genero } from '../../armazenamento/esquema'

const RADIOS_TRATAMENTO = [
  { valor: 'm', rotulo: 'Senhor' },
  { valor: 'f', rotulo: 'Senhora' },
]

export interface FormularioPessoaProps {
  idPrefix: string
  titulo?: string
  valor: PessoaCampos
  erros: ErrosPessoa
  aoMudarCampo: <K extends keyof PessoaCampos>(campo: K, valor: PessoaCampos[K]) => void
  /** Chamado ao "sair" de qualquer campo — nos de escolha única (tratamento, estado civil) é
   * disparado na própria seleção, não existe "blur" com sentido de término ali. */
  aoSairCampo: (campo: keyof PessoaCampos) => void
  /** `true` só para o dono que usa o aparelho ("Meus dados", primeiro dono): o navegador pode
   * sugerir o nome e a profissão dele. Inquilino, fiador e segundo dono ficam sem sugestão. */
  dadosDoAparelho?: boolean
}

export default function FormularioPessoa({
  idPrefix,
  titulo,
  valor,
  erros,
  aoMudarCampo,
  aoSairCampo,
  dadosDoAparelho = false,
}: FormularioPessoaProps) {
  const [mostrarOutraNacionalidade, setMostrarOutraNacionalidade] = useState(
    valor.nacionalidadeOutra,
  )

  return (
    <div className="flex flex-col gap-4">
      {titulo && <h3 className="text-md font-semibold">{titulo}</h3>}

      <EscolhaEmCartoes
        rotulo="Como devemos tratar?"
        opcoes={RADIOS_TRATAMENTO}
        valorSelecionado={valor.genero}
        erro={erros.genero}
        aoSelecionar={(v) => {
          aoMudarCampo('genero', v as Genero)
          aoSairCampo('genero')
        }}
      />

      <CampoTexto
        id={`${idPrefix}-nome`}
        rotulo="Nome completo"
        multilinha
        autoComplete={dadosDoAparelho ? 'name' : 'off'}
        autoCapitalize="words"
        valor={valor.nome}
        erro={erros.nome}
        aoMudar={(v) => aoMudarCampo('nome', v)}
        onBlur={() => aoSairCampo('nome')}
      />

      <Selecao
        id={`${idPrefix}-estado-civil`}
        rotulo="Estado civil"
        valor={valor.estadoCivil ?? ''}
        erro={erros.estadoCivil}
        opcoes={[{ valor: '', rotulo: 'Selecione' }, ...opcoesEstadoCivil(valor.genero)]}
        aoMudar={(v) => {
          aoMudarCampo('estadoCivil', (v === '' ? null : v) as EstadoCivil | null)
          aoSairCampo('estadoCivil')
        }}
      />

      <CampoTexto
        id={`${idPrefix}-profissao`}
        rotulo="Profissão"
        multilinha
        autoComplete={dadosDoAparelho ? 'organization-title' : 'off'}
        valor={valor.profissao}
        erro={erros.profissao}
        aoMudar={(v) => aoMudarCampo('profissao', v)}
        onBlur={() => aoSairCampo('profissao')}
      />

      <CampoTexto
        id={`${idPrefix}-rg`}
        rotulo="RG"
        // Teclado de texto, não numérico: RG de alguns estados termina com a letra X.
        autoCapitalize="characters"
        valor={valor.rg}
        erro={erros.rg}
        aoMudar={(v) => aoMudarCampo('rg', v)}
        onBlur={() => aoSairCampo('rg')}
      />

      <CampoMascarado
        id={`${idPrefix}-cpf`}
        mascara="cpf"
        rotulo="CPF"
        valor={valor.cpf}
        erro={erros.cpf}
        aoMudar={(v) => aoMudarCampo('cpf', v)}
        onBlur={() => aoSairCampo('cpf')}
      />

      {mostrarOutraNacionalidade ? (
        <CampoTexto
          id={`${idPrefix}-nacionalidade`}
          rotulo="Nacionalidade"
          multilinha
          valor={valor.nacionalidadeValor}
          erro={erros.nacionalidadeValor}
          aoMudar={(v) => aoMudarCampo('nacionalidadeValor', v)}
          onBlur={() => aoSairCampo('nacionalidadeValor')}
        />
      ) : (
        <p className="flex flex-wrap items-center gap-x-1 text-base">
          Brasileiro(a).{' '}
          <button
            type="button"
            className="text-accent focus-visible:ring-accent-hover focus-visible:ring-offset-bg inline-flex min-h-12 items-center rounded-sm px-1 font-semibold underline focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
            onClick={() => {
              setMostrarOutraNacionalidade(true)
              aoMudarCampo('nacionalidadeOutra', true)
            }}
          >
            não é brasileiro(a)?
          </button>
        </p>
      )}
    </div>
  )
}
