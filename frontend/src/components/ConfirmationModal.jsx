import { Alert, Button, Modal } from 'react-bootstrap'

export default function ConfirmationModal({
  show,
  title,
  children,
  confirmLabel = 'Confirm',
  error = '',
  isBusy = false,
  onCancel,
  onConfirm,
}) {
  return (
    <Modal show={show} onHide={onCancel} centered>
      <Modal.Header closeButton>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        {children}
      </Modal.Body>
      <Modal.Footer>
        <Button
          variant="outline-secondary"
          onClick={onCancel}
          disabled={isBusy}
        >
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={isBusy}>
          {isBusy ? 'Deleting...' : confirmLabel}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}
