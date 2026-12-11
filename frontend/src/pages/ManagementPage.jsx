import { useCallback, useEffect, useRef, useState } from 'react'
import { getPersons, createPerson } from '../api/personApi'
import { archiveCategory, createCategory, getCategories, reactivateCategory } from '../api/categoryApi'
import { archiveSubcategory, createSubcategory, getSubcategories, reactivateSubcategory } from '../api/subcategoryApi'
import { DeleteMasterDataDialog, RenameMasterDataDialog } from '../components/MasterDataDialogs'
import { CATEGORY_KIND_LABELS, getItemId, getItemName } from '../utils/masterData'
import './ManagementPage.css'

function ManagementPage() {
    const requestVersion = useRef(0)
    const mounted = useRef(false)
    const mutations = useRef(new Set())
    const [pendingActions, setPendingActions] = useState([])
    const [persons, setPersons] = useState([])
    const [categories, setCategories] = useState([])
    const [subcategories, setSubcategories] = useState([])
    const [newCategoryName, setNewCategoryName] = useState('')
    const [newCategoryKind, setNewCategoryKind] = useState('EXPENSE')
    const [newSubcategoryName, setNewSubcategoryName] = useState('')
    const [newSubcategoryCategoryId, setNewSubcategoryCategoryId] = useState('')
    const [newPersonName, setNewPersonName] = useState('')
    const [newPersonRole, setNewPersonRole] = useState('ADULT')
    const [showArchived, setShowArchived] = useState(false)
    const [successMessage, setSuccessMessage] = useState('')
    const [errorMessage, setErrorMessage] = useState('')
    const [renameDialog, setRenameDialog] = useState(null)
    const [deleteDialog, setDeleteDialog] = useState(null)

    const loadMasterData = useCallback(() => {
        if (!mounted.current) return Promise.resolve()
        const version = ++requestVersion.current
        return Promise.all([
            getPersons(),
            getCategories(true),
            getSubcategories(true)
        ])
            .then(([personsData, categoriesData, subcategoriesData]) => {
                if (!mounted.current || version !== requestVersion.current) return
                setPersons(personsData)
                setCategories(categoriesData)
                setSubcategories(subcategoriesData)
            })
            .catch(() => {
                if (!mounted.current || version !== requestVersion.current) return
                setErrorMessage('Stammdaten konnten nicht geladen werden.')
            })
    }, [])

    useEffect(() => {
        mounted.current = true
        loadMasterData()
        return () => { mounted.current = false }
    }, [loadMasterData])

    async function runMutation(key, action, onSuccess, fallback) {
        if (mutations.current.has(key)) return
        mutations.current.add(key)
        setPendingActions(current => [...current, key])
        setErrorMessage('')
        setSuccessMessage('')
        try {
            await action()
            if (!mounted.current) return
            onSuccess()
            await loadMasterData()
        } catch (error) {
            if (mounted.current) {
                setSuccessMessage('')
                setErrorMessage(error.message || fallback)
            }
        } finally {
            mutations.current.delete(key)
            if (mounted.current) setPendingActions(current => current.filter(action => action !== key))
        }
    }

    function handleCreateCategory(event) {
        event.preventDefault()
        setErrorMessage('')
        setSuccessMessage('')

        if (!newCategoryName.trim()) {
            setErrorMessage('Bitte einen Kategorienamen eingeben.')
            return
        }

        const category = { name: newCategoryName.trim(), kind: newCategoryKind }
        runMutation('create-category', () => createCategory(category), () => {
            setSuccessMessage(`Kategorie "${category.name}" wurde erstellt.`)
            setNewCategoryName('')
            setNewCategoryKind('EXPENSE')
        }, 'Kategorie konnte nicht erstellt werden.')
    }

    function handleCreatePerson(event) {
        event.preventDefault()
        setErrorMessage('')
        setSuccessMessage('')

        if (!newPersonName.trim()) {
            setErrorMessage('Bitte einen Personennamen eingeben.')
            return
        }

        const person = { name: newPersonName.trim(), role: newPersonRole }
        runMutation('create-person', () => createPerson(person), () => {
            setSuccessMessage(`Person "${person.name}" wurde erstellt.`)
            setNewPersonName('')
            setNewPersonRole('ADULT')
        }, 'Person konnte nicht erstellt werden.')
    }

    function handleCreateSubcategory(event) {
        event.preventDefault()
        setErrorMessage('')
        setSuccessMessage('')

        if (!newSubcategoryName.trim()) {
            setErrorMessage('Bitte einen Namen für die Subkategorie eingeben.')
            return
        }
        if (!newSubcategoryCategoryId) {
            setErrorMessage('Bitte eine Kategorie für die Subkategorie auswählen.')
            return
        }

        const subcategory = {
            name: newSubcategoryName.trim(),
            categoryId: Number(newSubcategoryCategoryId)
        }
        runMutation('create-subcategory', () => createSubcategory(subcategory), () => {
            setSuccessMessage(`Subkategorie "${subcategory.name}" wurde erstellt.`)
            setNewSubcategoryName('')
            setNewSubcategoryCategoryId('')
        }, 'Subkategorie konnte nicht erstellt werden.')
    }

    function getCategoryNameById(categoryId) {
        return categories.find(category => String(category.categoryId) === String(categoryId))
            ?.categoryName || `Kategorie ${categoryId}`
    }

    function openRenameDialog(type, item) {
        setRenameDialog({ type, item })
    }

    function handleDialogSaved(setDialog, dialog, message) {
        if (!mounted.current) return
        setDialog(current => current === dialog ? null : current)
        setErrorMessage('')
        setSuccessMessage(message)
        loadMasterData()
    }

    function handleArchiveState(type, item, archived) {
        const id = getItemId(type, item)
        const action = () => type === 'category'
            ? (archived ? archiveCategory(id) : reactivateCategory(id))
            : (archived ? archiveSubcategory(id) : reactivateSubcategory(id))
        runMutation(type + id, action, () => {
            const verb = archived ? 'archiviert' : 'reaktiviert'
            setSuccessMessage(`"${getItemName(type, item)}" wurde ${verb}.`)
        }, 'Status konnte nicht geändert werden.')
    }

    function openDeleteDialog(type, item) {
        setDeleteDialog({ type, item })
    }

    const visibleCategories = categories.filter(category => showArchived || !category.archived)
    const visibleSubcategories = subcategories.filter(subcategory => showArchived || !subcategory.archived)
    const activeCategories = categories.filter(category => !category.archived)

    return (
        <div className="container mt-4 pb-5 management-page">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3">
                <div>
                    <h1>Verwaltung</h1>
                    <p className="text-muted">
                        Personen sowie aktive und historische Kategorien zentral verwalten.
                    </p>
                </div>
                <div className="form-check form-switch mb-md-1">
                    <input
                        id="show-archived"
                        className="form-check-input"
                        type="checkbox"
                        checked={showArchived}
                        onChange={(event) => setShowArchived(event.target.checked)}
                    />
                    <label className="form-check-label" htmlFor="show-archived">
                        Archivierte anzeigen
                    </label>
                </div>
            </div>

            {errorMessage && <div className="alert alert-danger mt-3" role="alert">{errorMessage}</div>}
            {successMessage && <div className="alert alert-success mt-3" role="alert">{successMessage}</div>}

            <section className="card mt-4" aria-labelledby="persons-heading">
                <div className="card-body">
                    <h2 id="persons-heading" className="h4 mb-3">Personen</h2>
                    <form className="row g-2 align-items-end mb-4" onSubmit={handleCreatePerson}>
                        <div className="col-12 col-md-5">
                            <label className="form-label" htmlFor="new-person-name">Neue Person</label>
                            <input
                                id="new-person-name"
                                disabled={pendingActions.includes('create-person')}
                                type="text"
                                className="form-control"
                                value={newPersonName}
                                onChange={(event) => setNewPersonName(event.target.value)}
                                placeholder="z. B. Familie"
                            />
                        </div>
                        <div className="col-12 col-md-4">
                            <label className="form-label" htmlFor="new-person-role">Rolle</label>
                            <select
                                id="new-person-role"
                                disabled={pendingActions.includes('create-person')}
                                className="form-select"
                                value={newPersonRole}
                                onChange={(event) => setNewPersonRole(event.target.value)}
                            >
                                <option value="ADULT">Erwachsen</option>
                                <option value="CHILD">Kind</option>
                                <option value="HOUSEHOLD">Haushalt / Familie</option>
                            </select>
                        </div>
                        <div className="col-12 col-md-3">
                            <button type="submit" className="btn btn-primary w-100" disabled={pendingActions.includes('create-person')}>Person erstellen</button>
                        </div>
                    </form>
                    <div className="table-responsive">
                        <table className="table table-sm align-middle mb-0">
                            <thead><tr><th>Name</th><th>Rolle</th></tr></thead>
                            <tbody>
                                {persons.map(person => (
                                    <tr key={person.personId}>
                                        <td>{person.personName}</td>
                                        <td>{person.personRole}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>

            <section className="card mt-4" aria-labelledby="categories-heading">
                <div className="card-body">
                    <h2 id="categories-heading" className="h4 mb-3">Kategorien</h2>
                    <form className="row g-2 align-items-end mb-4" onSubmit={handleCreateCategory}>
                        <div className="col-12 col-md-5">
                            <label className="form-label" htmlFor="new-category-name">Neue Kategorie</label>
                            <input
                                id="new-category-name"
                                disabled={pendingActions.includes('create-category')}
                                type="text"
                                className="form-control"
                                value={newCategoryName}
                                onChange={(event) => setNewCategoryName(event.target.value)}
                                placeholder="z. B. Arbeit"
                            />
                        </div>
                        <div className="col-12 col-md-4">
                            <label className="form-label" htmlFor="new-category-kind">Art</label>
                            <select
                                id="new-category-kind"
                                disabled={pendingActions.includes('create-category')}
                                className="form-select"
                                value={newCategoryKind}
                                onChange={(event) => setNewCategoryKind(event.target.value)}
                            >
                                {Object.entries(CATEGORY_KIND_LABELS).map(([kind, label]) => (
                                    <option key={kind} value={kind}>{label}</option>
                                ))}
                            </select>
                        </div>
                        <div className="col-12 col-md-3">
                            <button type="submit" className="btn btn-primary w-100" disabled={pendingActions.includes('create-category')}>Kategorie erstellen</button>
                        </div>
                    </form>
                    <div className="table-responsive">
                        <table className="table align-middle mb-0 management-table">
                            <thead><tr><th>Name</th><th>Art</th><th>Status</th><th>Aktionen</th></tr></thead>
                            <tbody>
                                {visibleCategories.map(category => (
                                    <tr key={category.categoryId}>
                                        <td>{category.categoryName}</td>
                                        <td>{CATEGORY_KIND_LABELS[category.categoryKind] || category.categoryKind}</td>
                                        <td>
                                            <span className={`badge ${category.archived ? 'text-bg-secondary' : 'text-bg-success'}`}>
                                                {category.archived ? 'Archiviert' : 'Aktiv'}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="d-flex flex-wrap gap-2">
                                                <button className="btn btn-sm btn-outline-primary" type="button" onClick={() => openRenameDialog('category', category)}>Bearbeiten</button>
                                                <button className="btn btn-sm btn-outline-secondary" type="button" disabled={pendingActions.includes('category' + category.categoryId)} onClick={() => handleArchiveState('category', category, !category.archived)}>
                                                    {category.archived ? 'Reaktivieren' : 'Archivieren'}
                                                </button>
                                                <button className="btn btn-sm btn-outline-danger" type="button" onClick={() => openDeleteDialog('category', category)}>Löschen</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>

            <section className="card mt-4" aria-labelledby="subcategories-heading">
                <div className="card-body">
                    <h2 id="subcategories-heading" className="h4 mb-3">Subkategorien</h2>
                    <form className="row g-2 align-items-end mb-4" onSubmit={handleCreateSubcategory}>
                        <div className="col-12 col-md-5">
                            <label className="form-label" htmlFor="new-subcategory-name">Neue Subkategorie</label>
                            <input
                                id="new-subcategory-name"
                                disabled={pendingActions.includes('create-subcategory')}
                                type="text"
                                className="form-control"
                                value={newSubcategoryName}
                                onChange={(event) => setNewSubcategoryName(event.target.value)}
                                placeholder="z. B. ETF-Sparplan"
                            />
                        </div>
                        <div className="col-12 col-md-4">
                            <label className="form-label" htmlFor="new-subcategory-category">Kategorie</label>
                            <select
                                id="new-subcategory-category"
                                disabled={pendingActions.includes('create-subcategory')}
                                className="form-select"
                                value={newSubcategoryCategoryId}
                                onChange={(event) => setNewSubcategoryCategoryId(event.target.value)}
                            >
                                <option value="">Kategorie auswählen</option>
                                {activeCategories.map(category => (
                                    <option key={category.categoryId} value={category.categoryId}>
                                        {category.categoryName} ({CATEGORY_KIND_LABELS[category.categoryKind]})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="col-12 col-md-3">
                            <button type="submit" className="btn btn-primary w-100" disabled={pendingActions.includes('create-subcategory')}>Subkategorie erstellen</button>
                        </div>
                    </form>
                    <div className="table-responsive management-subcategory-table">
                        <table className="table align-middle mb-0 management-table">
                            <thead><tr><th>Kategorie</th><th>Subkategorie</th><th>Status</th><th>Aktionen</th></tr></thead>
                            <tbody>
                                {visibleSubcategories.map(subcategory => {
                                    const parent = categories.find(category => category.categoryId === subcategory.categoryId)
                                    return (
                                        <tr key={subcategory.id}>
                                            <td>{getCategoryNameById(subcategory.categoryId)}</td>
                                            <td>{subcategory.name}</td>
                                            <td>
                                                {subcategory.archived ? (
                                                    <span className="badge text-bg-secondary">Archiviert</span>
                                                ) : parent?.archived ? (
                                                    <span className="badge text-bg-warning">Kategorie archiviert</span>
                                                ) : (
                                                    <span className="badge text-bg-success">Aktiv</span>
                                                )}
                                            </td>
                                            <td>
                                                <div className="d-flex flex-wrap gap-2">
                                                    <button className="btn btn-sm btn-outline-primary" type="button" onClick={() => openRenameDialog('subcategory', subcategory)}>Bearbeiten</button>
                                                    <button className="btn btn-sm btn-outline-secondary" type="button" disabled={pendingActions.includes('subcategory' + subcategory.id)} onClick={() => handleArchiveState('subcategory', subcategory, !subcategory.archived)}>
                                                        {subcategory.archived ? 'Reaktivieren' : 'Archivieren'}
                                                    </button>
                                                    <button className="btn btn-sm btn-outline-danger" type="button" onClick={() => openDeleteDialog('subcategory', subcategory)}>Löschen</button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>

            {renameDialog && (
                <RenameMasterDataDialog
                    key={renameDialog.type + getItemId(renameDialog.type, renameDialog.item)}
                    {...renameDialog}
                    onClose={() => setRenameDialog(null)}
                    onSaved={message => handleDialogSaved(setRenameDialog, renameDialog, message)}
                />
            )}
            {deleteDialog && (
                <DeleteMasterDataDialog
                    key={deleteDialog.type + getItemId(deleteDialog.type, deleteDialog.item)}
                    {...deleteDialog}
                    onClose={() => setDeleteDialog(null)}
                    onSaved={message => handleDialogSaved(setDeleteDialog, deleteDialog, message)}
                />
            )}

            {(renameDialog || deleteDialog) && <div className="modal-backdrop show" />}
        </div>
    )
}

export default ManagementPage
