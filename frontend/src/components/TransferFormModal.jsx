import { useState } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'

import { apiRequest, getErrorMessage, getFieldError } from '../api/client.js'
import FormField from './FormField.jsx'
import { getToday } from '../utils/formatters.js'

function getInitialForm(transfer, accounts) {
  return {
    amount: transfer?.amount || '',
    date: transfer?.date || getToday(),
    note: transfer?.note || '',
    source_account: String(transfer?.source_account ?? accounts[0]?.id ?? ''),
    destination_account: String(
      transfer?.destination_account ?? accounts[1]?.id ?? '',
    ),
  }
}

export default function TransferFormModal({
  transfer,
  accounts,
  onHide,
  onSaved,
}) {
  const [form, setForm] = useState(() => getInitialForm(transfer, accounts))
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

    if (form.source_account === form.destination_account) {
      setErrors({ destination_account: 'Choose a different destination account.' })
      return
    }

    setIsSubmitting(true)
    const isEditing = Boolean(transfer)
    const path = isEditing ? `/transfers/${transfer.id}/` : '/transfers/'
    try {
      await apiRequest(path, {
        method: isEditing ? 'PATCH' : 'POST',
        body: {
          ...form,
          source_account: Number(form.source_account),
          destination_account: Number(form.destination_account),
        },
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
          <Modal.Title>{transfer ? 'Edit transfer' : 'New transfer'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {submitError && (
            <Alert variant="danger" role="alert">
              {submitError}
            </Alert>
          )}
          <FormField
            id="transfer-amount"
            label="Amount (KES)"
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            value={form.amount}
            onChange={updateField}
            error={getFieldError(errors, 'amount')}
            required
          />
          <div className="row">
            <div className="col-sm-6">
              <Form.Group controlId="transfer-source" className="mb-3">
                <Form.Label>From account</Form.Label>
                <Form.Select
                  name="source_account"
                  value={form.source_account}
                  onChange={updateField}
                  isInvalid={Boolean(getFieldError(errors, 'source_account'))}
                  required
                >
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </Form.Select>
                {getFieldError(errors, 'source_account') && (
                  <Form.Control.Feedback type="invalid">
                    {getFieldError(errors, 'source_account')}
                  </Form.Control.Feedback>
                )}
              </Form.Group>
            </div>
            <div className="col-sm-6">
              <Form.Group controlId="transfer-destination" className="mb-3">
                <Form.Label>To account</Form.Label>
                <Form.Select
                  name="destination_account"
                  value={form.destination_account}
                  onChange={updateField}
                  isInvalid={Boolean(
                    getFieldError(errors, 'destination_account'),
                  )}
                  required
                >
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </Form.Select>
                {getFieldError(errors, 'destination_account') && (
                  <Form.Control.Feedback type="invalid">
                    {getFieldError(errors, 'destination_account')}
                  </Form.Control.Feedback>
                )}
              </Form.Group>
            </div>
          </div>
          <FormField
            id="transfer-date"
            label="Date"
            name="date"
            type="date"
            value={form.date}
            onChange={updateField}
            error={getFieldError(errors, 'date')}
            required
          />
          <FormField
            id="transfer-note"
            label="Note (optional)"
            name="note"
            maxLength={255}
            value={form.note}
            onChange={updateField}
            error={getFieldError(errors, 'note')}
          />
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
              : transfer
                ? 'Save changes'
                : 'Create transfer'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
