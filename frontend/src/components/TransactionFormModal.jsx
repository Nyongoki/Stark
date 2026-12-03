import { useState } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'

import { apiRequest, getErrorMessage, getFieldError } from '../api/client.js'
import FormField from './FormField.jsx'
import { formatKES, getToday } from '../utils/formatters.js'

function getAvailableBalance(account, transaction, categories) {
  let balance = Number(account?.balance || 0)
  if (!transaction || !account) {
    return balance
  }

  const accountId = Number(account.id)
  const transactionAccountId = Number(transaction.account)
  const fundingTransfer = transaction.funding_transfer

  if (fundingTransfer) {
    const fundingAmount = Number(fundingTransfer.amount)
    if (Number(fundingTransfer.source_account) === accountId) {
      balance += fundingAmount
    }
    if (Number(fundingTransfer.destination_account) === accountId) {
      balance -= fundingAmount
    }
  }

  if (
    transaction.external_debt &&
    transactionAccountId === accountId
  ) {
    balance -= Number(transaction.external_debt.amount)
  }

  if (transactionAccountId === accountId) {
    const oldCategory = categories.find(
      (category) => Number(category.id) === Number(transaction.category),
    )
    const oldAmount = Number(transaction.amount)
    balance += oldCategory?.type === 'expense' ? oldAmount : -oldAmount
  }

  return balance
}

function getInitialForm(transaction, accounts, categories) {
  return {
    amount: transaction?.amount || '',
    date: transaction?.date || getToday(),
    note: transaction?.note || '',
    account: String(transaction?.account ?? accounts[0]?.id ?? ''),
    category: String(transaction?.category ?? categories[0]?.id ?? ''),
    fundingChoice: transaction?.funding_transfer
      ? 'account'
      : transaction?.external_debt
        ? 'external'
        : '',
    fundingAccount: String(
      transaction?.funding_transfer?.source_account ?? '',
    ),
    externalLender: transaction?.external_debt?.lender || '',
  }
}

