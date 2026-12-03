import { useState } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { getErrorMessage, getFieldError } from '../api/client.js'
import AuthPageShell from '../components/AuthPageShell.jsx'
import FormField from '../components/FormField.jsx'
import { useAuth } from '../context/useAuth.js'

export default function LoginPage() {
  const { login, sessionError, clearSessionError } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setSubmitError('')
    clearSessionError()
    setIsSubmitting(true)

    try {
      await login(email, password)
      const destination = location.state?.from?.pathname || '/dashboard'
      navigate(destination, { replace: true })
    } catch (error) {
      setErrors(error.data || {})
      setSubmitError(getErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  const notice = location.state?.notice

  return (
    <AuthPageShell
      title="Welcome back"
      description="Sign in to continue to your finance workspace."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to="/register" className="fw-semibold text-decoration-none">
            Create one
          </Link>
        </>
      }
    >
      {notice && (
        <Alert variant={location.state?.noticeVariant || 'success'}>
          {notice}
        </Alert>
      )}
      {sessionError && (
        <Alert variant="warning" role="alert">
          {sessionError}
        </Alert>
      )}
      {submitError && (
        <Alert variant="danger" role="alert">
          {submitError}
        </Alert>
      )}
      <Form onSubmit={handleSubmit}>
        <FormField
          id="login-email"
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={getFieldError(errors, 'email')}
          required
        />
        <FormField
          id="login-password"
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={getFieldError(errors, 'password')}
          required
        />
        <Button
          className="w-100 mt-2"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </Button>
      </Form>
    </AuthPageShell>
  )
}
