/**
 * Versão do app + versão do modelo de contrato (story 13, RNF Offline) — só na interface,
 * nunca no contrato impresso (`ui/impressao/`). Serve para auditoria: um aparelho offline
 * pode continuar gerando com o texto antigo até reconectar (ARCHITECTURE §Offline decisão 5);
 * o `templateVersion` aqui + no snapshot do contrato permite conferir qual texto saiu.
 *
 * Crédito do desenvolvedor (UX §11 "Rodapé"): link externo discreto, em `text-text-muted` com
 * sublinhado para não depender só da cor. `print:hidden` no bloco inteiro garante que nem o
 * crédito nem a versão saiam no papel ou no PDF, inclusive quando a pessoa imprime pelo
 * navegador a partir de uma tela com `Layout` (ex.: "Ver" do histórico). A CSP (`vite.config.ts`
 * e `vercel.json`) não tem diretiva que restrinja navegação por link, então o link abre normal.
 */
import { templateVersion } from '../../conteudo/contrato-residencial'

const URL_DO_DESENVOLVEDOR = 'https://ryanpontes.com'

export default function Rodape() {
  return (
    <div className="flex flex-col gap-1 sm:items-end print:hidden">
      <p className="text-text-muted text-sm">
        Versão {__APP_VERSION__} · Modelo do contrato v{templateVersion}
      </p>
      <p className="text-text-muted text-sm">
        <a
          href={URL_DO_DESENVOLVEDOR}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-text focus-visible:ring-accent-hover focus-visible:ring-offset-bg -mx-1 inline-flex min-h-12 items-center rounded-sm px-1 underline underline-offset-2 focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Desenvolvido por nodechat <span className="sr-only">(abre em outra aba)</span>
        </a>
      </p>
    </div>
  )
}
