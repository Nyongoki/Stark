import { Alert, Card, Spinner, Table } from 'react-bootstrap'

import PageHeader from '../components/PageHeader.jsx'
import useApiCollections from '../hooks/useApiCollections.js'
import { formatDate, formatKES } from '../utils/formatters.js'

const ENDPOINTS = ['/debts/', '/accounts/']

export default function ExternalDebtsPage() {
  const { collections, isLoading, error } = useApiCollections(ENDPOINTS)
  const debts = collections['/debts/'] || []
  const accounts = collections['/accounts/'] || []
  const accountNames = new Map(
    accounts.map((account) => [Number(account.id), account.name]),
  )
  const totalDebt = debts.reduce(
    (total, debt) => total + Number(debt.amount),
    0,
  )

  return (
    <>
      <PageHeader
        title="External debts"
        description="View shortfalls recorded as money provided by an external lender."
      />
      {error && <Alert variant="danger" role="alert">{error}</Alert>}

      <Card className="border-0 shadow-sm mb-4">
        <Card.Body>
          <div className="text-secondary small">Recorded debt total</div>
          <div className="h3 fw-bold mb-0">{formatKES(totalDebt)}</div>
        </Card.Body>
      </Card>

      <Card className="border-0 shadow-sm">
        <Card.Body className="p-0">
          {isLoading ? (
            <div className="p-4 text-secondary">
              <Spinner size="sm" animation="border" className="me-2" />
              Loading debts...
            </div>
          ) : debts.length === 0 ? (
            <div className="p-4 text-center">
              <h2 className="h5">No external debts recorded</h2>
              <p className="text-secondary mb-0">
                If an expense is larger than its account balance, you can
                record the shortfall as an external debt.
              </p>
            </div>
          ) : (
            <Table responsive hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col" className="ps-4">Lender</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Expense</th>
                  <th scope="col">Account</th>
                  <th scope="col" className="pe-4">Date</th>
                </tr>
              </thead>
              <tbody>
                {debts
                  .slice()
                  .sort((left, right) => right.date.localeCompare(left.date))
                  .map((debt) => (
                    <tr key={debt.id}>
                      <td className="ps-4 fw-semibold">{debt.lender}</td>
                      <td>{formatKES(debt.amount)}</td>
                      <td>Transaction #{debt.transaction}</td>
                      <td>
                        {accountNames.get(Number(debt.account)) ||
                          'Unknown account'}
                      </td>
                      <td className="pe-4">{formatDate(debt.date)}</td>
                    </tr>
                  ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>
    </>
  )
}
