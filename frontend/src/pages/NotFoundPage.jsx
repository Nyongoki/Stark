import { Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="text-center py-5">
      <div className="display-1 fw-bold text-primary">404</div>
      <h1 className="h3 fw-bold">Page not found</h1>
      <p className="text-secondary mb-4">
        The page you are looking for does not exist.
      </p>
      <Button as={Link} to="/" variant="primary">
        Go to dashboard
      </Button>
    </div>
  )
}
