import { readFileSync } from 'node:fs'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '../../app/query-client'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createMemoryRouter,
  MemoryRouter,
  RouterProvider,
} from 'react-router-dom'
import { api, ApiError, getSessionGeneration } from '../../app/api'
import { routes } from '../../app/router'
import { safeReturnTo } from '../../app/return-to'
import { LoginPage } from './LoginPage'
import { SetupPage } from './SetupPage'
import { AppShell } from '../../components/AppShell'

const dunaVars = new Map(
  [
    ...readFileSync('src/styles/duna.css', 'utf8').matchAll(
      /(--duna-[\w-]+):\s*([^;]+);/g,
    ),
  ].map(([, name = '', value = '']) => [name, value.trim()]),
)
function resolveDunaVars(css: string): string {
  const resolved = css.replace(
    /var\((--duna-[\w-]+)\)/g,
    (value, token: string) => dunaVars.get(token) ?? value,
  )
  return resolved === css ? css : resolveDunaVars(resolved)
}
const appShellCss = resolveDunaVars(
  readFileSync('src/styles/global.css', 'utf8').replace(/^@import .+;$/gm, ''),
)

function installMobileAppShellStyles() {
  const base = document.createElement('style')
  base.dataset.testAppShellStyles = 'true'
  base.textContent = appShellCss
  document.head.append(base)

  const mobile = document.createElement('style')
  mobile.dataset.testAppShellStyles = 'true'
  mobile.textContent = [...(base.sheet?.cssRules ?? [])]
    .filter(
      (rule): rule is CSSMediaRule =>
        'conditionText' in rule && rule.conditionText === '(max-width: 700px)',
    )
    .flatMap((rule) => [...rule.cssRules].map((child) => child.cssText))
    .join('\n')
  document.head.append(mobile)
}

describe('api wrapper', () => {
  it('sends JSON credentials and parses success responses', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify({ ok: true }), { status: 200 }),
      )

    await expect(api<{ ok: boolean }>('/api/test')).resolves.toEqual({
      ok: true,
    })
    const [, options] = fetchMock.mock.calls[0] ?? []
    expect(options).toMatchObject({ credentials: 'include' })
    expect((options?.headers as Headers).get('Content-Type')).toBe(
      'application/json',
    )
    fetchMock.mockRestore()
  })

  it('exposes structured API errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'BAD_INPUT',
            message: 'Nope',
            fieldErrors: { email: ['Invalid'] },
            requestId: 'req-1',
          },
        }),
        { status: 422 },
      ),
    )
    await expect(api('/api/test')).rejects.toMatchObject(
      new ApiError(422, 'BAD_INPUT', 'Nope', { email: ['Invalid'] }, 'req-1'),
    )
    vi.restoreAllMocks()
  })

  it('marks auth unauthenticated on 401 without refetching auth state', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('', { status: 401 }))

    await expect(api('/api/assets')).rejects.toBeInstanceOf(ApiError)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData(['current-user'])).toEqual({
      user: undefined,
    })
  })

  it('renders the public login route after an anonymous session check', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('', { status: 401 }))
    const router = createMemoryRouter(routes, { initialEntries: ['/login'] })
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Sign in to the work record.',
      }),
    ).toBeVisible()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('preserves private query data until a new login clears the session cache', async () => {
    queryClient.setQueryData(['private-cache'], { value: 'private' })
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('', { status: 401 }),
    )

    await expect(api('/api/auth/me')).rejects.toBeInstanceOf(ApiError)

    expect(queryClient.getQueryData(['private-cache'])).toEqual({
      value: 'private',
    })
  })

  it('does not abort login when an anonymous session check returns 401', async () => {
    let resolveSessionCheck: (response: Response) => void = () => undefined
    let resolveLogin: (response: Response) => void = () => undefined
    const sessionCheck = new Promise<Response>((resolve) => {
      resolveSessionCheck = resolve
    })
    const loginResponse = new Promise<Response>((resolve) => {
      resolveLogin = resolve
    })
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation((input) =>
        String(input).endsWith('/api/auth/me') ? sessionCheck : loginResponse,
      )
    const generation = getSessionGeneration()
    const check = api('/api/auth/me')
    const checkFailure = expect(check).rejects.toBeInstanceOf(ApiError)
    const login = api<{ user: { id: string } }>(
      '/api/auth/login',
      { method: 'POST', body: '{}' },
      { ignoreSessionBoundary: true },
    )

    resolveSessionCheck(new Response('', { status: 401 }))
    await waitFor(() => expect(getSessionGeneration()).toBe(generation + 1))
    resolveLogin(
      new Response(JSON.stringify({ user: { id: 'admin-1' } }), {
        status: 200,
      }),
    )

    await checkFailure
    await expect(login).resolves.toEqual({ user: { id: 'admin-1' } })
    expect(
      fetchMock.mock.calls.some(([input]) =>
        String(input).endsWith('/api/auth/login'),
      ),
    ).toBe(true)
  })
})

