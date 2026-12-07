/**
 * Data local do aparelho como `DataCivil` — único uso aceito de `Date` no projeto (decisão do
 * coordenador para a story 09; `docs/dominio/datas.ts` não pode crescer um caso de uso que
 * dependa de `Date`, ver regra de não tocar em `src/dominio/`). Usa os getters locais
 * (`getFullYear`/`getMonth`/`getDate`), nunca os UTC — é a data civil "de hoje" para quem está
 * na frente da tela, não em UTC.
 */
import type { DataCivil } from '../../../dominio/datas'

export function hojeComoDataCivil(): DataCivil {
  const agora = new Date()
  return { ano: agora.getFullYear(), mes: agora.getMonth() + 1, dia: agora.getDate() }
}
