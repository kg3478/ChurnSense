import { useEffect, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, BarChart, Bar, Cell,
} from 'recharts'
import { getReport } from '../api/client'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px' }}>
      <p style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 4 }}>{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} style={{ color: p.color, fontSize: 13, fontWeight: 600 }}>
          {p.name}: {(p.value * 100).toFixed(1)}%
        </p>
      ))}
    </div>
  )
}

export default function Report() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getReport().then(setData).catch(console.error).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loading-state"><div className="spinner" /><p>Generating weekly report…</p></div>

  const {
    report_date, total_users, overall_churn_rate,
    high_risk_count, medium_risk_count, low_risk_count,
    model_auc, model_recall,
    cohort_retention_curves, weekly_churn_trend,
    intervention_effectiveness, feature_importance,
  } = data

  const featureData = Object.entries(feature_importance || {})
    .slice(0, 6)
    .map(([k, v]) => ({
      name: k.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()).substring(0, 22),
      value: parseFloat(v.toFixed(4))
    }))

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h2>▤ Weekly Health Report</h2>
            <p>Auto-generated retention intelligence · {report_date}</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-ghost" style={{ fontSize: 12 }}>📄 Export PDF</button>
            <button className="btn btn-primary" style={{ fontSize: 12 }}>✉ Send Report</button>
          </div>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="stat-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{total_users.toLocaleString()}</div>
        </div>
        <div className="stat-card high">
          <div className="stat-icon">📉</div>
          <div className="stat-label">Overall Churn Rate</div>
          <div className="stat-value" style={{ color: 'var(--risk-high)' }}>{(overall_churn_rate * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🔴</div>
          <div className="stat-label">High Risk Users</div>
          <div className="stat-value" style={{ color: 'var(--risk-high)' }}>{high_risk_count}</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-icon">🤖</div>
          <div className="stat-label">Model AUC-ROC</div>
          <div className="stat-value" style={{ color: 'var(--accent-purple)' }}>{model_auc}</div>
        </div>
        <div className="stat-card cyan">
          <div className="stat-icon">🎯</div>
          <div className="stat-label">Model Recall</div>
          <div className="stat-value" style={{ color: 'var(--accent-cyan)' }}>{(model_recall * 100).toFixed(0)}%</div>
        </div>
      </div>

      {/* Cohort Retention Curves */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">📊 Cohort Retention Curves by Risk Tier</div>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={cohort_retention_curves} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="week" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
            <YAxis tickFormatter={v => (v * 100).toFixed(0) + '%'} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="High" stroke="var(--risk-high)" strokeWidth={2} dot={{ r: 3 }} name="High Risk Cohort" />
            <Line type="monotone" dataKey="Medium" stroke="var(--risk-medium)" strokeWidth={2} dot={{ r: 3 }} name="Medium Risk Cohort" />
            <Line type="monotone" dataKey="Low" stroke="var(--risk-low)" strokeWidth={2} dot={{ r: 3 }} name="Low Risk Cohort" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* WoW Churn Trend */}
        <div className="card">
          <div className="card-title">📉 Week-over-Week Churn Rate</div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={weekly_churn_trend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="week" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
              <YAxis tickFormatter={v => (v * 100).toFixed(0) + '%'} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="churn_rate" stroke="var(--risk-high)" strokeWidth={2} dot={{ r: 3, fill: 'var(--risk-high)' }} name="Churn Rate" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Feature Importance */}
        <div className="card">
          <div className="card-title">🧠 Top Churn Predictors (SHAP)</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={featureData} layout="vertical" margin={{ top: 0, right: 10, left: 110, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
              <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} width={105} />
              <Tooltip />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} name="Importance">
                {featureData.map((_, i) => (
                  <Cell key={i} fill={['var(--accent-blue)', 'var(--accent-purple)', 'var(--accent-cyan)', 'var(--risk-medium)', 'var(--risk-low)', 'var(--risk-high)'][i % 6]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Intervention Effectiveness */}
      <div className="card">
        <div className="card-title">🎯 Intervention Effectiveness This Week</div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Intervention Type</th>
                <th>CTR</th>
                <th>Retention Lift</th>
                <th>Cost per User</th>
                <th>ROI Signal</th>
              </tr>
            </thead>
            <tbody>
              {intervention_effectiveness.map((iv, i) => {
                const roi = iv.retention_lift / iv.cost
                return (
                  <tr key={i}>
                    <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{iv.intervention}</td>
                    <td><span style={{ color: 'var(--accent-purple)', fontWeight: 600 }}>{(iv.ctr * 100).toFixed(0)}%</span></td>
                    <td><span style={{ color: 'var(--risk-low)', fontWeight: 600 }}>+{(iv.retention_lift * 100).toFixed(0)}%</span></td>
                    <td>₹{iv.cost.toFixed(2)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ flex: 1, height: 6, background: 'var(--bg-surface)', borderRadius: 3, overflow: 'hidden', width: 80 }}>
                          <div style={{ width: `${Math.min(roi * 20, 100)}%`, height: '100%', background: 'var(--accent-blue)', borderRadius: 3 }} />
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--accent-blue)' }}>{roi.toFixed(2)}x</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
