import { useEffect, useMemo, useRef, useState } from 'react'
import AnalyticsBalanceSection from '../components/AnalyticsBalanceSection'
import AnalyticsSummarySection from '../components/AnalyticsSummarySection'
import AnalyticsTrendSection from '../components/AnalyticsTrendSection'
import useAnalyticsData from '../hooks/useAnalyticsData'
import './AnalyticsPage.css'

function getCurrentYearRange() {
    const year = new Date().getFullYear()
    return { from: `${year}-01-01`, to: `${year}-12-31` }
}

function parseLocalDate(dateString) {
    const [year, month, day] = dateString.split('-').map(Number)
    return new Date(year, month - 1, day)
}

function formatPeriodLabel(from, to) {
    const fromDate = parseLocalDate(from)
    const toDate = parseLocalDate(to)
    const lastDayOfToMonth = new Date(toDate.getFullYear(), toDate.getMonth() + 1, 0).getDate()

    if (fromDate.getDate() === 1 && toDate.getDate() === lastDayOfToMonth) {
        const options = { month: 'long', year: 'numeric' }
        return `${fromDate.toLocaleDateString('de-DE', options)} – ${toDate.toLocaleDateString('de-DE', options)}`
    }

    const options = { day: 'numeric', month: 'long', year: 'numeric' }
    return `${fromDate.toLocaleDateString('de-DE', options)} – ${toDate.toLocaleDateString('de-DE', options)}`
}

