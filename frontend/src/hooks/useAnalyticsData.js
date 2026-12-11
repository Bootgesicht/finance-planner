import { useEffect, useState } from 'react'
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

const EMPTY_DATA = {
    overview: { income: 0, expenses: 0, savings: 0, balanceBeforeSavings: 0, freeBalanceAfterSavings: 0 },
    monthlyBalance: [],
    categorySummary: [],
    subcategorySummary: [],
    personSummary: [],
    savingsItems: [],
    incomeSubcategoryItems: [],
    incomePersonItems: []
}

const asArray = value => Array.isArray(value) ? value : []

async function loadPeriod({ from, to }) {
    const [overview, monthly, categories, subcategories, persons, savings, incomeSubcategories, incomePersons] =
        await Promise.all([
            getAnalyticsOverview(from, to),
            getMonthlyBalance(from, to),
            getCategorySummary(from, to, 'EXPENSE'),
            getSubcategorySummary(from, to, 'EXPENSE'),
            getPersonSummary(from, to),
            getSavingsSummary(from, to),
            getIncomeSummary(from, to, 'subcategory'),
            getIncomeSummary(from, to, 'person')
        ])

    return {
        overview: { ...EMPTY_DATA.overview, ...overview },
        monthlyBalance: asArray(monthly),
        categorySummary: asArray(categories),
        subcategorySummary: asArray(subcategories),
        personSummary: asArray(persons),
        savingsItems: asArray(savings?.items),
        incomeSubcategoryItems: asArray(incomeSubcategories?.items),
        incomePersonItems: asArray(incomePersons?.items)
    }
}

function useAnalyticsData(initialRange) {
    const [requestedRange, setRequestedRange] = useState(initialRange)
    const [period, setPeriod] = useState({
        request: null, appliedRange: initialRange, data: EMPTY_DATA, errorMessage: ''
    })
    const [history, setHistory] = useState({ data: null, loading: true, errorMessage: '' })

    useEffect(() => {
        let active = true
        loadPeriod(requestedRange)
            .then(data => {
                if (active) setPeriod({
                    request: requestedRange, appliedRange: requestedRange, data, errorMessage: ''
                })
            })
            .catch(() => {
                if (active) setPeriod(current => ({
                    ...current, request: requestedRange,
                    errorMessage: 'Die Auswertung konnte nicht geladen werden.'
                }))
            })
        // A replaced range or unmounted page must never receive this result.
        return () => { active = false }
    }, [requestedRange])

    useEffect(() => {
        let active = true
        getLongTermAnalytics()
            .then(data => {
                if (active) setHistory({ data, loading: false, errorMessage: '' })
            })
            .catch(() => {
                if (active) setHistory({
                    data: null, loading: false,
                    errorMessage: 'Die langfristige Entwicklung konnte nicht geladen werden.'
                })
            })
        return () => { active = false }
    }, [])

    const loading = period.request !== requestedRange
    return {
        ...period.data,
        appliedRange: period.appliedRange,
        loading,
        errorMessage: loading ? '' : period.errorMessage,
        loaded: period.request !== null && !loading && !period.errorMessage,
        history,
        loadRange: (from, to) => setRequestedRange({ from, to })
    }
}

export default useAnalyticsData
