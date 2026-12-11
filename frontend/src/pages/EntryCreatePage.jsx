import { useEffect, useState } from 'react'
import { getPersons } from '../api/personApi'
import { getCategories } from '../api/categoryApi'
import EntryRow from '../components/EntryRow'
import { useEntryDrafts } from '../hooks/useEntryDrafts'
import './EntryCreatePage.css'

function EntryCreatePage() {
    const [persons, setPersons] = useState([])
    const [categories, setCategories] = useState([])
    const [loadError, setLoadError] = useState('')
    const {
        entryRows, saving, errorMessage, successMessage, handleRowChange,
        handleSuggestionSelect, addEntryRow, removeEntryRow, handleSaveAll
    } = useEntryDrafts(categories)

    useEffect(() => {
        let cancelled = false
        Promise.all([getPersons(), getCategories()])
            .then(([persons, categories]) => {
                if (cancelled) return
                setPersons(persons)
                setCategories(categories)
            })
            .catch(() => {
                if (!cancelled) setLoadError('Personen und Kategorien konnten nicht geladen werden.')
            })
        return () => { cancelled = true }
    }, [])

    return (
        <div className="entry-create-page container mt-4">
            <h1>Einträge erfassen</h1>

            {(loadError || errorMessage) && (
                <div className="alert alert-danger mt-3" role="alert">
                    {loadError || errorMessage}
                </div>
            )}

            {successMessage && (
                <div className="alert alert-success mt-3" role="alert">
                    {successMessage}
                </div>
            )}
            <div className="card mt-3">
                <div className="card-body">
                    <h5 className="card-title mb-4">Neue Einträge</h5>

                    <fieldset disabled={saving}>
                        {entryRows.map((row, index) => (
                            <EntryRow
                                key={row.rowId}
                                row={row}
                                index={index}
                                categories={categories}
                                persons={persons}
                                onChange={handleRowChange}
                                onSuggestionSelect={handleSuggestionSelect}
                                onRemove={removeEntryRow}
                            />
                        ))}

                        <div className="d-flex gap-2 mt-3">
                            <button
                                type="button"
                                className="btn btn-outline-primary"
                                onClick={addEntryRow}
                            >
                                + Zeile hinzufügen
                            </button>

                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={handleSaveAll}
                            >
                                Alle speichern
                            </button>
                        </div>
                    </fieldset>
                </div>
            </div>
        </div>
    )
}

export default EntryCreatePage
