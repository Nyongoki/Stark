import { useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Spinner,
  Table,
} from 'react-bootstrap'
import { Link } from 'react-router-dom'

import { apiRequest, getErrorMessage } from '../api/client.js'
import AccountFormModal from '../components/AccountFormModal.jsx'
import ConfirmationModal from '../components/ConfirmationModal.jsx'
import PageHeader from '../components/PageHeader.jsx'
import useApiCollections from '../hooks/useApiCollections.js'
import { formatKES } from '../utils/formatters.js'

const ENDPOINTS = ['/accounts/', '/transactions/', '/transfers/']

function isAccountInUse(accountId, transactions, transfers) {
  return (
    transactions.some((transaction) => {
      const fundingTransfer = transaction.funding_transfer
      return (
        transaction.account === accountId ||
        fundingTransfer?.source_account === accountId ||
        fundingTransfer?.destination_account === accountId
      )
    }) ||
    transfers.some(
      (transfer) =>
        transfer.source_account === accountId ||
        transfer.destination_account === accountId,
    )
  )
}

export default function AccountsPage() {
  const { collections, isLoading, error, refresh } =
    useApiCollections(ENDPOINTS)
  const accounts = collections['/accounts/'] || []
  const transactions = collections['/transactions/'] || []
  const transfers = collections['/transfers/'] || []
  const [showForm, setShowForm] = useState(false)
  const [editingAccount, setEditingAccount] = useState(null)
  const [accountToDelete, setAccountToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  function openCreateForm() {
    setEditingAccount(null)
    setShowForm(true)
  }

  function openEditForm(account) {
    setEditingAccount(account)
    setShowForm(true)
  }

  async function deleteAccount() {
    if (!accountToDelete) {
      return
    }

    setDeleteError('')
    setIsDeleting(true)
    try {
      await apiRequest(`/accounts/${accountToDelete.id}/`, {
        method: 'DELETE',
      })
      setAccountToDelete(null)
      refresh()
    } catch (requestError) {
      setDeleteError(getErrorMessage(requestError))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Accounts"
        description="Manage the accounts you use to track your money."
        action={
          <Button onClick={openCreateForm} disabled={isLoading}>
            Add account
          </Button>
        }
      />

      {error && <Alert variant="danger" role="alert">{error}</Alert>}

      <Card className="border-0 shadow-sm">
        <Card.Body className="p-0">
          {isLoading ? (
            <div className="p-4 text-secondary">
              <Spinner size="sm" animation="border" className="me-2" />
              Loading accounts...
            </div>
          ) : accounts.length === 0 ? (
            <div className="p-4 text-center">
              <h2 className="h5">No accounts yet</h2>
              <p className="text-secondary mb-3">
                Add your first account to start tracking balances.
              </p>
              <Button onClick={openCreateForm}>Add account</Button>
            </div>
          ) : (
            <Table responsive hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col" className="ps-4">Account</th>
                  <th scope="col">Current balance</th>
                  <th scope="col" className="text-end pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((account) => {
                  const inUse = isAccountInUse(
                    account.id,
                    transactions,
                    transfers,
                  )

                  return (
                    <tr key={account.id}>
                      <td className="ps-4 fw-semibold">{account.name}</td>
                      <td>{formatKES(account.balance)}</td>
                      <td className="text-end pe-4">
                        <div className="d-inline-flex gap-2">
                          <Button
                            as={Link}
                            to={`/transactions?account=${account.id}`}
                            variant="outline-primary"
                            size="sm"
                            aria-label={`View transactions for ${account.name}`}
                          >
                            View
                          </Button>
                          <Button
                            variant="outline-primary"
                            size="sm"
                            onClick={() => openEditForm(account)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            disabled={inUse}
                            title={
                              inUse
                                ? 'Accounts with financial activity cannot be deleted.'
                                : 'Delete this account'
                            }
                            onClick={() => {
                              setDeleteError('')
                              setAccountToDelete(account)
                            }}
                          >
                            Delete
                          </Button>
                        </div>
                        {inUse && (
                          <div className="small text-secondary mt-1">
                            In use
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot className="table-light">
                <tr>
                  <th className="ps-4">Total</th>
                  <th>
                    {formatKES(
                      accounts.reduce(
                        (total, account) => total + Number(account.balance),
                        0,
                      ),
                    )}
                  </th>
                  <th />
                </tr>
              </tfoot>
            </Table>
          )}
        </Card.Body>
      </Card>

      {showForm && (
        <AccountFormModal
          show
          account={editingAccount}
          onHide={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false)
            refresh()
          }}
        />
      )}

      <ConfirmationModal
        show={Boolean(accountToDelete)}
        title="Delete account?"
        confirmLabel="Delete account"
        error={deleteError}
        isBusy={isDeleting}
        onCancel={() => setAccountToDelete(null)}
        onConfirm={deleteAccount}
      >
        <p className="mb-0">
          Delete <strong>{accountToDelete?.name}</strong>? Accounts with
          transactions or transfers are protected from deletion.
        </p>
      </ConfirmationModal>
    </>
  )
}
