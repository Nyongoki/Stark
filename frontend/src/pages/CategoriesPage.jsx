import { useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  Spinner,
  Table,
} from 'react-bootstrap'

import { apiRequest, getErrorMessage } from '../api/client.js'
import CategoryFormModal from '../components/CategoryFormModal.jsx'
import ConfirmationModal from '../components/ConfirmationModal.jsx'
import PageHeader from '../components/PageHeader.jsx'
import useApiCollections from '../hooks/useApiCollections.js'

const ENDPOINTS = ['/categories/', '/transactions/', '/budgets/']

function isCategoryInUse(categoryId, transactions, budgets) {
  return (
    transactions.some((transaction) => transaction.category === categoryId) ||
    budgets.some((budget) => budget.category === categoryId)
  )
}

export default function CategoriesPage() {
  const { collections, isLoading, error, refresh } =
    useApiCollections(ENDPOINTS)
  const categories = collections['/categories/'] || []
  const transactions = collections['/transactions/'] || []
  const budgets = collections['/budgets/'] || []
  const [showForm, setShowForm] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [categoryToDelete, setCategoryToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  function openCreateForm() {
    setEditingCategory(null)
    setShowForm(true)
  }

  function openEditForm(category) {
    setEditingCategory(category)
    setShowForm(true)
  }

  async function deleteCategory() {
    if (!categoryToDelete) {
      return
    }

    setDeleteError('')
    setIsDeleting(true)
    try {
      await apiRequest(`/categories/${categoryToDelete.id}/`, {
        method: 'DELETE',
      })
      setCategoryToDelete(null)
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
        title="Categories"
        description="Organize transactions as income or expenses."
        action={
          <Button onClick={openCreateForm} disabled={isLoading}>
            Add category
          </Button>
        }
      />

      {error && <Alert variant="danger" role="alert">{error}</Alert>}

      <Card className="border-0 shadow-sm">
        <Card.Body className="p-0">
          {isLoading ? (
            <div className="p-4 text-secondary">
              <Spinner size="sm" animation="border" className="me-2" />
              Loading categories...
            </div>
          ) : categories.length === 0 ? (
            <div className="p-4 text-center">
              <h2 className="h5">No categories yet</h2>
              <p className="text-secondary mb-3">
                Add categories to organize income and expenses.
              </p>
              <Button onClick={openCreateForm}>Add category</Button>
            </div>
          ) : (
            <Table responsive hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col" className="ps-4">Category</th>
                  <th scope="col">Type</th>
                  <th scope="col">Usage</th>
                  <th scope="col" className="text-end pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => {
                  const inUse = isCategoryInUse(
                    category.id,
                    transactions,
                    budgets,
                  )

                  return (
                    <tr key={category.id}>
                      <td className="ps-4 fw-semibold">{category.name}</td>
                      <td>
                        <Badge
                          bg={category.type === 'income' ? 'success' : 'warning'}
                          text={category.type === 'expense' ? 'dark' : undefined}
                        >
                          {category.type === 'income' ? 'Income' : 'Expense'}
                        </Badge>
                      </td>
                      <td>
                        {inUse ? (
                          <span className="text-secondary">In use</span>
                        ) : (
                          <span className="text-secondary">Unused</span>
                        )}
                      </td>
                      <td className="text-end pe-4">
                        <div className="d-inline-flex gap-2">
                          <Button
                            variant="outline-primary"
                            size="sm"
                            onClick={() => openEditForm(category)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            disabled={inUse}
                            title={
                              inUse
                                ? 'Categories used by transactions or budgets cannot be deleted.'
                                : 'Delete this category'
                            }
                            onClick={() => {
                              setDeleteError('')
                              setCategoryToDelete(category)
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
        <CategoryFormModal
          show
          category={editingCategory}
          isTypeLocked={
            editingCategory
              ? isCategoryInUse(editingCategory.id, transactions, budgets)
              : false
          }
          onHide={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false)
            refresh()
          }}
        />
      )}

      <ConfirmationModal
        show={Boolean(categoryToDelete)}
        title="Delete category?"
        confirmLabel="Delete category"
        error={deleteError}
        isBusy={isDeleting}
        onCancel={() => setCategoryToDelete(null)}
        onConfirm={deleteCategory}
      >
        <p className="mb-0">
          Delete <strong>{categoryToDelete?.name}</strong>? Categories linked
          to transactions or budgets are protected from deletion.
        </p>
      </ConfirmationModal>
    </>
  )
}
