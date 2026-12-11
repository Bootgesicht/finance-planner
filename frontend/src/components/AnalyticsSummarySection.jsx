import AnalyticsDoughnutChart from './AnalyticsDoughnutChart'
import AnalyticsAverageCards from './AnalyticsAverageCards'

function AnalyticsSummarySection({
    id, title, periodLabel, items, emptyMessage, chartLabel, averageHeading, averageLabel, controls
}) {
    return (
        <section id={id} className="card mt-4 analytics-section">
            <div className="card-body">
                {controls ? (
                    <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-2">
                        <h5 className="card-title mb-0">{title}</h5>
                        {controls}
                    </div>
                ) : <h5 className="card-title mb-2">{title}</h5>}
                <p className="text-muted mb-4">Zeitraum: {periodLabel}</p>
                {items.length === 0 ? (
                    <p className="text-muted mb-0">{emptyMessage}</p>
                ) : (
                    <>
                        <AnalyticsDoughnutChart items={items} ariaLabel={chartLabel} />
                        <AnalyticsAverageCards items={items} heading={averageHeading} ariaLabel={averageLabel} />
                    </>
                )}
            </div>
        </section>
    )
}

export default AnalyticsSummarySection
