import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getLatestEntries } from '../api/entryApi'
import LatestEntries from './LatestEntries'

vi.mock('../api/entryApi', () => ({ getLatestEntries: vi.fn() }))

const ownEntry = {
    id: 1,
    date: '2026-08-01',
    amount: 25,
    description: 'Eigener Eintrag',
    personName: 'Annina',
    categoryName: 'Wohnen',
    subcategoryName: 'Strom',
    categoryKind: 'EXPENSE',
    createdByDisplayName: 'Jonas'
}

describe('LatestEntries', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        getLatestEntries.mockResolvedValue([ownEntry])
    })

    it('loads only entries created by the current user by default', async () => {
        render(<LatestEntries />)
        expect(await screen.findByText('Eigener Eintrag')).toBeInTheDocument()
        expect(getLatestEntries).toHaveBeenCalledWith(15, 'mine')
        expect(screen.getByText('Jonas')).toBeInTheDocument()
    })

    it('switches to all entries and marks historical creators as unknown', async () => {
        getLatestEntries
            .mockResolvedValueOnce([ownEntry])
            .mockResolvedValueOnce([{ ...ownEntry, id: 2, description: 'Historisch', createdByDisplayName: null }])

        render(<LatestEntries />)
        await screen.findByText('Eigener Eintrag')
        fireEvent.click(screen.getByRole('button', { name: 'Alle' }))

        expect(await screen.findByText('Historisch')).toBeInTheDocument()
        expect(screen.getByText('Unbekannt')).toBeInTheDocument()
        await waitFor(() => expect(getLatestEntries).toHaveBeenLastCalledWith(15, 'all'))
    })

    it('keeps the selected scope when an older request finishes afterwards', async () => {
        let resolveMine
        getLatestEntries.mockImplementation((_limit, scope) => scope === 'mine'
            ? new Promise(resolve => { resolveMine = resolve })
            : Promise.resolve([{ ...ownEntry, description: 'Gemeinsamer Eintrag' }]))
        render(<LatestEntries />)
        fireEvent.click(screen.getByRole('button', { name: 'Alle' }))
        await screen.findByText('Gemeinsamer Eintrag')

        await act(async () => { resolveMine([ownEntry]) })

        expect(screen.getByText('Gemeinsamer Eintrag')).toBeInTheDocument()
        expect(screen.queryByText('Eigener Eintrag')).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Alle' })).toHaveAttribute('aria-pressed', 'true')
    })

    it('shows a loading failure separately from an empty history and recovers after switching scope', async () => {
        getLatestEntries.mockRejectedValueOnce(new Error('Offline'))
        render(<LatestEntries />)

        expect(await screen.findByRole('alert')).toHaveTextContent('Die letzten Einträge konnten nicht geladen werden.')
        expect(screen.queryByText('Noch keine eigenen Einträge vorhanden.')).not.toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', { name: 'Alle' }))
        expect(await screen.findByText('Eigener Eintrag')).toBeInTheDocument()
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
})
