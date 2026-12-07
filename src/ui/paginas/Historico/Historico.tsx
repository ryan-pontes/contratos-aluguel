/**
 * Tela "Contratos feitos" (`docs/UX.md` §8; RF-07) — lista + "Ver" (prévia só leitura, a partir
 * do snapshot) + "Renovar" (passo 3, só data de início e valores novos) + "Duplicar" (passo 1,
 * tudo editável). Histórico é read-mostly (notas da story): qualquer ação aqui cria um
 * `Rascunho`/`ContratoGerado` novo, nunca altera o `ContratoGerado` existente.
 *
 * "Ver" roda o motor (`montarEntrada` + `gerarContrato`) sobre `contrato.dados` — nunca sobre
 * `store.meusDados`/`store.imoveis` atuais — e reaproveita `ContratoImpresso` (story 10) para
 * não duplicar a renderização do texto do contrato. "Abrir impressão" usa o mesmo caminho do
 * passo 6 (`src/plataforma/impressao.ts`): no site, `window.print()`; no app Android, o diálogo
 * de impressão do sistema, que não teria outro jeito de ser aberto (o WebView não tem menu
 * "Imprimir" de navegador).
 */
import { useState } from 'react'
import type { ContratoGerado } from '../../../armazenamento/esquema'
import { montarEntrada } from '../../../conteudo/adaptador'
import { gerarContrato } from '../../../dominio/motor/verificar'
import Aviso from '../../componentes/Aviso'
import Botao from '../../componentes/Botao'
import DialogoConfirmacao from '../../componentes/DialogoConfirmacao'
import Layout from '../../componentes/Layout'
import ContratoImpresso from '../../impressao/ContratoImpresso'
import { navegarPara } from '../../navegacao'
import { abrirImpressao, nomeDoArquivoDoContrato } from '../../../plataforma/impressao'
import { iniciarRascunhoDoHistorico, useStore } from '../../useStore'
import { hojeComoDataCivil } from '../Assistente/hoje'
import Lista from './Lista'
import { statusDoContrato } from './statusContrato'

type TipoDeAcao = 'renovar' | 'duplicar'
type AcaoPendente = { tipo: TipoDeAcao; contrato: ContratoGerado } | null
type Visao = { tipo: 'lista' } | { tipo: 'ver'; contrato: ContratoGerado }

const PASSO_DA_ACAO: Record<TipoDeAcao, number> = { renovar: 3, duplicar: 1 }
const ROTA_DA_ACAO = {
  renovar: 'contrato/datas-valores',
  duplicar: 'contrato/imovel',
} as const
const TEXTO_CONFIRMAR_ACAO: Record<TipoDeAcao, string> = {
  renovar: 'Renovar',
  duplicar: 'Duplicar',
}

function VerContrato({ contrato, aoVoltar }: { contrato: ContratoGerado; aoVoltar: () => void }) {
  const montado = montarEntrada(contrato.dados)
  const resultado = gerarContrato(montado.entrada)

  return (
    <Layout titulo={`Contrato de ${contrato.dados.inquilino.nome}`} mostrarVoltar={false}>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row print:hidden">
        {resultado.status === 'ok' && (
          <Botao
            variante="primario"
            onClick={() =>
              void abrirImpressao(
                nomeDoArquivoDoContrato(contrato.dados.inquilino.nome, new Date(contrato.geradoEm)),
              ).catch(() => undefined)
            }
          >
            Abrir impressão
          </Botao>
        )}
        <Botao variante="secundario" onClick={aoVoltar}>
          Voltar à lista
        </Botao>
      </div>
      {resultado.status === 'ok' ? (
        <ContratoImpresso
          contrato={resultado.valor}
          linhasDeAssinatura={montado.linhasDeAssinatura}
        />
      ) : (
        <Aviso tipo="erro">Não foi possível exibir este contrato.</Aviso>
      )}
    </Layout>
  )
}

export default function Historico() {
  const store = useStore()
  const [visao, setVisao] = useState<Visao>({ tipo: 'lista' })
  const [pendente, setPendente] = useState<AcaoPendente>(null)

  function executarAcao(tipo: TipoDeAcao, contrato: ContratoGerado): void {
    iniciarRascunhoDoHistorico(store, contrato.dados, PASSO_DA_ACAO[tipo])
    navegarPara(ROTA_DA_ACAO[tipo])
  }

  function iniciarAcao(tipo: TipoDeAcao, contrato: ContratoGerado): void {
    if (store.rascunho) {
      setPendente({ tipo, contrato })
      return
    }
    executarAcao(tipo, contrato)
  }

  if (visao.tipo === 'ver') {
    return <VerContrato contrato={visao.contrato} aoVoltar={() => setVisao({ tipo: 'lista' })} />
  }

  const hoje = hojeComoDataCivil()
  const itens = [...store.contratos]
    .sort((a, b) => b.geradoEm.localeCompare(a.geradoEm))
    .map((contrato) => ({ contrato, status: statusDoContrato(contrato.dados, hoje) }))

  const nomeRascunhoPendente = store.rascunho?.dados.inquilino?.nome

  return (
    <Layout titulo="Contratos feitos">
      <Lista
        itens={itens}
        aoNovoContrato={() => navegarPara('contrato/imovel')}
        aoVer={(contrato) => setVisao({ tipo: 'ver', contrato })}
        aoRenovar={(contrato) => iniciarAcao('renovar', contrato)}
        aoDuplicar={(contrato) => iniciarAcao('duplicar', contrato)}
      />

      <DialogoConfirmacao
        aberto={pendente !== null}
        titulo={
          nomeRascunhoPendente
            ? `Começar um novo contrato vai apagar o que você preencheu em 'Contrato de ${nomeRascunhoPendente}'. Quer mesmo começar de novo?`
            : 'Começar um novo contrato vai apagar o que você já preencheu. Quer mesmo começar de novo?'
        }
        textoConfirmar={pendente ? TEXTO_CONFIRMAR_ACAO[pendente.tipo] : 'Continuar'}
        destrutivo
        aoConfirmar={() => {
          if (pendente) executarAcao(pendente.tipo, pendente.contrato)
          setPendente(null)
        }}
        aoCancelar={() => setPendente(null)}
      />
    </Layout>
  )
}
