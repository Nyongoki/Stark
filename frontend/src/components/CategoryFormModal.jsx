import { useState } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'

import { apiRequest, getErrorMessage, getFieldError } from '../api/client.js'
import FormField from './FormField.jsx'

export default function CategoryFormModal({
  show,
  category,
  isTypeLocked,
  onHide,
  onSaved,
}) {
  const [name, setName] = useState(category?.name || '')
  const [type, setType] = useState(category?.type || 'expense')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setSubmitError('')
    setIsSubmitting(true)

    const isEditing = Boolean(category)
    const path = isEditing ? `/categories/${category.id}/` : '/categories/'

    try {
      await apiRequest(path, {
        method: isEditing ? 'PATCH' : 'POST',
        body: { name: name.trim(), type },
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
    <Modal show={show} onHide={onHide} centered>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>
            {category ? 'Edit category' : 'Add category'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {submitError && (
            <Alert variant="danger" role="alert">
              {submitError}
            </Alert>
          )}
          <FormField
            id="category-name"
            label="Category name"
            name="name"
            autoComplete="off"
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={getFieldError(errors, 'name')}
            required
          />
          <Form.Group controlId="category-type" className="mb-2">
            <Form.Label>Type</Form.Label>
            <Form.Select
              name="type"
              value={type}
              onChange={(event) => setType(event.target.value)}
              isInvalid={Boolean(getFieldError(errors, 'type'))}
              disabled={Boolean(category && isTypeLocked)}
              required
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </Form.Select>
            {getFieldError(errors, 'type') && (
              <Form.Control.Feedback type="invalid">
                {getFieldError(errors, 'type')}
              </Form.Control.Feedback>
            )}
            {category && isTypeLocked && (
              <Form.Text className="text-muted">
                Type cannot be changed while this category is used by a
                transaction or budget.
              </Form.Text>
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
              : category
                ? 'Save changes'
                : 'Add category'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
