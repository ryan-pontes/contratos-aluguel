/**
 * Estado de formulário + conversão + validação de `Imovel` (`armazenamento/esquema.ts`) —
 * compartilhado entre as telas 1 e 2 de adicionar/editar (`docs/UX.md` §3). Separado dos
 * arquivos de componente (Fast Refresh), mesmo padrão de `pessoaCampos.ts`/`enderecoCampos.ts`.
 *
 * Contas (luz, água, lixo, IPTU ou ITR) ganham um padrão sensato ao escolher o tipo (decisão do
 * coordenador, story 07 ponto 6): casa começa com as quatro no inquilino (nada rateado); kitnet
 * segue o mesmo padrão do imóvel fictício de `armazenamento/fixtures.test-helpers.ts` (luz/água
 * individuais, lixo rateado entre as unidades, IPTU do dono) — ainda editável antes de salvar.
 */
import {
  imovelSchema,
  tipoImovelSchema,
  type ContasImovel,
  type Cozinha,
  type ImpostoTerritorial,
  type Imovel,
  type TipoImovel,
} from '../../../armazenamento/esquema'
import {
  enderecoCamposVazios,
  enderecoCandidato,
  enderecoParaCampos,
  erroDoCampoEndereco,
  enderecoResumido as enderecoResumidoDeCampos,
  type EnderecoCampos,
  type ErrosEndereco,
} from '../../componentes/enderecoCampos'
import { erroDoCampo, MSG_CAMPO_OBRIGATORIO } from '../../validacaoCampos'

export interface CamposImovel {
  tipo: TipoImovel | null
  endereco: EnderecoCampos
  identificacaoUnidade: string
  quartos: string
  banheiros: string
  cozinha: Cozinha | null
  sala: boolean | null
  vagaGaragem: boolean | null
  aluguelReferenciaCentavos: number
  /** Área urbana (IPTU, padrão) ou rural (ITR) — muda o nome da conta do imposto. */
  impostoTerritorial: ImpostoTerritorial
  contas: ContasImovel
}

export interface ErrosImovel {
  tipo?: string
  endereco: ErrosEndereco
  identificacaoUnidade?: string
  quartos?: string
  banheiros?: string
  cozinha?: string
  sala?: string
  vagaGaragem?: string
  aluguelReferenciaCentavos?: string
}

const PADRAO_CONTAS: Record<TipoImovel, ContasImovel> = {
  casa: {
    luz: 'inquilino-individual',
    agua: 'inquilino-individual',
    lixo: 'inquilino-individual',
    iptu: 'inquilino-individual',
  },
  kitnet: {
    luz: 'inquilino-individual',
    agua: 'inquilino-individual',
    lixo: 'rateada',
    iptu: 'dono',
  },
}

export function contasPadrao(tipo: TipoImovel): ContasImovel {
  return PADRAO_CONTAS[tipo]
}

export function camposVazios(): CamposImovel {
  return {
    tipo: null,
    endereco: enderecoCamposVazios(),
    identificacaoUnidade: '',
    quartos: '',
    banheiros: '',
    cozinha: null,
    sala: null,
    vagaGaragem: null,
    aluguelReferenciaCentavos: 0,
    impostoTerritorial: 'IPTU',
    contas: PADRAO_CONTAS.casa,
  }
}

export function imovelParaCampos(imovel: Imovel): CamposImovel {
  return {
    tipo: imovel.tipo,
    endereco: enderecoParaCampos(imovel.endereco),
    identificacaoUnidade: imovel.identificacaoUnidade ?? '',
    quartos: String(imovel.descricao.quartos),
    banheiros: String(imovel.descricao.banheiros),
    cozinha: imovel.descricao.cozinha,
    sala: imovel.descricao.sala,
    vagaGaragem: imovel.descricao.vagaGaragem,
    aluguelReferenciaCentavos: imovel.aluguelReferenciaCentavos,
    impostoTerritorial: imovel.impostoTerritorial,
    contas: imovel.contas,
  }
}

