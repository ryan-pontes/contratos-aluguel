/**
 * Passo 4b — dados da garantia escolhida (`docs/UX.md` §5, tela 4b). Fiador: `FormularioPessoa`
 * + `FormularioEndereco` + cônjuge (revelado pelo estado civil, não por uma pergunta própria —
 * ver `fiadorCampos.ts`). Caução: valor com extenso ao vivo, sugestões de 1–3 aluguéis, bloqueio
 * acima de 3 sem botão de ignorar. Antecipado/nenhuma: sem campo, só confirmação em frase.
 */
import { valorPorExtenso } from '../../../dominio/extenso'
import Botao from '../../componentes/Botao'
import CampoMascarado from '../../componentes/CampoMascarado'
import CampoTexto from '../../componentes/CampoTexto'
import FormularioEndereco from '../../componentes/FormularioEndereco'
import FormularioPessoa from '../../componentes/FormularioPessoa'
import type { EnderecoCampos } from '../../componentes/enderecoCampos'
import type { PessoaCampos } from '../../componentes/pessoaCampos'
import { formatarCentavos } from '../../mascaras'
import { precisaDeConjuge, type ErrosFiador, type FiadorCampos } from './fiadorCampos'
import type { TipoGarantia } from './garantiaCampos'

export interface Passo4bDadosGarantiaProps {
  tipo: TipoGarantia
  aluguelCentavos: number

  fiadorCampos: FiadorCampos
  errosFiador: ErrosFiador
  aoMudarCampoPessoaFiador: <K extends keyof PessoaCampos>(campo: K, valor: PessoaCampos[K]) => void
  aoSairCampoPessoaFiador: (campo: keyof PessoaCampos) => void
  aoMudarCampoEnderecoFiador: <K extends keyof EnderecoCampos>(
    campo: K,
    valor: EnderecoCampos[K],
  ) => void
  aoSairCampoEnderecoFiador: (campo: keyof EnderecoCampos) => void
  aoMudarConjugeNome: (valor: string) => void
  aoSairConjugeNome: () => void
  aoMudarConjugeCpf: (valor: string) => void
  aoSairConjugeCpf: () => void

  caucaoValorCentavos: number
  erroCaucao?: string
  aoMudarCaucao: (centavos: number) => void
  aoSairCaucao: (valor?: number) => void

  aoVoltar: () => void
  aoContinuar: () => void
}

export default function Passo4bDadosGarantia(props: Passo4bDadosGarantiaProps) {
  const { tipo, aluguelCentavos, aoVoltar, aoContinuar } = props

  return (
    <div className="flex flex-col gap-6">
      {tipo === 'fiador' && <DadosFiador {...props} />}
      {tipo === 'caucao' && <DadosCaucao {...props} />}
      {tipo === 'antecipado' && (
        <p className="text-base">
          O inquilino paga R$ {formatarCentavos(aluguelCentavos)} (valor de um mês de aluguel) antes
          de se mudar.
        </p>
      )}
      {tipo === 'nenhuma' && (
        <p className="text-base">Este contrato seguirá sem fiador, caução ou aluguel adiantado.</p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Botao variante="primario" onClick={aoContinuar}>
          Continuar
        </Botao>
        <Botao variante="secundario" onClick={aoVoltar}>
          Voltar
        </Botao>
      </div>
    </div>
  )
}

function DadosFiador({
  fiadorCampos,
  errosFiador,
  aoMudarCampoPessoaFiador,
  aoSairCampoPessoaFiador,
  aoMudarCampoEnderecoFiador,
  aoSairCampoEnderecoFiador,
  aoMudarConjugeNome,
  aoSairConjugeNome,
  aoMudarConjugeCpf,
  aoSairConjugeCpf,
}: Passo4bDadosGarantiaProps) {
  return (
    <>
      <FormularioPessoa
        idPrefix="fiador"
        valor={fiadorCampos.pessoa}
        erros={errosFiador.pessoa}
        aoMudarCampo={aoMudarCampoPessoaFiador}
        aoSairCampo={aoSairCampoPessoaFiador}
      />

      <h2 className="text-md font-semibold">Endereço do fiador</h2>
      <FormularioEndereco
        idPrefix="fiador-endereco"
        valor={fiadorCampos.endereco}
        erros={errosFiador.endereco}
        aoMudarCampo={aoMudarCampoEnderecoFiador}
        aoSairCampo={aoSairCampoEnderecoFiador}
      />

      {precisaDeConjuge(fiadorCampos.pessoa) && (
        <>
          <CampoTexto
            id="fiador-conjuge-nome"
            rotulo="Nome do cônjuge"
            multilinha
            ajuda="O cônjuge também assina o contrato, autorizando a fiança."
            valor={fiadorCampos.conjugeNome}
            erro={errosFiador.conjugeNome}
            aoMudar={aoMudarConjugeNome}
            onBlur={() => aoSairConjugeNome()}
          />
          <CampoMascarado
            id="fiador-conjuge-cpf"
            mascara="cpf"
            rotulo="CPF do cônjuge"
            valor={fiadorCampos.conjugeCpf}
            erro={errosFiador.conjugeCpf}
            aoMudar={aoMudarConjugeCpf}
            onBlur={() => aoSairConjugeCpf()}
          />
        </>
      )}
    </>
  )
}

const SUGESTOES_MESES = [1, 2, 3]

function DadosCaucao({
  aluguelCentavos,
  caucaoValorCentavos,
  erroCaucao,
  aoMudarCaucao,
  aoSairCaucao,
}: Passo4bDadosGarantiaProps) {
  const extenso = caucaoValorCentavos > 0 ? valorPorExtensoOuNulo(caucaoValorCentavos) : null

  return (
    <div className="flex flex-col gap-3">
      <CampoMascarado
        id="caucao-valor"
        mascara="moeda"
        rotulo="Valor da caução"
        erro={erroCaucao}
        valor={caucaoValorCentavos}
        aoMudar={aoMudarCaucao}
        onBlur={() => aoSairCaucao()}
      />
      {extenso && <p className="text-text-muted text-sm">{extenso}.</p>}

      <div className="flex flex-wrap gap-2">
        {SUGESTOES_MESES.map((meses) => (
          <button
            key={meses}
            type="button"
            onClick={() => {
              aoMudarCaucao(aluguelCentavos * meses)
              aoSairCaucao(aluguelCentavos * meses)
            }}
            className="border-border hover:bg-surface-2 focus-visible:ring-accent-hover focus-visible:ring-offset-bg min-h-12 rounded-md border-[1.5px] px-4 text-base font-semibold focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            {meses === 1 ? '1 aluguel' : `${meses} aluguéis`} (R${' '}
            {formatarCentavos(aluguelCentavos * meses)})
          </button>
        ))}
      </div>
    </div>
  )
}

function valorPorExtensoOuNulo(centavos: number): string | null {
  try {
    return valorPorExtenso(centavos)
  } catch {
    return null
  }
}
