
import { useState, useEffect } from 'react'
import EmergencyMap from './EmergencyMap'
import Dashboard from './Dashboard'
import Analytics from './Analytics'
import AlertSystem from './AlertSystem'
import './App.css'
const API_URL = 'https://lifebridge-ai-0nhe.onrender.com'
function App() {
  const [language, setLanguage] = useState('English')
  const [description, setDescription] = useState('')
  const [mapLocation, setMapLocation] = useState('Hindupur, Andhra Pradesh')
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [reports, setReports] = useState([])

  useEffect(() => {
    loadReports()
  }, [])

  async function loadReports() {
    try {
      const response = await fetch(`${API_URL}/reports`)

      if (!response.ok) {
        throw new Error('Could not load emergency reports.')
      }

      const data = await response.json()

      const formattedReports = (data.reports || []).map((report) => ({
        ...report,
        date: report.created_at || report.date
      }))

      setReports(formattedReports)
    } catch (err) {
      console.error('Report loading error:', err)
      setError('Could not load saved reports. Please check the backend.')
    }
  }

  async function handleStatusChange(id, newStatus) {
    try {
      const response = await fetch(`${API_URL}/reports/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      })

      if (!response.ok) {
        throw new Error('Could not update report status.')
      }

      setReports((previousReports) =>
        previousReports.map((report) =>
          report.id === id
            ? { ...report, status: newStatus }
            : report
        )
      )
    } catch (err) {
      alert(err.message)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (!description.trim()) {
      alert('Please describe the emergency.')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await fetch(`${API_URL}/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          description,
          location: location || 'Not provided',
          language
        })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(
          errorData.detail || `Server error: ${response.status}`
        )
      }

      const data = await response.json()

      if (!data.report) {
        throw new Error('The server did not return the saved report.')
      }

      setResult({
        analysis: data.report,
        verification: data.verification_status,
        location: data.report.location,
        file: file?.name || 'No attachment'
      })

      await loadReports()

      setDescription('')
      setMapLocation(location)
      setLocation('')
      setFile(null)

      const attachmentInput = document.getElementById('attachment')
      if (attachmentInput) attachmentInput.value = ''

    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Cannot connect to LIFEBridge AI backend. Please check whether the backend server is running.'
          : err.message
      )
    } finally {
      setLoading(false)
    }
  }

  function renderList(items) {
    if (!Array.isArray(items) || items.length === 0) {
      return <p>No additional information available.</p>
    }

    return (
      <ul>
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    )
  }

  return (
    <div className="app">

      {/* NAVIGATION */}
      <header className="navbar">
        <a className="brand" href="#home">
          <span className="brand-icon">♥</span>
          LIFE<span>Bridge</span> AI
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#report">Report Emergency</a>
          <a href="#dashboard">Dashboard</a>
          <a href="#analytics">Analytics</a>
          <a href="#alerts">Alerts</a>
          <a href="#about">About</a>
        </nav>

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          aria-label="Select language"
        >
          <option>English</option>
          <option>Hindi</option>
        </select>
      </header>

      <main>

        {/* HOMEPAGE */}
        <section className="hero" id="home">
          <div className="hero-content">

            <span className="hero-label">
              AI POWERED EMERGENCY RESPONSE
            </span>

            <h1>
              When every second matters, bridge the gap to help.
            </h1>

            <p>
              Turn emergency information into clear insights and
              actionable guidance. One platform to understand crises
              and help communities respond.
            </p>

            <a href="#report" className="primary-button">
              Report an Emergency →
            </a>

            <p className="emergency-note">
              For immediate danger, contact your local emergency services.
            </p>

            <div className="community-badge">
              <span className="community-icon">♥</span>
              <div>
                <strong>Community First</strong>
                <p>Turning crisis into action</p>
              </div>
            </div>

          </div>
        </section>

        {/* FEATURES */}
        <section className="features" id="about">
          <div className="section-heading">
            <span className="eyebrow">HOW IT WORKS</span>
            <h2>From crisis to action</h2>
            <p>One place to organize emergency information.</p>
          </div>

          <div className="feature-grid">
            <article className="feature-card">
              <span>📋</span>
              <h3>Understand</h3>
              <p>Collect emergency descriptions, images and reports.</p>
            </article>

            <article className="feature-card">
              <span>🤖</span>
              <h3>Analyze</h3>
              <p>Use AI to identify the situation and its urgency.</p>
            </article>

            <article className="feature-card">
              <span>🧭</span>
              <h3>Take Action</h3>
              <p>Organize safe guidance and relevant resources.</p>
            </article>
          </div>
        </section>

        {/* EMERGENCY REPORT FORM */}
        <section className="report-section" id="report">
          <div className="section-heading">
            <span className="eyebrow">EMERGENCY INTAKE</span>
            <h2>Tell us what happened</h2>
            <p>Share the details so the situation can be assessed.</p>
          </div>

          <form className="report-form" onSubmit={handleSubmit}>
            <label htmlFor="location">Emergency location</label>

            <input
              id="location"
              type="text"
              placeholder="Enter city, area or landmark"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />

            <label htmlFor="description">
              Describe the emergency
            </label>

            <textarea
              id="description"
              rows="5"
              placeholder="What happened? Who needs help? What dangers are present?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />

            <label htmlFor="attachment">
              Upload a photo or document
            </label>

            <input
              id="attachment"
              type="file"
              accept="image/*,.pdf,audio/*"
              onChange={(e) => setFile(e.target.files[0])}
            />

            {file && <p>Selected file: {file.name}</p>}

            <button
              type="submit"
              className="primary-button"
              disabled={loading}
            >
              {loading
                ? 'Analyzing and Saving...'
                : 'Submit Emergency Information →'}
            </button>

            <p className="form-note">
              This prototype does not contact emergency services.
              Do not delay seeking immediate help.
            </p>
          </form>

          {error && (
            <div className="result-card" role="alert">
              <h3>Connection Error</h3>
              <p>{error}</p>
            </div>
          )}

          {/* GEMINI ANALYSIS RESULT */}
          {result && (
            <div className="result-card" role="status">
              <h2>🤖 LIFEBridge AI Analysis</h2>

              <p>
                <strong>Location:</strong> {result.location}
              </p>

              <p>
                <strong>Attachment:</strong> {result.file}
              </p>

              <h3>🚨 Emergency Type</h3>
              <p>
                {result.analysis.emergency_type || 'Not available'}
              </p>

              <h3>⚠️ Urgency Level</h3>
              <p
                className={
                  String(result.analysis.urgency).toLowerCase() === 'critical'
                    ? 'urgency-critical'
                    : ''
                }
              >
                {result.analysis.urgency || 'Unknown'}
              </p>

              <h3>📋 Situation Summary</h3>
              <p>
                {result.analysis.summary || 'No summary available.'}
              </p>

              <div className="safety-panel">
                <h3>🛡️ Immediate Safety Steps</h3>
                {renderList(result.analysis.immediate_safety_steps)}
              </div>

              <div className="action-panel">
                <h3>📌 Recommended Actions</h3>
                {renderList(result.analysis.recommended_actions)}
              </div>

              <div className="warning-panel">
                <h3>⚠️ Important Warning</h3>
                <p>
                  {result.analysis.warning ||
                    'AI-generated and unverified. Follow official emergency services.'}
                </p>
              </div>

              <p>
                <strong>Verification:</strong>{' '}
                {result.verification || 'AI-generated and unverified'}
              </p>

              <p className="form-note">
                AI-generated guidance may be inaccurate or incomplete.
                Follow official emergency responders and do not delay
                seeking immediate assistance.
              </p>
            </div>
          )}

          <EmergencyMap location={mapLocation} />
        </section>

        {/* DASHBOARD */}
        <Dashboard
          reports={reports}
          onStatusChange={handleStatusChange}
        />

        {/* ANALYTICS */}
        <Analytics reports={reports} />

        {/* ALERTS */}
        <AlertSystem reports={reports} />

      </main>

      {/* FOOTER */}
      <footer>
        <strong>LIFEBridge AI</strong>
        <p>From Crisis to Action. Built to support communities.</p>
        <small>
          Prototype – Always follow official emergency guidance.
        </small>
      </footer>

    </div>
  )
}

export default App
