import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
    getAnalyticsOverview,
    getCategorySummary,
    getIncomeSummary,
    getLongTermAnalytics,
    getMonthlyBalance,
    getPersonSummary,
    getSavingsSummary,
    getSubcategorySummary
} from '../api/analyticsApi'
import AnalyticsPage from './AnalyticsPage'

vi.mock('../api/analyticsApi', () => ({
    getAnalyticsOverview: vi.fn(),
    getCategorySummary: vi.fn(),
    getIncomeSummary: vi.fn(),
    getLongTermAnalytics: vi.fn(),
    getMonthlyBalance: vi.fn(),
    getPersonSummary: vi.fn(),
    getSavingsSummary: vi.fn(),
    getSubcategorySummary: vi.fn()
}))

vi.mock('chart.js/auto', () => ({
    default: class ChartMock {
        destroy() {}
    }
}))

const overview = {
    income: 7000,
    expenses: 3500,
    savings: 2300,
    balanceBeforeSavings: 3500,
    freeBalanceAfterSavings: 1200
}

const categories = [
    {
        categoryId: 1,
        categoryName: 'Wohnen',
        categoryKind: 'EXPENSE',
        totalAmount: 2500,
        averagePerMonth: 208.33,
        monthCount: 12
    },
    {
        categoryId: 2,
        categoryName: 'Freizeit',
        categoryKind: 'EXPENSE',
        totalAmount: 1000,
        averagePerMonth: 83.33,
        monthCount: 12
    }
]

const subcategories = [
    {
        subcategoryId: 1, subcategoryName: 'Strom', categoryId: 1, categoryName: 'Wohnen',
        totalAmount: 1800, averagePerMonth: 150
    },
    {
        subcategoryId: 2, subcategoryName: 'Strom', categoryId: 2, categoryName: 'Freizeit',
        totalAmount: 200, averagePerMonth: 16.67
    }
]

const persons = [
    { personId: 1, personName: 'Jonas', totalAmount: 2100, averagePerMonth: 175 },
    { personId: 2, personName: 'Familie', totalAmount: 1400, averagePerMonth: 116.67 }
]

const savings = {
    items: [
        {
            id: 'subcategory-10', name: 'ETF-Sparen', totalAmount: 1600,
            averagePerMonth: 133.33, source: 'BOOKED'
        },
        {
            id: 'subcategory-11', name: 'Einzelaktien-Sparen', totalAmount: 700,
            averagePerMonth: 58.33, source: 'BOOKED'
        },
        {
            id: 'free-surplus', name: 'Freier Überschuss', totalAmount: 1200,
            averagePerMonth: 100, source: 'FREE_SURPLUS'
        }
    ],
    bookedSavings: 2300,
    freeSurplus: 1200,
    totalAmount: 3500
}

const incomeBySubcategory = {
    groupBy: 'subcategory',
    items: [
        { id: 'subcategory-3', name: 'Gehalt', totalAmount: 6600, averagePerMonth: 550 },
        { id: 'subcategory-4', name: 'Geldgeschenke', totalAmount: 400, averagePerMonth: 33.33 }
    ],
    totalAmount: 7000,
    monthCount: 12
}

const incomeByPerson = {
    groupBy: 'person',
    items: [
        { id: 'person-1', name: 'Jonas', totalAmount: 6600, averagePerMonth: 550 },
        { id: 'person-0', name: 'Ohne Person', totalAmount: 400, averagePerMonth: 33.33 }
    ],
    totalAmount: 7000,
    monthCount: 12
}

const longTermAnalytics = {
    income: {
        firstMonth: '2012-03',
        lastMonth: '2026-03',
        total: [
            { month: '2012-03', amount: 438 },
            { month: '2026-01', amount: 7000 },
            { month: '2026-03', amount: 7600 }
        ],
        persons: [
            {
                id: 'person-1', name: 'Jonas',
                points: [{ month: '2012-03', amount: 438 }, { month: '2026-03', amount: 4000 }]
            },
            {
                id: 'person-2', name: 'Annina',
                points: [{ month: '2026-01', amount: 3200 }]
            }
        ]
    },
    expenses: {
        firstMonth: '2026-01',
        lastMonth: '2026-02',
        total: [
            { month: '2026-01', amount: 3500 },
            { month: '2026-02', amount: 3700 }
        ],
        persons: []
    }
}

