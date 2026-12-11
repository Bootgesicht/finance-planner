export function emptyEntryForm(defaults = {}) {
    return {
        date: '', amount: '', description: '', categoryId: '',
        subcategoryId: '', personId: '', note: '', ...defaults
    }
}

export function parseAmount(value) {
    return Number(String(value).replace(',', '.'))
}

export function isValidAmount(value) {
    const amount = parseAmount(value)
    return Number.isFinite(amount) && amount > 0
}

export function toEntryRequest(form) {
    return {
        date: form.date,
        amount: parseAmount(form.amount),
        description: form.description.trim(),
        subcategoryId: Number(form.subcategoryId),
        personId: Number(form.personId),
        note: form.note.trim() || null
    }
}