function AnalyticsPage() {
    const analyticsPageRef = useRef(null)
    const [initialRange] = useState(getCurrentYearRange)
    const [fromDate, setFromDate] = useState(initialRange.from)
    const [toDate, setToDate] = useState(initialRange.to)
    const {
        overview, monthlyBalance, categorySummary, subcategorySummary, personSummary,
        savingsItems: savingsSummaryItems, incomeSubcategoryItems, incomePersonItems,
        appliedRange, loading, loaded, errorMessage: loadError, history, loadRange
    } = useAnalyticsData(initialRange)
    const [incomeMode, setIncomeMode] = useState('subcategory')
    const [validationError, setValidationError] = useState('')
    const [showBackToTop, setShowBackToTop] = useState(() => window.scrollY > 600)

    useEffect(() => {
        function handleScroll() {
            setShowBackToTop(window.scrollY > 600)
        }

        window.addEventListener('scroll', handleScroll, { passive: true })
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    const categoryItems = useMemo(() => categorySummary.map(category => ({
        id: `category-${category.categoryId}`,
        label: category.categoryName,
        amount: category.totalAmount,
        averagePerMonth: category.averagePerMonth
    })), [categorySummary])

    const subcategoryItems = useMemo(() => subcategorySummary.map(subcategory => ({
        id: `subcategory-${subcategory.subcategoryId}`,
        label: `${subcategory.categoryName} – ${subcategory.subcategoryName}`,
        amount: subcategory.totalAmount,
        averagePerMonth: subcategory.averagePerMonth
    })), [subcategorySummary])

    const personItems = useMemo(() => personSummary.map(person => ({
        id: `person-${person.personId}`,
        label: person.personName,
        amount: person.totalAmount,
        averagePerMonth: person.averagePerMonth
    })), [personSummary])

    const savingsItems = useMemo(() => savingsSummaryItems
        .map(item => ({
            id: item.id,
            label: item.name,
            amount: item.totalAmount,
            averagePerMonth: item.averagePerMonth
        })), [savingsSummaryItems])

    const incomeItems = useMemo(() => {
        const source = incomeMode === 'subcategory' ? incomeSubcategoryItems : incomePersonItems
        return source.map(item => ({
            id: item.id,
            label: item.name,
            amount: item.totalAmount,
            averagePerMonth: item.averagePerMonth
        }))
    }, [incomeMode, incomePersonItems, incomeSubcategoryItems])

    function handleSubmit(event) {
        event.preventDefault()
        if (!fromDate || !toDate || fromDate > toDate) {
            setValidationError('Das Von-Datum darf nicht nach dem Bis-Datum liegen.')
            return
        }
        setValidationError('')
        loadRange(fromDate, toDate)
    }

    function selectCurrentYear() {
        const range = getCurrentYearRange()
        setFromDate(range.from)
        setToDate(range.to)
    }

    function scrollToTop() {
        analyticsPageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }

    const periodLabel = formatPeriodLabel(appliedRange.from, appliedRange.to)
    const errorMessage = validationError || loadError
    const successMessage = loaded && !validationError ? `Auswertung für ${periodLabel} geladen.` : ''

    return (
        <div id="analytics-page-top" className="container mt-4 pb-5" ref={analyticsPageRef}>
            <div className="mb-4">
                <h1>Analytics</h1>
                <p className="text-muted mb-0">
                    Auswertung von Einkommen, Ausgaben, Sparen und Salden für einen frei wählbaren Zeitraum.
                </p>
            </div>

            {errorMessage && <div className="alert alert-danger mt-3" role="alert">{errorMessage}</div>}
            {successMessage && <div className="alert alert-success mt-3" role="status">{successMessage}</div>}

            <div className="card mb-4 analytics-sticky-navigation">
                <div className="card-body">
                    <h5 className="card-title mb-3">Analytics-Bereiche</h5>
                    <nav className="nav nav-pills flex-wrap gap-2 analytics-navigation">
                        <a className="nav-link active" href="#monthly-balance">Monats-Saldo</a>
                        <a className="nav-link" href="#category-summary">Kategorien</a>
                        <a className="nav-link" href="#subcategory-summary">Subkategorien</a>
                        <a className="nav-link" href="#person-summary">Personen</a>
                        <a className="nav-link" href="#savings-summary">Sparen</a>
                        <a className="nav-link" href="#income-summary">Einnahmen</a>
                        <a className="nav-link" href="#long-term-income">Langzeit-Einnahmen</a>
                        <a className="nav-link" href="#long-term-expenses">Langzeit-Ausgaben</a>
                        <a className="nav-link" href="#year-comparison">Jahresvergleich</a>
                    </nav>
                </div>
            </div>

            <div className="card mt-4">
                <div className="card-body">
                    <h5 className="card-title mb-3">Zeitraum</h5>
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3 align-items-end">
                            <div className="col-12 col-md-3">
                                <label className="form-label" htmlFor="analytics-from">Von-Datum</label>
                                <input id="analytics-from" type="date" className="form-control" value={fromDate}
                                    onChange={event => setFromDate(event.target.value)} required />
                            </div>
                            <div className="col-12 col-md-3">
                                <label className="form-label" htmlFor="analytics-to">Bis-Datum</label>
                                <input id="analytics-to" type="date" className="form-control" value={toDate}
                                    onChange={event => setToDate(event.target.value)} required />
                            </div>
                            <div className="col-12 col-md-3">
                                <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                                    {loading ? 'Wird ausgewertet …' : 'Auswerten'}
                                </button>
                            </div>
                            <div className="col-12 col-md-3">
                                <button type="button" className="btn btn-outline-secondary w-100" onClick={selectCurrentYear}>
                                    Aktuelles Jahr
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>

            <AnalyticsBalanceSection overview={overview} monthlyBalance={monthlyBalance} periodLabel={periodLabel} />

            <AnalyticsSummarySection
                id="category-summary" title="Ausgaben nach Kategorien" periodLabel={periodLabel} items={categoryItems}
                emptyMessage="Für den ausgewählten Zeitraum sind keine Ausgaben vorhanden."
                chartLabel="Ausgaben nach Kategorien als Doughnut-Diagramm"
                averageHeading="Monatlicher Durchschnitt nach Kategorie"
                averageLabel="Durchschnittsausgaben nach Kategorien"
            />
            <AnalyticsSummarySection
                id="subcategory-summary" title="Ausgaben nach Subkategorien" periodLabel={periodLabel} items={subcategoryItems}
                emptyMessage="Für den ausgewählten Zeitraum sind keine Ausgaben nach Subkategorien vorhanden."
                chartLabel="Ausgaben nach Subkategorien als Doughnut-Diagramm"
                averageHeading="Monatlicher Durchschnitt nach Subkategorie"
                averageLabel="Durchschnittsausgaben nach Subkategorien"
            />
            <AnalyticsSummarySection
                id="person-summary" title="Ausgaben nach Personen" periodLabel={periodLabel} items={personItems}
                emptyMessage="Für den ausgewählten Zeitraum sind keine personenbezogenen Ausgaben vorhanden."
                chartLabel="Ausgaben nach Personen als Doughnut-Diagramm"
                averageHeading="Monatlicher Durchschnitt nach Person"
                averageLabel="Durchschnittsausgaben nach Personen"
            />
            <AnalyticsSummarySection
                id="savings-summary" title="Sparen & Investieren" periodLabel={periodLabel} items={savingsItems}
                emptyMessage="Für den ausgewählten Zeitraum sind keine Sparbeträge vorhanden."
                chartLabel="Sparen und Investieren als Doughnut-Diagramm"
                averageHeading="Monatlicher Durchschnitt für Sparen und Investieren"
                averageLabel="Durchschnitt für Sparen und Investieren"
            />
            <AnalyticsSummarySection
                id="income-summary" title="Einnahmen" periodLabel={periodLabel} items={incomeItems}
                emptyMessage={incomeMode === 'subcategory'
                    ? 'Für den ausgewählten Zeitraum sind keine Einnahmen vorhanden.'
                    : 'Für den ausgewählten Zeitraum sind keine personenbezogenen Einnahmen vorhanden.'}
                chartLabel={`Einnahmen nach ${incomeMode === 'subcategory' ? 'Subkategorien' : 'Personen'} als Doughnut-Diagramm`}
                averageHeading={`Monatlicher Durchschnitt nach ${incomeMode === 'subcategory' ? 'Subkategorie' : 'Person'}`}
                averageLabel={`Durchschnittseinnahmen nach ${incomeMode === 'subcategory' ? 'Subkategorien' : 'Personen'}`}
                controls={
                    <div className="btn-group btn-group-sm" role="group" aria-label="Einnahmen gruppieren nach">
                        <button type="button"
                            className={`btn ${incomeMode === 'subcategory' ? 'btn-primary' : 'btn-outline-primary'}`}
                            aria-pressed={incomeMode === 'subcategory'} onClick={() => setIncomeMode('subcategory')}>
                            Subkategorien
                        </button>
                        <button type="button"
                            className={`btn ${incomeMode === 'person' ? 'btn-primary' : 'btn-outline-primary'}`}
                            aria-pressed={incomeMode === 'person'} onClick={() => setIncomeMode('person')}>
                            Personen
                        </button>
                    </div>
                }
            />

            <AnalyticsTrendSection
                id="long-term-income"
                title="Langfristige Einnahmenentwicklung"
                trend={history.data?.income}
                allowPersonMode
                loading={history.loading}
                errorMessage={history.errorMessage}
            />

            <AnalyticsTrendSection
                id="long-term-expenses"
                title="Langfristige Ausgabenentwicklung"
                trend={history.data?.expenses}
                loading={history.loading}
                errorMessage={history.errorMessage}
            />

            <section id="year-comparison" className="card mt-4 analytics-section">
                <div className="card-body">
                    <h5 className="card-title mb-2">Jahresvergleich</h5>
                    <p className="text-muted mb-0">Vergleich von Monaten über mehrere Jahre.</p>
                </div>
            </section>

            {showBackToTop && (
                <button type="button" className="btn btn-primary shadow analytics-back-to-top"
                    onClick={scrollToTop}>
                    ↑ Zurück nach oben
                </button>
            )}
        </div>
    )
}

export default AnalyticsPage
