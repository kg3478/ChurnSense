import { useEffect, useState } from 'react'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Legend,
  BarChart, Bar,
} from 'recharts'
import { getDashboard } from '../api/client'
import RiskBadge from '../components/RiskBadge'

const RISK_COLORS = { High: '#f87171', Medium: '#fbbf24', Low: '#34d399' }

const FEATURE_LABELS = {
  days_since_last_login: 'Days Since Login',
  sessions_last_7_days: '7-Day Sessions',
  lessons_completed_rate: 'Lesson Completion',
  completion_velocity_change: 'Completion Velocity',
  forum_posts_count: 'Forum Activity',
  assignment_submit_rate: 'Assignment Rate',
  quiz_avg_score: 'Quiz Score',
  streak_broken_count: 'Streak Breaks',
  content_type_diversity: 'Content Diversity',
  time_in_app_last_7d: 'Time in App (7d)',
  engagement_drop_rate: 'Engagement Drop Rate',
  login_frequency_score: 'Login Frequency Score',
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px' }}>
      <p style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 4 }}>{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color, fontSize: 13, fontWeight: 600 }}>
          {p.name}: {typeof p.value === 'number' ? (p.value < 1 ? (p.value * 100).toFixed(1) + '%' : p.value.toFixed(2)) : p.value}
        </p>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch(() => setError('Failed to load. Is the backend running?'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="loading-state">
      <div className="spinner" />
      <p>Loading dashboard…</p>
    </div>
  )

  if (error) return (
    <div className="empty-state">
      <p style={{ fontSize: 40, marginBottom: 12 }}>⚠️</p>
      <p style={{ color: 'var(--risk-high)' }}>{error}</p>
      <p style={{ marginTop: 8, color: 'var(--text-muted)', fontSize: 12 }}>Run <code style={{ background: 'var(--bg-card)', padding: '2px 6px', borderRadius: 4 }}>./start.sh</code> to start the backend</p>
    </div>
  )

  const { total_users, risk_distribution, churn_rate, model_metrics, weekly_trend, top_at_risk_users, feature_importance } = data

  const pieData = Object.entries(risk_distribution).map(([name, value]) => ({ name, value }))

  const featureData = Object.entries(feature_importance || {})
    .slice(0, 8)
    .map(([k, v]) => ({ name: FEATURE_LABELS[k] || k, value: parseFloat(v.toFixed(4)) }))

  return (
    <div>
      <div className="page-header">
        <h2>🎯 ChurnSense Dashboard</h2>
        <p>Real-time user retention intelligence · XGBoost + SHAP · Nightly batch predictions</p>
      </div>

      {/* KPI Row */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{total_users.toLocaleString()}</div>
          <div className="stat-sub">Active in platform</div>
        </div>
        <div className="stat-card high">
          <div className="stat-icon">🔴</div>
          <div className="stat-label">High Risk</div>
          <div className="stat-value" style={{ color: 'var(--risk-high)' }}>{risk_distribution.High}</div>
          <div className="stat-sub">Need immediate action</div>
        </div>
        <div className="stat-card medium">
          <div className="stat-icon">🟡</div>
          <div className="stat-label">Medium Risk</div>
          <div className="stat-value" style={{ color: 'var(--risk-medium)' }}>{risk_distribution.Medium}</div>
          <div className="stat-sub">Engagement nudge needed</div>
        </div>
        <div className="stat-card low">
          <div className="stat-icon">🟢</div>
          <div className="stat-label">Low Risk</div>
          <div className="stat-value" style={{ color: 'var(--risk-low)' }}>{risk_distribution.Low}</div>
          <div className="stat-sub">Monitor only</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-icon">📈</div>
          <div className="stat-label">AUC-ROC Score</div>
          <div className="stat-value" style={{ color: 'var(--accent-purple)' }}>{model_metrics.auc_roc}</div>
          <div className="stat-sub">Target &gt; 0.82 ✓</div>
        </div>
        <div className="stat-card cyan">
          <div className="stat-icon">🎯</div>
          <div className="stat-label">Recall Score</div>
          <div className="stat-value" style={{ color: 'var(--accent-cyan)' }}>{(model_metrics.recall * 100).toFixed(0)}%</div>
          <div className="stat-sub">At threshold {model_metrics.threshold}</div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* Donut Chart */}
        <div className="card">
          <div className="card-title">📊 Risk Tier Distribution</div>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%" cy="50%"
                innerRadius={65} outerRadius={95}
                paddingAngle={3}
                dataKey="value"
              >
                {pieData.map(entry => (
                  <Cell key={entry.name} fill={RISK_COLORS[entry.name]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 20, marginTop: 4 }}>
            {pieData.map(d => (
              <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: RISK_COLORS[d.name] }} />
                {d.name} ({d.value})
              </div>
            ))}
          </div>
        </div>

        {/* Weekly trend */}
        <div className="card">
          <div className="card-title">📉 Churn Rate Trend (8 Weeks)</div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={weekly_trend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="week" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <YAxis tickFormatter={v => (v * 100).toFixed(0) + '%'} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="churn_rate" stroke="var(--risk-high)" strokeWidth={2} dot={{ r: 3, fill: 'var(--risk-high)' }} name="Churn Rate" />
              <Line type="monotone" dataKey="retention_rate" stroke="var(--risk-low)" strokeWidth={2} dot={{ r: 3, fill: 'var(--risk-low)' }} name="Retention Rate" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* Feature Importance */}
        <div className="card">
          <div className="card-title">🧠 Feature Importance (SHAP)</div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={featureData} layout="vertical" margin={{ top: 0, right: 10, left: 100, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
              <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} width={95} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" fill="var(--accent-blue)" radius={[0, 4, 4, 0]} name="SHAP Importance" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Model Metrics */}
        <div className="card">
          <div className="card-title">🤖 Model Performance Card</div>
          <div className="metric-row">
            <span className="metric-row-label">Algorithm</span>
            <span className="metric-row-value">XGBoost Classifier</span>
          </div>
          <div className="metric-row">
            <span className="metric-row-label">AUC-ROC</span>
            <span className="metric-row-value" style={{ color: 'var(--accent-purple)' }}>{model_metrics.auc_roc} ✓</span>
          </div>
          <div className="metric-row">
            <span className="metric-row-label">Recall @ {model_metrics.threshold}</span>
            <span className="metric-row-value" style={{ color: 'var(--risk-low)' }}>{(model_metrics.recall * 100).toFixed(1)}%</span>
          </div>
          <div className="metric-row">
            <span className="metric-row-label">Precision @ {model_metrics.threshold}</span>
            <span className="metric-row-value">{(model_metrics.precision * 100).toFixed(1)}%</span>
          </div>
          <div className="metric-row">
            <span className="metric-row-label">F1 Score</span>
            <span className="metric-row-value">{model_metrics.f1}</span>
          </div>
          <div className="metric-row">
            <span className="metric-row-label">Decision Threshold</span>
            <span className="metric-row-value" style={{ color: 'var(--accent-cyan)' }}>{model_metrics.threshold}</span>
          </div>
          <div className="metric-row">
            <span className="metric-row-label">Overall Churn Rate</span>
            <span className="metric-row-value">{(churn_rate * 100).toFixed(1)}%</span>
          </div>
          <div style={{ marginTop: 16, padding: '10px 14px', background: 'var(--accent-blue-dim)', borderRadius: 8, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            💡 <strong style={{ color: 'var(--text-primary)' }}>PM Decision:</strong> Threshold set to {model_metrics.threshold} (vs default 0.5) to maximise Recall. Missing a churning user costs a full CAC loss. False positives cost only ~₹160 per intervention.
          </div>
        </div>
      </div>

      {/* Top At-Risk Users */}
      <div className="card">
        <div className="card-title">🚨 Top At-Risk Users</div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>User ID</th>
                <th>Risk Score</th>
                <th>Tier</th>
                <th>Days Since Login</th>
                <th>Lesson Completion</th>
                <th>Recommended Action</th>
              </tr>
            </thead>
            <tbody>
              {top_at_risk_users.map(u => (
                <tr key={u.user_id}>
                  <td style={{ fontFamily: 'monospace', color: 'var(--text-primary)', fontSize: 12 }}>{u.user_id}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        width: 36, height: 36, borderRadius: '50%',
                        background: `conic-gradient(var(--risk-high) ${u.risk_score}%, var(--bg-surface) 0)`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 10, fontWeight: 700, color: 'var(--risk-high)'
                      }}>{u.risk_score}</div>
                    </div>
                  </td>
                  <td><RiskBadge tier={u.risk_tier} /></td>
                  <td>{u.days_since_last_login}d ago</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ flex: 1, height: 6, background: 'var(--bg-surface)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ width: `${(u.lessons_completed_rate * 100).toFixed(0)}%`, height: '100%', background: u.lessons_completed_rate > 0.5 ? 'var(--risk-low)' : 'var(--risk-high)', borderRadius: 3 }} />
                      </div>
                      <span style={{ fontSize: 11 }}>{(u.lessons_completed_rate * 100).toFixed(0)}%</span>
                    </div>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--accent-blue)', maxWidth: 220 }}>{u.intervention}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
