import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useCurrentUser, useLogout } from '../features/auth/auth-api'
import { ActionButton } from './ActionButton'
import { useAction } from './use-action'

export function AppShell() {
  const { data: user } = useCurrentUser()
  const logout = useAction(useLogout())
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const links: [string, string][] =
    user?.role === 'admin'
      ? [
          ['/dashboard', 'Dashboard'],
          ['/assets', 'Asset ledger'],
          ['/tickets', 'Tickets'],
          ['/admin/users', 'Users'],
          ['/admin/units', 'Units'],
          ['/admin/society', 'Society settings'],
          ['/admin/assets', 'Admin assets'],
        ]
      : [
          ['/dashboard', 'Dashboard'],
          ['/assets', 'Asset ledger'],
          ['/tickets', 'Tickets'],
        ]
  return (
    <div className="app-frame">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <aside className="utility-spine">
        <div className="brand-mark">
          APART<span>CHECK</span>
        </div>
        <p className="spine-label">MAINTENANCE ARTIFACT</p>
        <nav>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to}>
              {label}
            </NavLink>
          ))}
          <NavLink to="/profile">Profile</NavLink>
        </nav>
        <ActionButton
          className="text-button"
          action={logout}
          label="Sign out"
          pendingLabel="Signing out…"
          onActivate={() => logout.run()}
        />
      </aside>
      <div className="mobile-bar">
        <span className="brand-mark">
          APART<span>CHECK</span>
        </span>
        <details
          className="mobile-nav"
          onToggle={(event) => setMobileNavOpen(event.currentTarget.open)}
        >
          <summary>Menu</summary>
          <nav
            className={`t-dropdown${mobileNavOpen ? ' is-open' : ''}`}
            data-origin="top-right"
          >
            {links.map(([to, label]) => (
              <NavLink key={to} to={to}>
                {label}
              </NavLink>
            ))}
            <NavLink to="/profile">Profile</NavLink>
            <ActionButton
              className="text-button"
              action={logout}
              label="Sign out"
              pendingLabel="Signing out…"
              onActivate={() => logout.run()}
            />
          </nav>
        </details>
      </div>
      <main className="work-surface" id="main-content" tabIndex={-1}>
        <header className="surface-header">
          <span>FIELD RECORD / {new Date().getFullYear()}</span>
          <span>{user?.role?.toUpperCase()}</span>
        </header>
        <Outlet />
      </main>
    </div>
  )
}
