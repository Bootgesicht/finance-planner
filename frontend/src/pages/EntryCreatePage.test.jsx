import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createEntry, getDescriptionSuggestions } from '../api/entryApi'
import { getCategories } from '../api/categoryApi'
import { getPersons } from '../api/personApi'
import { getSubcategoriesByCategoryId } from '../api/subcategoryApi'
import EntryCreatePage from './EntryCreatePage'
import { deferred } from '../test/deferred'

vi.mock('../api/entryApi', () => ({ createEntry: vi.fn(), getDescriptionSuggestions: vi.fn() }))
vi.mock('../api/categoryApi', () => ({ getCategories: vi.fn() }))
vi.mock('../api/personApi', () => ({ getPersons: vi.fn() }))
vi.mock('../api/subcategoryApi', () => ({ getSubcategoriesByCategoryId: vi.fn() }))

const categories = [
    { categoryId: 10, categoryName: 'Täglicher Bedarf', categoryKind: 'EXPENSE', archived: false },
    { categoryId: 20, categoryName: 'Mobilität', categoryKind: 'EXPENSE', archived: false }
]
const subcategories = {
    10: [{ id: 101, name: 'Lebensmittel', archived: false }, { id: 102, name: 'Haushalt', archived: false }],
    20: [{ id: 201, name: 'Tanken', archived: false }, { id: 202, name: 'Parken', archived: false }]
}
const rewe = {
    description: 'Rewe', categoryId: 10, categoryName: 'Täglicher Bedarf',
    subcategoryId: 101, subcategoryName: 'Lebensmittel'
}
const shell = {
    description: 'Shell', categoryId: 20, categoryName: 'Mobilität',
    subcategoryId: 201, subcategoryName: 'Tanken'
}

async function renderPage() {
    await act(async () => { render(<EntryCreatePage />) })
}

async function search(query) {
    const input = screen.getByRole('combobox', { name: 'Beschreibung' })
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: query } })
    await act(async () => { await vi.advanceTimersByTimeAsync(200) })
}

async function changeCategory(value) {
    await act(async () => {
        fireEvent.change(screen.getByLabelText('Kategorie'), { target: { value } })
    })
}

