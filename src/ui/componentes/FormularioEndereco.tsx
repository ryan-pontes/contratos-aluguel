/**
 * Formulário de endereço reutilizável (decisão do coordenador para as stories 06/07, reusado
 * depois por 08/09 — fiador também tem endereço). Ordem dos campos: CEP, rua, número,
 * complemento (opcional), bairro, cidade, UF — decisão do coordenador. Sem busca de CEP: o
 * projeto não faz nenhuma requisição externa (`PRD.md` §Exceções ao DNA do squad).
 *
 * Estado/conversão/validação de `EnderecoCampos` vivem em `enderecoCampos.ts` (Fast Refresh).
 */
import CampoMascarado from './CampoMascarado'
import CampoTexto from './CampoTexto'
import Selecao from './Selecao'
import { OPCOES_UF, type EnderecoCampos, type ErrosEndereco } from './enderecoCampos'
import type { UF } from '../../armazenamento/esquema'

export interface FormularioEnderecoProps {
  idPrefix: string
  valor: EnderecoCampos
  erros: ErrosEndereco
  aoMudarCampo: <K extends keyof EnderecoCampos>(campo: K, valor: EnderecoCampos[K]) => void
  aoSairCampo: (campo: keyof EnderecoCampos) => void
  /** `true` só no endereço dos donos ("Meus dados"): o navegador pode sugerir o endereço salvo
   * no aparelho. Endereço do imóvel e do fiador ficam sem sugestão. */
  dadosDoAparelho?: boolean
}

export default function FormularioEndereco({
  idPrefix,
  valor,
  erros,
  aoMudarCampo,
  aoSairCampo,
  dadosDoAparelho = false,
}: FormularioEnderecoProps) {
  const token = (nome: string) => (dadosDoAparelho ? nome : 'off')
  return (
    <div className="flex flex-col gap-4">
      <CampoMascarado
        id={`${idPrefix}-cep`}
        mascara="cep"
        rotulo="CEP"
        autoComplete={token('postal-code')}
        valor={valor.cep}
        erro={erros.cep}
        aoMudar={(v) => aoMudarCampo('cep', v)}
        onBlur={() => aoSairCampo('cep')}
      />
      <CampoTexto
        id={`${idPrefix}-logradouro`}
        rotulo="Rua"
        multilinha
        autoComplete={token('address-line1')}
        valor={valor.logradouro}
        erro={erros.logradouro}
        aoMudar={(v) => aoMudarCampo('logradouro', v)}
        onBlur={() => aoSairCampo('logradouro')}
      />
      {/* Larguras mínimas em rem: com letra grande (zoom de texto), os dois campos passam a
          ficar um embaixo do outro em vez de espremer ou estourar a tela. */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-4">
        <CampoTexto
          id={`${idPrefix}-numero`}
          rotulo="Número"
          valor={valor.numero}
          erro={erros.numero}
          aoMudar={(v) => aoMudarCampo('numero', v)}
          onBlur={() => aoSairCampo('numero')}
        />
        <CampoTexto
          id={`${idPrefix}-complemento`}
          rotulo="Complemento"
          multilinha
          ajuda="Opcional"
          autoComplete={token('address-line2')}
          valor={valor.complemento}
          erro={erros.complemento}
          aoMudar={(v) => aoMudarCampo('complemento', v)}
          onBlur={() => aoSairCampo('complemento')}
        />
      </div>
      <CampoTexto
        id={`${idPrefix}-bairro`}
        rotulo="Bairro"
        multilinha
        autoComplete={token('address-level3')}
        valor={valor.bairro}
        erro={erros.bairro}
        aoMudar={(v) => aoMudarCampo('bairro', v)}
        onBlur={() => aoSairCampo('bairro')}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-4 sm:grid-cols-[1fr_auto]">
        <CampoTexto
          id={`${idPrefix}-cidade`}
          rotulo="Cidade"
          multilinha
          autoComplete={token('address-level2')}
          valor={valor.cidade}
          erro={erros.cidade}
          aoMudar={(v) => aoMudarCampo('cidade', v)}
          onBlur={() => aoSairCampo('cidade')}
        />
        <Selecao
          id={`${idPrefix}-uf`}
          rotulo="UF"
          autoComplete={token('address-level1')}
          valor={valor.uf}
          erro={erros.uf}
          opcoes={[{ valor: '', rotulo: 'Selecione' }, ...OPCOES_UF]}
          aoMudar={(v) => {
            aoMudarCampo('uf', v as UF | '')
            aoSairCampo('uf')
          }}
        />
      </div>
    </div>
  )
}