export default function TransactionFormModal({
  transaction,
  accounts,
  categories,
  onHide,
  onSaved,
}) {
  const [form, setForm] = useState(() =>
    getInitialForm(transaction, accounts, categories),
  )
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const selectedAccount = accounts.find(
    (account) => Number(account.id) === Number(form.account),
  )
  const selectedCategory = categories.find(
    (category) => Number(category.id) === Number(form.category),
  )
  const availableBalance = getAvailableBalance(
    selectedAccount,
    transaction,
    categories,
  )
  const shortfall =
    selectedCategory?.type === 'expense' &&
    Number(form.amount) > availableBalance
      ? Number(form.amount) - availableBalance
      : 0

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setSubmitError('')

    if (shortfall > 0 && !form.fundingChoice) {
      setErrors({
        fundingChoice: 'Choose how to cover the expense shortfall.',
      })
      return
    }
    if (
      shortfall > 0 &&
      form.fundingChoice === 'account' &&
      (!form.fundingAccount ||
        Number(form.fundingAccount) === Number(form.account))
    ) {
      setErrors({
        fundingAccount: 'Choose another account to cover the shortfall.',
      })
      return
    }
    if (
      shortfall > 0 &&
      form.fundingChoice === 'external' &&
      !form.externalLender.trim()
    ) {
      setErrors({ externalLender: 'Enter the name of the lender.' })
      return
    }

    setIsSubmitting(true)
    const isEditing = Boolean(transaction)
    const path = isEditing
      ? `/transactions/${transaction.id}/`
      : '/transactions/'
    const body = {
      amount: form.amount,
      date: form.date,
      note: form.note,
      account: Number(form.account),
      category: Number(form.category),
    }

    if (shortfall > 0 && form.fundingChoice === 'account') {
      body.funding_account = Number(form.fundingAccount)
    }
    if (shortfall > 0 && form.fundingChoice === 'external') {
      body.external_lender = form.externalLender.trim()
    }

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
    <Modal show onHide={onHide} centered size="lg">
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>
            {transaction ? 'Edit transaction' : 'Add transaction'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {submitError && (
            <Alert variant="danger" role="alert">
              {submitError}
            </Alert>
          )}
          <div className="row">
            <div className="col-md-6">
              <FormField
                id="transaction-amount"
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
            </div>
            <div className="col-md-6">
              <FormField
                id="transaction-date"
                label="Date"
                name="date"
                type="date"
                value={form.date}
                onChange={updateField}
                error={getFieldError(errors, 'date')}
                required
              />
            </div>
          </div>
          <Form.Group controlId="transaction-account" className="mb-3">
            <Form.Label>Account</Form.Label>
            <Form.Select
              name="account"
              value={form.account}
              onChange={updateField}
              isInvalid={Boolean(getFieldError(errors, 'account'))}
              required
            >
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} — {formatKES(account.balance)}
                </option>
              ))}
            </Form.Select>
            {getFieldError(errors, 'account') && (
              <Form.Control.Feedback type="invalid">
                {getFieldError(errors, 'account')}
              </Form.Control.Feedback>
            )}
          </Form.Group>
          <Form.Group controlId="transaction-category" className="mb-3">
            <Form.Label>Category</Form.Label>
            <Form.Select
              name="category"
              value={form.category}
              onChange={updateField}
              isInvalid={Boolean(getFieldError(errors, 'category'))}
              required
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name} ({category.type})
                </option>
              ))}
            </Form.Select>
            {getFieldError(errors, 'category') && (
              <Form.Control.Feedback type="invalid">
                {getFieldError(errors, 'category')}
              </Form.Control.Feedback>
            )}
          </Form.Group>
          <FormField
            id="transaction-note"
            label="Note (optional)"
            name="note"
            as="textarea"
            rows={2}
            maxLength={255}
            value={form.note}
            onChange={updateField}
            error={getFieldError(errors, 'note')}
          />

          {shortfall > 0 && (
            <div className="border rounded-3 p-3 mt-4">
              <h3 className="h6 fw-bold">Cover the expense shortfall</h3>
              <p className="small text-secondary">
                This expense is {formatKES(shortfall)} more than the available
                balance in {selectedAccount?.name}.
              </p>
              <Form.Check
                type="radio"
                name="fundingChoice"
                id="funding-choice-account"
                label="Transfer the shortfall from another account"
                value="account"
                checked={form.fundingChoice === 'account'}
                onChange={updateField}
                isInvalid={Boolean(getFieldError(errors, 'fundingChoice'))}
              />
              <Form.Check
                type="radio"
                name="fundingChoice"
                id="funding-choice-external"
                label="Record money from an external lender as debt"
                value="external"
                checked={form.fundingChoice === 'external'}
                onChange={updateField}
                className="mt-2"
              />
              {getFieldError(errors, 'fundingChoice') && (
                <div className="text-danger small mt-1">
                  {getFieldError(errors, 'fundingChoice')}
                </div>
              )}
              {form.fundingChoice === 'account' && (
                <Form.Group
                  controlId="transaction-funding-account"
                  className="mt-3"
                >
                  <Form.Label>Funding account</Form.Label>
                  <Form.Select
                    name="fundingAccount"
                    value={
                      Number(form.fundingAccount) === Number(form.account)
                        ? ''
                        : form.fundingAccount
                    }
                    onChange={updateField}
                    isInvalid={Boolean(
                      getFieldError(errors, 'funding_account') ||
                        getFieldError(errors, 'fundingAccount'),
                    )}
                    required
                  >
                    <option value="">Choose an account</option>
                    {accounts
                      .filter(
                        (account) =>
                          Number(account.id) !== Number(form.account),
                      )
                      .map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.name} — {formatKES(account.balance)}
                        </option>
                      ))}
                  </Form.Select>
                  {(getFieldError(errors, 'funding_account') ||
                    getFieldError(errors, 'fundingAccount')) && (
                    <Form.Control.Feedback type="invalid">
                      {getFieldError(errors, 'funding_account') ||
                        getFieldError(errors, 'fundingAccount')}
                    </Form.Control.Feedback>
                  )}
                </Form.Group>
              )}
              {form.fundingChoice === 'external' && (
                <FormField
                  id="transaction-external-lender"
                  label="Lender name"
                  name="externalLender"
                  maxLength={120}
                  value={form.externalLender}
                  onChange={updateField}
                  error={
                    getFieldError(errors, 'external_lender') ||
                    getFieldError(errors, 'externalLender')
                  }
                  required
                />
              )}
            </div>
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
              : transaction
                ? 'Save changes'
                : 'Add transaction'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
