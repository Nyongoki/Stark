import { Card, Col, Container, Row } from 'react-bootstrap'

export default function AuthPageShell({ title, description, children, footer }) {
  return (
    <main className="auth-page min-vh-100 d-flex align-items-center py-5">
      <Container>
        <Row className="justify-content-center">
          <Col xs={12} sm={10} md={8} lg={6} xl={5}>
            <div className="text-center mb-4">
              <i
                className="bi bi-bank brand-mark mb-3"
                aria-hidden="true"
              />
              <div className="h4 mb-0 brand-name">Stark</div>
              <div className="text-secondary small">
                Personal finance, made clear
              </div>
            </div>
            <Card className="auth-card border-0 shadow-sm">
              <Card.Body className="p-4 p-md-5">
                <h1 className="h3 fw-bold mb-2">{title}</h1>
                <p className="text-secondary mb-4">{description}</p>
                {children}
              </Card.Body>
            </Card>
            {footer && (
              <div className="text-center text-secondary mt-4">{footer}</div>
            )}
          </Col>
        </Row>
      </Container>
    </main>
  )
}
