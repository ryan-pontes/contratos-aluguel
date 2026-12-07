/**
 * Passo 3 do assistente — "Quando começa o contrato e quanto vai custar?" (`docs/UX.md` §4).
 * Campos sempre visíveis: data de início, término (só leitura, calculado), aluguel, dia de
 * vencimento. Recolhido "Outras condições deste contrato": prazo, multa, juros, índice de
 * reajuste (decisão do coordenador: animais/veículo/limite de moradores/foro saem daqui e
 * formam o bloco "Regras deste contrato" da conferência, passo 5 — ver desvio registrado no
 * fechamento da story). Taxa de pintura: pergunta sim/não que revela total + parcelas
 * calculadas (nunca digitadas).
 */
import { useEffect, useRef, useState } from 'react'
import { indiceReajusteSchema } from '../../../armazenamento/esquema'
import { calcularTerminoContrato, dataPorExtenso, type DataCivil } from '../../../dominio/datas'
import { valorPorExtenso } from '../../../dominio/extenso'
import BlocoRecolhido from '../../componentes/BlocoRecolhido'
import Botao from '../../componentes/Botao'
import CampoMascarado from '../../componentes/CampoMascarado'
import CampoTexto from '../../componentes/CampoTexto'
import PerguntaSimNao from '../../componentes/PerguntaSimNao'
import Selecao from '../../componentes/Selecao'
import Layout from '../../componentes/Layout'
import { formatarCentavos } from '../../mascaras'
import { navegarPara } from '../../navegacao'
import { useStore } from '../../useStore'
import { analisarPercentual, formatarPercentual } from '../../percentual'
import CabecalhoPassos from './CabecalhoPassos'
import {
  calcularParcelaPintura,
  datasValoresCamposDoRascunho,
  erroDoCampoDatasValores,
  patchDeDatasValores,
  todosOsErrosDatasValores,
  type DatasValoresCampos,
  type ErrosDatasValores,
} from './datasValoresCampos'
import { avancarPasso, mesclarDadosRascunho, rascunhoOuNovo } from './rascunhoAssistente'
import { consumirRetornoAConferir } from './retornoAConferir'
import { useGuardaDePasso } from './useGuardaDePasso'

const ROTULO_INDICE: Record<string, string> = { IGPM: 'IGP-M', IPCA: 'IPCA' }
const OPCOES_INDICE = indiceReajusteSchema.options.map((valor) => ({
  valor,
  rotulo: ROTULO_INDICE[valor],
}))

/** "Termina em ..." (decisão do coordenador) — digitação em curso pode ter mês/dia fora do
 * calendário antes de validar no blur; `dataPorExtenso`/`calcularTerminoContrato` lançam nesse
 * caso, então aqui é só prévia "best effort": qualquer erro vira "sem prévia ainda". */
function calcularTerminoSeguro(dataInicio: DataCivil | null, prazoMeses: number): string | null {
  if (!dataInicio || !Number.isInteger(prazoMeses) || prazoMeses <= 0) return null
  try {
    return dataPorExtenso(calcularTerminoContrato(dataInicio, prazoMeses))
  } catch {
    return null
  }
}

/** "novecentos reais" (decisão do coordenador) — mesma lógica de prévia "best effort" para um
 * valor fora do domínio de `valorPorExtenso` (ex.: ainda digitando um valor muito alto). */
function valorPorExtensoSeguro(centavos: number): string | null {
  if (centavos <= 0) return null
  try {
    return valorPorExtenso(centavos)
  } catch {
    return null
  }
}

/** Percentual do resumo a partir do número já lido, não do texto cru: "10%" digitado não pode
 * virar "10%%", e texto que não dá para ler fica fora do resumo (o campo mostra o erro). */
function percentualDoResumo(texto: string): string | null {
  const lido = analisarPercentual(texto)
  return lido === undefined || Number.isNaN(lido) ? null : `${formatarPercentual(lido)}%`
}

