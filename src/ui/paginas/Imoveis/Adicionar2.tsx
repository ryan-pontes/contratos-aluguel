/**
 * Tela 2 "Detalhes e aluguel" (`docs/UX.md` §3) — quartos, banheiros, cozinha, vaga de garagem,
 * aluguel de referência, onde fica o imóvel (cidade → IPTU, zona rural → ITR; o nome da linha
 * do imposto acompanha a escolha logo abaixo) e quem paga cada conta. "Tem sala?" é campo do coordenador: o esquema
 * exige `descricao.sala` (booleano obrigatório) e `docs/UX.md` §3 não lista esse campo — ver
 * desvios registrados no fechamento da story.
 */
import { useEffect, useRef } from 'react'
import Botao from '../../componentes/Botao'
import CampoMascarado from '../../componentes/CampoMascarado'
import CampoTexto from '../../componentes/CampoTexto'
import EscolhaEmCartoes from '../../componentes/EscolhaEmCartoes'
import PerguntaSimNao from '../../componentes/PerguntaSimNao'
import Selecao from '../../componentes/Selecao'
import {
  cozinhaSchema,
  impostoTerritorialSchema,
  statusContaSchema,
  type Cozinha,
  type ImpostoTerritorial,
  type StatusConta,
} from '../../../armazenamento/esquema'
import type { CamposImovel, ErrosImovel } from './imovelCampos'

const ROTULO_COZINHA: Record<Cozinha, string> = { separada: 'Separada', conjugada: 'Conjugada' }
const OPCOES_COZINHA = cozinhaSchema.options.map((valor) => ({
  valor,
  rotulo: ROTULO_COZINHA[valor],
}))

const ROTULO_CONTA: Record<StatusConta, string> = {
  'inquilino-individual': 'O inquilino paga direto',
  rateada: 'Dividida entre as unidades',
  dono: 'Eu pago',
  'nao-se-aplica': 'Não tem essa conta',
}
const OPCOES_CONTA = statusContaSchema.options.map((valor) => ({
  valor,
  rotulo: ROTULO_CONTA[valor],
}))

const OPCOES_LOCALIZACAO: Record<ImpostoTerritorial, { rotulo: string; descricao: string }> = {
  IPTU: { rotulo: 'Na cidade', descricao: 'O imposto é o IPTU.' },
  ITR: { rotulo: 'Na zona rural', descricao: 'Sítio, chácara ou fazenda. O imposto é o ITR.' },
}
const OPCOES_IMPOSTO = impostoTerritorialSchema.options.map((valor) => ({
  valor,
  ...OPCOES_LOCALIZACAO[valor],
}))

/** A conta `iptu` é o imposto do imóvel: o rótulo segue a escolha de cidade ou zona rural. */
function contasDaTela(imposto: ImpostoTerritorial) {
  return [
    { campo: 'luz', rotulo: 'Conta de luz' },
    { campo: 'agua', rotulo: 'Conta de água' },
    { campo: 'lixo', rotulo: 'Taxa de lixo' },
    { campo: 'iptu', rotulo: imposto },
  ] as const satisfies readonly { campo: keyof CamposImovel['contas']; rotulo: string }[]
}

export interface Adicionar2Props {
  valor: CamposImovel
  erros: ErrosImovel
  tentativaValidacao: number
  aoMudarCampo: <K extends keyof CamposImovel>(campo: K, valor: CamposImovel[K]) => void
  aoMudarConta: (conta: keyof CamposImovel['contas'], valor: StatusConta) => void
  aoVoltar: () => void
  aoSalvar: () => void
}

export default function Adicionar2({
  valor,
  erros,
  tentativaValidacao,
  aoMudarCampo,
  aoMudarConta,
  aoVoltar,
  aoSalvar,
}: Adicionar2Props) {
  const refConteudo = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (tentativaValidacao === 0) return
    refConteudo.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [tentativaValidacao])

  return (
    <div ref={refConteudo} className="flex flex-col gap-6">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-4">
        <CampoTexto
          id="imovel-quartos"
          rotulo="Quartos"
          type="number"
          min={0}
          max={20}
          valor={valor.quartos}
          erro={erros.quartos}
          aoMudar={(v) => aoMudarCampo('quartos', v)}
        />
        <CampoTexto
          id="imovel-banheiros"
          rotulo="Banheiros"
          type="number"
          min={0}
          max={20}
          valor={valor.banheiros}
          erro={erros.banheiros}
          aoMudar={(v) => aoMudarCampo('banheiros', v)}
        />
      </div>

      <Selecao
        id="imovel-cozinha"
        rotulo="Cozinha"
        valor={valor.cozinha ?? ''}
        erro={erros.cozinha}
        opcoes={[{ valor: '', rotulo: 'Selecione' }, ...OPCOES_COZINHA]}
        aoMudar={(v) => aoMudarCampo('cozinha', (v === '' ? null : v) as Cozinha | null)}
      />

      <PerguntaSimNao
        rotulo="Tem sala?"
        valor={valor.sala}
        aoMudar={(v) => aoMudarCampo('sala', v)}
        erro={erros.sala}
      />

      <PerguntaSimNao
        rotulo="Tem vaga de garagem?"
        valor={valor.vagaGaragem}
        aoMudar={(v) => aoMudarCampo('vagaGaragem', v)}
        erro={erros.vagaGaragem}
      />

      <CampoMascarado
        id="imovel-aluguel"
        mascara="moeda"
        rotulo="Aluguel de referência"
        valor={valor.aluguelReferenciaCentavos}
        erro={erros.aluguelReferenciaCentavos}
        aoMudar={(v) => aoMudarCampo('aluguelReferenciaCentavos', v)}
      />

      <EscolhaEmCartoes
        rotulo="Onde fica o imóvel?"
        opcoes={OPCOES_IMPOSTO}
        valorSelecionado={valor.impostoTerritorial}
        aoSelecionar={(v) => aoMudarCampo('impostoTerritorial', v as ImpostoTerritorial)}
      />

      <div className="flex flex-col gap-4">
        <h2 className="text-md font-semibold">Quem paga cada conta</h2>
        {contasDaTela(valor.impostoTerritorial).map(({ campo, rotulo }) => (
          <Selecao
            key={campo}
            rotulo={rotulo}
            opcoes={OPCOES_CONTA}
            valor={valor.contas[campo]}
            aoMudar={(v) => aoMudarConta(campo, v as StatusConta)}
          />
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Botao variante="primario" onClick={aoSalvar}>
          Salvar imóvel
        </Botao>
        <Botao variante="secundario" onClick={aoVoltar}>
          Voltar
        </Botao>
      </div>
    </div>
  )
}
