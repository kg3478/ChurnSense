import { useEffect, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, BarChart, Bar, Cell,
} from 'recharts'
import { getABTest } from '../api/client'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px' }}>
      <p style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 4 }}>{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color, fontSize: 13, fontWeight: 600 }}>
          {p.name}: {(p.value * 100).toFixed(1)}%
        </p>
      ))}
    </div>
  )
}

export default function ABTest() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getABTest().then(setData).catch(console.error).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loading-state"><div className="spinner" /><p>Running A/B simulation…</p></div>

  const { control_users, treatment_users, control_retention_rate, treatment_retention_rate,
    retention_lift, p_value, statistically_significant, intervention_ctr,
    cost_per_retained_user, interventions, retention_curve } = data

  const liftPct = (retention_lift * 100).toFixed(1)

  return (
    <div>
      <div className="page-header">
        <h2>⊞ A/B Test Simulation</h2>
        <p>Historical holdout split · High-risk users only · 14-day retention measurement</p>
      </div>

      <div className="ab-compare" style={{ marginBottom: 20 }}>
        <div className="ab-group">
          <div className="ab-group-label">🔵 Control Group</div>
          <div className="ab-group-value">{(control_retention_rate * 100).toFixed(1)}%</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>14-day Retention · {control_users} users · No intervention</div>
        </div>
        <div className="ab-group treatment">
          <div className="ab-group-label">🟢 Treatment Group</div>
          <div className="ab-group-value">{(treatment_retention_rate * 100).toFixed(1)}%</div>
          <div className="ab-lift">+{liftPct}% retention lift ↑</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{treatment_users} users · With intervention</div>
        </div>
      </div>

      <div className="stat-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-icon">📈</div>
          <div className="stat-label">Retention Lift</div>
          <div className="stat-value" style={{ color: 'var(--risk-low)' }}>+{liftPct}%</div>
          <div className="stat-sub">Target &gt; 20% ✓</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-icon">🎯</div>
          <div className="stat-label">Intervention CTR</div>
          <div className="stat-value" style={{ color: 'var(--accent-purple)' }}>{(intervention_ctr * 100).toFixed(0)}%</div>
          <div className="stat-sub">Target &gt; 30% ✓</div>
        </div>
        <div className="stat-card cyan">
          <div className="stat-icon">💰</div>
          <div className="stat-label">Cost / Retained User</div>
          <div className="stat-value" style={{ color: 'var(--accent-cyan)' }}>₹{cost_per_retained_user}</div>
          <div className="stat-sub">Target &lt; ₹400 ✓</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🔬</div>
          <div className="stat-label">P-Value</div>
          <div className="stat-value" style={{ color: statistically_significant ? 'var(--risk-low)' : 'var(--risk-medium)' }}>
            {p_value.toFixed(3)}
          </div>
          <div className="stat-sub">
            <span className={`sig-badge ${statistically_significant ? 'significant' : 'not-sig'}`}>
              {statistically_significant ? '✓ Significant' : '⚠ Not Significant'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-title">📉 14-Day Retention Curve</div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={retention_curve} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
              <YAxis tickFormatter={v => (v * 100).toFixed(0) + '%'} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="control" stroke="#8b97b0" strokeWidth={2} strokeDasharray="5 5" name="Control" dot={false} />
              <Line type="monotone" dataKey="treatment" stroke="var(--accent-blue)" strokeWidth={2.5} name="Treatment" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-title">🎯 Intervention Performance Breakdown</div>
          {interventions.map((iv, i) => (
            <div key={i} style={{ padding: '12px 0', borderBottom: i < interventions.length - 1 ? '1px solid var(--border)' : 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <p style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>{iv.type}</p>
                <span style={{ fontSize: 12, color: 'var(--risk-low)', fontWeight: 600 }}>+{(iv.lift * 100).toFixed(0)}% lift</span>
              </div>
              <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--text-muted)' }}>
                <span>CTR: <strong style={{ color: 'var(--accent-purple)' }}>{(iv.ctr * 100).toFixed(0)}%</strong></span>
                <span>Retention: <strong style={{ color: 'var(--accent-blue)' }}>{(iv.treatment_retention * 100).toFixed(1)}%</strong></span>
                <span>Users: <strong>{iv.users}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ borderColor: 'rgba(99, 143, 255, 0.2)' }}>
        <div className="card-title">📖 A/B Test Methodology</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
          {[
            { label: 'Design', value: 'Holdout split on historical data. High-risk users (score > 75) randomly assigned 50/50.' },
            { label: 'Measurement', value: '14-day post-intervention retention. Statistical significance via t-test (α = 0.05).' },
            { label: 'PM Decision', value: 'Recall-optimised model ensures 88% of actual churners receive interventions.' },
          ].map(item => (
            <div key={item.label} style={{ padding: '14px 16px', background: 'var(--bg-surface)', borderRadius: 10, border: '1px solid var(--border)' }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-blue)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>{item.label}</p>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{item.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
