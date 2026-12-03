import { useState } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'

import { apiRequest, getErrorMessage, getFieldError } from '../api/client.js'
import FormField from './FormField.jsx'
import { getCurrentMonth } from '../utils/formatters.js'

function getInitialForm(budget, categories) {
  return {
    amount: budget?.amount || '',
    month: budget?.month || getCurrentMonth(),
    category: String(budget?.category ?? categories[0]?.id ?? ''),
  }
}

export default function BudgetFormModal({
  budget,
  categories,
  onHide,
  onSaved,
}) {
  const [form, setForm] = useState(() => getInitialForm(budget, categories))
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
    setIsSubmitting(true)

    const isEditing = Boolean(budget)
    const path = isEditing ? `/budgets/${budget.id}/` : '/budgets/'
    try {
      await apiRequest(path, {
        method: isEditing ? 'PATCH' : 'POST',
        body: { ...form, category: Number(form.category) },
      })
      onSaved()
    } catch (error) {
      setErrors(error.data || {})
      setSubmitError(getErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal show onHide={onHide} centered>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{budget ? 'Edit budget' : 'Create budget'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {submitError && (
            <Alert variant="danger" role="alert">
              {submitError}
            </Alert>
          )}
          <FormField
            id="budget-month"
            label="Month"
            name="month"
            type="month"
            value={form.month}
            onChange={updateField}
            error={getFieldError(errors, 'month')}
            required
          />
          <FormField
            id="budget-amount"
            label="Budget amount (KES)"
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            value={form.amount}
            onChange={updateField}
            error={getFieldError(errors, 'amount')}
            required
          />
          <Form.Group controlId="budget-category" className="mb-2">
            <Form.Label>Expense category</Form.Label>
            <Form.Select
              name="category"
              value={form.category}
              onChange={updateField}
              isInvalid={Boolean(getFieldError(errors, 'category'))}
              required
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Form.Select>
            {getFieldError(errors, 'category') && (
              <Form.Control.Feedback type="invalid">
                {getFieldError(errors, 'category')}
              </Form.Control.Feedback>
            )}
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-secondary"
            onClick={onHide}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? 'Saving...'
              : budget
                ? 'Save changes'
                : 'Create budget'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
