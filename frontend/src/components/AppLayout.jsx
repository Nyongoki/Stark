import {
  Button,
  Container,
  Nav,
  Navbar,
} from 'react-bootstrap'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'

import { getErrorMessage } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

export default function AppLayout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    let notice
    try {
      await logout()
    } catch (error) {
      notice = `You were signed out on this device, but server logout failed: ${getErrorMessage(error)}`
    }
    navigate('/login', {
      replace: true,
      state: notice ? { notice, noticeVariant: 'warning' } : undefined,
    })
  }

  return (
    <>
      <Navbar bg="white" expand="lg" className="app-navbar border-bottom">
        <Container>
          <Navbar.Brand as={Link} to="/dashboard">
            <i className="bi bi-bank brand-mark me-2" aria-hidden="true" />
            <span className="brand-name">Stark</span>
          </Navbar.Brand>
          <Navbar.Toggle aria-controls="primary-navigation" />
          <Navbar.Collapse id="primary-navigation">
            <Nav className="me-auto">
              <Nav.Link as={NavLink} to="/dashboard">
                Dashboard
              </Nav.Link>
              <Nav.Link as={NavLink} to="/accounts">
                Accounts
              </Nav.Link>
              <Nav.Link as={NavLink} to="/categories">
                Categories
              </Nav.Link>
              <Nav.Link as={NavLink} to="/transactions">
                Transactions
              </Nav.Link>
              <Nav.Link as={NavLink} to="/transfers">
                Transfers
              </Nav.Link>
              <Nav.Link as={NavLink} to="/budgets">
                Budgets
              </Nav.Link>
              <Nav.Link as={NavLink} to="/debts">
                Debts
              </Nav.Link>
            </Nav>
            <Navbar.Text className="me-lg-3 mb-2 mb-lg-0">
              {user?.email}
            </Navbar.Text>
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={handleLogout}
            >
              Log out
            </Button>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      <Container className="page-content py-4 py-lg-5">
        {children || <Outlet />}
      </Container>
    </>
  )
}
