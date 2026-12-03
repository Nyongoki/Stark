import { useState } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'

import { getErrorMessage, getFieldError } from '../api/client.js'
import AuthPageShell from '../components/AuthPageShell.jsx'
import FormField from '../components/FormField.jsx'
import { useAuth } from '../context/useAuth.js'

const initialForm = {
  email: '',
  first_name: '',
  last_name: '',
  password: '',
  password_confirm: '',
}

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setSubmitError('')

    if (form.password !== form.password_confirm) {
      setErrors({ password_confirm: 'The passwords do not match.' })
      return
    }

    setIsSubmitting(true)
    try {
      await register(form)
      navigate('/login', {
        replace: true,
        state: { notice: 'Your account has been created. Please sign in.' },
      })
    } catch (error) {
      setErrors(error.data || {})
      setSubmitError(getErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthPageShell
      title="Create your account"
      description="Get started with a clear view of your finances."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="fw-semibold text-decoration-none">
            Sign in
          </Link>
        </>
      }
    >
      {submitError && (
        <Alert variant="danger" role="alert">
          {submitError}
        </Alert>
      )}
      <Form onSubmit={handleSubmit}>
        <FormField
          id="register-email"
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          value={form.email}
          onChange={updateField}
          error={getFieldError(errors, 'email')}
          required
        />
        <div className="row">
          <div className="col-sm-6">
            <FormField
              id="register-first-name"
              label="First name"
              type="text"
              name="first_name"
              autoComplete="given-name"
              value={form.first_name}
              onChange={updateField}
              error={getFieldError(errors, 'first_name')}
            />
          </div>
          <div className="col-sm-6">
            <FormField
              id="register-last-name"
              label="Last name"
              type="text"
              name="last_name"
              autoComplete="family-name"
              value={form.last_name}
              onChange={updateField}
              error={getFieldError(errors, 'last_name')}
            />
          </div>
        </div>
        <FormField
          id="register-password"
          label="Password"
          type="password"
          name="password"
          autoComplete="new-password"
          value={form.password}
          onChange={updateField}
          error={getFieldError(errors, 'password')}
          required
        />
        <FormField
          id="register-password-confirm"
          label="Confirm password"
          type="password"
          name="password_confirm"
          autoComplete="new-password"
          value={form.password_confirm}
          onChange={updateField}
          error={getFieldError(errors, 'password_confirm')}
          required
        />
        <Button
          className="w-100 mt-2"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </Button>
      </Form>
    </AuthPageShell>
  )
}
