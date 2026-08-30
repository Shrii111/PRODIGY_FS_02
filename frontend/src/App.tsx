import type { ReactElement } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'

import { useAuth } from './context/AuthContext'
import EmployeesPage from './pages/EmployeesPage'
import LoginPage from './pages/LoginPage'

function ProtectedRoute({ children }: { children: ReactElement }) {
  const { admin, loading } = useAuth()
  if (loading) {
    return (
      <div className="grid h-full place-items-center">
        <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
      </div>
    )
  }
  return admin ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/employees"
        element={
          <ProtectedRoute>
            <EmployeesPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/employees" replace />} />
    </Routes>
  )
}
