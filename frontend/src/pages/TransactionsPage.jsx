import { useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  Form,
  Spinner,
  Table,
} from 'react-bootstrap'
import { Link, useSearchParams } from 'react-router-dom'

import { apiRequest, getErrorMessage } from '../api/client.js'
import ConfirmationModal from '../components/ConfirmationModal.jsx'
import PageHeader from '../components/PageHeader.jsx'
import TransactionFormModal from '../components/TransactionFormModal.jsx'
import useApiCollections from '../hooks/useApiCollections.js'
import { formatDate, formatKES } from '../utils/formatters.js'

const ENDPOINTS = ['/transactions/', '/accounts/', '/categories/']

export default function TransactionsPage() {
  const { collections, isLoading, error, refresh } =
    useApiCollections(ENDPOINTS)
  const [searchParams] = useSearchParams()
  const accountFilter = searchParams.get('account')
  const transactions = collections['/transactions/'] || []
  const accounts = collections['/accounts/'] || []
  const categories = collections['/categories/'] || []
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState(null)
  const [transactionToDelete, setTransactionToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  const accountNames = new Map(
    accounts.map((account) => [Number(account.id), account.name]),
  )
  const accountFilterId =
    accountFilter === null ? null : Number(accountFilter)
  const selectedAccount = accounts.find(
    (account) => Number(account.id) === accountFilterId,
  )
  const categoriesById = new Map(
    categories.map((category) => [Number(category.id), category]),
  )
  const filteredTransactions = (() => {
    const query = search.trim().toLowerCase()
    return [...transactions]
      .sort(
        (left, right) =>
          Date.parse(right.created_at) - Date.parse(left.created_at),
      )
      .filter((transaction) => {
        if (
          accountFilterId !== null &&
          Number(transaction.account) !== accountFilterId
        ) {
          return false
        }
        if (!query) {
          return true
        }
        const category = categoriesById.get(Number(transaction.category))
        const accountName = accountNames.get(Number(transaction.account))
        return [
          transaction.note,
          transaction.date,
          category?.name,
          category?.type,
          accountName,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query))
      })
  })()

  function openCreateForm() {
    setEditingTransaction(null)
    setShowForm(true)
  }

  function openEditForm(transaction) {
    setEditingTransaction(transaction)
    setShowForm(true)
  }

  async function deleteTransaction() {
    if (!transactionToDelete) {
      return
    }

    setDeleteError('')
    setIsDeleting(true)
    try {
      await apiRequest(`/transactions/${transactionToDelete.id}/`, {
        method: 'DELETE',
      })
      setTransactionToDelete(null)
      refresh()
    } catch (requestError) {
      setDeleteError(getErrorMessage(requestError))
    } finally {
      setIsDeleting(false)
    }
  }

  const canCreate = accounts.length > 0 && categories.length > 0

  return (
    <>
      <PageHeader
        title={
          selectedAccount
            ? `${selectedAccount.name} transactions`
            : 'Transactions'
        }
        description="Record and review income and expenses across your accounts."
        action={
          <Button onClick={openCreateForm} disabled={isLoading || !canCreate}>
            Add transaction
          </Button>
        }
      />

      {error && <Alert variant="danger" role="alert">{error}</Alert>}
      {!isLoading && !canCreate && (
        <Alert variant="info">
          Create at least one account and one category before adding
          transactions.{' '}
          <Link to="/accounts">Accounts</Link>
          {' · '}
          <Link to="/categories">Categories</Link>
        </Alert>
      )}

      <Card className="border-0 shadow-sm">
        <Card.Body className="p-0">
          {isLoading ? (
            <div className="p-4 text-secondary">
              <Spinner size="sm" animation="border" className="me-2" />
              Loading transactions...
            </div>
          ) : transactions.length === 0 && accountFilter === null ? (
            <div className="p-4 text-center">
              <h2 className="h5">No transactions yet</h2>
              <p className="text-secondary mb-3">
                Add your first transaction to start tracking activity.
              </p>
              <Button onClick={openCreateForm} disabled={!canCreate}>
                Add transaction
              </Button>
            </div>
          ) : (
            <>
              <div className="p-3 p-md-4 border-bottom">
                <Form.Control
                  type="search"
                  aria-label="Search transactions"
                  placeholder="Search by note, date, account, or category"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              {filteredTransactions.length === 0 ? (
                <div className="p-4 text-center text-secondary">
                  {accountFilter !== null && !search.trim()
                    ? `No transactions recorded for ${
                        selectedAccount?.name || 'this account'
                      } yet.`
                    : 'No transactions match that search.'}
                </div>
              ) : (
                <Table responsive hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th scope="col" className="ps-4">Date</th>
                      <th scope="col">Category</th>
                      <th scope="col">Account</th>
                      <th scope="col">Amount</th>
                      <th scope="col">Funding</th>
                      <th scope="col" className="text-end pe-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.map((transaction) => {
                      const category = categoriesById.get(
                        Number(transaction.category),
                      )
                      const isIncome = category?.type === 'income'
                      const fundingLabel = transaction.external_debt
                        ? `Debt: ${transaction.external_debt.lender}`
                        : transaction.funding_transfer
                          ? `From ${
                              accountNames.get(
                                Number(
                                  transaction.funding_transfer.source_account,
                                ),
                              ) || 'another account'
                            }`
                          : '—'

                      return (
                        <tr key={transaction.id}>
                          <td className="ps-4">{formatDate(transaction.date)}</td>
                          <td>
                            <div className="fw-semibold">
                              {category?.name || 'Unknown category'}
                            </div>
                            <div className="small text-secondary">
                              {transaction.note || 'No note'}
                            </div>
                          </td>
                          <td>
                            {accountNames.get(Number(transaction.account)) ||
                              'Unknown account'}
                          </td>
                          <td
                            className={
                              isIncome ? 'text-success fw-semibold' : 'fw-semibold'
                            }
                          >
                            {isIncome ? '+' : '−'}
                            {formatKES(transaction.amount)}
                          </td>
                          <td>
                            {transaction.external_debt ? (
                              <Badge bg="warning" text="dark">{fundingLabel}</Badge>
                            ) : transaction.funding_transfer ? (
                              <Badge bg="info" text="dark">{fundingLabel}</Badge>
                            ) : (
                              <span className="text-secondary">{fundingLabel}</span>
                            )}
                          </td>
                          <td className="text-end pe-4">
                            <div className="d-inline-flex gap-2">
                              <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => openEditForm(transaction)}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="outline-danger"
                                size="sm"
                                onClick={() => {
                                  setDeleteError('')
                                  setTransactionToDelete(transaction)
                                }}
                              >
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </Table>
              )}
            </>
          )}
        </Card.Body>
      </Card>

      {showForm && (
        <TransactionFormModal
          transaction={editingTransaction}
          accounts={accounts}
          categories={categories}
          onHide={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false)
            refresh()
          }}
        />
      )}

      <ConfirmationModal
        show={Boolean(transactionToDelete)}
        title="Delete transaction?"
        confirmLabel="Delete transaction"
        error={deleteError}
        isBusy={isDeleting}
        onCancel={() => setTransactionToDelete(null)}
        onConfirm={deleteTransaction}
      >
        <p className="mb-0">
          Delete this transaction? Any shortfall funding and account balance
          changes linked to it will also be reversed.
        </p>
      </ConfirmationModal>
    </>
  )
}
