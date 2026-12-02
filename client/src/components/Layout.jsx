import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth.jsx'
import Icon from './Icons.jsx'

const links = [
  { to: '/', label: 'Dashboard', icon: 'home' },
  { to: '/planner', label: 'Planner', icon: 'planner' },
  { to: '/checkin', label: 'Stress Check-in', icon: 'heart' },
  { to: '/analytics', label: 'Analytics', icon: 'chart' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]

const notes = {
  '/planner': 'Dream, plan, achieve ♡',
  '/checkin': 'Breathe. ♡',
  '/analytics': 'Keep going! ♡',
}

export default function Layout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const { pathname } = useLocation()
  const navigate = useNavigate()

  // Close the mobile menu after moving to another page.
  useEffect(() => setOpen(false), [pathname])

  function submitSearch(event) {
    event.preventDefault()
    const term = search.trim()
    navigate(term ? `/planner?q=${encodeURIComponent(term)}` : '/planner')
    setSearch('')
  }

  return (
    <>
      <nav className={`sidebar ${open ? 'open' : ''}`} aria-label="Main">
        <div className="brand">
          <Icon name="logo" size={34} /> Tempo
        </div>
        <div className="nav flex-column flex-nowrap">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end className="nav-link" onClick={() => setOpen(false)}>
              <Icon name={link.icon} /> {link.label}
            </NavLink>
          ))}
          <button type="button" className="nav-link border-0 bg-transparent text-start" onClick={logout}>
            <Icon name="logout" /> Log out
          </button>
        </div>
        <div className="sidebar-note">{notes[pathname] ?? "You've got this! ♡"}</div>
      </nav>
      <button
        type="button"
        className={`sidebar-backdrop ${open ? 'open' : ''}`}
        onClick={() => setOpen(false)}
        aria-label="Close menu"
      />

      <div className="main">
        <div className="main-inner">
          <header className="topbar">
            <button type="button" className="btn btn-soft menu-button" onClick={() => setOpen(true)} aria-label="Open menu">
              <Icon name="menu" />
            </button>
            <form className="search" onSubmit={submitSearch} role="search">
              <Icon name="search" size={18} />
              <input
                className="form-control"
                placeholder="Search tasks..."
                aria-label="Search tasks"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </form>
            <Link to="/settings" className="avatar ms-auto" title={user.name} aria-label="Account settings">
              {user.name.charAt(0).toUpperCase()}
            </Link>
          </header>
          <Outlet />
        </div>
      </div>
    </>
  )
}
