import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { getDescriptionSuggestions } from '../api/entryApi'
import './DescriptionAutocomplete.css'

const EMPTY_SUGGESTIONS = []

function scrollActiveOption(list) {
    const option = list?.querySelector('[aria-selected="true"]')
    if (!option) return

    const listTop = list.getBoundingClientRect().top + list.clientTop
    const listBottom = listTop + list.clientHeight
    const optionRect = option.getBoundingClientRect()
    if (optionRect.top < listTop) list.scrollTop -= listTop - optionRect.top
    else if (optionRect.bottom > listBottom) list.scrollTop += optionRect.bottom - listBottom
}

function DescriptionAutocomplete({ id, value, onChange, onSelect }) {
    const generatedId = useId()
    const inputId = id || generatedId
    const listId = `${inputId}-suggestions`
    const [focused, setFocused] = useState(false)
    const [enabled, setEnabled] = useState(true)
    const [result, setResult] = useState({ query: '', suggestions: [] })
    const [activeIndex, setActiveIndex] = useState(-1)
    const requestVersion = useRef(0)
    const inputRef = useRef(null)
    const listRef = useRef(null)
    const query = value.trim()
    const suggestions = result.query === query ? result.suggestions : EMPTY_SUGGESTIONS
    const open = focused && enabled && [...query].length >= 2 && suggestions.length > 0

    useEffect(() => {
        const requestQuery = value.trim()
        if (!focused || !enabled || [...requestQuery].length < 2) return

        const version = ++requestVersion.current
        const controller = new AbortController()
        const timer = setTimeout(() => {
            getDescriptionSuggestions(requestQuery, { signal: controller.signal })
                .then(data => {
                    if (!controller.signal.aborted && version === requestVersion.current) {
                        setResult({ query: requestQuery, suggestions: data })
                        setActiveIndex(-1)
                    }
                })
                .catch(() => {
                    // Suggestions are optional; free text and saving remain available.
                    if (!controller.signal.aborted && version === requestVersion.current) {
                        setResult({ query: requestQuery, suggestions: [] })
                    }
                })
        }, 200)

        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [value, focused, enabled])

    useLayoutEffect(() => {
        if (!open) return

        const input = inputRef.current
        const list = listRef.current
        const viewport = window.visualViewport

        function positionList() {
            const inputRect = input.getBoundingClientRect()
            const viewportTop = viewport?.offsetTop ?? 0
            const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight)
            // Leave a small gap at the field and the visible viewport edge.
            const clearance = 4 + 8
            const below = Math.max(0, viewportBottom - inputRect.bottom - clearance)
            const above = Math.max(0, inputRect.top - viewportTop - clearance)
            const contentHeight = list.scrollHeight + list.offsetHeight - list.clientHeight
            const upwards = contentHeight > below && above > below

            list.dataset.placement = upwards ? 'top' : 'bottom'
            list.style.maxHeight = `${upwards ? above : below}px`
        }

        positionList()
        window.addEventListener('resize', positionList)
        window.addEventListener('scroll', positionList, true)
        viewport?.addEventListener('resize', positionList)
        viewport?.addEventListener('scroll', positionList)

        return () => {
            window.removeEventListener('resize', positionList)
            window.removeEventListener('scroll', positionList, true)
            viewport?.removeEventListener('resize', positionList)
            viewport?.removeEventListener('scroll', positionList)
        }
    }, [open, suggestions])

    useEffect(() => {
        if (open && activeIndex >= 0) scrollActiveOption(listRef.current)
    }, [open, activeIndex])

    function close() {
        requestVersion.current++
        setEnabled(false)
        setResult({ query: '', suggestions: [] })
        setActiveIndex(-1)
    }

    function select(suggestion) {
        close()
        onSelect(suggestion)
    }

    function handleKeyDown(event) {
        if (event.key === 'Escape') {
            close()
            return
        }
        if (!open || event.nativeEvent.isComposing) return

        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            setActiveIndex(current => event.key === 'ArrowDown'
                ? (current + 1) % suggestions.length
                : (current <= 0 ? suggestions.length : current) - 1)
        } else if (event.key === 'Enter' && activeIndex >= 0) {
            event.preventDefault()
            select(suggestions[activeIndex])
        }
    }

    return (
        <div className="description-autocomplete position-relative">
            <input
                ref={inputRef}
                id={inputId}
                type="text"
                className="form-control"
                role="combobox"
                aria-label="Beschreibung"
                aria-autocomplete="list"
                aria-expanded={open}
                aria-controls={open ? listId : undefined}
                aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
                autoComplete="off"
                value={value}
                onChange={event => {
                    requestVersion.current++
                    setEnabled(true)
                    setResult({ query: '', suggestions: [] })
                    setActiveIndex(-1)
                    onChange(event.target.value)
                }}
                onFocus={() => {
                    setFocused(true)
                    setEnabled(true)
                }}
                onBlur={() => {
                    setFocused(false)
                    close()
                }}
                onKeyDown={handleKeyDown}
            />
            {open && (
                <ul ref={listRef} id={listId} role="listbox" aria-label="Beschreibungsvorschläge"
                    className="dropdown-menu show w-100 shadow-sm">
                    {suggestions.map((suggestion, index) => (
                        <li key={suggestion.description} role="none">
                            <button
                                id={`${listId}-${index}`}
                                type="button"
                                role="option"
                                aria-selected={index === activeIndex}
                                tabIndex={-1}
                                className={`dropdown-item text-wrap ${index === activeIndex ? 'active' : ''}`}
                                onMouseDown={event => event.preventDefault()}
                                onClick={() => select(suggestion)}
                            >
                                <span className="d-block">{suggestion.description}</span>
                                <small className="d-block opacity-75">
                                    {suggestion.categoryId != null && suggestion.subcategoryId != null
                                        ? `${suggestion.categoryName} › ${suggestion.subcategoryName}`
                                        : 'Keine aktive Zuordnung verfügbar'}
                                </small>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

export default DescriptionAutocomplete
