import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import AnalyticsPage from './pages/AnalyticsPage'
import BudgetsPage from './pages/BudgetsPage'
import DashboardPage from './pages/DashboardPage'
import ExpensesPage from './pages/ExpensesPage'
import FamilyPage from './pages/FamilyPage'
import IncomePage from './pages/IncomePage'
import LoansPage from './pages/LoansPage'
import LoginPage from './pages/LoginPage'
import NotificationsPage from './pages/NotificationsPage'
import PlannerPage from './pages/PlannerPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import RegisterPage from './pages/RegisterPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import SavingsPage from './pages/SavingsPage'
import SettingsPage from './pages/SettingsPage'

function ProtectedShell({ children }) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
            <Route
              path="/"
              element={
                <ProtectedShell>
                  <DashboardPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/expenses"
              element={
                <ProtectedShell>
                  <ExpensesPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/income"
              element={
                <ProtectedShell>
                  <IncomePage />
                </ProtectedShell>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedShell>
                  <AnalyticsPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/budgets"
              element={
                <ProtectedShell>
                  <BudgetsPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/savings"
              element={
                <ProtectedShell>
                  <SavingsPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/loans"
              element={
                <ProtectedShell>
                  <LoansPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/family"
              element={
                <ProtectedShell>
                  <FamilyPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/planner"
              element={
                <ProtectedShell>
                  <PlannerPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedShell>
                  <NotificationsPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedShell>
                  <SettingsPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <RegisterPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <PublicOnlyRoute>
                  <ForgotPasswordPage />
                </PublicOnlyRoute>
              }
            />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
  )
}

export default App
