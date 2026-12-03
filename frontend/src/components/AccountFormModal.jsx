import { useState } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'

import { apiRequest, getErrorMessage, getFieldError } from '../api/client.js'
import { formatKES } from '../utils/formatters.js'
import FormField from './FormField.jsx'

export default function AccountFormModal({
  show,
  account,
  onHide,
  onSaved,
}) {
  const [name, setName] = useState(account?.name || '')
  const [openingBalance, setOpeningBalance] = useState('0.00')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setSubmitError('')
    setIsSubmitting(true)

    const isEditing = Boolean(account)
    const path = isEditing ? `/accounts/${account.id}/` : '/accounts/'
    const body = isEditing
      ? { name: name.trim() }
      : { name: name.trim(), balance: openingBalance }

    try {
      await apiRequest(path, {
        method: isEditing ? 'PATCH' : 'POST',
        body,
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
          <Modal.Title>{account ? 'Edit account' : 'Add account'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {submitError && (
            <Alert variant="danger" role="alert">
              {submitError}
            </Alert>
          )}
          <FormField
            id="account-name"
            label="Account name"
            name="name"
            autoComplete="off"
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={getFieldError(errors, 'name')}
            required
          />
          {account ? (
            <Alert variant="light" className="mb-0">
              Current balance: <strong>{formatKES(account.balance)}</strong>. The balance
              is updated by transactions and transfers.
            </Alert>
          ) : (
            <FormField
              id="account-opening-balance"
              label="Opening balance (KES)"
              name="balance"
              type="number"
              step="0.01"
              value={openingBalance}
              onChange={(event) => setOpeningBalance(event.target.value)}
              error={getFieldError(errors, 'balance')}
              required
            />
          )}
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
              : account
                ? 'Save changes'
                : 'Add account'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
