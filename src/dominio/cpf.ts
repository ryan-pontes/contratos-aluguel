/**
 * Validação de CPF por dígito verificador (ARCHITECTURE §Funções puras críticas, decisão 6;
 * PRD RF-11). Algoritmo público, ~15 linhas — não vale dependência externa para isso.
 * Zero import de React/Vite.
 */

/** Calcula um dígito verificador de CPF a partir dos dígitos anteriores e do peso inicial. */
function calcularDigitoVerificador(digitos: number[], pesoInicial: number): number {
  const soma = digitos.reduce((acumulado, digito, indice) => {
    return acumulado + digito * (pesoInicial - indice)
  }, 0)
  const resto = soma % 11
  return resto < 2 ? 0 : 11 - resto
}

/**
 * Valida um CPF (string com ou sem máscara) pelo dígito verificador. Rejeita tamanho
 * incorreto (após remover máscara, precisa ter 11 dígitos) e sequências de dígito repetido
 * (ex.: "111.111.111-11"), que são matematicamente "válidas" pelo DV mas nunca são CPFs reais.
 */
export function validarCPF(cpf: string): boolean {
  const digitos = cpf.replace(/\D/g, '')

  if (digitos.length !== 11) return false
  if (/^(\d)\1{10}$/.test(digitos)) return false

  const numeros = digitos.split('').map(Number)
  const base = numeros.slice(0, 9)

  const dv1 = calcularDigitoVerificador(base, 10)
  const dv2 = calcularDigitoVerificador([...base, dv1], 11)

  return numeros[9] === dv1 && numeros[10] === dv2
}

/**
 * Formata um CPF (com ou sem máscara) como "123.456.789-09", para compor a qualificação
 * das partes no contrato (story 03). Não valida dígito verificador — só formata; use
 * `validarCPF` antes, se a validação importar no ponto de uso. Tamanho diferente de 11
 * dígitos após remover a máscara: `RangeError`.
 */
export function cpfFormatado(cpf: string): string {
  const digitos = cpf.replace(/\D/g, '')
  if (digitos.length !== 11) {
    throw new RangeError(`cpfFormatado: "${cpf}" não tem 11 dígitos.`)
  }
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`
}
