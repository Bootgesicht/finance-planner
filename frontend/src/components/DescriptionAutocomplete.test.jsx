import { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getDescriptionSuggestions } from '../api/entryApi'
import DescriptionAutocomplete from './DescriptionAutocomplete'

vi.mock('../api/entryApi', () => ({ getDescriptionSuggestions: vi.fn() }))

const rewe = {
    description: 'Rewe', categoryId: 10, categoryName: 'Täglicher Bedarf',
    subcategoryId: 101, subcategoryName: 'Lebensmittel'
}
const restaurant = {
    description: 'Restaurant Kreta', categoryId: null, categoryName: null,
    subcategoryId: null, subcategoryName: null
}

function Input({ onSelect = vi.fn() }) {
    const [value, setValue] = useState('')
    return <DescriptionAutocomplete value={value} onChange={setValue} onSelect={onSelect} />
}

async function debounce() {
    await act(async () => { await vi.advanceTimersByTimeAsync(200) })
}

function mockGeometry({ top = 100, viewportHeight = 800, naturalHeight = 432 } = {}) {
    const geometry = { top, naturalHeight }
    vi.stubGlobal('innerHeight', viewportHeight)
    vi.stubGlobal('visualViewport', undefined)
    const originalRect = HTMLElement.prototype.getBoundingClientRect
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
        if (this.matches('input[role="combobox"]')) {
            return { top: geometry.top, bottom: geometry.top + 38 }
        }
        return originalRect.call(this)
    })
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(() => geometry.naturalHeight)
    return geometry
}

async function openSuggestions() {
    const input = screen.getByRole('combobox', { name: 'Beschreibung' })
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'Re' } })
    await debounce()
    return input
}

const manySuggestions = Array.from({ length: 8 }, (_, index) => ({
    ...rewe, description: `Rewe ${index + 1}`
}))

