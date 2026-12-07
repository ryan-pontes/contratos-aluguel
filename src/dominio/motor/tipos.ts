/**
 * Tipos do motor do template de contrato (ARCHITECTURE §Motor do template do contrato,
 * decisão 2 — ajustado pela "Fronteira do motor" da story 03). O motor é genérico sobre o
 * identificador de campo (`Campo`) e de condição (`Condicao`): cada conteúdo real
 * (src/conteudo/) declara a própria união de strings, e o typecheck passa a pegar campo ou
 * condição inexistente sem o motor precisar conhecê-los. Zero import de React/Vite.
 *
 * O motor não conhece o esquema de dados salvo (src/armazenamento/, story 04): a entrada é
 * só o conteúdo + variante + mapa de condições + mapa de campos já formatados como texto +
 * lista de partes que assinam. Quem converte dados salvos nesses mapas é um adaptador
 * escrito fora desta story.
 */

/** Variante do imóvel — ausente num `Clausula.variante` = a cláusula vale para as duas. */
export type Variante = 'casa' | 'kitnet'

/**
 * Identificador de parte contratante (ex.: "LOCADOR", "FIADOR") — catálogo fixo do
 * conteúdo (`Conteudo.rotulosDePartes`). Tipado como `string` solto, de propósito: só
 * `Campo`/`Condicao` precisam do typecheck pegando id inexistente (fronteira da story);
 * uma referência de parte que não existe no catálogo já é pega em runtime por
 * `verificar` (erro `parte-desconhecida`), o que é suficiente para este conjunto pequeno
 * e fixo de papéis.
 */
export type Parte = string

/**
 * Nó de conteúdo dentro de um parágrafo (ou do preâmbulo/fecho). `condicional` é
 * recursivo: um trecho (frase, palavra) que só entra no texto final quando a condição
 * está ativa — resolvido por `selecionar`, nunca sobrevive além dele no pipeline de
 * geração (o "Modo revisão" lê este tipo direto do conteúdo, antes de `selecionar`, para
 * poder destacar o trecho mesmo com a condição ligada).
 */
export type Segmento<Campo extends string, Condicao extends string> =
  | { t: 'texto'; valor: string }
  | { t: 'var'; campo: Campo }
  | { t: 'ref'; clausula: string }
  | { t: 'parte'; parte: Parte }
  | { t: 'condicional'; condicao: Condicao; segmentos: Segmento<Campo, Condicao>[] }

/**
 * Parágrafo "extra" de uma cláusula (nunca o caput — ver `Clausula.caput`). `condicao`,
 * quando presente, remove o parágrafo inteiro quando a condição está desligada. Depois de
 * filtrados por condição, os que sobram recebem o rótulo "Parágrafo único"/"Parágrafo
 * primeiro"/... (`motor/numerar.ts`).
 */
export type Paragrafo<Campo extends string, Condicao extends string> = {
  condicao?: Condicao
  segmentos: Segmento<Campo, Condicao>[]
}

/**
 * Cláusula de conteúdo. `caput` é o corpo principal, nunca numerado como "Parágrafo..." e
 * nunca condicional em si — se a cláusula precisa desaparecer por condição, é
 * `Clausula.condicao` que resolve isso (não um `caput` ausente); `caput` separado de
 * `paragrafos` (em vez de `paragrafos[0]`, como em ARCHITECTURE §Motor do template) evita
 * por construção que filtrar parágrafos condicionais deixe a cláusula sem corpo.
 */
export type Clausula<Campo extends string, Condicao extends string> = {
  id: string
  titulo: string
  variante?: Variante
  condicao?: Condicao
  caput: Segmento<Campo, Condicao>[]
  paragrafos: Paragrafo<Campo, Condicao>[]
}

/**
 * Conteúdo completo de um template de contrato: preâmbulo (qualificação das partes —
 * texto com variáveis, mas não é cláusula numerada), cláusulas, fecho (local/data +
 * catálogo de rótulos de parte, usado tanto nas linhas de assinatura quanto nas citações
 * inline de `{t:'parte'}`).
 */
export type Conteudo<Campo extends string, Condicao extends string> = {
  titulo: string
  preambulo: Segmento<Campo, Condicao>[]
  clausulas: Clausula<Campo, Condicao>[]
  localEData: Segmento<Campo, Condicao>[]
  rotulosDePartes: Record<Parte, string>
}

/** Entrada do motor — a única fronteira entre conteúdo e dados salvos (adaptador futuro). */
export type EntradaMotor<Campo extends string, Condicao extends string> = {
  conteudo: Conteudo<Campo, Condicao>
  variante: Variante
  condicoes: Record<Condicao, boolean>
  /** Ausente ou string vazia = erro apontando o campo (RF-04). */
  campos: Partial<Record<Campo, string>>
  partesQueAssinam: Parte[]
}

/** Segmento resolvido final: só texto — sem `var`/`ref` (RF-04, "parágrafos só de texto"). */
export type SegmentoResolvido = { t: 'texto'; valor: string }

/** Forma comum de uma cláusula ao longo do pipeline, parametrizada pelo tipo de segmento. */
export type ClausulaComSegmentos<Seg> = {
  id: string
  ordinal: string
  titulo: string
  caput: Seg[]
  paragrafos: { rotulo?: string; segmentos: Seg[] }[]
}

export type ClausulaResolvida = ClausulaComSegmentos<SegmentoResolvido>

export type BlocoAssinatura = { parte: Parte; rotulo: string }

/** Saída do motor quando a geração é bem-sucedida. */
export type ContratoResolvido = {
  titulo: string
  preambulo: SegmentoResolvido[]
  clausulas: ClausulaResolvida[]
  localEData: SegmentoResolvido[]
  assinaturas: BlocoAssinatura[]
}

/** Erros tipados do pipeline de geração (runtime, para uma combinação concreta de entrada). */
export type ErroMotor =
  | { tipo: 'campo-vazio'; campo: string }
  | { tipo: 'ref-invalida'; clausula: string; referenciaPara: string }
  | { tipo: 'marcador-residual'; trecho: string }
  | { tipo: 'parte-sem-assinatura'; parte: Parte }
  | { tipo: 'parte-sem-citacao'; parte: Parte }
  | { tipo: 'parte-desconhecida'; parte: Parte }

/**
 * Resultado de uma etapa do pipeline: valor resolvido, ou lista de erros tipados.
 * Discriminante por string (`status`), não booleano (`ok: true/false`): sem
 * `strict`/`strictNullChecks` no `tsconfig.app.json` deste projeto (decisão 1 da story
 * 01), o estreitamento de união por discriminante booleano não funciona de forma
 * confiável em função genérica (`tsc` aceita `if (r.ok) throw ...` e, na linha seguinte,
 * ainda reporta `Property 'erros' does not exist` — reproduzido isoladamente antes desta
 * escolha). Discriminante por literal de string estreita corretamente nas mesmas
 * condições, sem precisar alterar `tsconfig.app.json` (fora do escopo desta story, e
 * compartilhado com a story 04 em paralelo).
 */
export type ResultadoMotor<T> = { status: 'ok'; valor: T } | { status: 'erro'; erros: ErroMotor[] }
