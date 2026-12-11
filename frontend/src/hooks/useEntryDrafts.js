import { useRef, useState } from 'react'
import { createEntry } from '../api/entryApi'
import { emptyEntryForm, isValidAmount, toEntryRequest } from '../utils/entryForm'

function isRowEmpty(row) {
    return !row.date && !row.amount && !row.description && !row.categoryId
        && !row.subcategoryId && !row.personId && !row.note
}

function validateEntries(rows) {
    if (rows.length === 0) return 'Bitte mindestens einen Eintrag ausfüllen.'
    for (const [index, row] of rows.entries()) {
        const prefix = `Bitte in Zeile ${index + 1}`
        if (!row.date) return `${prefix} ein Datum auswählen.`
        if (!row.amount) return `${prefix} einen Betrag eingeben.`
        if (!isValidAmount(row.amount)) return `${prefix} einen gültigen Betrag eingeben.`
        if (!row.description.trim()) return `${prefix} eine Beschreibung eingeben.`
        if (!row.subcategoryId) return `${prefix} eine Subkategorie auswählen.`
        if (!row.personId) return `${prefix} eine Person auswählen.`
    }
    return ''
}

export function useEntryDrafts(categories) {
    const nextRowId = useRef(1)
    const saveInFlight = useRef(false)
    const [entryRows, setEntryRows] = useState([emptyEntryForm({ rowId: 0 })])
    const [saving, setSaving] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    function handleRowChange(index, field, value) {
        if (saveInFlight.current) return
        setEntryRows(rows => rows.map((row, rowIndex) => rowIndex === index
            ? { ...row, [field]: value } : row))
    }

    function handleSuggestionSelect(index, suggestion) {
        if (saveInFlight.current) return
        const category = categories.find(category => (
            String(category.categoryId) === String(suggestion.categoryId) && !category.archived
        ))
        const mapping = category && suggestion.subcategoryId != null
            ? { categoryId: String(suggestion.categoryId), subcategoryId: String(suggestion.subcategoryId) }
            : {}
        setEntryRows(rows => rows.map((row, rowIndex) => rowIndex === index
            ? { ...row, description: suggestion.description, ...mapping } : row))
    }

    function addEntryRow() {
        if (saveInFlight.current) return
        const rowId = nextRowId.current++
        setEntryRows(rows => {
            const last = rows.at(-1)
            return [...rows, emptyEntryForm({ rowId, date: last?.date || '', personId: last?.personId || '' })]
        })
    }

    function removeEntryRow(index) {
        if (saveInFlight.current) return
        setEntryRows(rows => rows.filter((_, rowIndex) => rowIndex !== index))
    }

    async function handleSaveAll() {
        if (saveInFlight.current) return
        setErrorMessage('')
        setSuccessMessage('')
        const rowsToSave = entryRows.filter(row => !isRowEmpty(row))
        const validationError = validateEntries(rowsToSave)
        if (validationError) {
            setErrorMessage(validationError)
            return
        }

        saveInFlight.current = true
        setSaving(true)
        try {
            // Each request commits independently. Keep failed drafts, remove confirmed saves.
            const results = await Promise.allSettled(rowsToSave.map(row => createEntry(toEntryRequest(row))))
            const savedIds = new Set(rowsToSave.filter((_, index) => results[index].status === 'fulfilled')
                .map(row => row.rowId))
            const failedCount = rowsToSave.length - savedIds.size
            if (savedIds.size) setSuccessMessage(`${savedIds.size} Einträge erfolgreich gespeichert.`)
            if (failedCount) {
                setEntryRows(rows => rows.filter(row => !savedIds.has(row.rowId)))
                const failures = results.filter(result => result.status === 'rejected')
                const unconfirmed = failures.some(result => !result.reason?.status)
                setErrorMessage(unconfirmed
                    ? `Für ${failedCount} Einträge fehlt die Speicherbestätigung. Bitte vor erneutem Speichern in „Einträge“ prüfen. Die betroffenen Zeilen bleiben erhalten.`
                    : `${failedCount} Einträge konnten nicht gespeichert werden. ${failures[0].reason.message}`)
            } else {
                const last = rowsToSave.at(-1)
                setEntryRows([emptyEntryForm({
                    rowId: nextRowId.current++, date: last.date, personId: last.personId
                })])
            }
        } finally {
            saveInFlight.current = false
            setSaving(false)
        }
    }

    return {
        entryRows, saving, errorMessage, successMessage,
        handleRowChange, handleSuggestionSelect, addEntryRow, removeEntryRow, handleSaveAll
    }
}
