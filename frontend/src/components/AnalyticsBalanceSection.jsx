import { formatAmount } from '../utils/formatters'

function getBalanceClass(value) {
    if (value > 0) return 'text-success fw-semibold'
    if (value < 0) return 'text-danger fw-semibold'
    return ''
}

function formatMonth(monthString) {
    const [year, month] = monthString.split('-').map(Number)
    return new Date(year, month - 1, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })
}

function BalanceCard({ label, value, color, balance }) {
    const effectiveColor = balance ? (value < 0 ? 'danger' : 'success') : color
    return (
        <div className="col">
            <div className={`card h-100 border-${effectiveColor}`}>
                <div className="card-body">
                    <p className="text-muted mb-1">{label}</p>
                    <h4 className={`${balance ? getBalanceClass(value) : `text-${color}`} mb-0`}>
                        {formatAmount(value)} €
                    </h4>
                </div>
            </div>
        </div>
    )
}

function AnalyticsBalanceSection({ overview, monthlyBalance, periodLabel }) {
    return (
        <>
            <section aria-labelledby="overview-heading" className="mt-4">
                <h5 id="overview-heading" className="mb-3">Übersicht {periodLabel}</h5>
                <div className="row row-cols-1 row-cols-md-2 row-cols-xl-5 g-3">
                    <BalanceCard label="Einkommen" value={overview.income} color="success" />
                    <BalanceCard label="Ausgaben" value={overview.expenses} color="danger" />
                    <BalanceCard label="Sparen" value={overview.savings} color="info" />
                    <BalanceCard label="Saldo vor Sparen" value={overview.balanceBeforeSavings} balance />
                    <BalanceCard label="Freier Saldo" value={overview.freeBalanceAfterSavings} balance />
                </div>
            </section>
            <section id="monthly-balance" className="card mt-4 analytics-section">
                <div className="card-body">
                    <h5 className="card-title mb-3">Monats-Saldo</h5>
                    {monthlyBalance.length === 0 ? (
                        <p className="text-muted mb-0">Für den ausgewählten Zeitraum sind keine Monatsdaten vorhanden.</p>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-sm align-middle">
                                <thead><tr>
                                    <th>Monat</th><th className="text-end">Einkommen</th>
                                    <th className="text-end">Ausgaben</th><th className="text-end">Sparen</th>
                                    <th className="text-end">Saldo vor Sparen</th><th className="text-end">Freier Saldo</th>
                                </tr></thead>
                                <tbody>{monthlyBalance.map(month => (
                                    <tr key={month.month}>
                                        <td>{formatMonth(month.month)}</td>
                                        <td className="text-end text-success">{formatAmount(month.income)} €</td>
                                        <td className="text-end text-danger">{formatAmount(month.expenses)} €</td>
                                        <td className="text-end text-info">{formatAmount(month.savings)} €</td>
                                        <td className={`text-end ${getBalanceClass(month.balanceBeforeSavings)}`}>
                                            {formatAmount(month.balanceBeforeSavings)} €
                                        </td>
                                        <td className={`text-end ${getBalanceClass(month.freeBalanceAfterSavings)}`}>
                                            {formatAmount(month.freeBalanceAfterSavings)} €
                                        </td>
                                    </tr>
                                ))}</tbody>
                            </table>
                        </div>
                    )}
                </div>
            </section>
        </>
    )
}

export default AnalyticsBalanceSection
