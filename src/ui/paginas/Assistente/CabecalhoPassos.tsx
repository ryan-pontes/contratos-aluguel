/**
 * Cabeçalho comum aos 5 passos do assistente (`docs/UX.md` §11 "Assistente — geral"): indicador
 * de progresso (`IndicadorDePassos`, já cobre a trilha desktop/texto mobile) + "Sair sem
 * terminar", com a confirmação literal de UX. Usado com `Layout mostrarVoltar={false}` — o
 * assistente usa esta saída própria em vez do link genérico "Voltar para o início" do cabeçalho
 * padrão (aquele navega sem perguntar nada; aqui precisa confirmar antes).
 */
import { useState } from 'react'
import DialogoConfirmacao from '../../componentes/DialogoConfirmacao'
import IndicadorDePassos from '../../componentes/IndicadorDePassos'
import { navegarPara } from '../../navegacao'
import { consumirRetornoAConferir } from './retornoAConferir'
import { consumirRetornoAoAssistente } from './retornoAposImovel'
import { PASSOS } from './rotasPassos'

export interface CabecalhoPassosProps {
  passoAtual: number
}

export default function CabecalhoPassos({ passoAtual }: CabecalhoPassosProps) {
  const [confirmando, setConfirmando] = useState(false)

  return (
    <div className="mb-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <IndicadorDePassos passos={PASSOS} passoAtual={passoAtual} />
        <button
          type="button"
          onClick={() => setConfirmando(true)}
          className="text-md text-accent hover:bg-surface-2 focus-visible:ring-accent-hover focus-visible:ring-offset-bg min-h-12 rounded-md px-2 font-semibold focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Sair sem terminar
        </button>
      </div>

      <DialogoConfirmacao
        aberto={confirmando}
        titulo="O que você preencheu fica salvo. Quer sair mesmo?"
        textoConfirmar="Sair sem terminar"
        aoConfirmar={() => {
          setConfirmando(false)
          // Limpa sinais de "corrigir e voltar" em memória (`retornoAConferir.ts`,
          // `retornoAposImovel.ts`) — sem isso, sair no meio de uma correção deixaria a marca
          // pendente para a próxima vez que a pessoa clicar "Continuar" em qualquer passo,
          // mesmo numa sessão sem relação com a correção abandonada.
          consumirRetornoAConferir()
          consumirRetornoAoAssistente()
          navegarPara('home')
        }}
        aoCancelar={() => setConfirmando(false)}
      />
    </div>
  )
}
