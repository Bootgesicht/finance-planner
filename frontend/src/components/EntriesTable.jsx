import { formatAmount } from '../utils/formatters'
import { getCategoryLabel, getSubcategoryLabel } from '../utils/masterData'

function getEntryRowClass(categoryKind) {
    return { INCOME: 'table-success', EXPENSE: 'table-danger', SAVING: 'table-info' }[categoryKind] || ''
}

function EntriesTable({ entries, persons, categories, editingEntryId, editForm, editSubcategories,
    saving, deletingIds, handleEditFormChange, handleEditCategoryChange, handleSaveEdit,
    handleCancelEdit, handleStartEdit, handleDeleteEntry }) {
    return (
        <div className="card mt-4">
            <div className="card-body">
                <h5 className="card-title mb-3">Gefundene Einträge</h5>

                {entries.length === 0 ? (
                    <p className="text-muted">Keine Einträge gefunden.</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table table-sm align-middle">
                            <thead>
                                <tr>
                                    <th>Datum</th>
                                    <th className="text-end">Betrag</th>
                                    <th>Beschreibung</th>
                                    <th>Person</th>
                                    <th>Kategorie</th>
                                    <th>Subkategorie</th>
                                    <th>Notiz</th>
                                    <th>Eingetragen von</th>
                                    <th>Aktionen</th>
                                </tr>
                            </thead>
                            <tbody>
                                {entries.map(entry => {
                                    const isEditing = editingEntryId === entry.id

                                    return (
                                        <tr
                                            key={entry.id}
                                            className={getEntryRowClass(entry.categoryKind)}
                                        >
                                            {isEditing ? (
                                                <>
                                                    <td>
                                                        <input
                                                            type="date"
                                                            className="form-control form-control-sm"
                                                            disabled={saving}
                                                            aria-label="Datum"
                                                            value={editForm.date}
                                                            onChange={(event) => handleEditFormChange('date', event.target.value)}
                                                        />
                                                    </td>

                                                    <td>
                                                        <input
                                                            type="text"
                                                            inputMode="decimal"
                                                            className="form-control form-control-sm text-end"
                                                            disabled={saving}
                                                            aria-label="Betrag"
                                                            value={editForm.amount}
                                                            onChange={(event) => handleEditFormChange('amount', event.target.value)}
                                                        />
                                                    </td>

                                                    <td>
                                                        <input
                                                            type="text"
                                                            className="form-control form-control-sm"
                                                            disabled={saving}
                                                            aria-label="Beschreibung"
                                                            value={editForm.description}
                                                            onChange={(event) => handleEditFormChange('description', event.target.value)}
                                                        />
                                                    </td>

                                                    <td>
                                                        <select
                                                            className="form-select form-select-sm"
                                                            disabled={saving}
                                                            aria-label="Person"
                                                            value={editForm.personId}
                                                            onChange={(event) => handleEditFormChange('personId', event.target.value)}
                                                        >
                                                            <option value="">Person</option>

                                                            {persons.map(person => (
                                                                <option key={person.personId} value={person.personId}>
                                                                    {person.personName}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </td>

                                                    <td>
                                                        <select
                                                            className="form-select form-select-sm"
                                                            disabled={saving}
                                                            aria-label="Kategorie"
                                                            value={editForm.categoryId}
                                                            onChange={(event) => handleEditCategoryChange(event.target.value)}
                                                        >
                                                            <option value="">Kategorie</option>

                                                            {categories
                                                                .filter(category => (
                                                                    !category.archived
                                                                    || String(category.categoryId) === String(editForm.categoryId)
                                                                ))
                                                                .map(category => (
                                                                    <option key={category.categoryId} value={category.categoryId}>
                                                                        {getCategoryLabel(category)}
                                                                    </option>
                                                                ))}
                                                        </select>
                                                    </td>

                                                    <td>
                                                        <select
                                                            className="form-select form-select-sm"
                                                            aria-label="Subkategorie"
                                                            value={editForm.subcategoryId}
                                                            onChange={(event) => handleEditFormChange('subcategoryId', event.target.value)}
                                                            disabled={saving || !editForm.categoryId}
                                                        >
                                                            <option value="">Subkategorie</option>

                                                            {editSubcategories.map(subcategory => (
                                                                <option key={subcategory.id} value={subcategory.id}>
                                                                    {getSubcategoryLabel(subcategory, categories, editForm.categoryId)}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </td>

                                                    <td>
                                                        <input
                                                            type="text"
                                                            className="form-control form-control-sm"
                                                            disabled={saving}
                                                            aria-label="Notiz"
                                                            value={editForm.note}
                                                            onChange={(event) => handleEditFormChange('note', event.target.value)}
                                                        />
                                                    </td>

                                                    <td>{entry.createdByDisplayName || 'Unbekannt'}</td>

                                                    <td>
                                                        <div className="d-flex gap-2">
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-primary"
                                                                onClick={handleSaveEdit}
                                                                disabled={saving}
                                                            >
                                                                Speichern
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-outline-secondary"
                                                                onClick={handleCancelEdit}
                                                            >
                                                                Abbrechen
                                                            </button>
                                                        </div>
                                                    </td>
                                                </>
                                            ) : (
                                                <>
                                                    <td>{entry.date}</td>
                                                    <td className="text-end">
                                                        {formatAmount(entry.amount)} €
                                                    </td>
                                                    <td>{entry.description}</td>
                                                    <td>{entry.personName}</td>
                                                    <td>{entry.categoryName}</td>
                                                    <td>{entry.subcategoryName}</td>
                                                    <td>{entry.note || '-'}</td>
                                                    <td>{entry.createdByDisplayName || 'Unbekannt'}</td>
                                                    <td>
                                                        <div className="d-flex gap-2">
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-outline-dark"
                                                                onClick={() => handleStartEdit(entry)}
                                                            >
                                                                Bearbeiten
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-outline-danger"
                                                                onClick={() => handleDeleteEntry(entry.id)}
                                                                disabled={deletingIds.includes(entry.id)}
                                                            >
                                                                Löschen
                                                            </button>
                                                        </div>
                                                    </td>
                                                </>
                                            )}
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}

export default EntriesTable
