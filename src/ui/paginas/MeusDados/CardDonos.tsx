/**
 * Card "Dono(s) do imóvel" (`docs/UX.md` §2) — pergunta do segundo dono, formulário de cada
 * locador (`FormularioPessoa`), endereço (`FormularioEndereco`) e cidade de assinatura.
 */
import CampoTexto from '../../componentes/CampoTexto'
import FormularioEndereco from '../../componentes/FormularioEndereco'
import FormularioPessoa from '../../componentes/FormularioPessoa'
import PerguntaSimNao from '../../componentes/PerguntaSimNao'
import IndicadorSalvo from './IndicadorSalvo'
import type { RascunhoMeusDados } from './useRascunhoMeusDados'

export default function CardDonos({ rascunho }: { rascunho: RascunhoMeusDados }) {
  const { campos, erros, mostrarSalvo } = rascunho

  return (
    <section className="border-border bg-surface flex flex-col gap-6 rounded-lg border px-[16px] py-4 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Dono(s) do imóvel</h2>
        <IndicadorSalvo mostrar={mostrarSalvo} />
      </div>

      <PerguntaSimNao
        rotulo="Tem um segundo dono do imóvel com você (por exemplo, seu cônjuge)?"
        valor={campos.temSegundoDono}
        aoMudar={rascunho.aoMudarTemSegundoDono}
      />

      <FormularioPessoa
        idPrefix="locador1"
        titulo={campos.temSegundoDono ? 'Primeiro dono' : undefined}
        valor={campos.locador1}
        erros={erros.locador1}
        aoMudarCampo={rascunho.aoMudarLocador(0)}
        aoSairCampo={rascunho.aoSairLocador(0)}
        dadosDoAparelho
      />

      {campos.temSegundoDono && (
        <FormularioPessoa
          idPrefix="locador2"
          titulo="Segundo dono"
          valor={campos.locador2}
          erros={erros.locador2}
          aoMudarCampo={rascunho.aoMudarLocador(1)}
          aoSairCampo={rascunho.aoSairLocador(1)}
        />
      )}

      <h3 className="text-md font-semibold">Endereço</h3>
      <FormularioEndereco
        idPrefix="endereco-donos"
        valor={campos.endereco}
        erros={erros.endereco}
        aoMudarCampo={rascunho.aoMudarEndereco}
        aoSairCampo={rascunho.aoSairEndereco}
        dadosDoAparelho
      />

      <CampoTexto
        id="cidade-assinatura"
        autoComplete="address-level2"
        rotulo="Cidade onde o contrato é assinado"
        multilinha
        ajuda="Pré-preenchida com a cidade do endereço — altere se for diferente."
        valor={campos.cidadeAssinatura}
        erro={erros.cidadeAssinatura}
        aoMudar={rascunho.aoMudarCidadeAssinatura}
        onBlur={rascunho.aoSairCidadeAssinatura}
      />
    </section>
  )
}
