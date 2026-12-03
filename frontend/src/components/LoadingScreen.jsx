import { Container, Spinner } from 'react-bootstrap'

export default function LoadingScreen({ label = 'Loading...' }) {
  return (
    <Container className="min-vh-100 d-flex align-items-center justify-content-center">
      <div className="d-flex align-items-center gap-3 text-secondary">
        <Spinner animation="border" size="sm" role="status" />
        <span>{label}</span>
      </div>
    </Container>
  )
}
