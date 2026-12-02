import { ref } from 'vue'

export type CalcHistoryEntry = {
  expression: string
  result: number
  at: number
}

export function useCalculator() {
  const display = ref('0')
  const currentOperation = ref('')
  const lastResult = ref(0)
  const error = ref<string | null>(null)
  const history = ref<CalcHistoryEntry[]>([])

  const parseExpression = (input: string): number => {
    const tokens: { type: string; value?: number }[] = []
    let i = 0
    while (i < input.length) {
      const ch = input[i]
      if (ch === ' ') { i++; continue }
      if ((ch >= '0' && ch <= '9') || ch === '.') {
        let num = ''
        while (i < input.length && ((input[i] >= '0' && input[i] <= '9') || input[i] === '.')) {
          num += input[i++]
        }
        const value = Number(num)
        if (!Number.isFinite(value)) { throw new Error('Invalid number') }
        tokens.push({ type: 'NUMBER', value })
      } else if (ch === '+') { tokens.push({ type: 'PLUS' }); i++ }
      else if (ch === '-') { tokens.push({ type: 'MINUS' }); i++ }
      else if (ch === '*') { tokens.push({ type: 'STAR' }); i++ }
      else if (ch === '/') { tokens.push({ type: 'SLASH' }); i++ }
      else if (ch === '%') { tokens.push({ type: 'PERCENT' }); i++ }
      else if (ch === '(') { tokens.push({ type: 'LPAREN' }); i++ }
      else if (ch === ')') { tokens.push({ type: 'RPAREN' }); i++ }
      else { throw new Error(`Invalid character: ${ch}`) }
    }
    tokens.push({ type: 'EOF' })

    let pos = 0
    const peek = (): string => tokens[pos].type
    const advance = (): { type: string; value?: number } => tokens[pos++]
    const expect = (type: string): { type: string; value?: number } => {
      if (tokens[pos].type !== type) { throw new Error(`Expected ${type}`) }
      return tokens[pos++]
    }
    const factor = (): number => {
      const t = tokens[pos]
      if (t.type === 'PLUS') { advance(); return factor() }
      if (t.type === 'MINUS') { advance(); return -factor() }
      if (t.type === 'NUMBER') { advance(); return t.value! }
      if (t.type === 'LPAREN') { advance(); const v = expr(); expect('RPAREN'); return v }
      throw new Error('Unexpected token')
    }
    const term = (): number => {
      let left = factor()
      while (true) {
        const t = tokens[pos]
        if (t.type === 'STAR') { advance(); left *= factor() }
        else if (t.type === 'SLASH') { advance(); left /= factor() }
        else if (t.type === 'PERCENT') { advance(); left %= factor() }
        else { break }
      }
      return left
    }
    const expr = (): number => {
      let left = term()
      while (true) {
        const t = tokens[pos]
        if (t.type === 'PLUS') { advance(); left += term() }
        else if (t.type === 'MINUS') { advance(); left -= term() }
        else { break }
      }
      return left
    }
    const result = expr()
    if (peek() !== 'EOF') { throw new Error('Unexpected trailing tokens') }
    return result
  }

  const append = (char: string) => {
    error.value = null
    currentOperation.value = display.value
    if (display.value === '0' && !['+', '-', '*', '/', '%', '.'].includes(char)) {
      display.value = char
    } else {
      display.value += char
    }
  }

  const backspace = () => {
    error.value = null
    display.value = display.value.length > 1 ? display.value.slice(0, -1) : '0'
  }

  const clear = () => {
    error.value = null
    currentOperation.value = ''
    display.value = '0'
  }

  const setDisplay = (value: number | string) => {
    error.value = null
    currentOperation.value = String(value)
    display.value = String(value)
  }

  const evaluate = (): number => {
    error.value = null
    const expression = display.value
    currentOperation.value = expression
    const res = parseExpression(expression)
    lastResult.value = res
    history.value.unshift({ expression, result: res, at: Date.now() })
    return res
  }

  const clearHistory = () => {
    history.value = []
  }

  return {
    display,
    currentOperation,
    lastResult,
    error,
    history,
    append,
    backspace,
    clear,
    setDisplay,
    evaluate,
    clearHistory
  }
}

export type CalculatorReturn = ReturnType<typeof useCalculator>