describe('auth routes', () => {
  beforeEach(() => {
    cleanup()
    document
      .querySelectorAll('[data-test-app-shell-styles]')
      .forEach((style) => style.remove())
    queryClient.clear()
    vi.restoreAllMocks()
  })
  it('redirects unauthenticated protected routes to login', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('', { status: 401 }),
    )
    const router = createMemoryRouter(routes, { initialEntries: ['/assets'] })
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(router.state.location.search).toBe('?returnTo=%2Fassets')
  })

  it('preserves path, query, and hash in safe return targets', () => {
    expect(safeReturnTo('/scan/token?from=qr#plate')).toBe(
      '/scan/token?from=qr#plate',
    )
    expect(safeReturnTo('https://evil.example/steal')).toBeNull()
    expect(safeReturnTo('//evil.example/steal')).toBeNull()
    expect(safeReturnTo('/\\\\evil.example/steal')).toBeNull()
  })

  it('redirects password-change users to change password', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            id: '1',
            role: 'resident',
            mustChangePassword: true,
            name: 'Resident',
          },
        }),
        { status: 200 },
      ),
    )
    const router = createMemoryRouter(routes, {
      initialEntries: ['/dashboard'],
    })
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/change-password'),
    )
    await screen.findByRole('heading', { name: 'Replace temporary access.' })
    expect(screen.getAllByRole('main')).toHaveLength(1)
  })

  it.each([
    {
      name: 'a changed password',
      path: '/change-password',
      fields: ['Current password', 'New password'],
      submit: 'Save password',
      signedIn: true,
      status: 200,
    },
    {
      name: 'a rejected sign-in',
      path: '/login',
      fields: ['Password'],
      submit: 'Sign in',
      signedIn: false,
      status: 401,
    },
  ])(
    'drops $name from memory once the form closes',
    async ({ path, fields, submit, signedIn, status }) => {
      const user = userEvent.setup()
      const account = {
        user: { id: '1', role: 'resident', mustChangePassword: false },
      }
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) =>
        init?.method === 'POST'
          ? new Response(JSON.stringify(account), { status })
          : new Response(JSON.stringify(signedIn ? account : {}), {
              status: signedIn ? 200 : 401,
            }),
      )
      const router = createMemoryRouter(routes, { initialEntries: [path] })
      const view = render(
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>,
      )
      if (!signedIn)
        await user.type(
          await screen.findByLabelText('Email'),
          'mira@example.com',
        )
      for (const field of fields)
        await user.type(await screen.findByLabelText(field), 'typed-password')
      await user.click(screen.getByRole('button', { name: submit }))
      await waitFor(() =>
        expect(
          vi
            .mocked(globalThis.fetch)
            .mock.calls.some(([, init]) => init?.method === 'POST'),
        ).toBe(true),
      )
      await waitFor(() => expect(queryClient.isMutating()).toBe(0))
      view.unmount()

      await waitFor(() => {
        const held = queryClient
          .getMutationCache()
          .getAll()
          .map(({ state }) => state.variables)
        expect(JSON.stringify(held)).not.toContain('typed-password')
      })
    },
  )

  it('shows access denied for resident admin navigation', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            id: '1',
            role: 'resident',
            mustChangePassword: false,
            name: 'Resident',
          },
        }),
        { status: 200 },
      ),
    )
    const router = createMemoryRouter(routes, {
      initialEntries: ['/admin/users'],
    })
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
    expect(
      await screen.findByRole('heading', { name: /access denied/i }),
    ).toBeVisible()
  })

  it('shows an admin placeholder for authorized admin navigation', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            id: '1',
            role: 'admin',
            mustChangePassword: false,
            name: 'Admin',
          },
        }),
        { status: 200 },
      ),
    )
    const router = createMemoryRouter(routes, {
      initialEntries: ['/admin/users'],
    })
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
    expect(
      await screen.findByRole('heading', { name: 'User management' }),
    ).toBeVisible()
    expect(screen.queryByRole('heading', { name: /access denied/i })).toBeNull()
  })

  it('redirects authenticated login page to dashboard', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            id: '1',
            role: 'admin',
            mustChangePassword: false,
            name: 'Admin',
          },
        }),
        { status: 200 },
      ),
    )
    const router = createMemoryRouter(routes, { initialEntries: ['/login'] })
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/dashboard'),
    )
  })

  it('maps login field errors and focuses first invalid field', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid credentials.',
            fieldErrors: {
              email: ['Email is not registered.'],
              password: ['Password is incorrect.'],
            },
          },
        }),
        { status: 401 },
      ),
    )
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    await user.type(screen.getByLabelText('Email'), 'person@example.com')
    await user.type(screen.getAllByLabelText('Password').at(-1)!, 'password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Email is not registered.')).toBeVisible()
    expect(screen.getByLabelText('Email')).toHaveFocus()
  })

  it('gates setup until bootstrap status confirms uninitialized', async () => {
    vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise(() => undefined))
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <SetupPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(await screen.findByText('Checking setup status...')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Create society' })).toBeNull()
  })

  it('shows setup failure and blocks submission', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'))
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <SetupPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(
      await screen.findByText('Unable to check setup status.'),
    ).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Create society' })).toBeNull()
  })

  it('stores the bootstrap identity before entering protected routes', async () => {
    const actor = {
      id: 'admin-1',
      name: 'Administrator',
      email: 'admin@example.com',
      phone: '+14155550100',
      role: 'admin',
      mustChangePassword: false,
    }
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).endsWith('/api/bootstrap/status'))
        return new Response(JSON.stringify({ initialized: false }))
      return new Response(
        JSON.stringify({ society: { id: 'society-1' }, user: actor }),
        { status: 201 },
      )
    })
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <SetupPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    await screen.findByLabelText('Society name')
    await user.type(screen.getByLabelText('Society name'), 'Society')
    await user.type(screen.getByLabelText('Address'), 'Address')
    await user.type(
      screen.getByLabelText('Administrator name'),
      'Administrator',
    )
    await user.type(screen.getByLabelText('Email'), actor.email)
    await user.type(screen.getByLabelText('Phone'), actor.phone)
    await user.type(screen.getByLabelText('Password'), 'administrator-password')
    await user.click(screen.getByRole('button', { name: 'Create society' }))

    await waitFor(() =>
      expect(queryClient.getQueryData(['current-user'])).toEqual({
        society: { id: 'society-1' },
        user: actor,
      }),
    )
  })

  it.each([
    ['resident', false],
    ['technician', false],
    ['admin', true],
  ] as const)(
    'shows role-derived links for %s',
    async (role, hasAdminLinks) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify({
            user: { id: '1', role, mustChangePassword: false, name: role },
          }),
          { status: 200 },
        ),
      )
      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <AppShell />
          </MemoryRouter>
        </QueryClientProvider>,
      )
      const skipLink = screen.getByRole('link', {
        name: 'Skip to main content',
      })
      expect(skipLink).toHaveAttribute('href', '#main-content')
      expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
      expect(
        await screen.findAllByRole('link', { name: 'Asset ledger' }),
      ).not.toHaveLength(0)
      if (hasAdminLinks)
        expect(
          await screen.findAllByRole('link', { name: 'Users' }),
        ).not.toHaveLength(0)
      else expect(screen.queryByRole('link', { name: 'Users' })).toBeNull()
      if (hasAdminLinks) {
        expect(
          await screen.findAllByRole('link', { name: 'Units' }),
        ).not.toHaveLength(0)
        expect(
          await screen.findAllByRole('link', { name: 'Society settings' }),
        ).not.toHaveLength(0)
      } else {
        expect(screen.queryByRole('link', { name: 'Units' })).toBeNull()
        expect(
          screen.queryByRole('link', { name: 'Society settings' }),
        ).toBeNull()
      }
      expect(
        screen.getAllByRole('button', { name: 'Sign out' }),
      ).not.toHaveLength(0)
    },
  )

  it('keeps the complete mobile wordmark legible on the mobile bar', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            id: '1',
            role: 'admin',
            mustChangePassword: false,
            name: 'Admin',
          },
        }),
        { status: 200 },
      ),
    )
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 360,
    })
    installMobileAppShellStyles()
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AppShell />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    await screen.findAllByRole('link', { name: 'Asset ledger' })

    const wordmark = document.querySelector<HTMLElement>(
      '.mobile-bar .brand-mark',
    )!
    const accent = wordmark.querySelector<HTMLElement>('span')!
    expect(getComputedStyle(wordmark.closest('.mobile-bar')!).display).toBe(
      'flex',
    )
    expect(
      getComputedStyle(wordmark.closest('.mobile-bar')!).backgroundColor,
    ).toBe('rgb(255, 255, 255)')
    expect(getComputedStyle(wordmark).color).toBe('rgb(27, 6, 36)')
    expect(getComputedStyle(accent).color).toBe('rgb(27, 6, 36)')
  })

  it('opens the mobile navigation from its trigger origin', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            id: '1',
            role: 'admin',
            mustChangePassword: false,
            name: 'Admin',
          },
        }),
        { status: 200 },
      ),
    )
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AppShell />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    await screen.findAllByRole('link', { name: 'Asset ledger' })

    const summary = screen.getByText('Menu')
    const dropdown = summary.parentElement?.querySelector('nav')
    expect(dropdown).toHaveClass('t-dropdown')
    expect(dropdown).toHaveAttribute('data-origin', 'top-right')

    await user.click(summary)

    await waitFor(() => expect(dropdown).toHaveClass('is-open'))
  })

  it('renders protected placeholders with route parameters', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            id: '1',
            role: 'technician',
            mustChangePassword: false,
            name: 'Tech',
          },
        }),
        { status: 200 },
      ),
    )
    const router = createMemoryRouter(routes, {
      initialEntries: ['/scan/qr-123'],
    })
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
    expect(
      await screen.findByRole('heading', { name: 'Scan asset' }),
    ).toBeVisible()
    expect(screen.getByText('qr-123')).toBeVisible()
  })

  it('denies technician access to admin routes', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            id: '1',
            role: 'technician',
            mustChangePassword: false,
            name: 'Tech',
          },
        }),
        { status: 200 },
      ),
    )
    const router = createMemoryRouter(routes, {
      initialEntries: ['/admin/users'],
    })
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
    expect(
      await screen.findByRole('heading', { name: /access denied/i }),
    ).toBeVisible()
  })
})
