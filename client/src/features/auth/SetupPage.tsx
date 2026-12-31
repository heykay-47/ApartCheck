import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api } from '../../app/api'
import { ActionButton } from '../../components/ActionButton'
import { FormField } from '../../components/FormField'
import { LoadError } from '../../components/Feedback'
import { useAction } from '../../components/use-action'
import { useNavigate } from 'react-router-dom'
import { useRead } from '../../components/use-read'
import { useEffect } from 'react'
import { useBootstrapSociety } from './auth-api'
const schema = z.object({
  societyName: z.string().trim().min(1, 'Enter the society name.'),
  address: z.string().trim().min(1, 'Enter the address.'),
  name: z.string().trim().min(1, 'Enter the administrator name.'),
  email: z.string().email('Enter a valid email address.'),
  phone: z
    .string()
    .regex(
      /^\+[1-9]\d{7,14}$/,
      'Enter the phone number in international format, such as +14155550100.',
    ),
  password: z.string().min(12, 'Use at least 12 characters for the password.'),
})
export function SetupPage() {
  const navigate = useNavigate()
  const bootstrap = useAction(useBootstrapSociety())
  const status = useRead({
    queryKey: ['bootstrap-status'],
    queryFn: () => api<{ initialized: boolean }>('/api/bootstrap/status'),
  })
  const initialized =
    status.status !== 'loading' &&
    status.status !== 'failed' &&
    status.data.initialized
  useEffect(() => {
    if (initialized) navigate('/login', { replace: true })
  }, [navigate, initialized])
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
  })
  const submit = (data: z.infer<typeof schema>) =>
    bootstrap.run(
      {
        society: { name: data.societyName, address: data.address },
        admin: {
          name: data.name,
          email: data.email,
          phone: data.phone,
          password: data.password,
        },
      },
      { onSuccess: () => navigate('/dashboard', { replace: true }) },
    )
  if (status.status === 'loading')
    return (
      <main className="auth-page">
        <p role="status">Checking setup status...</p>
      </main>
    )
  if (status.status === 'failed')
    return (
      <main className="auth-page">
        <LoadError message="Unable to check setup status." read={status} />
      </main>
    )
  if (initialized) return null
  return (
    <main className="auth-page setup-page">
      <p className="eyebrow">INITIALIZATION / 01</p>
      <h1>Set up your society record.</h1>
      <p className="lede">
        Create first administrator access. This is a one-time action.
      </p>
      <form onSubmit={form.handleSubmit(submit)}>
        <FormField
          label="Society name"
          error={form.formState.errors.societyName?.message}
        >
          {(id) => <input id={id} {...form.register('societyName')} />}
        </FormField>
        <FormField
          label="Address"
          error={form.formState.errors.address?.message}
        >
          {(id) => <input id={id} {...form.register('address')} />}
        </FormField>
        <FormField
          label="Administrator name"
          error={form.formState.errors.name?.message}
        >
          {(id) => <input id={id} {...form.register('name')} />}
        </FormField>
        <FormField label="Email" error={form.formState.errors.email?.message}>
          {(id) => <input id={id} type="email" {...form.register('email')} />}
        </FormField>
        <FormField label="Phone" error={form.formState.errors.phone?.message}>
          {(id) => (
            <input
              id={id}
              placeholder="+14155550100"
              {...form.register('phone')}
            />
          )}
        </FormField>
        <FormField
          label="Password"
          error={form.formState.errors.password?.message}
        >
          {(id) => (
            <input id={id} type="password" {...form.register('password')} />
          )}
        </FormField>
        <ActionButton
          action={bootstrap}
          label="Create society"
          pendingLabel="Creating society…"
        />
      </form>
    </main>
  )
}
