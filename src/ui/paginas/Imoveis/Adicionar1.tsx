/**
 * Tela 1 "Qual é o imóvel" (`docs/UX.md` §3) — tipo (primeiro campo, define a variante do
 * contrato), endereço completo, identificação da unidade (só kitnet).
 */
import { useEffect, useRef } from 'react'
import Botao from '../../componentes/Botao'
import CampoTexto from '../../componentes/CampoTexto'
import EscolhaEmCartoes from '../../componentes/EscolhaEmCartoes'
import FormularioEndereco from '../../componentes/FormularioEndereco'
import type { EnderecoCampos } from '../../componentes/enderecoCampos'
import { tipoImovelSchema, type TipoImovel } from '../../../armazenamento/esquema'
import type { CamposImovel, ErrosImovel } from './imovelCampos'

const OPCOES_TIPO = tipoImovelSchema.options.map((valor) => ({
  valor,
  rotulo: valor === 'casa' ? 'Casa' : 'Kitnet',
}))

export interface Adicionar1Props {
  valor: CamposImovel
  erros: ErrosImovel
  tentativaValidacao: number
  aoMudarCampo: <K extends keyof CamposImovel>(campo: K, valor: CamposImovel[K]) => void
  aoMudarEndereco: <K extends keyof EnderecoCampos>(campo: K, valor: EnderecoCampos[K]) => void
  aoSairEndereco: (campo: keyof EnderecoCampos) => void
  aoContinuar: () => void
  aoCancelar: () => void
}

export default function Adicionar1({
  valor,
  erros,
  tentativaValidacao,
  aoMudarCampo,
  aoMudarEndereco,
  aoSairEndereco,
  aoContinuar,
  aoCancelar,
}: Adicionar1Props) {
  const refConteudo = useRef<HTMLDivElement>(null)

  // UX §13: "ao falhar o avanço, o foco move para o primeiro campo com erro".
  useEffect(() => {
    if (tentativaValidacao === 0) return
    refConteudo.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [tentativaValidacao])

  return (
    <div ref={refConteudo} className="flex flex-col gap-6">
      <EscolhaEmCartoes
        rotulo="Tipo de imóvel"
        opcoes={OPCOES_TIPO}
        valorSelecionado={valor.tipo}
        aoSelecionar={(v) => aoMudarCampo('tipo', v as TipoImovel)}
        erro={erros.tipo}
      />

      <FormularioEndereco
        idPrefix="imovel-endereco"
        valor={valor.endereco}
        erros={erros.endereco}
        aoMudarCampo={aoMudarEndereco}
        aoSairCampo={aoSairEndereco}
      />

      {valor.tipo === 'kitnet' && (
        <CampoTexto
          id="imovel-identificacao-unidade"
          rotulo="Identificação da unidade"
          multilinha
          ajuda='Ex.: "kitnet 03"'
          valor={valor.identificacaoUnidade}
          erro={erros.identificacaoUnidade}
          aoMudar={(v) => aoMudarCampo('identificacaoUnidade', v)}
        />
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Botao variante="primario" onClick={aoContinuar}>
          Continuar
        </Botao>
        <Botao variante="secundario" onClick={aoCancelar}>
          Cancelar
        </Botao>
      </div>
    </div>
  )
}
