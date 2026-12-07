/**
 * Orientação gov.br (`docs/UX.md` §7, RF-10) — bloco dentro da tela "Contrato gerado"
 * (`Passo6Gerar.tsx`), não uma rota própria. Os 5 passos são texto literal de UX.md, com a
 * assinatura física em primeiro lugar para não parecer obrigatório. `<ol>` nativo numera os
 * itens — o texto de UX já vinha prefixado "1.", "2."... só porque era uma lista markdown; o
 * número visual aqui vem do próprio `<ol>`, nunca duplicado no texto.
 *
 * Componente só de apresentação (sem estado, sem import de Store/rota), como `TextoDoContrato`
 * — fica reutilizável se outra tela precisar do mesmo bloco.
 */
export default function OrientacaoGovBr() {
  return (
    <section aria-labelledby="orientacao-govbr-titulo" className="flex flex-col gap-3">
      <h2 id="orientacao-govbr-titulo" className="text-md font-semibold">
        Quer assinar pela internet? (opcional)
      </h2>
      <ol className="text-text-muted flex list-decimal flex-col gap-2 pl-5 text-base">
        <li>
          Assinar com caneta, no papel, já vale. Isso é só para quem preferir assinar pela internet.
        </li>
        <li>
          Entre em gov.br/assinatura-eletronica com sua conta gov.br (o mesmo login da Carteira de
          Trabalho digital ou do INSS).
        </li>
        <li>
          Envie o arquivo PDF deste contrato. A data fica registrada na assinatura eletrônica.
        </li>
        <li>
          Peça para o inquilino — e o fiador, se houver — assinarem do mesmo jeito, com a cópia
          deles.
        </li>
        <li>Guarde o arquivo assinado junto com sua cópia de segurança.</li>
      </ol>
    </section>
  )
}
