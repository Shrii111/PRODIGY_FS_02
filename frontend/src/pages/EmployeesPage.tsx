import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRoundX,
} from 'lucide-react'

import AppLayout from '../components/AppLayout'
import ConfirmDialog from '../components/ConfirmDialog'
import EmployeeForm from '../components/EmployeeForm'
import type { EmployeeFormValues } from '../components/EmployeeForm'
import Modal from '../components/Modal'
import StatCards from '../components/StatCards'
import { useToast } from '../context/ToastContext'
import { ApiError, api } from '../lib/api'
import { DEPARTMENTS, STATUSES, STATUS_LABELS, STATUS_STYLES } from '../lib/types'
import type { Employee, EmployeeStats } from '../lib/types'

const PAGE_SIZE = 8

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const SORT_COLUMNS = [
  { key: 'last_name', label: 'Employee' },
  { key: 'department', label: 'Department' },
  { key: 'salary', label: 'Salary' },
  { key: 'hire_date', label: 'Hire date' },
] as const

function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export default function EmployeesPage() {
  const notify = useToast()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [stats, setStats] = useState<EmployeeStats | null>(null)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [status, setStatus] = useState('')
  const [sortBy, setSortBy] = useState<string>('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const [pendingDelete, setPendingDelete] = useState<Employee | null>(null)
  const [deleting, setDeleting] = useState(false)

  const debouncedSearch = useDebounced(search)
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [pageData, statsData] = await Promise.all([
        api.listEmployees({
          search: debouncedSearch,
          department,
          status,
          sort_by: sortBy,
          sort_dir: sortDir,
          page,
          page_size: PAGE_SIZE,
        }),
        api.stats(),
      ])
      setEmployees(pageData.items)
      setTotal(pageData.total)
      setStats(statsData)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return
      notify('error', error instanceof Error ? error.message : 'Failed to load employees')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, department, status, sortBy, sortDir, page, notify])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, department, status])

  const openCreate = () => {
    setEditing(null)
    setServerErrors({})
    setFormOpen(true)
  }

  const openEdit = (employee: Employee) => {
    setEditing(employee)
    setServerErrors({})
    setFormOpen(true)
  }

  const submitForm = async (values: EmployeeFormValues) => {
    const payload = { ...values, phone: values.phone?.trim() ? values.phone.trim() : null }
    try {
      if (editing) {
        await api.updateEmployee(editing.id, payload)
        notify('success', `${values.first_name} ${values.last_name}'s record was updated.`)
      } else {
        await api.createEmployee(payload)
        notify('success', `${values.first_name} ${values.last_name} was added to the directory.`)
      }
      setFormOpen(false)
      setEditing(null)
      await load()
    } catch (error) {
      if (error instanceof ApiError) {
        setServerErrors(error.fieldErrors)
        notify('error', error.message)
        return
      }
      notify('error', 'Something went wrong. Please try again.')
    }
  }

  const confirmDelete = async () => {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await api.deleteEmployee(pendingDelete.id)
      notify('success', `${pendingDelete.first_name} ${pendingDelete.last_name} was deleted.`)
      setPendingDelete(null)
      if (employees.length === 1 && page > 1) setPage(page - 1)
      else await load()
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Delete failed')
    } finally {
      setDeleting(false)
    }
  }

  const toggleSort = (key: string) => {
    if (sortBy === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
    else {
      setSortBy(key)
      setSortDir('asc')
    }
  }

  const rangeLabel = useMemo(() => {
    if (total === 0) return 'No records'
    const start = (page - 1) * PAGE_SIZE + 1
    return `${start}–${Math.min(page * PAGE_SIZE, total)} of ${total}`
  }, [page, total])

  return (
    <AppLayout>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Employee directory</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, review, update and remove employee records.
          </p>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add employee
        </button>
      </div>

      <div className="mt-6">
        <StatCards stats={stats} />
      </div>

      <div className="card mt-6 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-10"
              placeholder="Search by name, email or job title…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search employees"
            />
          </div>
          <select
            className="input lg:w-52"
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
            aria-label="Filter by department"
          >
            <option value="">All departments</option>
            {DEPARTMENTS.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
          <select
            className="input lg:w-44"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>{STATUS_LABELS[item]}</option>
            ))}
          </select>
        </div>

        <div className="relative overflow-x-auto">
          {loading && (
            <div className="absolute inset-0 z-10 grid place-items-center bg-white/70 backdrop-blur-sm">
              <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
            </div>
          )}
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {SORT_COLUMNS.map((column) => (
                  <th key={column.key} className="px-5 py-3 font-semibold">
                    <button
                      className="inline-flex items-center gap-1.5 transition hover:text-slate-800"
                      onClick={() => toggleSort(column.key)}
                    >
                      {column.label}
                      {sortBy === column.key &&
                        (sortDir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                    </button>
                  </th>
                ))}
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((employee) => (
                <tr key={employee.id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                        {employee.first_name[0]}
                        {employee.last_name[0]}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">
                          {employee.first_name} {employee.last_name}
                        </p>
                        <p className="truncate text-xs text-slate-500">{employee.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-700">{employee.department}</p>
                    <p className="text-xs text-slate-500">{employee.job_title}</p>
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-800">
                    {currency.format(employee.salary)}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {new Date(employee.hire_date).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`badge ${STATUS_STYLES[employee.status]}`}>
                      {STATUS_LABELS[employee.status]}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <button
                        className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
                        onClick={() => openEdit(employee)}
                        aria-label={`Edit ${employee.first_name} ${employee.last_name}`}
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        onClick={() => setPendingDelete(employee)}
                        aria-label={`Delete ${employee.first_name} ${employee.last_name}`}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && employees.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                        <UserRoundX className="h-6 w-6" />
                      </div>
                      <p className="font-semibold text-slate-700">No employees found</p>
                      <p className="max-w-sm text-sm text-slate-500">
                        Try adjusting your search or filters, or add a new employee record.
                      </p>
                      <button className="btn-primary mt-1" onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Add employee
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5">
          <p className="text-xs font-medium text-slate-500">{rangeLabel}</p>
          <div className="flex items-center gap-2">
            <button
              className="btn-ghost !px-2.5 !py-2"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold text-slate-600">
              Page {page} of {pageCount}
            </span>
            <button
              className="btn-ghost !px-2.5 !py-2"
              disabled={page >= pageCount}
              onClick={() => setPage((current) => current + 1)}
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={formOpen}
        title={editing ? 'Edit employee' : 'Add employee'}
        description={
          editing
            ? 'Update the record. Changes are validated before they are saved.'
            : 'All fields are validated on both the client and the server.'
        }
        onClose={() => setFormOpen(false)}
      >
        <EmployeeForm
          key={editing?.id ?? 'new'}
          employee={editing}
          serverErrors={serverErrors}
          onCancel={() => setFormOpen(false)}
          onSubmit={submitForm}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete employee record"
        message={
          pendingDelete
            ? `This permanently removes ${pendingDelete.first_name} ${pendingDelete.last_name} (${pendingDelete.email}) from the directory. This action cannot be undone.`
            : ''
        }
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </AppLayout>
  )
}
