import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'

import { DEPARTMENTS, STATUSES, STATUS_LABELS } from '../lib/types'
import type { Employee } from '../lib/types'

const NAME_RULE = /^[A-Za-z][A-Za-z '\-.]*$/
const PHONE_RULE = /^\+?[0-9][0-9\s\-()]{6,19}$/

const schema = z.object({
  first_name: z
    .string()
    .trim()
    .min(2, 'At least 2 characters')
    .max(60, 'At most 60 characters')
    .regex(NAME_RULE, 'Letters, spaces, apostrophes and hyphens only'),
  last_name: z
    .string()
    .trim()
    .min(2, 'At least 2 characters')
    .max(60, 'At most 60 characters')
    .regex(NAME_RULE, 'Letters, spaces, apostrophes and hyphens only'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .optional()
    .refine((value) => !value || PHONE_RULE.test(value), 'e.g. +1 415 555 0132'),
  department: z.enum(DEPARTMENTS, { errorMap: () => ({ message: 'Select a department' }) }),
  job_title: z.string().trim().min(2, 'At least 2 characters').max(80, 'At most 80 characters'),
  salary: z.coerce
    .number({ invalid_type_error: 'Enter a number' })
    .positive('Must be greater than 0')
    .max(10_000_000, 'That salary looks too high'),
  status: z.enum(STATUSES),
  hire_date: z
    .string()
    .min(1, 'Hire date is required')
    .refine((value) => new Date(value) <= new Date(), 'Hire date cannot be in the future'),
})

export type EmployeeFormValues = z.infer<typeof schema>

interface EmployeeFormProps {
  employee?: Employee | null
  serverErrors?: Record<string, string>
  onCancel: () => void
  onSubmit: (values: EmployeeFormValues) => Promise<void>
}

const emptyValues: EmployeeFormValues = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  department: 'Engineering',
  job_title: '',
  salary: 0,
  status: 'active',
  hire_date: new Date().toISOString().slice(0, 10),
}

export default function EmployeeForm({
  employee,
  serverErrors,
  onCancel,
  onSubmit,
}: EmployeeFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(schema),
    defaultValues: employee
      ? {
          first_name: employee.first_name,
          last_name: employee.last_name,
          email: employee.email,
          phone: employee.phone ?? '',
          department: employee.department,
          job_title: employee.job_title,
          salary: employee.salary,
          status: employee.status,
          hire_date: employee.hire_date,
        }
      : emptyValues,
  })

  useEffect(() => {
    Object.entries(serverErrors ?? {}).forEach(([field, message]) => {
      if (field in emptyValues) setError(field as keyof EmployeeFormValues, { message })
    })
  }, [serverErrors, setError])

  const errorText = (field: keyof EmployeeFormValues) =>
    errors[field] ? <p className="mt-1.5 text-xs font-medium text-rose-600">{errors[field]?.message}</p> : null

  const cls = (field: keyof EmployeeFormValues) => `input ${errors[field] ? 'input-error' : ''}`

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="first_name">First name</label>
          <input id="first_name" className={cls('first_name')} placeholder="Ada" {...register('first_name')} />
          {errorText('first_name')}
        </div>
        <div>
          <label className="label" htmlFor="last_name">Last name</label>
          <input id="last_name" className={cls('last_name')} placeholder="Lovelace" {...register('last_name')} />
          {errorText('last_name')}
        </div>
        <div>
          <label className="label" htmlFor="email">Work email</label>
          <input id="email" type="email" className={cls('email')} placeholder="ada@example.com" {...register('email')} />
          {errorText('email')}
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone (optional)</label>
          <input id="phone" className={cls('phone')} placeholder="+1 415 555 0132" {...register('phone')} />
          {errorText('phone')}
        </div>
        <div>
          <label className="label" htmlFor="department">Department</label>
          <select id="department" className={cls('department')} {...register('department')}>
            {DEPARTMENTS.map((department) => (
              <option key={department} value={department}>{department}</option>
            ))}
          </select>
          {errorText('department')}
        </div>
        <div>
          <label className="label" htmlFor="job_title">Job title</label>
          <input id="job_title" className={cls('job_title')} placeholder="Principal Engineer" {...register('job_title')} />
          {errorText('job_title')}
        </div>
        <div>
          <label className="label" htmlFor="salary">Annual salary (USD)</label>
          <input id="salary" type="number" step="1000" min="0" className={cls('salary')} {...register('salary')} />
          {errorText('salary')}
        </div>
        <div>
          <label className="label" htmlFor="hire_date">Hire date</label>
          <input id="hire_date" type="date" className={cls('hire_date')} {...register('hire_date')} />
          {errorText('hire_date')}
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="status">Employment status</label>
          <select id="status" className={cls('status')} {...register('status')}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{STATUS_LABELS[status]}</option>
            ))}
          </select>
          {errorText('status')}
        </div>
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
        <button type="button" className="btn-ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {employee ? 'Save changes' : 'Add employee'}
        </button>
      </div>
    </form>
  )
}
