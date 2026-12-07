/**
 * Lista de imóveis (`docs/UX.md` §3) — cards com endereço, tipo e aluguel de referência; botão
 * "Adicionar imóvel" no topo; `EstadoVazio` quando não há nenhum. Remoção com `DialogoConfirmacao`
 * e o texto exato de UX §3, interpolando o endereço.
 */
import { useState } from 'react'
import Botao from '../../componentes/Botao'
import DialogoConfirmacao from '../../componentes/DialogoConfirmacao'
import EstadoVazio from '../../componentes/EstadoVazio'
import { IconeLapis, IconeLixeira } from '../../componentes/icones'
import { formatarCentavos } from '../../mascaras'
import type { Imovel } from '../../../armazenamento/esquema'

export interface ListaProps {
  imoveis: Imovel[]
  aoAdicionar: () => void
  aoEditar: (id: string) => void
  aoRemover: (id: string) => void
}

function enderecoCurto(imovel: Imovel): string {
  return `${imovel.endereco.logradouro}, ${imovel.endereco.numero}`
}

export default function Lista({ imoveis, aoAdicionar, aoEditar, aoRemover }: ListaProps) {
  const [pendenteRemocao, setPendenteRemocao] = useState<Imovel | null>(null)

  return (
    <div className="flex flex-col gap-6">
      {/* Sem imóvel, o estado vazio já traz "Adicionar imóvel": o botão do topo seria um
          segundo botão principal igual na mesma tela. */}
      {imoveis.length > 0 && (
        <Botao variante="primario" onClick={aoAdicionar} className="self-start">
          Adicionar imóvel
        </Botao>
      )}

      {imoveis.length === 0 ? (
        <EstadoVazio
          titulo="Nenhum imóvel cadastrado ainda"
          texto="Cadastre seu primeiro imóvel para poder gerar contratos."
          textoAcao="Adicionar imóvel"
          aoAcionar={aoAdicionar}
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {imoveis.map((imovel) => (
            <li
              key={imovel.id}
              className="border-border bg-surface flex flex-col gap-4 rounded-lg border px-[16px] py-4 sm:p-6"
            >
              <div className="min-w-0">
                <span className="bg-surface-2 text-text-muted mb-1 inline-block rounded-sm px-2 py-0.5 text-sm font-semibold">
                  {imovel.tipo === 'casa' ? 'Casa' : 'Kitnet'}
                </span>
                <p className="text-lg font-semibold">
                  {enderecoCurto(imovel)}
                  {imovel.tipo === 'kitnet' && imovel.identificacaoUnidade
                    ? ` — ${imovel.identificacaoUnidade}`
                    : ''}
                </p>
                <p className="text-text-muted text-base">
                  Aluguel de referência: R$ {formatarCentavos(imovel.aluguelReferenciaCentavos)}
                </p>
              </div>
              {/* Ícone com a palavra ao lado: só o lápis e a lixeira pediam adivinhar o que cada
                  botão faz (UX.md §3). */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-label={`Editar imóvel ${enderecoCurto(imovel)}`}
                  onClick={() => aoEditar(imovel.id)}
                  className="border-border hover:bg-surface-2 focus-visible:ring-accent-hover focus-visible:ring-offset-bg text-md inline-flex min-h-12 items-center justify-center gap-2 rounded-md border-[1.5px] px-4 font-semibold focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <IconeLapis className="size-5 shrink-0" />
                  Editar
                </button>
                <button
                  type="button"
                  aria-label={`Remover imóvel ${enderecoCurto(imovel)}`}
                  onClick={() => setPendenteRemocao(imovel)}
                  className="border-border hover:bg-surface-2 focus-visible:ring-accent-hover focus-visible:ring-offset-bg text-md inline-flex min-h-12 items-center justify-center gap-2 rounded-md border-[1.5px] px-4 font-semibold focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <IconeLixeira className="size-5 shrink-0" />
                  Remover
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <DialogoConfirmacao
        aberto={pendenteRemocao !== null}
        titulo={`Remover o imóvel '${pendenteRemocao ? enderecoCurto(pendenteRemocao) : ''}'? Os contratos já feitos com ele continuam no histórico, só ele sai da lista para novos contratos.`}
        textoConfirmar="Remover"
        destrutivo
        aoConfirmar={() => {
          if (pendenteRemocao) aoRemover(pendenteRemocao.id)
          setPendenteRemocao(null)
        }}
        aoCancelar={() => setPendenteRemocao(null)}
      />
    </div>
  )
}
