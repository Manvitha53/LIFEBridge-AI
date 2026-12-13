
import React, { useState } from 'react';

function Dashboard({ reports = [], onStatusChange }) {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const critical = reports.filter(r => r.urgency?.toLowerCase() === 'critical').length;
  const high = reports.filter(r => r.urgency?.toLowerCase() === 'high').length;
  const medium = reports.filter(r => r.urgency?.toLowerCase() === 'medium').length;
  const low = reports.filter(r => r.urgency?.toLowerCase() === 'low').length;

  const pending = reports.filter(r => r.status === 'Pending').length;
  const inProgress = reports.filter(r => r.status === 'In Progress').length;
  const resolved = reports.filter(r => r.status === 'Resolved').length;

  const statusCards = [
    { title: 'Pending', count: pending, className: 'pending' },
    { title: 'In Progress', count: inProgress, className: 'in-progress' },
    { title: 'Resolved', count: resolved, className: 'resolved' }
  ];

  const filteredReports = reports.filter(report => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (report.emergency_type || '').toLowerCase().includes(searchText) ||
      (report.location || '').toLowerCase().includes(searchText) ||
      (report.summary || '').toLowerCase().includes(searchText);

    const matchesPriority =
      priorityFilter === 'All' ||
      (report.urgency || '').toLowerCase() === priorityFilter.toLowerCase();

    const matchesStatus =
      statusFilter === 'All' ||
      (report.status || 'Pending') === statusFilter;

    return matchesSearch && matchesPriority && matchesStatus;
  });

  const clearFilters = () => {
    setSearch('');
    setPriorityFilter('All');
    setStatusFilter('All');
  };

  return (
    <section className="dashboard-section" id="dashboard">
      <h2>Emergency Dashboard</h2>
      <p>Overview of emergency reports submitted through LIFEBridge AI.</p>

      <div className="dashboard-cards">
        <div className="dashboard-card">
          <h3>Total Reports</h3>
          <strong>{reports.length}</strong>
        </div>
        <div className="dashboard-card critical">
          <h3>Critical</h3>
          <strong>{critical}</strong>
        </div>
        <div className="dashboard-card high">
          <h3>High</h3>
          <strong>{high}</strong>
        </div>
        <div className="dashboard-card medium">
          <h3>Medium</h3>
          <strong>{medium}</strong>
        </div>
        <div className="dashboard-card low">
          <h3>Low</h3>
          <strong>{low}</strong>
        </div>
      </div>

      <h3 className="report-history-title">Report Status Overview</h3>

      <div className="dashboard-cards">
        {statusCards.map(card => (
          <div className={`dashboard-card ${card.className}`} key={card.title}>
            <h3>{card.title}</h3>
            <strong>{card.count}</strong>
          </div>
        ))}
      </div>

      <h3 className="report-history-title">Emergency Report History</h3>

      <div className="report-filters">
        <input
          type="text"
          placeholder="Search by type, location or summary..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <select
          value={priorityFilter}
          onChange={e => setPriorityFilter(e.target.value)}
        >
          <option value="All">All Priorities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>

        <button type="button" onClick={clearFilters}>
          Clear Filters
        </button>
      </div>

      <p>Showing {filteredReports.length} of {reports.length} reports</p>

      {reports.length === 0 ? (
        <p className="no-reports">
          No emergency reports yet. Submit an emergency report to see it here.
        </p>
      ) : filteredReports.length === 0 ? (
        <p className="no-reports">No reports match your search or filters.</p>
      ) : (
        <div className="report-list">
          {filteredReports.map(report => (
            <div className="report-item" key={report.id}>
              <h3>{report.emergency_type || 'Emergency'}</h3>

              <p><strong>Location:</strong> {report.location}</p>
              <p><strong>Priority:</strong> {report.urgency || 'Unknown'}</p>
              <p><strong>Summary:</strong> {report.summary || 'No summary available'}</p>
              <p><strong>Reported:</strong> {report.created_at || report.date || 'Date unavailable'}</p>

              <label>
                Report Status:
                <select
                  value={report.status || 'Pending'}
                  onChange={e => onStatusChange(report.id, e.target.value)}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </label>

              <p className="verification-note">
                AI-generated assessment — not independently verified.
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default Dashboard;
