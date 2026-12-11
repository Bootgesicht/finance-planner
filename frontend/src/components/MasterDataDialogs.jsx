import { useEffect, useRef, useState } from 'react'
import {
    archiveCategory, deleteCategory, getCategoryDeletionImpact, renameCategory
} from '../api/categoryApi'
import {
    archiveSubcategory, deleteSubcategory, getSubcategoryDeletionImpact, renameSubcategory
} from '../api/subcategoryApi'
import { getItemId, getItemName } from '../utils/masterData'

const actions = {
    category: { archive: archiveCategory, remove: deleteCategory, impact: getCategoryDeletionImpact, rename: renameCategory },
    subcategory: { archive: archiveSubcategory, remove: deleteSubcategory, impact: getSubcategoryDeletionImpact, rename: renameSubcategory }
}

export function RenameMasterDataDialog({ type, item, onClose, onSaved }) {
    const [name, setName] = useState(getItemName(type, item))
    const [error, setError] = useState('')
    const [saving, setSaving] = useState(false)
    const inFlight = useRef(false)

    async function handleRename(event) {
        event.preventDefault()
        if (inFlight.current) return
        if (!name.trim()) {
            setError('Bitte einen Namen eingeben.')
            return
        }
        inFlight.current = true
        setSaving(true)
        setError('')
        try {
            await actions[type].rename(getItemId(type, item), name.trim())
            onSaved(`"${name.trim()}" wurde gespeichert.`)
        } catch (error) {
            setError(error.message || 'Name konnte nicht gespeichert werden.')
        } finally {
            inFlight.current = false
            setSaving(false)
        }
    }

    return (
        <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true" aria-labelledby="rename-dialog-title">
            <div className="modal-dialog modal-dialog-centered">
                <div className="modal-content">
                    <form onSubmit={handleRename}>
                        <div className="modal-header">
                            <h2 className="modal-title fs-5" id="rename-dialog-title">
                                {type === 'category' ? 'Kategorie' : 'Subkategorie'} umbenennen
                            </h2>
                            <button type="button" className="btn-close" aria-label="Schließen" onClick={onClose} />
                        </div>
                        <div className="modal-body">
                            <label className="form-label" htmlFor="rename-value">Neuer Name</label>
                            <input id="rename-value" className="form-control" value={name} disabled={saving}
                                onChange={event => setName(event.target.value)} autoFocus />
                            {error && <div className="alert alert-danger mt-3 mb-0" role="alert">{error}</div>}
                        </div>
                        <div className="modal-footer">
                            <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Abbrechen</button>
                            <button type="submit" className="btn btn-primary" disabled={saving}>Speichern</button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}

export function DeleteMasterDataDialog({ type, item, onClose, onSaved }) {
    const [impact, setImpact] = useState(null)
    const [loading, setLoading] = useState(true)
    const [deleting, setDeleting] = useState(false)
    const [error, setError] = useState('')
    const inFlight = useRef(false)
    const id = getItemId(type, item)

    useEffect(() => {
        let cancelled = false
        actions[type].impact(id)
            .then(impact => { if (!cancelled) setImpact(impact) })
            .catch(error => { if (!cancelled) setError(error.message || 'Abhängigkeiten konnten nicht geprüft werden.') })
            .finally(() => { if (!cancelled) setLoading(false) })
        return () => { cancelled = true }
    }, [type, id])

    async function handleDelete(archive = false) {
        if (inFlight.current || !impact || (!archive && !impact.deletable)) return
        inFlight.current = true
        setDeleting(true)
        setError('')
        try {
            await (archive ? actions[type].archive(id) : actions[type].remove(id))
            const verb = archive ? 'stattdessen sicher archiviert' : 'endgültig gelöscht'
            onSaved(`"${getItemName(type, item)}" wurde ${verb}.`)
        } catch (error) {
            setError(error.message || 'Das Element konnte nicht geändert werden.')
        } finally {
            inFlight.current = false
            setDeleting(false)
        }
    }

    return (
        <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true" aria-labelledby="delete-dialog-title">
            <div className="modal-dialog modal-dialog-centered">
                <div className="modal-content">
                    <div className="modal-header">
                        <h2 className="modal-title fs-5" id="delete-dialog-title">Endgültig löschen?</h2>
                        <button type="button" className="btn-close" aria-label="Schließen" onClick={onClose} />
                    </div>
                    <div className="modal-body">
                        <p className="mb-3">
                            {type === 'category' ? 'Kategorie' : 'Subkategorie'} <strong>„{getItemName(type, item)}“</strong> endgültig löschen?
                        </p>
                        {loading && <p className="text-muted mb-0">Abhängigkeiten werden geprüft …</p>}
                        {impact?.deletable && (
                            <div className="alert alert-warning mb-0">
                                Das Element wird von keinem Eintrag verwendet und kann gelöscht werden. Dieser Schritt kann nicht rückgängig gemacht werden.
                            </div>
                        )}
                        {impact && !impact.deletable && (
                            <div className="alert alert-info mb-0">
                                <p className="mb-2">{impact.reason}</p>
                                {item.archived && <p className="mb-0">Ordne zuerst die bestehenden Einträge um und entferne verbleibende Unterstrukturen.</p>}
                            </div>
                        )}
                        {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Abbrechen</button>
                        {impact && !impact.deletable && !item.archived && (
                            <button type="button" className="btn btn-secondary" disabled={deleting} onClick={() => handleDelete(true)}>Stattdessen archivieren</button>
                        )}
                        {impact?.deletable && (
                            <button type="button" className="btn btn-danger" disabled={deleting} onClick={() => handleDelete()}>Endgültig löschen</button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
