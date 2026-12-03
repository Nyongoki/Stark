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
import ConfirmationModal from '../components/ConfirmationModal.jsx'
import PageHeader from '../components/PageHeader.jsx'
import TransferFormModal from '../components/TransferFormModal.jsx'
import useApiCollections from '../hooks/useApiCollections.js'
import { formatDate, formatKES } from '../utils/formatters.js'

const ENDPOINTS = ['/transfers/', '/accounts/']

export default function TransfersPage() {
  const { collections, isLoading, error, refresh } =
    useApiCollections(ENDPOINTS)
  const transfers = collections['/transfers/'] || []
  const accounts = collections['/accounts/'] || []
  const [showForm, setShowForm] = useState(false)
  const [editingTransfer, setEditingTransfer] = useState(null)
  const [transferToDelete, setTransferToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const accountNames = new Map(
    accounts.map((account) => [Number(account.id), account.name]),
  )

  function openCreateForm() {
    setEditingTransfer(null)
    setShowForm(true)
  }

  function openEditForm(transfer) {
    setEditingTransfer(transfer)
    setShowForm(true)
  }

  async function deleteTransfer() {
    if (!transferToDelete) {
      return
    }

    setDeleteError('')
    setIsDeleting(true)
    try {
      await apiRequest(`/transfers/${transferToDelete.id}/`, {
        method: 'DELETE',
      })
      setTransferToDelete(null)
      refresh()
    } catch (requestError) {
      setDeleteError(getErrorMessage(requestError))
    } finally {
      setIsDeleting(false)
    }
  }

  const canCreate = accounts.length >= 2

  return (
    <>
      <PageHeader
        title="Transfers"
        description="Move money between your accounts and keep balances in sync."
        action={
          <Button onClick={openCreateForm} disabled={isLoading || !canCreate}>
            New transfer
          </Button>
        }
      />

      {error && <Alert variant="danger" role="alert">{error}</Alert>}
      {!isLoading && !canCreate && (
        <Alert variant="info">
          You need at least two accounts to make a transfer.{' '}
          <Link to="/accounts">Manage accounts</Link>
        </Alert>
      )}

      <Card className="border-0 shadow-sm">
        <Card.Body className="p-0">
          {isLoading ? (
            <div className="p-4 text-secondary">
              <Spinner size="sm" animation="border" className="me-2" />
              Loading transfers...
            </div>
          ) : transfers.length === 0 ? (
            <div className="p-4 text-center">
              <h2 className="h5">No transfers yet</h2>
              <p className="text-secondary mb-3">
                Transfers between your accounts will appear here.
              </p>
              <Button onClick={openCreateForm} disabled={!canCreate}>
                New transfer
              </Button>
            </div>
          ) : (
            <Table responsive hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col" className="ps-4">Date</th>
                  <th scope="col">From</th>
                  <th scope="col">To</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Note</th>
                  <th scope="col" className="text-end pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {transfers.map((transfer) => (
                  <tr key={transfer.id}>
                    <td className="ps-4">{formatDate(transfer.date)}</td>
                    <td>
                      {accountNames.get(Number(transfer.source_account)) ||
                        'Unknown account'}
                    </td>
                    <td>
                      {accountNames.get(Number(transfer.destination_account)) ||
                        'Unknown account'}
                    </td>
                    <td className="fw-semibold">{formatKES(transfer.amount)}</td>
                    <td>{transfer.note || '—'}</td>
                    <td className="text-end pe-4">
                      <div className="d-inline-flex gap-2">
                        <Button
                          variant="outline-primary"
                          size="sm"
                          onClick={() => openEditForm(transfer)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => {
                            setDeleteError('')
                            setTransferToDelete(transfer)
                          }}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      {showForm && (
        <TransferFormModal
          transfer={editingTransfer}
          accounts={accounts}
          onHide={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false)
            refresh()
          }}
        />
      )}

      <ConfirmationModal
        show={Boolean(transferToDelete)}
        title="Delete transfer?"
        confirmLabel="Delete transfer"
        error={deleteError}
        isBusy={isDeleting}
        onCancel={() => setTransferToDelete(null)}
        onConfirm={deleteTransfer}
      >
        <p className="mb-0">
          Delete this transfer? The source and destination account balances
          will be adjusted to reverse it.
        </p>
      </ConfirmationModal>
    </>
  )
}