function paraNumero(texto: string): number | undefined {
  return texto === '' ? undefined : Number(texto)
}

/** "Rua das Flores, 100" (+ unidade, se kitnet) — vira `apelido` (exibição na lista/remoção). */
export function enderecoResumidoImovel(campos: CamposImovel): string {
  const base = enderecoResumidoDeCampos(campos.endereco)
  return campos.tipo === 'kitnet' && campos.identificacaoUnidade
    ? `${base} — ${campos.identificacaoUnidade}`
    : base
}

/** Candidato para validar contra `imovelSchema` (sem `id`, que só existe ao gravar). */
export function imovelCandidato(campos: CamposImovel): unknown {
  return {
    id: 'candidato', // placeholder só para o formato — `id` real vem de `crypto.randomUUID()` ao salvar.
    tipo: campos.tipo,
    apelido: enderecoResumidoImovel(campos),
    endereco: enderecoCandidato(campos.endereco),
    identificacaoUnidade:
      campos.identificacaoUnidade === '' ? undefined : campos.identificacaoUnidade,
    descricao: {
      quartos: paraNumero(campos.quartos),
      banheiros: paraNumero(campos.banheiros),
      cozinha: campos.cozinha,
      sala: campos.sala,
      vagaGaragem: campos.vagaGaragem,
      observacao: undefined,
    },
    aluguelReferenciaCentavos:
      campos.aluguelReferenciaCentavos === 0 ? undefined : campos.aluguelReferenciaCentavos,
    impostoTerritorial: campos.impostoTerritorial,
    contas: campos.contas,
  }
}

/** Tela 1 ("Qual é o imóvel") válida: tipo escolhido, endereço completo e, se kitnet,
 * identificação da unidade preenchida (regra de UI — o esquema deixa esse campo opcional em
 * qualquer tipo, mas um kitnet sem identificação de unidade não serve para nada no contrato). */
export function tela1Valida(campos: CamposImovel): boolean {
  if (campos.tipo === null) return false
  if (campos.tipo === 'kitnet' && campos.identificacaoUnidade.trim() === '') return false
  return semErroEndereco(campos.endereco)
}

function semErroEndereco(endereco: EnderecoCampos): boolean {
  return (Object.keys(endereco) as (keyof EnderecoCampos)[]).every(
    (campo) => erroDoCampoEndereco(endereco, campo) === null,
  )
}

export function erroDoCampoImovel(
  campos: CamposImovel,
  campo:
    | 'tipo'
    | 'identificacaoUnidade'
    | 'quartos'
    | 'banheiros'
    | 'cozinha'
    | 'sala'
    | 'vagaGaragem'
    | 'aluguelReferenciaCentavos',
): string | null {
  switch (campo) {
    case 'tipo':
      return campos.tipo === null ? MSG_CAMPO_OBRIGATORIO : null
    case 'identificacaoUnidade':
      if (campos.tipo !== 'kitnet') return null
      return campos.identificacaoUnidade.trim() === '' ? MSG_CAMPO_OBRIGATORIO : null
    case 'cozinha':
      return campos.cozinha === null ? MSG_CAMPO_OBRIGATORIO : null
    case 'sala':
      return campos.sala === null ? MSG_CAMPO_OBRIGATORIO : null
    case 'vagaGaragem':
      return campos.vagaGaragem === null ? MSG_CAMPO_OBRIGATORIO : null
    case 'quartos':
    case 'banheiros':
      return erroDoCampo(campos[campo], imovelSchema, imovelCandidato(campos), ['descricao', campo])
    case 'aluguelReferenciaCentavos':
      return erroDoCampo(
        campos.aluguelReferenciaCentavos === 0 ? '' : campos.aluguelReferenciaCentavos,
        imovelSchema,
        imovelCandidato(campos),
        ['aluguelReferenciaCentavos'],
      )
  }
}

export function tela2Valida(campos: CamposImovel): boolean {
  return imovelSchema.omit({ id: true }).safeParse(imovelCandidato(campos)).success
}

export { tipoImovelSchema }
