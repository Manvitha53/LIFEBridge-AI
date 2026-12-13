
import { useState } from 'react'

function AlertSystem({ reports = [] }) {
  const [notificationMessage, setNotificationMessage] = useState('')

  const activeAlerts = reports.filter((report) => {
    const priority = report.urgency?.toLowerCase()
    return (
      (priority === 'critical' || priority === 'high') &&
      report.status !== 'Resolved'
    )
  })

  function enableNotifications() {
    if (!('Notification' in window)) {
      setNotificationMessage('Your browser does not support notifications.')
      return
    }

    if (Notification.permission === 'granted') {
      setNotificationMessage('Browser notifications are already enabled.')
      return
    }

    if (Notification.permission === 'denied') {
      setNotificationMessage(
        'Notifications are blocked. Enable them in your browser site settings.'
      )
      return
    }

    Notification.requestPermission().then((permission) => {
      setNotificationMessage(
        permission === 'granted'
          ? 'Browser notifications enabled successfully.'
          : 'Notification permission was not granted.'
      )
    })
  }

  function sendTestNotification() {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      setNotificationMessage('Please enable browser notifications first.')
      return
    }

    new Notification('LIFEBridge AI Emergency Alert', {
      body: 'This is a test notification. No real emergency has been reported.',
      icon: '/vite.svg'
    })

    setNotificationMessage('Test notification displayed.')
  }

  return (
    <section className="alert-section" id="alerts">
      <div className="section-heading">
        <span className="eyebrow">EMERGENCY WARNING SYSTEM</span>
        <h2>Emergency Alerts</h2>
        <p>Monitor high-priority reports and notification settings.</p>
      </div>

      <div className="alert-controls">
        <button type="button" onClick={enableNotifications}>
          🔔 Enable Browser Notifications
        </button>

        <button type="button" onClick={sendTestNotification}>
          Send Test Notification
        </button>
      </div>

      {notificationMessage && (
        <p role="status">{notificationMessage}</p>
      )}

      <div className="alert-summary">
        <h3>Active High-Priority Alerts: {activeAlerts.length}</h3>
      </div>

      {activeAlerts.length === 0 ? (
        <div className="no-alerts">
          <p>✅ No active High or Critical alerts.</p>
        </div>
      ) : (
        <div className="alert-list">
          {activeAlerts.map((report) => (
            <article
              className={`alert-card ${report.urgency?.toLowerCase()}`}
              key={report.id}
            >
              <h3>
                ⚠️ {report.urgency} Emergency: {report.emergency_type}
              </h3>

              <p><strong>Location:</strong> {report.location}</p>
              <p><strong>Summary:</strong> {report.summary}</p>
              <p><strong>Reported:</strong> {report.date}</p>
              <p><strong>Status:</strong> {report.status}</p>

              <p className="alert-warning">
                AI-generated alert. Verify the situation through
                official emergency services before taking action.
              </p>
            </article>
          ))}
        </div>
      )}

      <div className="emergency-contacts">
        <h3>Emergency Contact Information – India</h3>
        <p><strong>112:</strong> National Emergency Response Support System</p>
        <p><strong>101:</strong> Fire and Rescue</p>
        <p><strong>108:</strong> Ambulance (availability may vary by state)</p>
        <p><strong>100:</strong> Police (legacy number; 112 is the national emergency number)</p>
      </div>

      <p className="alert-disclaimer">
        LIFEBridge AI is a prototype. It does not dispatch responders,
        contact emergency services, or independently verify reports.
        In an actual emergency, call the appropriate official service.
      </p>
    </section>
  )
}

export default AlertSystem
