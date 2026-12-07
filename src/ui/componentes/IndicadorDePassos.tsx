/**
 * Indicador de passos (DESIGN.md §Componentes base) — trilha horizontal de círculos no
 * desktop; no mobile (<768px) substitui por texto ("Passo 3 de 6 — Garantia", UX §11), porque
 * a trilha inteira não cabe em 375px sem atropelar o rótulo.
 */
import { IconeCheck } from './icones'

export interface PassoDefinicao {
  numero: number
  rotulo: string
}

export interface IndicadorDePassosProps {
  passos: PassoDefinicao[]
  passoAtual: number
}

export default function IndicadorDePassos({ passos, passoAtual }: IndicadorDePassosProps) {
  const passo = passos.find((p) => p.numero === passoAtual)

  return (
    <nav aria-label="Progresso do assistente">
      {/* Mobile: só o texto — DESIGN.md "Mobile (<768px): substitui a trilha por texto". */}
      <p className="text-md font-semibold md:hidden">
        {`Passo ${passoAtual} de ${passos.length}${passo ? ` — ${passo.rotulo}` : ''}`}
      </p>

      {/* Desktop: trilha de círculos ligados por linha. */}
      <ol className="hidden items-start md:flex">
        {passos.map((p, indice) => {
          const estado: 'concluido' | 'atual' | 'futuro' =
            p.numero < passoAtual ? 'concluido' : p.numero === passoAtual ? 'atual' : 'futuro'
          return (
            <li key={p.numero} className="flex flex-1 flex-col items-center">
              <div className="flex w-full items-center">
                {indice > 0 && (
                  <span
                    className={`h-px flex-1 ${estado === 'futuro' ? 'bg-border' : 'bg-accent-hover'}`}
                  />
                )}
                <span
                  aria-current={estado === 'atual' ? 'step' : undefined}
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                    estado === 'atual'
                      ? 'bg-accent text-on-accent'
                      : estado === 'concluido'
                        ? 'bg-accent-hover text-on-accent'
                        : 'border-border text-text-muted border-[1.5px]'
                  }`}
                >
                  {estado === 'concluido' ? <IconeCheck className="size-4" /> : p.numero}
                </span>
                {indice < passos.length - 1 && (
                  <span
                    className={`h-px flex-1 ${
                      estado === 'concluido' ? 'bg-accent-hover' : 'bg-border'
                    }`}
                  />
                )}
              </div>
              <span
                className={`text-md mt-2 text-center font-semibold ${
                  estado === 'futuro' ? 'text-text-muted' : 'text-text'
                }`}
              >
                {p.rotulo}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
