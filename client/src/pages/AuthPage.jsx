import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth.jsx'
import Field from '../components/Field.jsx'
import Icon from '../components/Icons.jsx'
import { ErrorBox } from '../components/States.jsx'

// Client-side checks. The server repeats them because it cannot trust the browser.
function validate(form, isSignup) {
  const errors = {}
  if (isSignup && !form.name.trim()) errors.name = 'Please tell us your name'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = 'Enter a valid email address'
  if (!form.password) errors.password = 'Password is required'
  else if (isSignup && form.password.length < 8) errors.password = 'Use at least 8 characters'
  if (isSignup && form.password !== form.confirm) errors.confirm = 'Passwords do not match'
  return errors
}

// One component serves both the login and the signup screen.
export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup'
  const { login, signup } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)

  const bind = (key) => ({
    value: form[key],
    onChange: (e) => setForm({ ...form, [key]: e.target.value }),
    error: errors[key],
  })

  async function submit(event) {
    event.preventDefault()
    const found = validate(form, isSignup)
    setErrors(found)
    setServerError('')
    if (Object.keys(found).length) return

    setSaving(true)
    try {
      const { name, email, password } = form
      if (isSignup) await signup({ name, email, password })
      else await login({ email, password })
      // The router redirects automatically once the user is set.
    } catch (err) {
      setServerError(err.message)
      setSaving(false)
    }
  }

  return (
    <main className="auth-screen">
      <div className="auth-card card-soft">
        <div className="auth-brand">
          <Icon name="logo" size={36} />
          <span>Tempo</span>
        </div>
        <p className="text-center text-muted mb-4">Plan. Focus. Breathe.</p>
        <h1 className="h4 mb-3">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
        <ErrorBox message={serverError} />
        <form onSubmit={submit} noValidate>
          {isSignup && <Field label="Name" autoComplete="name" maxLength={60} {...bind('name')} />}
          <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
          <Field
            label="Password"
            type="password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            {...bind('password')}
          />
          {isSignup && (
            <Field label="Confirm password" type="password" autoComplete="new-password" {...bind('confirm')} />
          )}
          <button type="submit" className="btn btn-primary w-100" disabled={saving}>
            {saving ? 'Please wait...' : isSignup ? 'Sign up' : 'Log in'}
          </button>
        </form>
        <p className="text-center mt-3 mb-0">
          {isSignup ? 'Already have an account? ' : 'New to Tempo? '}
          <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Log in' : 'Sign up'}</Link>
        </p>
      </div>
    </main>
  )
}
