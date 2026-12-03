import { useState } from 'react'
import {
  Alert,
  Button,
  Card,
  ProgressBar,
  Spinner,
  Table,
} from 'react-bootstrap'
import { Link } from 'react-router-dom'

import { apiRequest, getErrorMessage } from '../api/client.js'
import BudgetFormModal from '../components/BudgetFormModal.jsx'
import ConfirmationModal from '../components/ConfirmationModal.jsx'
import PageHeader from '../components/PageHeader.jsx'
import useApiCollections from '../hooks/useApiCollections.js'
import { formatKES } from '../utils/formatters.js'

const ENDPOINTS = ['/budgets/', '/categories/']

export default function BudgetsPage() {
  const { collections, isLoading, error, refresh } =
    useApiCollections(ENDPOINTS)
  const budgets = collections['/budgets/'] || []
  const allCategories = collections['/categories/'] || []
  const categories = allCategories.filter(
    (category) => category.type === 'expense',
  )
  const categoriesById = new Map(
    allCategories.map((category) => [Number(category.id), category.name]),
  )
  const sortedBudgets = [...budgets].sort((left, right) =>
    right.month.localeCompare(left.month),
  )
  const [showForm, setShowForm] = useState(false)
  const [editingBudget, setEditingBudget] = useState(null)
  const [budgetToDelete, setBudgetToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  function openCreateForm() {
    setEditingBudget(null)
    setShowForm(true)
  }

  function openEditForm(budget) {
    setEditingBudget(budget)
    setShowForm(true)
  }

  async function deleteBudget() {
    if (!budgetToDelete) {
      return
    }

    setDeleteError('')
    setIsDeleting(true)
    try {
      await apiRequest(`/budgets/${budgetToDelete.id}/`, {
        method: 'DELETE',
      })
      setBudgetToDelete(null)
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
        title="Budgets"
        description="Set monthly limits for your expense categories."
        action={
          <Button
            onClick={openCreateForm}
            disabled={isLoading || categories.length === 0}
          >
            Create budget
          </Button>
        }
      />

      {error && <Alert variant="danger" role="alert">{error}</Alert>}
      {!isLoading && categories.length === 0 && (
        <Alert variant="info">
          Add an expense category before creating a budget.{' '}
          <Link to="/categories">Manage categories</Link>
        </Alert>
      )}

      <Card className="border-0 shadow-sm">
        <Card.Body className="p-0">
          {isLoading ? (
            <div className="p-4 text-secondary">
              <Spinner size="sm" animation="border" className="me-2" />
              Loading budgets...
            </div>
          ) : budgets.length === 0 ? (
            <div className="p-4 text-center">
              <h2 className="h5">No budgets yet</h2>
              <p className="text-secondary mb-3">
                Create a monthly budget to keep an eye on spending.
              </p>
              <Button
                onClick={openCreateForm}
                disabled={categories.length === 0}
              >
                Create budget
              </Button>
            </div>
          ) : (
            <Table responsive hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col" className="ps-4">Month</th>
                  <th scope="col">Category</th>
                  <th scope="col">Budget</th>
                  <th scope="col">Spent</th>
                  <th scope="col">Remaining</th>
                  <th scope="col">Used</th>
                  <th scope="col" className="text-end pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedBudgets.map((budget) => {
                  const percent = Number(budget.percent_used)
                  const progressVariant =
                    percent >= 100 ? 'danger' : percent >= 75 ? 'warning' : 'success'

                  return (
                    <tr key={budget.id}>
                      <td className="ps-4">{budget.month}</td>
                      <td>
                        {categoriesById.get(Number(budget.category)) ||
                          'Unknown category'}
                      </td>
                      <td>{formatKES(budget.amount)}</td>
                      <td>{formatKES(budget.spent)}</td>
                      <td
                        className={
                          Number(budget.remaining) < 0
                            ? 'text-danger fw-semibold'
                            : ''
                        }
                      >
                        {formatKES(budget.remaining)}
                      </td>
                      <td style={{ minWidth: '9rem' }}>
                        <div className="small mb-1">
                          {Number.isFinite(percent) ? `${percent.toFixed(1)}%` : '—'}
                        </div>
                        <ProgressBar
                          now={Number.isFinite(percent) ? Math.min(percent, 100) : 0}
                          variant={progressVariant}
                          aria-label={`${percent}% of budget used`}
                        />
                      </td>
                      <td className="text-end pe-4">
                        <div className="d-inline-flex gap-2">
                          <Button
                            variant="outline-primary"
                            size="sm"
                            onClick={() => openEditForm(budget)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            onClick={() => {
                              setDeleteError('')
                              setBudgetToDelete(budget)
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
        </Card.Body>
      </Card>

      {showForm && (
        <BudgetFormModal
          budget={editingBudget}
          categories={categories}
          onHide={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false)
            refresh()
          }}
        />
      )}

      <ConfirmationModal
        show={Boolean(budgetToDelete)}
        title="Delete budget?"
        confirmLabel="Delete budget"
        error={deleteError}
        isBusy={isDeleting}
        onCancel={() => setBudgetToDelete(null)}
        onConfirm={deleteBudget}
      >
        <p className="mb-0">
          Delete the {budgetToDelete?.month} budget for{' '}
          {categoriesById.get(Number(budgetToDelete?.category)) || 'this category'}?
        </p>
      </ConfirmationModal>
    </>
  )
}