describe('new entries with description suggestions', () => {
    beforeEach(() => {
        vi.useFakeTimers()
        vi.clearAllMocks()
        getCategories.mockResolvedValue(categories)
        getPersons.mockResolvedValue([
            { personId: 1, personName: 'Familie' }, { personId: 2, personName: 'Annina' }
        ])
        getSubcategoriesByCategoryId.mockImplementation(id => Promise.resolve(subcategories[id]))
        getDescriptionSuggestions.mockImplementation(query => Promise.resolve(query.startsWith('Sh') ? [shell] : [rewe]))
        createEntry.mockResolvedValue()
    })

    afterEach(() => vi.useRealTimers())

    it('fills only on selection, preserves manual changes, and allows choosing a different suggestion', async () => {
        await renderPage()
        fireEvent.change(screen.getByLabelText('Datum'), { target: { value: '2026-12-10' } })
        fireEvent.change(screen.getByLabelText('Person'), { target: { value: '2' } })
        fireEvent.change(screen.getByLabelText('Betrag'), { target: { value: '12,50' } })
        fireEvent.change(screen.getByLabelText('Notiz'), { target: { value: 'Beleg' } })
        await search('Re')
        expect(screen.getByLabelText('Kategorie')).toHaveValue('')
        expect(screen.getByLabelText('Subkategorie')).toHaveValue('')

        await act(async () => { fireEvent.click(screen.getByRole('option', { name: /Rewe/ })) })
        expect(screen.getByLabelText('Beschreibung')).toHaveValue('Rewe')
        expect(screen.getByLabelText('Kategorie')).toHaveValue('10')
        expect(screen.getByLabelText('Subkategorie')).toHaveValue('101')
        expect(screen.getByLabelText('Person')).toHaveValue('2')
        expect(screen.getByLabelText('Datum')).toHaveValue('2026-12-10')
        expect(screen.getByLabelText('Betrag')).toHaveValue('12,50')
        expect(screen.getByLabelText('Notiz')).toHaveValue('Beleg')
        expect(createEntry).not.toHaveBeenCalled()

        await changeCategory('20')
        fireEvent.change(screen.getByLabelText('Subkategorie'), { target: { value: '202' } })
        await search('Rew')
        expect(screen.getByLabelText('Kategorie')).toHaveValue('20')
        expect(screen.getByLabelText('Subkategorie')).toHaveValue('202')
        await search('Sh')
        await act(async () => { fireEvent.click(screen.getByRole('option', { name: /Shell/ })) })
        expect(screen.getByLabelText('Beschreibung')).toHaveValue('Shell')
        expect(screen.getByLabelText('Kategorie')).toHaveValue('20')
        expect(screen.getByLabelText('Subkategorie')).toHaveValue('201')
        expect(screen.getByLabelText('Person')).toHaveValue('2')
    })

    it('changes only the description when no active historical mapping is available', async () => {
        getDescriptionSuggestions.mockResolvedValue([{
            description: 'Alter Laden', categoryId: null, categoryName: null,
            subcategoryId: null, subcategoryName: null
        }])
        await renderPage()
        await search('Al')
        fireEvent.click(screen.getByRole('option', { name: /Alter Laden/ }))
        expect(screen.getByLabelText('Kategorie')).toHaveValue('')
        expect(screen.getByLabelText('Subkategorie')).toHaveValue('')

        await changeCategory('10')
        fireEvent.change(screen.getByLabelText('Subkategorie'), { target: { value: '102' } })
        await search('Alt')
        fireEvent.click(screen.getByRole('option', { name: /Alter Laden/ }))
        expect(screen.getByLabelText('Beschreibung')).toHaveValue('Alter Laden')
        expect(screen.getByLabelText('Kategorie')).toHaveValue('10')
        expect(screen.getByLabelText('Subkategorie')).toHaveValue('102')
    })

    it('saves an unknown description normally and retains the existing date/person defaults', async () => {
        getDescriptionSuggestions.mockResolvedValue([])
        await renderPage()
        fireEvent.change(screen.getByLabelText('Datum'), { target: { value: '2026-12-10' } })
        fireEvent.change(screen.getByLabelText('Betrag'), { target: { value: '12,50' } })
        fireEvent.change(screen.getByLabelText('Person'), { target: { value: '2' } })
        fireEvent.change(screen.getByLabelText('Notiz'), { target: { value: ' Beleg ' } })
        await changeCategory('10')
        fireEvent.change(screen.getByLabelText('Subkategorie'), { target: { value: '101' } })
        await search(' Neuer Laden ')
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
        await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Alle speichern' })) })

        expect(createEntry).toHaveBeenCalledExactlyOnceWith({
            date: '2026-12-10', amount: 12.5, description: 'Neuer Laden',
            subcategoryId: 101, personId: 2, note: 'Beleg'
        })
        expect(screen.getByRole('alert')).toHaveTextContent('1 Einträge erfolgreich gespeichert.')
        expect(screen.getByLabelText('Beschreibung')).toHaveValue('')
        expect(screen.getByLabelText('Datum')).toHaveValue('2026-12-10')
        expect(screen.getByLabelText('Person')).toHaveValue('2')
        fireEvent.click(screen.getByRole('button', { name: '+ Zeile hinzufügen' }))
        expect(screen.getAllByLabelText('Datum')[1]).toHaveValue('2026-12-10')
        expect(screen.getAllByLabelText('Person')[1]).toHaveValue('2')
    })

    it('does not transfer pending suggestions to another row when a row is removed', async () => {
        let resolveFirst
        getDescriptionSuggestions.mockImplementation(() => new Promise(resolve => { resolveFirst = resolve }))
        await renderPage()
        await search('Re')
        fireEvent.click(screen.getByRole('button', { name: '+ Zeile hinzufügen' }))
        fireEvent.change(screen.getAllByLabelText('Beschreibung')[1], { target: { value: 'Re' } })
        fireEvent.click(screen.getAllByRole('button', { name: 'Eintrag entfernen' })[0])
        await act(async () => { resolveFirst([rewe]) })

        expect(screen.getByLabelText('Beschreibung')).toHaveValue('Re')
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
        expect(screen.getByLabelText('Kategorie')).toHaveValue('')
    })

    it('ignores an older subcategory response after a manual category change', async () => {
        let resolveOld
        getSubcategoriesByCategoryId.mockImplementation(id => Number(id) === 10
            ? new Promise(resolve => { resolveOld = resolve })
            : Promise.resolve(subcategories[20]))
        await renderPage()
        await search('Re')
        fireEvent.click(screen.getByRole('option', { name: /Rewe/ }))
        await changeCategory('20')
        fireEvent.change(screen.getByLabelText('Subkategorie'), { target: { value: '202' } })
        await act(async () => { resolveOld(subcategories[10]) })

        expect(screen.getByLabelText('Kategorie')).toHaveValue('20')
        expect(screen.getByLabelText('Subkategorie')).toHaveValue('202')
        expect(screen.getByRole('option', { name: 'Parken' })).toBeInTheDocument()
        expect(screen.queryByRole('option', { name: 'Lebensmittel' })).not.toBeInTheDocument()
    })

    async function fillRow(index, description) {
        fireEvent.change(screen.getAllByLabelText('Datum')[index], { target: { value: '2026-12-10' } })
        fireEvent.change(screen.getAllByLabelText('Betrag')[index], { target: { value: '12,50' } })
        fireEvent.change(screen.getAllByLabelText('Beschreibung')[index], { target: { value: description } })
        fireEvent.change(screen.getAllByLabelText('Person')[index], { target: { value: '2' } })
        await act(async () => {
            fireEvent.change(screen.getAllByLabelText('Kategorie')[index], { target: { value: '10' } })
        })
        fireEvent.change(screen.getAllByLabelText('Subkategorie')[index], { target: { value: '101' } })
    }

    it('does not submit a batch twice while the first save is pending', async () => {
        const request = deferred()
        createEntry.mockReturnValue(request.promise)
        await renderPage()
        await fillRow(0, 'Einmal')
        const save = screen.getByRole('button', { name: 'Alle speichern' })
        fireEvent.click(save)
        fireEvent.click(save)
        expect(createEntry).toHaveBeenCalledTimes(1)
        expect(save).toBeDisabled()
        await act(async () => { request.resolve() })
        expect(save).not.toBeDisabled()
    })

    it('retains only failed rows so retrying a partial batch does not duplicate successful entries', async () => {
        createEntry.mockImplementation(entry => entry.description === 'Fehler'
            ? Promise.reject(new Error('Speichern fehlgeschlagen')) : Promise.resolve())
        await renderPage()
        await fillRow(0, 'Erfolg')
        fireEvent.click(screen.getByRole('button', { name: '+ Zeile hinzufügen' }))
        await fillRow(1, 'Fehler')
        await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Alle speichern' })) })

        expect(screen.getAllByLabelText('Beschreibung')).toHaveLength(1)
        expect(screen.getByLabelText('Beschreibung')).toHaveValue('Fehler')
        expect(screen.getAllByRole('alert').map(alert => alert.textContent).join(' ')).toContain('1')
        createEntry.mockResolvedValue()
        await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Alle speichern' })) })
        expect(createEntry.mock.calls.map(([entry]) => entry.description)).toEqual(['Erfolg', 'Fehler', 'Fehler'])
    })

    it('rejects non-finite amounts before sending financial data', async () => {
        await renderPage()
        await fillRow(0, 'Prüfung')
        fireEvent.change(screen.getByLabelText('Betrag'), { target: { value: 'Infinity' } })
        fireEvent.click(screen.getByRole('button', { name: 'Alle speichern' }))
        expect(createEntry).not.toHaveBeenCalled()
        expect(screen.getByRole('alert')).toHaveTextContent('gültigen Betrag')
    })

    it('shows a subcategory loading failure without losing the draft', async () => {
        getSubcategoriesByCategoryId.mockRejectedValue(new Error('Offline'))
        await renderPage()
        fireEvent.change(screen.getByLabelText('Beschreibung'), { target: { value: 'Entwurf' } })
        await changeCategory('10')
        expect(screen.getByRole('alert')).toHaveTextContent('Subkategorien konnten nicht geladen werden.')
        expect(screen.getByLabelText('Beschreibung')).toHaveValue('Entwurf')
    })
})
