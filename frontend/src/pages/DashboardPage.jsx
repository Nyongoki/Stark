import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  ProgressBar,
  Row,
  Spinner,
  Table,
} from 'react-bootstrap'
import { Link } from 'react-router-dom'

import PageHeader from '../components/PageHeader.jsx'
import useApiCollections from '../hooks/useApiCollections.js'
import { formatDate, formatKES, getCurrentMonth } from '../utils/formatters.js'

const ENDPOINTS = [
  '/accounts/',
  '/transactions/',
  '/categories/',
  '/budgets/',
]

export default function DashboardPage() {
  const { collections, isLoading, error } = useApiCollections(ENDPOINTS)
  const accounts = collections['/accounts/'] || []
  const transactions = collections['/transactions/'] || []
  const categories = collections['/categories/'] || []
  const budgets = collections['/budgets/'] || []
  const categoryTypes = new Map(
    categories.map((category) => [
      Number(category.id),
      { name: category.name, type: category.type },
    ]),
  )
  const accountNames = new Map(
    accounts.map((account) => [Number(account.id), account.name]),
  )
  const month = getCurrentMonth()
  const monthlyTransactions = transactions.filter((transaction) =>
    transaction.date.startsWith(month),
  )
  const income = monthlyTransactions.reduce((total, transaction) => {
    return categoryTypes.get(Number(transaction.category))?.type === 'income'
      ? total + Number(transaction.amount)
      : total
  }, 0)
  const expenses = monthlyTransactions.reduce((total, transaction) => {
    return categoryTypes.get(Number(transaction.category))?.type === 'expense'
      ? total + Number(transaction.amount)
      : total
  }, 0)
  const totalBalance = accounts.reduce(
    (total, account) => total + Number(account.balance),
    0,
  )
  const monthlyBudgets = budgets.filter((budget) => budget.month === month)
  const recentTransactions = [...transactions]
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, 5)

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Your personal finance overview for ${month}.`}
        action={
          <Button as={Link} to="/transactions">
            Add transaction
          </Button>
        }
      />

      {error && <Alert variant="danger" role="alert">{error}</Alert>}

      {isLoading ? (
        <div className="py-5 text-center text-secondary">
          <Spinner animation="border" size="sm" className="me-2" />
          Loading your overview...
        </div>
      ) : (
        <>
          <Row className="g-3 mb-4">
            <Col xs={12} sm={6} lg={4}>
              <Card className="h-100 border-0 shadow-sm">
                <Card.Body>
                  <div className="text-secondary small">Total account balance</div>
                  <div className="h3 fw-bold mb-0">{formatKES(totalBalance)}</div>
                </Card.Body>
              </Card>
            </Col>
            <Col xs={12} sm={6} lg={4}>
              <Card className="h-100 border-0 shadow-sm">
                <Card.Body>
                  <div className="text-secondary small">Income this month</div>
                  <div className="h3 fw-bold text-success mb-0">
                    {formatKES(income)}
                  </div>
                </Card.Body>
              </Card>
            </Col>
            <Col xs={12} sm={6} lg={4}>
              <Card className="h-100 border-0 shadow-sm">
                <Card.Body>
                  <div className="text-secondary small">Expenses this month</div>
                  <div className="h3 fw-bold text-danger mb-0">
                    {formatKES(expenses)}
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          <Row className="g-4">
            <Col xs={12} lg={7}>
              <Card className="border-0 shadow-sm h-100">
                <Card.Header className="bg-white border-0 pt-3 px-3 px-md-4">
                  <div className="d-flex justify-content-between align-items-center">
                    <h2 className="h5 fw-bold mb-0">Recent transactions</h2>
                    <Button
                      as={Link}
                      to="/transactions"
                      variant="link"
                      className="text-decoration-none"
                    >
                      View all
                    </Button>
                  </div>
                </Card.Header>
                <Card.Body className="p-0">
                  {recentTransactions.length === 0 ? (
                    <div className="p-4 text-secondary">
                      No transactions recorded yet.
                    </div>
                  ) : (
                    <Table responsive className="align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th className="ps-3 ps-md-4">Date</th>
                          <th>Activity</th>
                          <th className="text-end pe-3 pe-md-4">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentTransactions.map((transaction) => {
                          const category = categoryTypes.get(
                            Number(transaction.category),
                          )
                          const isIncome = category?.type === 'income'

                          return (
                            <tr key={transaction.id}>
                              <td className="ps-3 ps-md-4 text-secondary">
                                {formatDate(transaction.date)}
                              </td>
                              <td>
                                <div className="fw-semibold">
                                  {category?.name || 'Unknown category'}
                                </div>
                                <div className="small text-secondary">
                                  {accountNames.get(Number(transaction.account)) ||
                                    'Unknown account'}
                                </div>
                              </td>
                              <td
                                className={`text-end pe-3 pe-md-4 fw-semibold ${
                                  isIncome ? 'text-success' : ''
                                }`}
                              >
                                {isIncome ? '+' : '−'}
                                {formatKES(transaction.amount)}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </Table>
                  )}
                </Card.Body>
              </Card>
            </Col>

            <Col xs={12} lg={5}>
              <Card className="border-0 shadow-sm h-100">
                <Card.Header className="bg-white border-0 pt-3 px-3 px-md-4">
                  <div className="d-flex justify-content-between align-items-center">
                    <h2 className="h5 fw-bold mb-0">This month&apos;s budgets</h2>
                    <Button
                      as={Link}
                      to="/budgets"
                      variant="link"
                      className="text-decoration-none"
                    >
                      View all
                    </Button>
                  </div>
                </Card.Header>
                <Card.Body>
                  {monthlyBudgets.length === 0 ? (
                    <div className="text-secondary">
                      No budgets set for {month}.
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-4">
                      {monthlyBudgets.map((budget) => {
                        const percent = Number(budget.percent_used)
                        const category =
                          categoryTypes.get(Number(budget.category))?.name ||
                          'Unknown category'

                        return (
                          <div key={budget.id}>
                            <div className="d-flex justify-content-between gap-2 mb-1">
                              <span className="fw-semibold">{category}</span>
                              <span className="small text-secondary">
                                {formatKES(budget.spent)} /{' '}
                                {formatKES(budget.amount)}
                              </span>
                            </div>
                            <ProgressBar
                              now={
                                Number.isFinite(percent)
                                  ? Math.min(percent, 100)
                                  : 0
                              }
                              variant={
                                percent >= 100
                                  ? 'danger'
                                  : percent >= 75
                                    ? 'warning'
                                    : 'success'
                              }
                              aria-label={`${category} budget ${percent}% used`}
                            />
                          </div>
                        )
                      })}
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>

            <Col xs={12}>
              <Card className="border-0 shadow-sm">
                <Card.Header className="bg-white border-0 pt-3 px-3 px-md-4">
                  <h2 className="h5 fw-bold mb-0">Accounts</h2>
                </Card.Header>
                <Card.Body>
                  {accounts.length === 0 ? (
                    <div className="text-secondary">
                      Add an account to see its current balance here.{' '}
                      <Link to="/accounts">Manage accounts</Link>
                    </div>
                  ) : (
                    <div className="d-flex flex-wrap gap-3">
                      {accounts.map((account) => (
                        <div
                          key={account.id}
                          className="border rounded-3 px-3 py-2 flex-grow-1"
                          style={{ minWidth: '13rem' }}
                        >
                          <div className="d-flex justify-content-between gap-2">
                            <span className="text-secondary">{account.name}</span>
                            <Badge bg="light" text="dark">
                              Account
                            </Badge>
                          </div>
                          <div className="fw-bold mt-1">
                            {formatKES(account.balance)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </>
  )
}
