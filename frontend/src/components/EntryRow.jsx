import { useEffect, useId, useState } from 'react'
import { getSubcategoriesByCategoryId } from '../api/subcategoryApi'
import DescriptionAutocomplete from './DescriptionAutocomplete'

function EntryRow({ row, index, categories, persons, onChange, onRemove, onSuggestionSelect }) {
    const inputId = useId()
    const [subcategoryResult, setSubcategoryResult] = useState({ categoryId: '', data: [] })
    const subcategories = String(subcategoryResult.categoryId) === String(row.categoryId)
        ? subcategoryResult.data : []

    const selectedCategory = categories.find(
        category => String(category.categoryId) === String(row.categoryId)
    )

    let rowBackgroundClass = ''

    if (selectedCategory?.categoryKind === 'INCOME') {
        rowBackgroundClass = 'bg-success-subtle border border-success-subtle'
    } else if (selectedCategory?.categoryKind === 'EXPENSE') {
        rowBackgroundClass = 'bg-danger-subtle border border-danger-subtle'
    } else if (selectedCategory?.categoryKind === 'SAVING') {
        rowBackgroundClass = 'bg-info-subtle border border-info-subtle'
    }

    useEffect(() => {
        if (!row.categoryId) return

        let cancelled = false

        getSubcategoriesByCategoryId(row.categoryId)
            .then(data => {
                if (!cancelled) setSubcategoryResult({ categoryId: row.categoryId, data })
            })
            .catch(() => {
                if (!cancelled) setSubcategoryResult({
                    categoryId: row.categoryId, data: [], error: 'Subkategorien konnten nicht geladen werden.'
                })
            })

        return () => { cancelled = true }
    }, [row.categoryId])

    return (
        <div className={`row g-3 align-items-end mb-3 p-3 rounded ${rowBackgroundClass}`}>
            <div className="col-12 col-md-2">
                <label htmlFor={`${inputId}-date`} className="form-label">Datum</label>
                <input
                    id={`${inputId}-date`}
                    type="date"
                    className="form-control"
                    value={row.date}
                    onChange={(event) => onChange(index, 'date', event.target.value)}
                />
            </div>

            <div className="col-12 col-md-1">
                <label htmlFor={`${inputId}-amount`} className="form-label">Betrag</label>
                <input
                    id={`${inputId}-amount`}
                    type="text"
                    inputMode="decimal"
                    className="form-control"
                    value={row.amount}
                    onChange={(event) => onChange(index, 'amount', event.target.value)}
                />
            </div>

            <div className="col-12 col-md-2">
                <label htmlFor={`${inputId}-description`} className="form-label">Beschreibung</label>
                <DescriptionAutocomplete
                    id={`${inputId}-description`}
                    value={row.description}
                    onChange={value => onChange(index, 'description', value)}
                    onSelect={suggestion => onSuggestionSelect(index, suggestion)}
                />
            </div>

            <div className="col-12 col-md-2">
                <label htmlFor={`${inputId}-category`} className="form-label">Kategorie</label>
                <select
                    id={`${inputId}-category`}
                    className="form-select"
                    value={row.categoryId}
                    onChange={(event) => {
                        onChange(index, 'categoryId', event.target.value)
                        onChange(index, 'subcategoryId', '')
                    }}
                >
                    <option value="">Kategorie</option>

                    {categories.map(category => (
                        <option key={category.categoryId} value={category.categoryId}>
                            {category.categoryName}
                        </option>
                    ))}
                </select>
            </div>

            <div className="col-12 col-md-2">
                <label htmlFor={`${inputId}-subcategory`} className="form-label">Subkategorie</label>
                <select
                    id={`${inputId}-subcategory`}
                    className="form-select"
                    value={row.subcategoryId}
                    onChange={(event) => onChange(index, 'subcategoryId', event.target.value)}
                    disabled={!row.categoryId}
                >
                    <option value="">Subkategorie</option>

                    {subcategories.map(subcategory => (
                        <option key={subcategory.id} value={subcategory.id}>
                            {subcategory.name}
                        </option>
                    ))}
                </select>
                {String(subcategoryResult.categoryId) === String(row.categoryId) && subcategoryResult.error && (
                    <div className="text-danger small mt-1" role="alert">{subcategoryResult.error}</div>
                )}
            </div>

            <div className="col-12 col-md-1">
                <label htmlFor={`${inputId}-person`} className="form-label">Person</label>
                <select
                    id={`${inputId}-person`}
                    className="form-select"
                    value={row.personId}
                    onChange={(event) => onChange(index, 'personId', event.target.value)}
                >
                    <option value="">Person</option>

                    {persons.map(person => (
                        <option key={person.personId} value={person.personId}>
                            {person.personName}
                        </option>
                    ))}
                </select>
            </div>

            <div className="col-12 col-md-1">
                <label htmlFor={`${inputId}-note`} className="form-label">Notiz</label>
                <input
                    id={`${inputId}-note`}
                    type="text"
                    className="form-control"
                    value={row.note}
                    onChange={(event) => onChange(index, 'note', event.target.value)}
                />
            </div>

            <div className="col-12 col-md-1">
                <button
                    type="button"
                    className="btn btn-outline-dark w-100"
                    onClick={() => onRemove(index)}
                    aria-label="Eintrag entfernen"
                >
                    X
                </button>
            </div>
        </div>
    )
}

export default EntryRow
