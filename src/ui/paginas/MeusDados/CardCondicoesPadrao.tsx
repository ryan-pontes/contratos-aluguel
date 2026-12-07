/**
 * Card "Condições padrão" (`docs/UX.md` §2, §14 — 2 sub-cards: "Prazo e cobrança" e "Garantia
 * e regras", mesmo documento no esquema — `padroesSchema`, ver `useRascunhoPadroes.ts`).
 * Pré-preenche o assistente de novo contrato; mudar aqui não afeta contratos já feitos.
 */
import CampoTexto from '../../componentes/CampoTexto'
import PerguntaRegraOpcional from '../../componentes/PerguntaRegraOpcional'
import Selecao from '../../componentes/Selecao'
import { ufSchema } from '../../../armazenamento/esquema'
import IndicadorSalvo from './IndicadorSalvo'
import type { CampoNumericoPadroes, RascunhoPadroes } from './useRascunhoPadroes'

const OPCOES_INDICE = [
  { valor: 'IGPM', rotulo: 'IGP-M' },
  { valor: 'IPCA', rotulo: 'IPCA' },
]

const OPCOES_GARANTIA = [
  { valor: 'fiador', rotulo: 'Fiador' },
  { valor: 'caucao', rotulo: 'Caução' },
  { valor: 'antecipado', rotulo: 'Aluguel do primeiro mês antecipado' },
  { valor: 'nenhuma', rotulo: 'Nenhuma garantia' },
]

const OPCOES_UF = ufSchema.options.map((uf) => ({ valor: uf, rotulo: uf }))

export default function CardCondicoesPadrao({ rascunho }: { rascunho: RascunhoPadroes }) {
  const { campos, erros, mostrarSalvo, aoMudarCampo, aoSairCampo } = rascunho

  function campoNumerico(
    campo: CampoNumericoPadroes,
    rotulo: string,
    min: number,
    max: number,
    inputMode: 'numeric' | 'decimal' = 'numeric',
  ) {
    return (
      <CampoTexto
        id={`padroes-${campo}`}
        rotulo={rotulo}
        // Percentual é texto com teclado decimal: `type="number"` em pt-BR descartava a
        // vírgula e "1,5" virava 15 (ver `ui/percentual.ts`).
        type={inputMode === 'decimal' ? 'text' : 'number'}
        inputMode={inputMode}
        min={inputMode === 'decimal' ? undefined : min}
        max={inputMode === 'decimal' ? undefined : max}
        valor={campos[campo]}
        erro={erros[campo]}
        aoMudar={(v) => aoMudarCampo(campo, v)}
        onBlur={() => aoSairCampo(campo)}
      />
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Condições padrão</h2>
        <IndicadorSalvo mostrar={mostrarSalvo} />
      </div>

      <div className="border-border bg-surface flex flex-col gap-4 rounded-lg border px-[16px] py-4 sm:p-6">
        <h3 className="text-md font-semibold">Prazo e cobrança</h3>
        {campoNumerico('prazoMeses', 'Prazo do contrato (meses)', 1, 120)}
        {campoNumerico('diaVencimento', 'Dia de vencimento', 1, 31)}
        {campoNumerico('multaAtrasoPercentual', 'Multa por atraso (%)', 0, 100, 'decimal')}
        {campoNumerico('jurosMesPercentual', 'Juros por mês de atraso (%)', 0, 100, 'decimal')}
        <Selecao
          id="padroes-indice-reajuste"
          rotulo="Índice de reajuste"
          valor={campos.indiceReajuste ?? ''}
          erro={erros.indiceReajuste}
          opcoes={[{ valor: '', rotulo: 'Selecione' }, ...OPCOES_INDICE]}
          aoMudar={(v) => {
            aoMudarCampo('indiceReajuste', (v === '' ? null : v) as typeof campos.indiceReajuste)
            aoSairCampo('indiceReajuste')
          }}
        />
      </div>

      <div className="border-border bg-surface flex flex-col gap-4 rounded-lg border px-[16px] py-4 sm:p-6">
        <h3 className="text-md font-semibold">Garantia e regras</h3>
        <Selecao
          id="padroes-garantia-habitual"
          rotulo="Garantia habitual"
          valor={campos.garantiaHabitual ?? ''}
          erro={erros.garantiaHabitual}
          opcoes={[{ valor: '', rotulo: 'Selecione' }, ...OPCOES_GARANTIA]}
          aoMudar={(v) => {
            aoMudarCampo(
              'garantiaHabitual',
              (v === '' ? null : v) as typeof campos.garantiaHabitual,
            )
            aoSairCampo('garantiaHabitual')
          }}
        />
        <PerguntaRegraOpcional
          rotulo="Incluir regra sobre animais?"
          valor={campos.animais}
          aoMudar={(v) => {
            aoMudarCampo('animais', v)
            aoSairCampo('animais')
          }}
        />
        <PerguntaRegraOpcional
          rotulo="Incluir regra sobre veículo de visitante?"
          valor={campos.veiculoVisitante}
          aoMudar={(v) => {
            aoMudarCampo('veiculoVisitante', v)
            aoSairCampo('veiculoVisitante')
          }}
        />

        <h4 className="text-md font-semibold">Foro</h4>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-4 sm:grid-cols-[1fr_auto]">
          <CampoTexto
            id="padroes-foro-cidade"
            rotulo="Cidade"
            multilinha
            valor={campos.foroCidade}
            erro={erros.foroCidade}
            aoMudar={(v) => aoMudarCampo('foroCidade', v)}
            onBlur={() => aoSairCampo('foroCidade')}
          />
          <Selecao
            id="padroes-foro-uf"
            rotulo="UF"
            valor={campos.foroUf}
            erro={erros.foroUf}
            opcoes={[{ valor: '', rotulo: 'Selecione' }, ...OPCOES_UF]}
            aoMudar={(v) => {
              aoMudarCampo('foroUf', v as typeof campos.foroUf)
              aoSairCampo('foroUf')
            }}
          />
        </div>
      </div>
    </section>
  )
}