function resumoOutrasCondicoes(campos: DatasValoresCampos): string {
  const multa = percentualDoResumo(campos.multaAtrasoPercentual)
  const juros = percentualDoResumo(campos.jurosMesPercentual)
  const partes = [
    campos.prazoMeses && `${campos.prazoMeses} meses`,
    multa && `multa de ${multa} por atraso`,
    juros && `juros de ${juros} ao mês`,
    campos.indiceReajuste && `reajuste pelo ${ROTULO_INDICE[campos.indiceReajuste]}`,
  ].filter(Boolean)
  return partes.join(', ')
}

export default function Passo3DatasValores() {
  const store = useStore()
  const rascunho = rascunhoOuNovo(store)
  const precisaRedirecionar = useGuardaDePasso(3, rascunho.dados)

  const [campos, setCampos] = useState<DatasValoresCampos>(() =>
    datasValoresCamposDoRascunho(rascunho.dados),
  )
  const [erros, setErros] = useState<ErrosDatasValores>({})
  const [tentativaValidacao, setTentativaValidacao] = useState(0)
  const [recolhidoAberto, setRecolhidoAberto] = useState(false)
  const refConteudo = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (tentativaValidacao === 0) return
    refConteudo.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [tentativaValidacao])

  if (precisaRedirecionar) return null

  function aoMudarCampo<K extends keyof DatasValoresCampos>(
    campo: K,
    valor: DatasValoresCampos[K],
  ): void {
    setCampos((c) => ({ ...c, [campo]: valor }))
  }

  function aoSairCampo(
    campo: keyof DatasValoresCampos,
    proximo: DatasValoresCampos = campos,
  ): void {
    setErros((e) => ({ ...e, [campo]: erroDoCampoDatasValores(proximo, campo) ?? undefined }))
    mesclarDadosRascunho(store, patchDeDatasValores(proximo))
  }

  function aoContinuar(): void {
    setTentativaValidacao((t) => t + 1)
    const novosErros = todosOsErrosDatasValores(campos)
    setErros(novosErros)
    if (Object.keys(novosErros).length > 0) return

    const patch = patchDeDatasValores(campos)
    if (consumirRetornoAConferir()) {
      mesclarDadosRascunho(store, patch)
      navegarPara('contrato/conferir')
      return
    }
    avancarPasso(store, 4, patch)
    navegarPara('contrato/garantia')
  }

  const prazoNumero = Number(campos.prazoMeses)
  const termino = calcularTerminoSeguro(campos.dataInicio, prazoNumero)
  const aluguelPorExtenso = valorPorExtensoSeguro(campos.aluguelCentavos)
  const parcelasNumero = Number(campos.taxaPinturaParcelas)
  const parcelaCalculada =
    campos.temTaxaPintura && campos.taxaPinturaTotalCentavos > 0 && parcelasNumero > 0
      ? calcularParcelaPintura(campos.taxaPinturaTotalCentavos, parcelasNumero)
      : null

  return (
    <Layout titulo="Quando começa o contrato e quanto vai custar?" mostrarVoltar={false}>
      <CabecalhoPassos passoAtual={3} />
      <div ref={refConteudo} className="flex flex-col gap-6">
        <div>
          <CampoMascarado
            id="datas-inicio"
            mascara="data"
            rotulo="Data de início"
            erro={erros.dataInicio}
            valor={campos.dataInicio}
            aoMudar={(v) => aoMudarCampo('dataInicio', v)}
            onBlur={() => aoSairCampo('dataInicio')}
          />
          {termino && <p className="text-text-muted mt-1.5 text-sm">Termina em {termino}.</p>}
        </div>

        <div>
          <CampoMascarado
            id="datas-aluguel"
            mascara="moeda"
            rotulo="Valor do aluguel"
            erro={erros.aluguelCentavos}
            valor={campos.aluguelCentavos}
            aoMudar={(v) => aoMudarCampo('aluguelCentavos', v)}
            onBlur={() => aoSairCampo('aluguelCentavos')}
          />
          {aluguelPorExtenso && (
            <p className="text-text-muted mt-1.5 text-sm">{aluguelPorExtenso}.</p>
          )}
        </div>

        <CampoTexto
          id="datas-dia-vencimento"
          rotulo="Dia de vencimento"
          type="number"
          min={1}
          max={31}
          erro={erros.diaVencimento}
          valor={campos.diaVencimento}
          aoMudar={(v) => aoMudarCampo('diaVencimento', v)}
          onBlur={() => aoSairCampo('diaVencimento')}
        />

        <BlocoRecolhido
          aberto={recolhidoAberto}
          aoAlternar={() => setRecolhidoAberto((a) => !a)}
          rotuloMostrar="Mostrar outras condições"
          resumo={resumoOutrasCondicoes(campos)}
        >
          <CampoTexto
            id="datas-prazo"
            rotulo="Prazo do contrato (meses)"
            type="number"
            min={1}
            max={120}
            erro={erros.prazoMeses}
            valor={campos.prazoMeses}
            aoMudar={(v) => aoMudarCampo('prazoMeses', v)}
            onBlur={() => aoSairCampo('prazoMeses')}
          />
          <CampoTexto
            id="datas-multa"
            rotulo="Multa por atraso (%)"
            inputMode="decimal"
            erro={erros.multaAtrasoPercentual}
            valor={campos.multaAtrasoPercentual}
            aoMudar={(v) => aoMudarCampo('multaAtrasoPercentual', v)}
            onBlur={() => aoSairCampo('multaAtrasoPercentual')}
          />
          <CampoTexto
            id="datas-juros"
            rotulo="Juros por mês de atraso (%)"
            inputMode="decimal"
            erro={erros.jurosMesPercentual}
            valor={campos.jurosMesPercentual}
            aoMudar={(v) => aoMudarCampo('jurosMesPercentual', v)}
            onBlur={() => aoSairCampo('jurosMesPercentual')}
          />
          <Selecao
            id="datas-indice"
            rotulo="Índice de reajuste"
            erro={erros.indiceReajuste}
            valor={campos.indiceReajuste ?? ''}
            opcoes={[{ valor: '', rotulo: 'Selecione' }, ...OPCOES_INDICE]}
            aoMudar={(v) => {
              const proximo = { ...campos, indiceReajuste: (v === '' ? null : v) as never }
              setCampos(proximo)
              aoSairCampo('indiceReajuste', proximo)
            }}
          />
        </BlocoRecolhido>

        <div>
          <PerguntaSimNao
            rotulo="Vai cobrar taxa de pintura neste contrato?"
            valor={campos.temTaxaPintura}
            aoMudar={(v) => {
              const proximo = { ...campos, temTaxaPintura: v }
              setCampos(proximo)
              aoSairCampo('temTaxaPintura', proximo)
            }}
          />

          {campos.temTaxaPintura && (
            <div className="mt-4 flex flex-col gap-4">
              <CampoMascarado
                id="datas-pintura-total"
                mascara="moeda"
                rotulo="Valor total da taxa de pintura"
                erro={erros.taxaPinturaTotalCentavos}
                valor={campos.taxaPinturaTotalCentavos}
                aoMudar={(v) => aoMudarCampo('taxaPinturaTotalCentavos', v)}
                onBlur={() => aoSairCampo('taxaPinturaTotalCentavos')}
              />
              <CampoTexto
                id="datas-pintura-parcelas"
                rotulo="Em quantas parcelas"
                type="number"
                min={1}
                erro={erros.taxaPinturaParcelas}
                valor={campos.taxaPinturaParcelas}
                aoMudar={(v) => aoMudarCampo('taxaPinturaParcelas', v)}
                onBlur={() => aoSairCampo('taxaPinturaParcelas')}
              />
              {parcelaCalculada !== null && (
                <p className="text-text-muted text-sm">
                  Parcela de R$ {formatarCentavos(parcelaCalculada)}.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Botao variante="primario" onClick={aoContinuar}>
            Continuar
          </Botao>
          <Botao variante="secundario" onClick={() => navegarPara('contrato/inquilino')}>
            Voltar
          </Botao>
        </div>
      </div>
    </Layout>
  )
}
