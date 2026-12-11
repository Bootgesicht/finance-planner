import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getCategories } from '../api/categoryApi'
import { getSubcategoriesByCategoryId } from '../api/subcategoryApi'
import { deleteEntry, searchEntries, updateEntry } from '../api/entryApi'
import { getPersons } from '../api/personApi'
import { getUsers } from '../api/userApi'
import EntriesPage from './EntriesPage'
import { deferred } from '../test/deferred'

vi.mock('../api/personApi', () => ({ getPersons: vi.fn() }))
vi.mock('../api/categoryApi', () => ({ getCategories: vi.fn() }))
vi.mock('../api/subcategoryApi', () => ({ getSubcategoriesByCategoryId: vi.fn() }))
vi.mock('../api/entryApi', () => ({
    searchEntries: vi.fn(),
    deleteEntry: vi.fn(),
    updateEntry: vi.fn()
}))
vi.mock('../api/userApi', () => ({ getUsers: vi.fn() }))

const categories = [
    { categoryId: 10, categoryName: 'Alt', categoryKind: 'EXPENSE', archived: true },
    { categoryId: 20, categoryName: 'Neu', categoryKind: 'EXPENSE', archived: false },
    { categoryId: 30, categoryName: 'Anderes Archiv', categoryKind: 'EXPENSE', archived: true }
]

const entry = {
    id: 4,
    date: '2025-01-15',
    amount: 20,
    description: 'Historisch',
    note: '',
    personId: 1,
    personName: 'Familie',
    categoryId: 10,
    categoryName: 'Alt',
    categoryKind: 'EXPENSE',
    subcategoryId: 101,
    subcategoryName: 'Alter Tarif',
    createdByUserId: 7,
    createdByDisplayName: 'Jonas'
}

