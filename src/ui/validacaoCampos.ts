/**
 * Validação de campo único a partir dos schemas Zod de `armazenamento/esquema.ts` — nunca
 * reescreve a regra (CPF, CEP, texto obrigatório...), só extrai a mensagem do caminho certo
 * dentro de um candidato maior (ex.: `locadores[0].nome` dentro de `meusDadosSchema`).
 *
 * Campo de escolha única (cartão, sim/não, `<select>`) nunca passa por aqui com valor "ainda
 * não escolhido" — `null`/`''` é tratado direto como obrigatório vazio, porque a mensagem
 * padrão do Zod para enum inválido ("Invalid option: expected one of...") não é a frase em
 * português de `docs/UX.md` §11. Uma vez escolhido, o valor sempre é um membro válido do enum
 * (não há como a pessoa "digitar errado" um cartão) — por isso só o caminho vazio precisa do
 * texto fixo abaixo; o resto da validação (texto, CPF, CEP, data) é sempre o Zod.
 */
import type { z } from 'zod'

/** `docs/UX.md` §11 — "Campo obrigatório vazio". */
export const MSG_CAMPO_OBRIGATORIO = 'Falta preencher este campo para continuar.'

function caminhosIguais(a: readonly PropertyKey[], b: readonly PropertyKey[]): boolean {
  return a.length === b.length && a.every((parte, indice) => parte === b[indice])
}

/**
 * Valida só o campo em `caminho` dentro do `candidato` (objeto completo, mesmo que outros
 * campos ainda estejam vazios/invalidos) contra `schema`. `valorBruto` é o valor crú digitado
 * na tela: `null`/`''` vira a mensagem fixa de obrigatório sem nem chamar o Zod.
 */
export function erroDoCampo(
  valorBruto: unknown,
  schema: z.ZodTypeAny,
  candidato: unknown,
  caminho: readonly PropertyKey[],
): string | null {
  if (valorBruto === null || valorBruto === '') return MSG_CAMPO_OBRIGATORIO
  const resultado = schema.safeParse(candidato)
  if (resultado.success) return null
  const issue = resultado.error.issues.find((i) => caminhosIguais(i.path, caminho))
  return issue?.message ?? null
}
