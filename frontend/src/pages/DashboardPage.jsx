import { Alert, Card, Col, Row } from 'react-bootstrap'

import { useAuth } from '../context/useAuth.js'

export default function DashboardPage() {
  const { user } = useAuth()
  const name = user?.first_name || user?.email

  return (
    <>
      <div className="mb-4">
        <h1 className="h2 fw-bold mb-1">Dashboard</h1>
        <p className="text-secondary mb-0">Welcome back, {name}.</p>
      </div>
      <Row className="g-3">
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <Card.Body className="p-4 p-lg-5">
              <div className="text-primary fw-semibold small text-uppercase mb-2">
                Your finance workspace
              </div>
              <h2 className="h4 fw-bold">Your overview starts here</h2>
              <p className="text-secondary mb-0">
                Your accounts, transactions, budgets, and spending summaries
                will appear here as we build out the finance pages.
              </p>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={12}>
          <Alert variant="info" className="mb-0">
            Your account is set up. Next, we can add accounts and categories so
            you can start recording transactions.
          </Alert>
        </Col>
      </Row>
    </>
  )
}
