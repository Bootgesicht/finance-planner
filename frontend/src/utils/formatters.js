const amountFormatter = new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
})

const currencyFormatter = new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR'
})

export const formatAmount = amount => amountFormatter.format(Number(amount || 0))
export const formatCurrency = amount => currencyFormatter.format(Number(amount || 0))
