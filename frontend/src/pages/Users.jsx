import { useEffect, useState, useCallback } from 'react'
import { getUsers } from '../api/client'
import RiskBadge from '../components/RiskBadge'

const FEATURE_LABELS = {
  days_since_last_login: 'Days since login',
  lessons_completed_rate: 'Lesson completion dropped',
  assignment_submit_rate: 'Low assignment submission',
  quiz_avg_score: 'Low quiz performance',
  streak_broken_count: 'Streak frequently broken',
  sessions_last_7_days: 'Low 7-day sessions',
  completion_velocity_change: 'Completion velocity declining',
  forum_posts_count: 'Low forum engagement',
  content_type_diversity: 'Low content diversity',
  time_in_app_last_7d: 'Low time in app',
  engagement_drop_rate: 'High engagement drop rate',
  login_frequency_score: 'Low login frequency',
}

function SHAPItem({ item }) {
  const isUp = item.direction === '↑ risk'
  const pct = Math.min(Math.abs(item.shap_value) * 300, 100)
  const label = FEATURE_LABELS[item.feature] || item.feature.replace(/_/g, ' ')
  return (
    <div className="shap-item">
      <div className="shap-header">
        <span className="shap-feature">{label}</span>
        <span className={`shap-dir ${isUp ? 'up' : 'down'}`}>{item.direction}</span>
      </div>
      <div className="shap-bar-bg">
        <div className={`shap-bar-fill ${isUp ? 'up' : 'down'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function InterventionIcon({ tier }) {
  return { High: '🚨', Medium: '📬', Low: '🏅' }[tier] || '💡'
}

export default function Users() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)

  const fetchUsers = useCallback(() => {
    setLoading(true)
    const params = {
      page,
      page_size: 15,
      sort_by: 'risk_score',
      sort_order: 'desc',
    }
    if (filter !== 'All') params.risk_tier = filter
    if (search) params.search = search

    getUsers(params)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [page, filter, search])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const tiers = ['All', 'High', 'Medium', 'Low']

  return (
    <div>
      <div className="page-header">
        <h2>◉ User Risk Panel</h2>
        <p>All users scored by XGBoost · Click a row to see SHAP explanation + intervention</p>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-bar">
          <span style={{ color: 'var(--text-muted)' }}>🔍</span>
          <input
            placeholder="Search user ID…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
        {tiers.map(t => (
          <button
            key={t}
            className={`filter-chip ${t} ${filter === t ? 'active' : ''}`}
            onClick={() => { setFilter(t); setPage(1) }}
          >
            {t === 'All' ? '⬡ All' : t === 'High' ? '● High' : t === 'Medium' ? '◐ Medium' : '○ Low'}
          </button>
        ))}
        {data && (
          <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 'auto' }}>
            {data.total} users · Page {data.page}/{data.total_pages}
          </span>
        )}
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Table */}
        <div>
          {loading ? (
            <div className="loading-state" style={{ padding: 40 }}>
              <div className="spinner" />
            </div>
          ) : (
            <>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>User ID</th>
                      <th>Risk Score</th>
                      <th>Tier</th>
                      <th>Days Since Login</th>
                      <th>Lesson %</th>
                      <th>Quiz Avg</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.users?.map(u => (
                      <tr
                        key={u.user_id}
                        onClick={() => setSelectedUser(u)}
                        style={{
                          cursor: 'pointer',
                          background: selectedUser?.user_id === u.user_id ? 'var(--accent-blue-dim)' : undefined,
                        }}
                      >
                        <td style={{ fontFamily: 'monospace', color: 'var(--text-primary)', fontSize: 12 }}>{u.user_id}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{
                              height: 6, width: 60, background: 'var(--bg-surface)', borderRadius: 3, overflow: 'hidden'
                            }}>
                              <div style={{
                                height: '100%',
                                width: `${u.risk_score}%`,
                                background: u.risk_tier === 'High' ? 'var(--risk-high)' : u.risk_tier === 'Medium' ? 'var(--risk-medium)' : 'var(--risk-low)',
                                borderRadius: 3,
                              }} />
                            </div>
                            <span style={{ fontSize: 12, fontWeight: 600 }}>{u.risk_score}</span>
                          </div>
                        </td>
                        <td><RiskBadge tier={u.risk_tier} /></td>
                        <td style={{ color: u.days_since_last_login > 7 ? 'var(--risk-high)' : 'var(--text-secondary)' }}>
                          {u.days_since_last_login}d
                        </td>
                        <td>{(u.lessons_completed_rate * 100).toFixed(0)}%</td>
                        <td>{u.quiz_avg_score.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="pagination">
                <button className="page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹</button>
                {[...Array(Math.min(5, data?.total_pages || 1))].map((_, i) => {
                  const n = i + 1
                  return (
                    <button key={n} className={`page-btn ${page === n ? 'active' : ''}`} onClick={() => setPage(n)}>
                      {n}
                    </button>
                  )
                })}
                {data?.total_pages > 5 && <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>…</span>}
                <button className="page-btn" onClick={() => setPage(p => Math.min(data?.total_pages || 1, p + 1))} disabled={page === data?.total_pages}>›</button>
              </div>
            </>
          )}
        </div>

        {/* Detail Panel */}
        <div>
          {selectedUser ? (
            <div className="card" style={{ position: 'sticky', top: 32 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div>
                  <p style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--accent-blue)', marginBottom: 4 }}>{selectedUser.user_id}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <RiskBadge tier={selectedUser.risk_tier} />
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: selectedUser.risk_tier === 'High' ? 'var(--risk-high)' : selectedUser.risk_tier === 'Medium' ? 'var(--risk-medium)' : 'var(--risk-low)' }}>
                      {selectedUser.risk_score}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>/ 100</span>
                  </div>
                </div>
                <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={() => setSelectedUser(null)}>✕</button>
              </div>

              {/* SHAP Explainability */}
              <div className="card-title" style={{ marginBottom: 12 }}>🧠 Why Is This User At Risk?</div>
              {selectedUser.shap_top3?.length > 0 ? (
                <div className="shap-panel" style={{ marginBottom: 20 }}>
                  {selectedUser.shap_top3.map((item, i) => (
                    <SHAPItem key={i} item={item} />
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)', fontSize: 12, marginBottom: 16 }}>SHAP data not available</p>
              )}

              {/* Intervention */}
              <div className="card-title" style={{ marginBottom: 12 }}>🎯 Recommended Intervention</div>
              <div className="intervention-card" style={{ marginBottom: 20 }}>
                <div className="intervention-icon"><InterventionIcon tier={selectedUser.risk_tier} /></div>
                <div className="intervention-body">
                  <h4>{selectedUser.intervention}</h4>
                  <p>Based on risk tier · Send within 24 hours for max impact</p>
                </div>
              </div>

              {/* Metrics */}
              <div className="card-title" style={{ marginBottom: 12 }}>📋 User Behavioural Signals</div>
              <div className="metric-row">
                <span className="metric-row-label">Sessions (7d)</span>
                <span className="metric-row-value">{selectedUser.sessions_last_7_days}</span>
              </div>
              <div className="metric-row">
                <span className="metric-row-label">Churn Probability</span>
                <span className="metric-row-value" style={{ color: 'var(--risk-high)' }}>{(selectedUser.churn_probability * 100).toFixed(1)}%</span>
              </div>
              <div className="metric-row">
                <span className="metric-row-label">Quiz Average</span>
                <span className="metric-row-value">{selectedUser.quiz_avg_score?.toFixed(1)}</span>
              </div>
              <div className="metric-row">
                <span className="metric-row-label">Actual Churned</span>
                <span className="metric-row-value" style={{ color: selectedUser.churned ? 'var(--risk-high)' : 'var(--risk-low)' }}>
                  {selectedUser.churned ? 'Yes ✗' : 'No ✓'}
                </span>
              </div>
            </div>
          ) : (
            <div className="card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
              <p style={{ fontSize: 32, marginBottom: 12 }}>👆</p>
              <p>Select a user to view their SHAP explanation and recommended intervention</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