describe('EntriesPage archive behavior', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        getPersons.mockResolvedValue([{ personId: 1, personName: 'Familie' }])
        getUsers.mockResolvedValue([{ id: 7, username: 'jonas', displayName: 'Jonas' }])
        getCategories.mockResolvedValue(categories)
        searchEntries.mockResolvedValue([entry])
        updateEntry.mockResolvedValue()
        getSubcategoriesByCategoryId.mockImplementation((categoryId, includeArchived) => {
            if (Number(categoryId) === 10 && includeArchived) {
                return Promise.resolve([
                    { id: 101, categoryId: 10, name: 'Alter Tarif', archived: true },
                    { id: 102, categoryId: 10, name: 'Weitere alte Auswahl', archived: false }
                ])
            }
            return Promise.resolve([
                { id: 201, categoryId: 20, name: 'Neue Struktur', archived: false }
            ])
        })
    })

    it('keeps archived values in filters with a clear label', async () => {
        render(<EntriesPage />)
        await screen.findByText('Historisch')

        expect(getCategories).toHaveBeenCalledWith(true)
        const filters = screen.getAllByRole('combobox')
        const categoryFilter = filters[1]
        expect(within(categoryFilter).getByRole('option', { name: 'Alt (archiviert)' })).toBeInTheDocument()

        fireEvent.change(categoryFilter, { target: { value: '10' } })

        await waitFor(() => expect(getSubcategoriesByCategoryId).toHaveBeenCalledWith('10', true))
        const subcategoryFilter = filters[2]
        expect(await within(subcategoryFilter).findByRole('option', { name: 'Alter Tarif (archiviert)' }))
            .toBeInTheDocument()
    })

    it('shows the current archived structure while offering only active replacements', async () => {
        render(<EntriesPage />)
        const row = (await screen.findByText('Historisch')).closest('tr')
        fireEvent.click(within(row).getByRole('button', { name: 'Bearbeiten' }))

        await waitFor(() => expect(getSubcategoriesByCategoryId).toHaveBeenCalledWith(10, true))
        const selects = within(row).getAllByRole('combobox')
        const categorySelect = selects[1]
        const subcategorySelect = selects[2]

        expect(within(categorySelect).getByRole('option', { name: 'Alt (archiviert)' })).toBeInTheDocument()
        expect(within(categorySelect).getByRole('option', { name: 'Neu' })).toBeInTheDocument()
        expect(within(categorySelect).queryByRole('option', { name: 'Anderes Archiv (archiviert)' }))
            .not.toBeInTheDocument()
        expect(within(subcategorySelect).getByRole('option', { name: 'Alter Tarif (archiviert)' }))
            .toBeInTheDocument()
        expect(within(subcategorySelect).queryByRole('option', { name: 'Weitere alte Auswahl (archiviert)' }))
            .not.toBeInTheDocument()

        fireEvent.change(categorySelect, { target: { value: '20' } })

        await waitFor(() => expect(getSubcategoriesByCategoryId).toHaveBeenCalledWith('20'))
        expect(await within(subcategorySelect).findByRole('option', { name: 'Neue Struktur' }))
            .toBeInTheDocument()
    })

    it('filters independently by the user who created the entry', async () => {
        render(<EntriesPage />)
        await screen.findByText('Historisch')

        const creatorFilter = screen.getAllByRole('combobox')[3]
        expect(within(creatorFilter).getByRole('option', { name: 'Jonas' })).toBeInTheDocument()
        expect(screen.getAllByText('Jonas')).toHaveLength(2)

        fireEvent.change(creatorFilter, { target: { value: '7' } })
        fireEvent.click(screen.getByRole('button', { name: 'Filtern' }))

        await waitFor(() => expect(searchEntries).toHaveBeenLastCalledWith(expect.objectContaining({
            personId: '',
            createdByUserId: '7'
        })))
    })

    it('keeps the newest search when an older response finishes later', async () => {
        const old = deferred()
        searchEntries.mockReturnValueOnce(old.promise).mockResolvedValueOnce([{ ...entry, description: 'Aktuell' }])
        render(<EntriesPage />)
        fireEvent.click(screen.getByRole('button', { name: 'Filtern' }))
        await screen.findByText('Aktuell')
        await act(async () => { old.resolve([entry]) })
        expect(screen.getByText('Aktuell')).toBeInTheDocument()
        expect(screen.queryByText('Historisch')).not.toBeInTheDocument()
    })

    it('does not replace the chosen category options with an older filter response', async () => {
        const old = deferred()
        getSubcategoriesByCategoryId.mockReturnValueOnce(old.promise)
            .mockResolvedValueOnce([{ id: 201, categoryId: 20, name: 'Neue Struktur', archived: false }])
        render(<EntriesPage />)
        await screen.findByText('Historisch')
        const filters = screen.getAllByRole('combobox')
        fireEvent.change(filters[1], { target: { value: '10' } })
        fireEvent.change(filters[1], { target: { value: '20' } })
        await within(filters[2]).findByRole('option', { name: 'Neue Struktur' })
        await act(async () => { old.resolve([{ id: 101, name: 'Alter Tarif', archived: true }]) })
        expect(within(filters[2]).getByRole('option', { name: 'Neue Struktur' })).toBeInTheDocument()
        expect(within(filters[2]).queryByRole('option', { name: 'Alter Tarif (archiviert)' })).not.toBeInTheDocument()
    })

    it('ignores an old historical mapping after choosing a replacement category in the editor', async () => {
        const old = deferred()
        getSubcategoriesByCategoryId.mockReturnValueOnce(old.promise)
            .mockResolvedValueOnce([{ id: 201, categoryId: 20, name: 'Neue Struktur', archived: false }])
        render(<EntriesPage />)
        const row = (await screen.findByText('Historisch')).closest('tr')
        fireEvent.click(within(row).getByRole('button', { name: 'Bearbeiten' }))
        const selects = within(row).getAllByRole('combobox')
        fireEvent.change(selects[1], { target: { value: '20' } })
        await within(selects[2]).findByRole('option', { name: 'Neue Struktur' })
        await act(async () => { old.resolve([{ id: 101, name: 'Alter Tarif', archived: true }]) })
        expect(within(selects[2]).getByRole('option', { name: 'Neue Struktur' })).toBeInTheDocument()
        expect(within(selects[2]).queryByRole('option', { name: /Alter Tarif/ })).not.toBeInTheDocument()
    })

    it('saves the existing archived assignment with a normalized payload and blocks repeated saves', async () => {
        const request = deferred()
        updateEntry.mockReturnValueOnce(request.promise)
        render(<EntriesPage />)
        const row = (await screen.findByText('Historisch')).closest('tr')
        fireEvent.click(within(row).getByRole('button', { name: 'Bearbeiten' }))
        await within(row).findByRole('option', { name: 'Alter Tarif (archiviert)' })
        fireEvent.change(within(row).getByLabelText('Betrag'), { target: { value: '21,50' } })
        fireEvent.change(within(row).getByLabelText('Beschreibung'), { target: { value: ' Historisch korrigiert ' } })
        const save = within(row).getByRole('button', { name: 'Speichern' })
        fireEvent.click(save)
        fireEvent.click(save)
        expect(updateEntry).toHaveBeenCalledExactlyOnceWith(4, {
            date: '2025-01-15', amount: 21.5, description: 'Historisch korrigiert',
            subcategoryId: 101, personId: 1, note: null
        })
        expect(within(row).getByLabelText('Beschreibung')).toBeDisabled()
        await act(async () => { request.resolve() })
        expect(screen.getByRole('button', { name: 'Bearbeiten' })).toBeInTheDocument()
    })

    it('refreshes the latest applied filters after an entry update finishes', async () => {
        const request = deferred()
        updateEntry.mockReturnValueOnce(request.promise)
        render(<EntriesPage />)
        const row = (await screen.findByText('Historisch')).closest('tr')
        fireEvent.click(within(row).getByRole('button', { name: 'Bearbeiten' }))
        await within(row).findByRole('option', { name: 'Alter Tarif (archiviert)' })
        fireEvent.click(within(row).getByRole('button', { name: 'Speichern' }))
        const filter = screen.getByPlaceholderText('z. B. Rewe')
        fireEvent.change(filter, { target: { value: 'Aktueller Filter' } })
        fireEvent.click(screen.getByRole('button', { name: 'Filtern' }))
        await act(async () => { request.resolve() })
        expect(searchEntries).toHaveBeenLastCalledWith(expect.objectContaining({ description: 'Aktueller Filter' }))
    })

    it('keeps unsaved edit values on a failed update and displays the reason', async () => {
        updateEntry.mockRejectedValueOnce(new Error('Die Zuordnung ist archiviert.'))
        render(<EntriesPage />)
        const row = (await screen.findByText('Historisch')).closest('tr')
        fireEvent.click(within(row).getByRole('button', { name: 'Bearbeiten' }))
        fireEvent.change(within(row).getByLabelText('Beschreibung'), { target: { value: 'Entwurf' } })
        fireEvent.click(within(row).getByRole('button', { name: 'Speichern' }))
        expect(await screen.findByText('Die Zuordnung ist archiviert.')).toBeInTheDocument()
        expect(within(row).getByLabelText('Beschreibung')).toHaveValue('Entwurf')
    })

    it('deletes only after confirmation and blocks duplicate delete requests', async () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true)
        const request = deferred()
        deleteEntry.mockReturnValue(request.promise)
        render(<EntriesPage />)
        const row = (await screen.findByText('Historisch')).closest('tr')
        const remove = within(row).getByRole('button', { name: 'Löschen' })
        fireEvent.click(remove)
        expect(deleteEntry).not.toHaveBeenCalled()
        fireEvent.click(remove)
        fireEvent.click(remove)
        expect(deleteEntry).toHaveBeenCalledExactlyOnceWith(4)
        expect(remove).toBeDisabled()
        await act(async () => { request.resolve() })
        confirm.mockRestore()
    })
})
