/**
 * Home (UX §1, §10, §11) — tela inicial do dia a dia: botão principal "Novo contrato" + 4
 * atalhos, faixa de rascunho pela metade (RF-12) e aviso defensivo para o caso raro de chegar
 * aqui sem `meusDados` (ex.: arquivo de configuração importado em branco — UX descreve o
 * caminho normal como "RF-01: sem cadastro → Antes de começar", garantido em `App.tsx`; este
 * aviso cobre a mesma regra também dentro da própria Home, para quem chegar aqui por um hash
 * direto desatualizado).
 */
import { useState } from 'react'
import Aviso from '../../componentes/Aviso'
import Botao from '../../componentes/Botao'
import DialogoConfirmacao from '../../componentes/DialogoConfirmacao'
import Layout from '../../componentes/Layout'
import { navegarPara, type NomeRota } from '../../navegacao'
import { descartarRascunho, useStore } from '../../useStore'

const ROTA_POR_PASSO: Record<number, NomeRota> = {
  1: 'contrato/imovel',
  2: 'contrato/inquilino',
  3: 'contrato/datas-valores',
  4: 'contrato/garantia',
  5: 'contrato/conferir',
  6: 'contrato/gerar',
}

const ATALHOS: { rotulo: string; rota: NomeRota }[] = [
  { rotulo: 'Meus dados', rota: 'meus-dados' },
  { rotulo: 'Meus imóveis', rota: 'imoveis' },
  { rotulo: 'Contratos feitos', rota: 'historico' },
  { rotulo: 'Cópia de segurança', rota: 'copia-de-seguranca' },
]

export default function Home() {
  const store = useStore()
  const [confirmandoDescarte, setConfirmandoDescarte] = useState(false)

  const rascunho = store.rascunho
  const nomeRascunho = rascunho?.dados.inquilino?.nome

  function continuarRascunho(): void {
    if (!rascunho) return
    navegarPara(ROTA_POR_PASSO[rascunho.passoAtual] ?? 'contrato/imovel')
  }

  function confirmarDescarte(): void {
    descartarRascunho(store)
    setConfirmandoDescarte(false)
  }

  return (
    <Layout titulo="Início" mostrarVoltar={false}>
      <div className="flex max-w-xl flex-col gap-6">
        {!store.meusDados && (
          <Aviso tipo="atencao">
            Para usar o Contratos de Aluguel, finalize seu cadastro em “Meus dados” primeiro.
          </Aviso>
        )}

        {rascunho && (
          <Aviso tipo="atencao" titulo="Você tem um contrato pela metade. Continuar?">
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Botao variante="primario" onClick={continuarRascunho}>
                Continuar de onde parei
              </Botao>
              <Botao variante="secundario" onClick={() => setConfirmandoDescarte(true)}>
                Começar um novo
              </Botao>
            </div>
          </Aviso>
        )}

        {/* Com contrato pela metade, "Continuar de onde parei" é a ação principal da tela;
            "Novo contrato" fica como secundário para não disputar com ele. */}
        <Botao
          variante={rascunho ? 'secundario' : 'primario'}
          className="min-h-16 text-xl"
          onClick={() => navegarPara('contrato/imovel')}
        >
          Novo contrato
        </Botao>

        <nav aria-label="Atalhos" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ATALHOS.map((atalho) => (
            <Botao key={atalho.rota} variante="secundario" onClick={() => navegarPara(atalho.rota)}>
              {atalho.rotulo}
            </Botao>
          ))}
        </nav>
      </div>

      <DialogoConfirmacao
        aberto={confirmandoDescarte}
        titulo={
          nomeRascunho
            ? `Começar um novo contrato vai apagar o que você preencheu em 'Contrato de ${nomeRascunho}'. Quer mesmo começar de novo?`
            : 'Começar um novo contrato vai apagar o que você já preencheu. Quer mesmo começar de novo?'
        }
        textoConfirmar="Começar um novo"
        destrutivo
        aoConfirmar={confirmarDescarte}
        aoCancelar={() => setConfirmandoDescarte(false)}
      />
    </Layout>
  )
}
