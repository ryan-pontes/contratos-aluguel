/**
 * Passo 2 do assistente — "Quem vai morar no imóvel?" (`docs/UX.md` §4). `FormularioPessoa`
 * (nome, estado civil, profissão, RG, CPF, nacionalidade, tratamento) + um bloco recolhido com
 * data de nascimento e telefone, os dois opcionais (decisão do coordenador).
 */
import { useEffect, useRef, useState } from 'react'
import { inquilinoSchema } from '../../../armazenamento/esquema'
import BlocoRecolhido from '../../componentes/BlocoRecolhido'
import Botao from '../../componentes/Botao'
import CampoMascarado from '../../componentes/CampoMascarado'
import FormularioPessoa from '../../componentes/FormularioPessoa'
import Layout from '../../componentes/Layout'
import { navegarPara } from '../../navegacao'
import { useStore } from '../../useStore'
import CabecalhoPassos from './CabecalhoPassos'
import {
  erroDoCampoInquilino,
  inquilinoCamposVazios,
  inquilinoCandidato,
  inquilinoParaCampos,
  inquilinoValido,
  type ErrosInquilino,
  type InquilinoCampos,
} from './inquilinoCampos'
import { avancarPasso, mesclarDadosRascunho, rascunhoOuNovo } from './rascunhoAssistente'
import { consumirRetornoAConferir } from './retornoAConferir'
import { useGuardaDePasso } from './useGuardaDePasso'
import type { PessoaCampos } from '../../componentes/pessoaCampos'

const CAMPOS_PESSOA = ['genero', 'nome', 'estadoCivil', 'profissao', 'rg', 'cpf'] as const

export default function Passo2Inquilino() {
  const store = useStore()
  const rascunho = rascunhoOuNovo(store)
  const precisaRedirecionar = useGuardaDePasso(2, rascunho.dados)

  const [campos, setCampos] = useState<InquilinoCampos>(() =>
    rascunho.dados.inquilino
      ? inquilinoParaCampos(rascunho.dados.inquilino)
      : inquilinoCamposVazios(),
  )
  const [erros, setErros] = useState<ErrosInquilino>({})
  const [tentativaValidacao, setTentativaValidacao] = useState(0)
  const [recolhidoAberto, setRecolhidoAberto] = useState(false)
  const refConteudo = useRef<HTMLDivElement>(null)
  // Leitura síncrona dentro do mesmo handler (card/seleção chama `aoMudarCampo` e `aoSairCampo`
  // em sequência, no mesmo evento, antes do re-render aplicar o `setCampos` anterior) — mesmo
  // padrão de `useRascunhoPadroes.ts`/`useRascunhoMeusDados.ts`.
  const camposRef = useRef(campos)

  useEffect(() => {
    if (tentativaValidacao === 0) return
    refConteudo.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [tentativaValidacao])

  if (precisaRedirecionar) return null

  function aoMudarCampo<K extends keyof InquilinoCampos>(
    campo: K,
    valor: InquilinoCampos[K],
  ): void {
    const proximo = { ...camposRef.current, [campo]: valor }
    camposRef.current = proximo
    setCampos(proximo)
  }

  /** Mesma função de cima, mas com a assinatura genérica sobre `PessoaCampos` que
   * `FormularioPessoa` espera (`InquilinoCampos` estende `PessoaCampos`, então todo campo de
   * pessoa é também um campo válido do inquilino). */
  function aoMudarCampoPessoa<K extends keyof PessoaCampos>(
    campo: K,
    valor: PessoaCampos[K],
  ): void {
    aoMudarCampo(campo, valor as InquilinoCampos[K])
  }

  function autosalvarSeValido(proximo: InquilinoCampos): void {
    const resultado = inquilinoSchema.safeParse(inquilinoCandidato(proximo))
    if (resultado.success) {
      mesclarDadosRascunho(store, { inquilino: resultado.data })
    }
  }

  function aoSairCampo(campo: keyof InquilinoCampos): void {
    const atual = camposRef.current
    setErros((e) => ({ ...e, [campo]: erroDoCampoInquilino(atual, campo) ?? undefined }))
    autosalvarSeValido(atual)
  }

  function aoContinuar(): void {
    setTentativaValidacao((t) => t + 1)
    const atual = camposRef.current
    const novosErros: ErrosInquilino = {}
    for (const campo of [...CAMPOS_PESSOA, 'dataNascimento', 'telefone'] as const) {
      const mensagem = erroDoCampoInquilino(atual, campo)
      if (mensagem) novosErros[campo] = mensagem
    }
    setErros(novosErros)
    if (!inquilinoValido(atual)) return

    const dados = inquilinoSchema.parse(inquilinoCandidato(atual))

    if (consumirRetornoAConferir()) {
      mesclarDadosRascunho(store, { inquilino: dados })
      navegarPara('contrato/conferir')
      return
    }
    avancarPasso(store, 3, { inquilino: dados })
    navegarPara('contrato/datas-valores')
  }

  const resumoRecolhido =
    campos.dataNascimento || campos.telefone
      ? [
          campos.telefone && `telefone ${campos.telefone}`,
          campos.dataNascimento && 'data de nascimento preenchida',
        ]
          .filter(Boolean)
          .join(' · ')
      : 'nenhum preenchido'

  return (
    <Layout titulo="Quem vai morar no imóvel?" mostrarVoltar={false}>
      <CabecalhoPassos passoAtual={2} />
      <div ref={refConteudo} className="flex flex-col gap-6">
        <FormularioPessoa
          idPrefix="inquilino"
          valor={campos}
          erros={erros}
          aoMudarCampo={aoMudarCampoPessoa}
          aoSairCampo={aoSairCampo}
        />

        <BlocoRecolhido
          aberto={recolhidoAberto}
          aoAlternar={() => setRecolhidoAberto((a) => !a)}
          rotuloMostrar="Mostrar mais informações"
          resumo={resumoRecolhido}
        >
          <CampoMascarado
            id="inquilino-data-nascimento"
            mascara="data"
            rotulo="Data de nascimento"
            ajuda="Opcional"
            valor={campos.dataNascimento}
            erro={erros.dataNascimento}
            aoMudar={(v) => aoMudarCampo('dataNascimento', v)}
            onBlur={() => aoSairCampo('dataNascimento')}
          />
          <CampoMascarado
            id="inquilino-telefone"
            mascara="telefone"
            rotulo="Telefone"
            ajuda="Opcional"
            valor={campos.telefone}
            erro={erros.telefone}
            aoMudar={(v) => aoMudarCampo('telefone', v)}
            onBlur={() => aoSairCampo('telefone')}
          />
        </BlocoRecolhido>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Botao variante="primario" onClick={aoContinuar}>
            Continuar
          </Botao>
          <Botao variante="secundario" onClick={() => navegarPara('contrato/imovel')}>
            Voltar
          </Botao>
        </div>
      </div>
    </Layout>
  )
}
