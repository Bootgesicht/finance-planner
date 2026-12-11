import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AnalyticsTrendSection from './AnalyticsTrendSection'

const charts = vi.hoisted(() => ({ configs: [], destroy: vi.fn() }))

vi.mock('chart.js/auto', () => ({
    default: class ChartMock {
        constructor(_canvas, config) { charts.configs.push(config) }
        destroy() { charts.destroy() }
    }
}))

describe('AnalyticsTrendSection chart lifecycle', () => {
    beforeEach(() => {
        charts.configs.length = 0
        charts.destroy.mockClear()
    })

    it('keeps the existing chart on unrelated renders and replaces it when its range changes', () => {
        const trend = {
            lastMonth: '2026-03',
            total: [{ month: '2012-03', amount: 10 }, { month: '2026-03', amount: 100 }],
            persons: []
        }
        const { rerender, unmount } = render(<AnalyticsTrendSection id="trend" title="Einnahmen" trend={trend} />)

        rerender(<AnalyticsTrendSection id="trend" title="Einnahmenentwicklung" trend={trend} />)
        expect(charts.configs).toHaveLength(1)
        expect(charts.destroy).not.toHaveBeenCalled()

        fireEvent.click(screen.getByRole('button', { name: 'MAX' }))
        expect(charts.configs).toHaveLength(2)
        expect(charts.configs[1].data.labels[0]).toBe('2012-03')
        expect(charts.destroy).toHaveBeenCalledTimes(1)

        unmount()
        expect(charts.destroy).toHaveBeenCalledTimes(2)
    })
})