describe('AnalyticsPage', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        getAnalyticsOverview.mockResolvedValue(overview)
        getMonthlyBalance.mockResolvedValue([{
            month: '2026-01', income: 7000, expenses: 3500, savings: 2300,
            balanceBeforeSavings: 3500, freeBalanceAfterSavings: 1200
        }])
        getCategorySummary.mockResolvedValue(categories)
        getSubcategorySummary.mockResolvedValue(subcategories)
        getPersonSummary.mockResolvedValue(persons)
        getSavingsSummary.mockResolvedValue(savings)
        getIncomeSummary.mockImplementation((_from, _to, groupBy) => Promise.resolve(
            groupBy === 'person' ? incomeByPerson : incomeBySubcategory
        ))
        getLongTermAnalytics.mockResolvedValue(longTermAnalytics)
        Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true })
    })

    it('loads every analysis with the current calendar year by default', async () => {
        const year = new Date().getFullYear()
        render(<AnalyticsPage />)

        expect(screen.getByLabelText('Von-Datum')).toHaveValue(`${year}-01-01`)
        expect(screen.getByLabelText('Bis-Datum')).toHaveValue(`${year}-12-31`)

        await waitFor(() => {
            expect(getAnalyticsOverview).toHaveBeenCalledWith(`${year}-01-01`, `${year}-12-31`)
            expect(getMonthlyBalance).toHaveBeenCalledWith(`${year}-01-01`, `${year}-12-31`)
            expect(getCategorySummary).toHaveBeenCalledWith(`${year}-01-01`, `${year}-12-31`, 'EXPENSE')
            expect(getSubcategorySummary).toHaveBeenCalledWith(`${year}-01-01`, `${year}-12-31`, 'EXPENSE')
            expect(getPersonSummary).toHaveBeenCalledWith(`${year}-01-01`, `${year}-12-31`)
            expect(getSavingsSummary).toHaveBeenCalledWith(`${year}-01-01`, `${year}-12-31`)
            expect(getIncomeSummary).toHaveBeenCalledWith(`${year}-01-01`, `${year}-12-31`, 'subcategory')
            expect(getIncomeSummary).toHaveBeenCalledWith(`${year}-01-01`, `${year}-12-31`, 'person')
            expect(getLongTermAnalytics).toHaveBeenCalled()
        })
    })

    it('reloads all existing and new analytics with an edited multi-year range', async () => {
        render(<AnalyticsPage />)
        await screen.findByText(/Auswertung für/)
        vi.clearAllMocks()

        fireEvent.change(screen.getByLabelText('Von-Datum'), { target: { value: '2025-01-15' } })
        fireEvent.change(screen.getByLabelText('Bis-Datum'), { target: { value: '2026-02-20' } })
        fireEvent.click(screen.getByRole('button', { name: 'Auswerten' }))

        await waitFor(() => {
            expect(getSubcategorySummary).toHaveBeenCalledWith('2025-01-15', '2026-02-20', 'EXPENSE')
            expect(getPersonSummary).toHaveBeenCalledWith('2025-01-15', '2026-02-20')
            expect(getSavingsSummary).toHaveBeenCalledWith('2025-01-15', '2026-02-20')
            expect(getIncomeSummary).toHaveBeenCalledWith('2025-01-15', '2026-02-20', 'subcategory')
            expect(getIncomeSummary).toHaveBeenCalledWith('2025-01-15', '2026-02-20', 'person')
        })
        expect(getLongTermAnalytics).not.toHaveBeenCalled()
        expect(screen.getByText(/Übersicht 15\. Januar 2025 – 20\. Februar 2026/)).toBeInTheDocument()
    })

    it('keeps the newer applied period when an earlier request finishes late', async () => {
        let resolveInitial
        getAnalyticsOverview.mockImplementation(from => from === '2020-01-01'
            ? Promise.resolve({ ...overview, income: 42 })
            : new Promise(resolve => { resolveInitial = resolve }))
        render(<AnalyticsPage />)
        fireEvent.change(screen.getByLabelText('Von-Datum'), { target: { value: '2020-01-01' } })
        fireEvent.change(screen.getByLabelText('Bis-Datum'), { target: { value: '2020-12-31' } })
        fireEvent.submit(screen.getByLabelText('Von-Datum').closest('form'))
        await screen.findByText(/Auswertung für Januar 2020/)

        await act(async () => { resolveInitial({ ...overview, income: 999 }) })

        expect(screen.getByText('Übersicht Januar 2020 – Dezember 2020')).toBeInTheDocument()
        expect(screen.getByText('42,00 €')).toBeInTheDocument()
        expect(screen.queryByText('999,00 €')).not.toBeInTheDocument()
    })

    it('retains the last successful period after a failed reload and reports the failure', async () => {
        render(<AnalyticsPage />)
        await screen.findByText(/Auswertung für/)
        const appliedHeading = screen.getByText(/^Übersicht /).textContent
        getAnalyticsOverview.mockRejectedValueOnce(new Error('Offline'))
        fireEvent.change(screen.getByLabelText('Von-Datum'), { target: { value: '2020-01-01' } })
        fireEvent.click(screen.getByRole('button', { name: 'Auswerten' }))

        expect(await screen.findByRole('alert')).toHaveTextContent('Die Auswertung konnte nicht geladen werden.')
        expect(screen.getByText(appliedHeading)).toBeInTheDocument()
        expect(screen.queryByText(/Auswertung für/)).not.toBeInTheDocument()
    })

    it('renders both independent long-term charts and switches income to person lines', async () => {
        render(<AnalyticsPage />)

        const incomeHeading = await screen.findByText('Langfristige Einnahmenentwicklung')
        const incomeSection = incomeHeading.closest('section')
        const expenseSection = screen.getByText('Langfristige Ausgabenentwicklung').closest('section')

        expect(within(incomeSection).getByRole('button', { name: '3J' })).toHaveAttribute('aria-pressed', 'true')
        expect(within(incomeSection).getByRole('img', {
            name: 'Langfristige Einnahmenentwicklung gesamt als Liniendiagramm'
        })).toBeInTheDocument()
        expect(within(expenseSection).getByRole('img', {
            name: 'Langfristige Ausgabenentwicklung gesamt als Liniendiagramm'
        })).toBeInTheDocument()

        fireEvent.click(within(incomeSection).getByRole('button', { name: 'MAX' }))
        fireEvent.click(within(incomeSection).getByRole('button', { name: 'Personen' }))

        expect(within(incomeSection).getByRole('button', { name: 'MAX' })).toHaveAttribute('aria-pressed', 'true')
        expect(within(incomeSection).getByRole('img', {
            name: 'Langfristige Einnahmenentwicklung nach Personen als Liniendiagramm'
        })).toBeInTheDocument()
    })

    it('provides sticky trend navigation and a scroll-aware back-to-top button', async () => {
        render(<AnalyticsPage />)
        await screen.findByText('Langfristige Einnahmenentwicklung')

        const navigationCard = screen.getByText('Analytics-Bereiche').closest('.card')
        expect(navigationCard).toHaveClass('analytics-sticky-navigation')
        expect(screen.getByRole('link', { name: 'Langzeit-Einnahmen' }))
            .toHaveAttribute('href', '#long-term-income')
        expect(screen.getByRole('link', { name: 'Langzeit-Ausgaben' }))
            .toHaveAttribute('href', '#long-term-expenses')
        expect(screen.queryByRole('button', { name: '↑ Zurück nach oben' })).not.toBeInTheDocument()

        window.scrollY = 700
        fireEvent.scroll(window)

        const pageTop = document.getElementById('analytics-page-top')
        pageTop.scrollIntoView = vi.fn()
        fireEvent.click(screen.getByRole('button', { name: '↑ Zurück nach oben' }))
        expect(pageTop.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
    })

    it('renders all doughnuts, unique subcategory names, averages and free surplus', async () => {
        render(<AnalyticsPage />)

        expect(await screen.findByRole('img', { name: 'Ausgaben nach Kategorien als Doughnut-Diagramm' }))
            .toBeInTheDocument()
        expect(screen.getByRole('img', { name: 'Ausgaben nach Subkategorien als Doughnut-Diagramm' }))
            .toBeInTheDocument()
        expect(screen.getByRole('img', { name: 'Ausgaben nach Personen als Doughnut-Diagramm' }))
            .toBeInTheDocument()
        expect(screen.getByRole('img', { name: 'Sparen und Investieren als Doughnut-Diagramm' }))
            .toBeInTheDocument()

        expect(screen.getAllByText('Wohnen – Strom')).toHaveLength(2)
        expect(screen.getAllByText('Freizeit – Strom')).toHaveLength(2)
        expect(screen.getAllByText('Jonas').length).toBeGreaterThanOrEqual(2)
        expect(screen.getAllByText('ETF-Sparen')).toHaveLength(2)
        expect(screen.getAllByText('Einzelaktien-Sparen')).toHaveLength(2)
        expect(screen.getAllByText('Freier Überschuss')).toHaveLength(2)

        const averageArea = screen.getByLabelText('Durchschnittsausgaben nach Kategorien')
        expect(within(averageArea).getByText('Ø 208,33 € / Monat')).toBeInTheDocument()
        expect(within(averageArea).getByText('Ø 83,33 € / Monat')).toBeInTheDocument()

        expect(within(screen.getByLabelText('Durchschnittsausgaben nach Subkategorien'))
            .getByText('Ø 150,00 € / Monat')).toBeInTheDocument()
        expect(within(screen.getByLabelText('Durchschnittsausgaben nach Personen'))
            .getByText('Ø 175,00 € / Monat')).toBeInTheDocument()
        expect(within(screen.getByLabelText('Durchschnitt für Sparen und Investieren'))
            .getByText('Ø 100,00 € / Monat')).toBeInTheDocument()
    })

    it('shows one income doughnut and switches subcategories, persons and their averages together', async () => {
        render(<AnalyticsPage />)

        expect(await screen.findByRole('link', { name: 'Einnahmen' })).toHaveAttribute('href', '#income-summary')
        const incomeSummarySection = document.getElementById('income-summary')
        const subcategoryButton = within(incomeSummarySection).getByRole('button', { name: 'Subkategorien' })
        const personButton = within(incomeSummarySection).getByRole('button', { name: 'Personen' })

        expect(subcategoryButton).toHaveAttribute('aria-pressed', 'true')
        expect(personButton).toHaveAttribute('aria-pressed', 'false')
        expect(screen.getAllByRole('img', { name: /Einnahmen nach .* als Doughnut-Diagramm/ })).toHaveLength(1)
        expect(screen.getByRole('img', { name: 'Einnahmen nach Subkategorien als Doughnut-Diagramm' }))
            .toBeInTheDocument()
        expect(within(screen.getByLabelText(
            'Einnahmen nach Subkategorien als Doughnut-Diagramm – Legendeneinträge'
        )).getAllByRole('listitem')).toHaveLength(2)
        expect(screen.getByLabelText('Einnahmen nach Subkategorien als Doughnut-Diagramm – Gesamt'))
            .toHaveTextContent(/7\.000,00/)
        expect(within(screen.getByLabelText('Durchschnittseinnahmen nach Subkategorien'))
            .getByText('Ø 550,00 € / Monat')).toBeInTheDocument()
        expect(screen.getAllByText('Gehalt')).toHaveLength(2)
        expect(screen.getAllByText('Geldgeschenke')).toHaveLength(2)

        fireEvent.click(personButton)

        expect(personButton).toHaveAttribute('aria-pressed', 'true')
        expect(subcategoryButton).toHaveAttribute('aria-pressed', 'false')
        expect(screen.queryByRole('img', { name: 'Einnahmen nach Subkategorien als Doughnut-Diagramm' }))
            .not.toBeInTheDocument()
        expect(screen.getByRole('img', { name: 'Einnahmen nach Personen als Doughnut-Diagramm' }))
            .toBeInTheDocument()
        expect(screen.getByLabelText('Einnahmen nach Personen als Doughnut-Diagramm – Gesamt'))
            .toHaveTextContent(/7\.000,00/)
        expect(screen.getAllByText('Ohne Person')).toHaveLength(2)
        expect(within(screen.getByLabelText('Durchschnittseinnahmen nach Personen'))
            .getByText('Ø 33,33 € / Monat')).toBeInTheDocument()

        fireEvent.click(subcategoryButton)

        expect(subcategoryButton).toHaveAttribute('aria-pressed', 'true')
        expect(screen.getByRole('img', { name: 'Einnahmen nach Subkategorien als Doughnut-Diagramm' }))
            .toBeInTheDocument()
        expect(screen.queryByText('Ohne Person')).not.toBeInTheDocument()
    })

    it('uses the shared scroll limit for more than nine subcategory averages', async () => {
        getSubcategorySummary.mockResolvedValue(Array.from({ length: 10 }, (_, index) => ({
            subcategoryId: index + 1,
            subcategoryName: `Unterkategorie ${index + 1}`,
            categoryId: 1,
            categoryName: 'Hauptkategorie',
            totalAmount: 1200,
            averagePerMonth: 100
        })))

        render(<AnalyticsPage />)

        const averageArea = await screen.findByLabelText('Durchschnittsausgaben nach Subkategorien')
        expect(averageArea).toHaveClass('analytics-average-items--scrollable')
        expect(averageArea).toHaveAttribute('data-scrollable', 'true')
        expect(within(averageArea).getAllByText('Ø 100,00 € / Monat')).toHaveLength(10)
    })

    it('scrolls only the income average card area when more than nine groups exist', async () => {
        const manyIncomeItems = Array.from({ length: 10 }, (_, index) => ({
            id: `subcategory-${index}`,
            name: `Einnahme ${index + 1}`,
            totalAmount: 1200,
            averagePerMonth: 100
        }))
        getIncomeSummary.mockImplementation((_from, _to, groupBy) => Promise.resolve(
            groupBy === 'person' ? incomeByPerson : { ...incomeBySubcategory, items: manyIncomeItems }
        ))

        render(<AnalyticsPage />)

        const averageArea = await screen.findByLabelText('Durchschnittseinnahmen nach Subkategorien')
        expect(averageArea).toHaveClass('analytics-average-items--scrollable')
        expect(averageArea).toHaveAttribute('data-scrollable', 'true')
        expect(within(averageArea).getAllByText('Ø 100,00 € / Monat')).toHaveLength(10)
    })

    it('does not invent a free-surplus segment when the backend returns no positive surplus', async () => {
        getSavingsSummary.mockResolvedValue({
            items: [{ id: 'subcategory-10', name: 'ETF-Sparen', totalAmount: 2300, source: 'BOOKED' }],
            bookedSavings: 2300,
            freeSurplus: 0,
            totalAmount: 2300
        })

        render(<AnalyticsPage />)
        await screen.findByRole('img', { name: 'Sparen und Investieren als Doughnut-Diagramm' })

        expect(screen.queryByText('Freier Überschuss')).not.toBeInTheDocument()
        expect(screen.getAllByText('ETF-Sparen')).toHaveLength(2)
    })

    it('shows understandable empty states without rendering broken charts', async () => {
        getAnalyticsOverview.mockResolvedValue({})
        getMonthlyBalance.mockResolvedValue([])
        getCategorySummary.mockResolvedValue([])
        getSubcategorySummary.mockResolvedValue([])
        getPersonSummary.mockResolvedValue([])
        getSavingsSummary.mockResolvedValue(EMPTY_SAVINGS_FIXTURE)
        getIncomeSummary.mockResolvedValue({ items: [], totalAmount: 0, monthCount: 12 })
        getLongTermAnalytics.mockResolvedValue({
            income: { total: [], persons: [] },
            expenses: { total: [], persons: [] }
        })

        render(<AnalyticsPage />)
        await screen.findByText(/Auswertung für/)

        expect(screen.getByText('Für den ausgewählten Zeitraum sind keine Ausgaben vorhanden.')).toBeInTheDocument()
        expect(screen.getByText('Für den ausgewählten Zeitraum sind keine Ausgaben nach Subkategorien vorhanden.'))
            .toBeInTheDocument()
        expect(screen.getByText('Für den ausgewählten Zeitraum sind keine personenbezogenen Ausgaben vorhanden.'))
            .toBeInTheDocument()
        expect(screen.getByText('Für den ausgewählten Zeitraum sind keine Sparbeträge vorhanden.'))
            .toBeInTheDocument()
        expect(screen.getByText('Für den ausgewählten Zeitraum sind keine Einnahmen vorhanden.'))
            .toBeInTheDocument()
        fireEvent.click(within(document.getElementById('income-summary')).getByRole('button', { name: 'Personen' }))
        expect(screen.getByText('Für den ausgewählten Zeitraum sind keine personenbezogenen Einnahmen vorhanden.'))
            .toBeInTheDocument()
        expect(await screen.findAllByText('Für diese Ansicht sind noch keine langfristigen Monatsdaten vorhanden.'))
            .toHaveLength(2)
        expect(screen.queryByRole('img')).not.toBeInTheDocument()
    })
})

const EMPTY_SAVINGS_FIXTURE = {
    items: [], bookedSavings: 0, freeSurplus: 0, totalAmount: 0
}
