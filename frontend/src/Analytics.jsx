
import React from 'react'

function Analytics({ reports = [] }) {
  const priorities = ['Critical', 'High', 'Medium', 'Low']
  const statuses = ['Pending', 'In Progress', 'Resolved']

  const priorityCounts = priorities.map((priority) => ({
    name: priority,
    count: reports.filter(
      (r) => r.urgency?.toLowerCase() === priority.toLowerCase()
    ).length
  }))

  const statusCounts = statuses.map((status) => ({
    name: status,
    count: reports.filter((r) => r.status === status).length
  }))

  const emergencyTypes = reports.reduce((acc, report) => {
    const type = report.emergency_type || 'Unknown'
    acc[type] = (acc[type] || 0) + 1
    return acc
  }, {})

  const maxPriority = Math.max(
    1,
    ...priorityCounts.map((item) => item.count)
  )

  const maxType = Math.max(1, ...Object.values(emergencyTypes))

  return (
    <section className="analytics-section" id="analytics">
      <div className="section-heading">
        <span className="eyebrow">EMERGENCY INSIGHTS</span>
        <h2>Emergency Analytics</h2>
        <p>Live overview of emergency reports retrieved from the database.</p>
      </div>

      <div className="analytics-grid">

        <article className="analytics-card">
          <h3>Total Emergency Reports</h3>
          <strong>{reports.length}</strong>
        </article>

        <article className="analytics-card">
          <h3>Priority Distribution</h3>

          {priorityCounts.map((item) => (
            <div className="chart-row" key={item.name}>
              <div className="chart-label">
                <span>{item.name}</span>
                <strong>{item.count}</strong>
              </div>

              <div className="bar-background">
                <div
                  className={`bar-fill ${item.name.toLowerCase()}`}
                  style={{
                    width: `${(item.count / maxPriority) * 100}%`
                  }}
                />
              </div>
            </div>
          ))}
        </article>

        <article className="analytics-card">
          <h3>Report Status</h3>

          {statusCounts.map((item) => (
            <div className="status-stat" key={item.name}>
              <span>{item.name}</span>
              <strong>{item.count}</strong>
            </div>
          ))}
        </article>

        <article className="analytics-card type-card">
          <h3>Emergency Type Breakdown</h3>

          {Object.keys(emergencyTypes).length === 0 ? (
            <p>No emergency data available yet.</p>
          ) : (
            Object.entries(emergencyTypes).map(([type, count]) => (
              <div className="chart-row" key={type}>
                <div className="chart-label">
                  <span>{type}</span>
                  <strong>{count}</strong>
                </div>

                <div className="bar-background">
                  <div
                    className="bar-fill type-fill"
                    style={{
                      width: `${(count / maxType) * 100}%`
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </article>

      </div>

      <p className="analytics-note">
        Analytics are calculated from emergency reports stored in the
        LIFEBridge AI SQLite database. AI assessments are unverified.
      </p>
    </section>
  )
}

export default Analytics
