import { NavLink, useLocation } from 'react-router-dom'

const navItems = [
  { path: '/', icon: '◈', label: 'Dashboard' },
  { path: '/users', icon: '◉', label: 'User Risk Panel' },
  { path: '/ab-test', icon: '⊞', label: 'A/B Test' },
  { path: '/report', icon: '▤', label: 'Weekly Report' },
]

export default function Sidebar() {
  const location = useLocation()

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">🎯</div>
        <div className="sidebar-brand-text">
          <h1>ChurnSense</h1>
          <p>EdTech Retention AI</p>
        </div>
      </div>

      <nav className="sidebar-nav">
        <span className="sidebar-label">Navigation</span>
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}

        <span className="sidebar-label">System</span>
        <div className="nav-link" style={{ cursor: 'default', opacity: 0.6 }}>
          <span className="nav-icon">⚙</span>
          XGBoost v2.0
        </div>
        <div className="nav-link" style={{ cursor: 'default', opacity: 0.6 }}>
          <span className="nav-icon">◎</span>
          SHAP Explainability
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-badge">
          <div className="sidebar-badge-dot" />
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            API Live · Port 8000
          </span>
        </div>
      </div>
    </aside>
  )
}
