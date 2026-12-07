/**
 * "Antes de começar" (UX §1, §10, §11) — primeira tela de quem abre o site sem dados salvos.
 * Dois caminhos: trazer uma cópia de configuração (`importar` + `confirmarImportacao`,
 * `armazenamento/backup.ts`) ou preencher agora (vai para "Meus dados").
 *
 * Decisão: a importação aqui não pede confirmação destrutiva (UX §11 "Restaurar backup" é da
 * tela Cópia de segurança, story 12, onde JÁ existem dados reais para perder). Esta tela só
 * aparece quando `meusDados` é `null` (RF-01) — não há nada de valor para a confirmação
 * proteger; "usando importar + confirmação" (story 05, ponto 7) lê como as duas funções reais
 * de `backup.ts` (`importar` lê/valida, `confirmarImportacao` grava), não como um diálogo.
 * Reverter se: a story 12 compartilhar este mesmo componente para "Cópia de segurança" (aí
 * passaria a ter dados reais em risco e precisaria do `DialogoConfirmacao`).
 */
import { useRef, useState, type ChangeEvent } from 'react'
import {
  ArquivoGrande,
  FormatoInvalido,
  confirmarImportacao,
  importar,
} from '../../../armazenamento/backup'
import { GravacaoIndisponivel, GravacaoInvalida, obterSituacao } from '../../../armazenamento/store'
import { VersaoFutura } from '../../../armazenamento/migracoes'
import Botao from '../../componentes/Botao'
import Aviso from '../../componentes/Aviso'
import Layout from '../../componentes/Layout'
import { navegarPara } from '../../navegacao'

const MENSAGEM_ARQUIVO_GRANDE =
  'Esse arquivo é grande demais para ser uma cópia deste site (mais de 5 MB). Confira se escolheu o arquivo certo.'
const MENSAGEM_VERSAO_FUTURA_IMPORTACAO =
  'Esse arquivo foi salvo por uma versão mais nova deste site. Não é possível trazê-lo aqui agora.'
const MENSAGEM_FALHA_AO_SALVAR = 'Não foi possível salvar os dados importados neste navegador.'
const MENSAGEM_DADOS_CORROMPIDOS =
  'Não conseguimos ler os dados salvos aqui — podem estar corrompidos. Uma cópia do que havia foi guardada neste navegador, para o caso de precisar recuperar depois. Por enquanto, você pode preencher de novo ou trazer uma cópia de segurança, se tiver uma.'

export default function AntesDeComecar() {
  const refInput = useRef<HTMLInputElement>(null)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const situacao = obterSituacao()

  async function aoEscolherArquivo(evento: ChangeEvent<HTMLInputElement>): Promise<void> {
    const arquivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!arquivo) return

    setErro(null)
    setCarregando(true)
    const resultado = await importar(arquivo)

    if (resultado instanceof ArquivoGrande) {
      setErro(MENSAGEM_ARQUIVO_GRANDE)
    } else if (resultado instanceof FormatoInvalido) {
      setErro(resultado.detalhe)
    } else if (resultado instanceof VersaoFutura) {
      setErro(MENSAGEM_VERSAO_FUTURA_IMPORTACAO)
    } else {
      const gravacao = confirmarImportacao(resultado)
      if (gravacao instanceof GravacaoInvalida || gravacao instanceof GravacaoIndisponivel) {
        setErro(MENSAGEM_FALHA_AO_SALVAR)
      } else {
        navegarPara('home')
        return
      }
    }
    setCarregando(false)
  }

  return (
    <Layout titulo="Bem-vindo ao Contratos de Aluguel" mostrarVoltar={false}>
      <div className="flex max-w-xl flex-col gap-4">
        <p className="text-text-muted text-base">
          Se alguém já preparou seus dados em um arquivo, traga essa cópia. Senão, preenchemos
          agora, com calma.
        </p>

        {situacao.tipo === 'corrompido' && (
          <Aviso tipo="atencao" titulo="Não conseguimos ler os dados salvos aqui">
            {MENSAGEM_DADOS_CORROMPIDOS}
          </Aviso>
        )}

        <p className="text-text-muted text-base">
          Já usou este site antes? Se o navegador apagou seus dados, traga sua cópia de segurança.
        </p>

        <p className="text-text-muted text-base">
          Tudo o que você preencher fica guardado só neste navegador. Use o site no seu próprio
          computador ou celular: em aparelho de outra pessoa, quem abrir o site depois vê seus
          dados.
        </p>

        {erro && <Aviso tipo="erro">{erro}</Aviso>}

        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <Botao
            type="button"
            variante="primario"
            carregando={carregando}
            textoCarregando="Lendo arquivo..."
            onClick={() => refInput.current?.click()}
          >
            Trazer cópia de configuração
          </Botao>
          <Botao type="button" variante="secundario" onClick={() => navegarPara('meus-dados')}>
            Preencher agora
          </Botao>
        </div>

        <input
          ref={refInput}
          type="file"
          accept="application/json,.json"
          aria-label="Arquivo de cópia de configuração"
          className="hidden"
          onChange={aoEscolherArquivo}
        />
      </div>
    </Layout>
  )
}
