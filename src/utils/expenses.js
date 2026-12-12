const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function normalizeAmount(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }

  if (typeof value !== 'string' || !value.trim()) {
    return null
  }

  const amount = value.trim()
  const decimalComma = amount.lastIndexOf(',') > amount.lastIndexOf('.')
  const normalizedAmount = decimalComma
    ? amount.replace(/\./g, '').replace(',', '.')
    : amount.replace(/,/g, '')
  const parsedAmount = Number(normalizedAmount)

  return Number.isFinite(parsedAmount) ? parsedAmount : null
}

export function formatAmount(amount) {
  return Number.isFinite(amount)
    ? currencyFormatter.format(amount)
    : 'Monto no válido'
}

export function sumAmounts(expenses) {
  return expenses.reduce(
    (total, expense) =>
      total + (Number.isFinite(expense.amount) ? expense.amount : 0),
    0
  )
}

export function countInvalidAmounts(expenses) {
  return expenses.filter((expense) => !Number.isFinite(expense.amount)).length
}
