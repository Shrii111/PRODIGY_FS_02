export const DEPARTMENTS = [
  'Engineering',
  'Product',
  'Design',
  'Sales',
  'Marketing',
  'Finance',
  'People Ops',
  'Support',
] as const

export const STATUSES = ['active', 'on_leave', 'terminated'] as const

export type Department = (typeof DEPARTMENTS)[number]
export type EmployeeStatus = (typeof STATUSES)[number]

export interface Employee {
  id: number
  first_name: string
  last_name: string
  email: string
  phone: string | null
  department: Department
  job_title: string
  salary: number
  status: EmployeeStatus
  hire_date: string
  created_at: string
  updated_at: string
}

export interface EmployeePage {
  items: Employee[]
  total: number
  page: number
  page_size: number
}

export interface EmployeeStats {
  total: number
  active: number
  on_leave: number
  terminated: number
  average_salary: number
  departments: Record<string, number>
}

export interface Admin {
  id: number
  email: string
  full_name: string
}

export const STATUS_LABELS: Record<EmployeeStatus, string> = {
  active: 'Active',
  on_leave: 'On leave',
  terminated: 'Terminated',
}

export const STATUS_STYLES: Record<EmployeeStatus, string> = {
  active: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100',
  on_leave: 'bg-amber-50 text-amber-700 ring-1 ring-amber-100',
  terminated: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
}
