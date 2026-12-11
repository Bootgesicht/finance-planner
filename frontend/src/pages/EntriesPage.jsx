import { useCallback, useEffect, useRef, useState } from 'react'
import { getPersons } from '../api/personApi'
import { getCategories } from '../api/categoryApi'
import { getSubcategoriesByCategoryId } from '../api/subcategoryApi'
import { searchEntries, deleteEntry, updateEntry } from '../api/entryApi'
import { getUsers } from '../api/userApi'
import EntryFilters from '../components/EntryFilters'
import EntriesTable from '../components/EntriesTable'
import { emptyEntryForm, isValidAmount, toEntryRequest } from '../utils/entryForm'

const EMPTY_FILTERS = {
    startDate: '', endDate: '', personId: '', categoryId: '', subcategoryId: '',
    description: '', createdByUserId: ''
}

function EntriesPage() {
    const [persons, setPersons] = useState([])
    const [categories, setCategories] = useState([])
    const [subcategories, setSubcategories] = useState([])
    const [users, setUsers] = useState([])
    const [filters, setFilters] = useState(EMPTY_FILTERS)
    const [entries, setEntries] = useState([])
    const [errorMessage, setErrorMessage] = useState('')
    const [successMessage, setSuccessMessage] = useState('')
    const [editingEntryId, setEditingEntryId] = useState(null)
    const [editForm, setEditForm] = useState(emptyEntryForm)
    const [editSubcategories, setEditSubcategories] = useState([])
    const [saving, setSaving] = useState(false)
    const [deletingIds, setDeletingIds] = useState([])
    const requestVersions = useRef({ search: 0, filter: 0, editor: 0 })
    const saveInFlight = useRef(false)
    const deletesInFlight = useRef(new Set())
    const mounted = useRef(false)
    const appliedFilters = useRef({})

    const loadEntries = useCallback(filters => {
        if (!mounted.current) return
        const version = ++requestVersions.current.search
        return searchEntries(filters)
            .then(data => {
                if (version !== requestVersions.current.search) return
                setEntries(data)
                setSuccessMessage(`${data.length} Einträge gefunden.`)
            })
            .catch(() => {
                if (version === requestVersions.current.search) setErrorMessage('Einträge konnten nicht geladen werden.')
            })
    }, [])

    useEffect(() => {
        mounted.current = true
        const versions = requestVersions.current
        let cancelled = false
        Promise.all([getPersons(), getCategories(true), getUsers()])
            .then(([persons, categories, users]) => {
                if (cancelled) return
                setPersons(persons)
                setCategories(categories)
                setUsers(users)
            })
            .catch(() => {
                if (!cancelled) setErrorMessage('Stammdaten konnten nicht geladen werden.')
            })
        loadEntries({})
        return () => {
            mounted.current = false
            cancelled = true
            versions.search++
            versions.filter++
            versions.editor++
        }
    }, [loadEntries])

    function handleFilterChange(field, value) {
        setFilters(current => ({ ...current, [field]: value }))
    }

    async function handleCategoryChange(event) {
        const categoryId = event.target.value
        const version = ++requestVersions.current.filter
        setFilters(current => ({ ...current, categoryId, subcategoryId: '' }))
        setSubcategories([])
        if (!categoryId) return
        try {
            const data = await getSubcategoriesByCategoryId(categoryId, true)
            if (version === requestVersions.current.filter) setSubcategories(data)
        } catch {
            if (version === requestVersions.current.filter) setErrorMessage('Subkategorien konnten nicht geladen werden.')
        }
    }

    function handleSearch(event) {
        event?.preventDefault()
        setErrorMessage('')
        setSuccessMessage('')
        appliedFilters.current = filters
        loadEntries(filters)
    }

    function handleResetFilters() {
        requestVersions.current.filter++
        setFilters(EMPTY_FILTERS)
        setSubcategories([])
        setErrorMessage('')
        setSuccessMessage('')
        appliedFilters.current = {}
        loadEntries({})
    }

    async function handleStartEdit(entry) {
        const version = ++requestVersions.current.editor
        setEditingEntryId(entry.id)
        setEditSubcategories([])
        setEditForm({
            date: entry.date, amount: String(entry.amount).replace('.', ','),
            description: entry.description, categoryId: String(entry.categoryId),
            subcategoryId: String(entry.subcategoryId), personId: String(entry.personId),
            note: entry.note || ''
        })
        const category = categories.find(category => String(category.categoryId) === String(entry.categoryId))
        try {
            const data = await getSubcategoriesByCategoryId(entry.categoryId, true)
            if (version !== requestVersions.current.editor) return
            setEditSubcategories(data.filter(subcategory => (
                String(subcategory.id) === String(entry.subcategoryId)
                || (!subcategory.archived && !category?.archived)
            )))
        } catch {
            if (version === requestVersions.current.editor) setErrorMessage('Subkategorien konnten nicht geladen werden.')
        }
    }

    function handleEditFormChange(field, value) {
        if (saveInFlight.current) return
        setEditForm(current => ({ ...current, [field]: value }))
    }

    async function handleEditCategoryChange(categoryId) {
        if (saveInFlight.current) return
        const version = ++requestVersions.current.editor
        setEditForm(current => ({ ...current, categoryId, subcategoryId: '' }))
        setEditSubcategories([])
        if (!categoryId) return
        try {
            const data = await getSubcategoriesByCategoryId(categoryId)
            if (version === requestVersions.current.editor) setEditSubcategories(data)
        } catch {
            if (version === requestVersions.current.editor) setErrorMessage('Subkategorien konnten nicht geladen werden.')
        }
    }

    function handleCancelEdit() {
        requestVersions.current.editor++
        setEditingEntryId(null)
        setEditForm(emptyEntryForm())
        setEditSubcategories([])
    }

    async function handleSaveEdit() {
        if (saveInFlight.current) return
        setErrorMessage('')
        setSuccessMessage('')
        let validationError = ''
        if (!editForm.date) validationError = 'Bitte ein Datum auswählen.'
        else if (!editForm.personId) validationError = 'Bitte eine Person auswählen.'
        else if (!editForm.amount) validationError = 'Bitte einen Betrag eingeben.'
        else if (!isValidAmount(editForm.amount)) validationError = 'Bitte einen gültigen Betrag eingeben.'
        else if (!editForm.description.trim()) validationError = 'Bitte eine Beschreibung eingeben.'
        else if (!editForm.subcategoryId) validationError = 'Bitte eine Subkategorie auswählen.'
        if (validationError) {
            setErrorMessage(validationError)
            return
        }
        const version = requestVersions.current.editor
        saveInFlight.current = true
        setSaving(true)
        try {
            await updateEntry(editingEntryId, toEntryRequest(editForm))
            if (version === requestVersions.current.editor) handleCancelEdit()
            loadEntries(appliedFilters.current)
        } catch (error) {
            setErrorMessage(error.message || 'Eintrag konnte nicht aktualisiert werden.')
        } finally {
            saveInFlight.current = false
            setSaving(false)
        }
    }

    async function handleDeleteEntry(id) {
        if (deletesInFlight.current.has(id) || !window.confirm('Diesen Eintrag wirklich löschen?')) return
        deletesInFlight.current.add(id)
        setDeletingIds(current => [...current, id])
        try {
            await deleteEntry(id)
            loadEntries(appliedFilters.current)
        } catch (error) {
            setErrorMessage(error.message || 'Eintrag konnte nicht gelöscht werden.')
        } finally {
            deletesInFlight.current.delete(id)
            setDeletingIds(current => current.filter(entryId => entryId !== id))
        }
    }

    return (
        <div className="container mt-4 pb-5">
            <h1>Einträge</h1>
            <p className="text-muted">
                Suche, filtere und bearbeite erfasste Einträge.
            </p>
            {errorMessage && <div className="alert alert-danger mt-3" role="alert">{errorMessage}</div>}
            {successMessage && <div className="alert alert-success mt-3" role="alert">{successMessage}</div>}
            <EntryFilters
                filters={filters} persons={persons} categories={categories}
                subcategories={subcategories} users={users} onChange={handleFilterChange}
                handleCategoryChange={handleCategoryChange} handleSearch={handleSearch}
                handleResetFilters={handleResetFilters}
            />
            <EntriesTable
                entries={entries} persons={persons} categories={categories}
                editingEntryId={editingEntryId} editForm={editForm} editSubcategories={editSubcategories}
                saving={saving} deletingIds={deletingIds} handleEditFormChange={handleEditFormChange}
                handleEditCategoryChange={handleEditCategoryChange} handleSaveEdit={handleSaveEdit}
                handleCancelEdit={handleCancelEdit} handleStartEdit={handleStartEdit}
                handleDeleteEntry={handleDeleteEntry}
            />
        </div>
    )
}

export default EntriesPage
