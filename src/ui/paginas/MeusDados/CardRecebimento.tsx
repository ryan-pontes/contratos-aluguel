/**
 * Card "Como você recebe o aluguel" (`docs/UX.md` §2) — seleção Pix/conta bancária, revela só
 * os campos da opção escolhida.
 */
import CampoTexto from '../../componentes/CampoTexto'
import EscolhaEmCartoes from '../../componentes/EscolhaEmCartoes'
import IndicadorSalvo from './IndicadorSalvo'
import type { RascunhoMeusDados } from './useRascunhoMeusDados'

const OPCOES_RECEBIMENTO = [
  { valor: 'pix', rotulo: 'Pix' },
  { valor: 'conta', rotulo: 'Conta bancária' },
]

export default function CardRecebimento({ rascunho }: { rascunho: RascunhoMeusDados }) {
  const { campos, erros, mostrarSalvo } = rascunho

  return (
    <section className="border-border bg-surface flex flex-col gap-6 rounded-lg border px-[16px] py-4 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Como você recebe o aluguel</h2>
        <IndicadorSalvo mostrar={mostrarSalvo} />
      </div>

      <EscolhaEmCartoes
        rotulo="Como você recebe o aluguel"
        rotuloOculto
        opcoes={OPCOES_RECEBIMENTO}
        valorSelecionado={campos.recebimentoTipo}
        aoSelecionar={(v) => rascunho.aoMudarRecebimentoTipo(v as 'pix' | 'conta')}
        erro={erros.recebimentoTipo}
      />

      {campos.recebimentoTipo === 'pix' && (
        <CampoTexto
          id="pix-chave"
          rotulo="Chave Pix"
          multilinha
          valor={campos.pixChave}
          erro={erros.pixChave}
          aoMudar={(v) => rascunho.aoMudarCampoRecebimento('pixChave', v)}
          onBlur={() => rascunho.aoSairCampoRecebimento('pixChave')}
        />
      )}

      {campos.recebimentoTipo === 'conta' && (
        <div className="flex flex-col gap-4">
          <CampoTexto
            id="conta-banco"
            rotulo="Banco"
            multilinha
            valor={campos.contaBanco}
            erro={erros.contaBanco}
            aoMudar={(v) => rascunho.aoMudarCampoRecebimento('contaBanco', v)}
            onBlur={() => rascunho.aoSairCampoRecebimento('contaBanco')}
          />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-4">
            <CampoTexto
              id="conta-agencia"
              rotulo="Agência"
              valor={campos.contaAgencia}
              erro={erros.contaAgencia}
              aoMudar={(v) => rascunho.aoMudarCampoRecebimento('contaAgencia', v)}
              onBlur={() => rascunho.aoSairCampoRecebimento('contaAgencia')}
            />
            <CampoTexto
              id="conta-numero"
              rotulo="Conta"
              valor={campos.contaConta}
              erro={erros.contaConta}
              aoMudar={(v) => rascunho.aoMudarCampoRecebimento('contaConta', v)}
              onBlur={() => rascunho.aoSairCampoRecebimento('contaConta')}
            />
          </div>
          <CampoTexto
            id="conta-titular"
            rotulo="Titular da conta"
            multilinha
            valor={campos.contaTitular}
            erro={erros.contaTitular}
            aoMudar={(v) => rascunho.aoMudarCampoRecebimento('contaTitular', v)}
            onBlur={() => rascunho.aoSairCampoRecebimento('contaTitular')}
          />
        </div>
      )}
    </section>
  )
}