describe('DescriptionAutocomplete', () => {
    beforeEach(() => {
        vi.useFakeTimers()
        vi.clearAllMocks()
        getDescriptionSuggestions.mockResolvedValue([rewe, restaurant])
    })

    afterEach(() => {
        vi.restoreAllMocks()
        vi.unstubAllGlobals()
        vi.useRealTimers()
    })

    it('waits for two trimmed characters and debounces rapid typing', async () => {
        render(<Input />)
        const input = screen.getByRole('combobox', { name: 'Beschreibung' })
        fireEvent.focus(input)
        fireEvent.change(input, { target: { value: ' R ' } })
        await debounce()
        expect(getDescriptionSuggestions).not.toHaveBeenCalled()

        fireEvent.change(input, { target: { value: 'Re' } })
        await act(async () => { await vi.advanceTimersByTimeAsync(150) })
        fireEvent.change(input, { target: { value: ' Rew ' } })
        await act(async () => { await vi.advanceTimersByTimeAsync(199) })
        expect(getDescriptionSuggestions).not.toHaveBeenCalled()
        await act(async () => { await vi.advanceTimersByTimeAsync(1) })

        expect(getDescriptionSuggestions).toHaveBeenCalledExactlyOnceWith('Rew', {
            signal: expect.any(AbortSignal)
        })
        expect(screen.getAllByRole('option')).toHaveLength(2)
        expect(screen.getByText('Täglicher Bedarf › Lebensmittel')).toBeInTheDocument()
        expect(screen.getByText('Keine aktive Zuordnung verfügbar')).toBeInTheDocument()
    })

    it('keeps suggestions working after an edit that leaves the trimmed query unchanged', async () => {
        render(<Input />)
        const input = screen.getByRole('combobox')
        fireEvent.focus(input)
        fireEvent.change(input, { target: { value: 'Re' } })
        await debounce()
        expect(screen.getByRole('listbox')).toBeInTheDocument()

        fireEvent.change(input, { target: { value: 'Re ' } })
        await debounce()

        expect(getDescriptionSuggestions).toHaveBeenCalledTimes(2)
        expect(getDescriptionSuggestions).toHaveBeenLastCalledWith('Re', expect.any(Object))
        expect(screen.getByRole('option', { name: /Rewe/ })).toBeInTheDocument()
    })

    it('supports arrow keys and explicit Enter selection while keeping focus on the input', async () => {
        const onSelect = vi.fn()
        render(<Input onSelect={onSelect} />)
        const input = screen.getByRole('combobox')
        fireEvent.focus(input)
        fireEvent.change(input, { target: { value: 'Re' } })
        await debounce()

        fireEvent.keyDown(input, { key: 'Enter' })
        expect(onSelect).not.toHaveBeenCalled()
        fireEvent.keyDown(input, { key: 'ArrowDown' })
        fireEvent.keyDown(input, { key: 'ArrowDown' })
        expect(screen.getByRole('option', { selected: true })).toHaveTextContent('Restaurant Kreta')
        fireEvent.keyDown(input, { key: 'ArrowUp' })
        const selectedOption = screen.getByRole('option', { selected: true })
        expect(input).toHaveAttribute('aria-activedescendant', selectedOption.id)
        fireEvent.keyDown(input, { key: 'Enter' })

        expect(onSelect).toHaveBeenCalledExactlyOnceWith(rewe)
        expect(input).toHaveAttribute('aria-expanded', 'false')
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })

    it('opens downwards and shows all suggestions when they fit below the field', async () => {
        mockGeometry()
        getDescriptionSuggestions.mockResolvedValue(manySuggestions)
        render(<Input />)
        await openSuggestions()

        const list = screen.getByRole('listbox')
        expect(list).toHaveAttribute('data-placement', 'bottom')
        expect(list).toHaveStyle({ maxHeight: '650px' })
        expect(screen.getAllByRole('option')).toHaveLength(8)
    })

    it('prefers opening down when a short list fits there even though more room is available above', async () => {
        mockGeometry({ top: 500, naturalHeight: 120 })
        render(<Input />)
        await openSuggestions()

        const list = screen.getByRole('listbox')
        expect(list).toHaveAttribute('data-placement', 'bottom')
        expect(list).toHaveStyle({ maxHeight: '250px' })
    })

    it('opens upwards near the viewport bottom and exposes several complete suggestions', async () => {
        mockGeometry({ top: 710 })
        getDescriptionSuggestions.mockResolvedValue(manySuggestions)
        render(<Input />)
        await openSuggestions()

        const list = screen.getByRole('listbox')
        expect(list).toHaveAttribute('data-placement', 'top')
        expect(list).toHaveStyle({ maxHeight: '698px' })
    })

    it('uses the roomier side and limits the height when neither side fits the whole list', async () => {
        const geometry = mockGeometry({ top: 180, viewportHeight: 400 })
        getDescriptionSuggestions.mockResolvedValue(manySuggestions)
        render(<Input />)
        await openSuggestions()

        const list = screen.getByRole('listbox')
        expect(list).toHaveAttribute('data-placement', 'bottom')
        expect(list).toHaveStyle({ maxHeight: '170px' })

        geometry.top = 220
        fireEvent.scroll(window)
        expect(list).toHaveAttribute('data-placement', 'top')
        expect(list).toHaveStyle({ maxHeight: '208px' })
        expect(getDescriptionSuggestions).toHaveBeenCalledTimes(1)
    })

    it('repositions on page scroll and viewport resize without scrolling the document or searching again', async () => {
        const geometry = mockGeometry({ top: 710 })
        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
        const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
        getDescriptionSuggestions.mockResolvedValue(manySuggestions)
        render(<Input />)
        await openSuggestions()
        const list = screen.getByRole('listbox')
        expect(list).toHaveAttribute('data-placement', 'top')

        geometry.top = 70
        fireEvent.scroll(window)
        expect(list).toHaveAttribute('data-placement', 'bottom')
        expect(list).toHaveStyle({ maxHeight: '680px' })

        window.innerHeight = 300
        fireEvent.resize(window)
        expect(list).toHaveStyle({ maxHeight: '180px' })
        expect(scrollTo).not.toHaveBeenCalled()
        expect(scrollBy).not.toHaveBeenCalled()
        expect(getDescriptionSuggestions).toHaveBeenCalledTimes(1)
    })

    it('scrolls only the list while arrow keys reveal and select otherwise hidden options', async () => {
        mockGeometry({ top: 180, viewportHeight: 400 })
        const onSelect = vi.fn()
        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
        const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
        const scrollIntoView = vi.fn()
        getDescriptionSuggestions.mockResolvedValue(manySuggestions)
        render(<Input onSelect={onSelect} />)
        const input = await openSuggestions()
        const list = screen.getByRole('listbox')
        screen.getAllByRole('option').forEach(option => { option.scrollIntoView = scrollIntoView })
        list.getBoundingClientRect = vi.fn().mockReturnValue({ top: 100 })
        vi.spyOn(list, 'clientHeight', 'get').mockReturnValue(150)
        const firstOption = screen.getByRole('option', { name: /Rewe 1/ })
        firstOption.getBoundingClientRect = vi.fn()
            .mockReturnValueOnce({ top: 110, bottom: 150 })
            .mockReturnValue({ top: -90, bottom: -50 })
        const lastOption = screen.getByRole('option', { name: /Rewe 8/ })
        lastOption.getBoundingClientRect = vi.fn().mockReturnValue({ top: 400, bottom: 450 })

        fireEvent.keyDown(input, { key: 'ArrowDown' })
        expect(list.scrollTop).toBe(0)
        fireEvent.keyDown(input, { key: 'ArrowUp' })
        expect(lastOption).toHaveAttribute('aria-selected', 'true')
        expect(list.scrollTop).toBe(200)

        fireEvent.keyDown(input, { key: 'ArrowDown' })
        expect(firstOption).toHaveAttribute('aria-selected', 'true')
        expect(list.scrollTop).toBe(10)
        fireEvent.keyDown(input, { key: 'Enter' })

        expect(onSelect).toHaveBeenCalledExactlyOnceWith(manySuggestions[0])
        expect(scrollIntoView).not.toHaveBeenCalled()
        expect(scrollTo).not.toHaveBeenCalled()
        expect(scrollBy).not.toHaveBeenCalled()
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })

    it('supports mouse selection and closes the dropdown', async () => {
        const onSelect = vi.fn()
        render(<Input onSelect={onSelect} />)
        const input = screen.getByRole('combobox')
        fireEvent.focus(input)
        fireEvent.change(input, { target: { value: 'Re' } })
        await debounce()
        fireEvent.mouseDown(screen.getByRole('option', { name: /Rewe/ }))
        fireEvent.click(screen.getByRole('option', { name: /Rewe/ }))

        expect(onSelect).toHaveBeenCalledExactlyOnceWith(rewe)
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
        await debounce()
        expect(getDescriptionSuggestions).toHaveBeenCalledTimes(1)
    })

    it('discards older responses when a newer query has already completed', async () => {
        let resolveOld
        getDescriptionSuggestions.mockImplementation(query => query === 'Re'
            ? new Promise(resolve => { resolveOld = resolve })
            : Promise.resolve([{ ...rewe, description: 'Shell' }]))
        render(<Input />)
        const input = screen.getByRole('combobox')
        fireEvent.focus(input)
        fireEvent.change(input, { target: { value: 'Re' } })
        await debounce()
        const oldSignal = getDescriptionSuggestions.mock.calls[0][1].signal
        fireEvent.change(input, { target: { value: 'Sh' } })
        await debounce()
        await act(async () => { resolveOld([rewe]) })

        expect(oldSignal.aborted).toBe(true)
        expect(screen.getByRole('option', { name: /Shell/ })).toBeInTheDocument()
        expect(screen.queryByRole('option', { name: /Rewe/ })).not.toBeInTheDocument()
    })

    it.each(['Escape', 'blur'])('ignores a late response after %s closes the search', async action => {
        let resolveRequest
        getDescriptionSuggestions.mockImplementation(() => new Promise(resolve => { resolveRequest = resolve }))
        render(<Input />)
        const input = screen.getByRole('combobox')
        fireEvent.focus(input)
        fireEvent.change(input, { target: { value: 'Re' } })
        await debounce()
        if (action === 'Escape') fireEvent.keyDown(input, { key: 'Escape' })
        else fireEvent.blur(input)
        await act(async () => { resolveRequest([rewe]) })

        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
        expect(input).toHaveValue('Re')
    })

    it('keeps free text usable if the optional suggestion request fails', async () => {
        getDescriptionSuggestions.mockRejectedValue(new Error('Offline'))
        render(<Input />)
        const input = screen.getByRole('combobox')
        fireEvent.focus(input)
        fireEvent.change(input, { target: { value: 'Neuer Laden' } })
        await debounce()

        expect(input).toHaveValue('Neuer Laden')
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
})
