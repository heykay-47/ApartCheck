import { QueryClientProvider } from '@tanstack/react-query'
import { readFileSync } from 'node:fs'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { advanceSession } from '../../app/api'
import { queryClient } from '../../app/query-client'
import { AppShell } from '../../components/AppShell'
import { trackObjectUrls } from '../../test/object-urls'
import { LoginPage } from '../auth/LoginPage'
import { AssetCreatePage } from './AssetCreatePage'
import { AssetDetailPage } from './AssetDetailPage'
import { AssetIdentityPlate } from './AssetIdentityPlate'
import { AssetForm } from './AssetForm'
import { AssetsPage } from './AssetsPage'
import { ScanAssetPage } from './ScanAssetPage'

const printCss = readFileSync('src/features/assets/asset-print.css', 'utf8')

function renderWithClient(element: React.ReactNode, initialEntries = ['/']) {
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>{element}</MemoryRouter>
    </QueryClientProvider>,
  )
}

function LocationProbe() {
  const location = useLocation()
  return (
    <output data-testid="location">
      {location.pathname + location.search}
    </output>
  )
}

const asset = {
  id: 'a1',
  societyId: 's1',
  assetCode: 'LFT-4F2A91',
  name: 'Passenger lift',
  category: 'lift' as const,
  locationDescription: 'Tower A lobby',
  installDate: '2024-04-12T00:00:00.000Z',
  archivedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('asset identity experience', () => {
  beforeEach(() => {
    queryClient.clear()
    vi.restoreAllMocks()
  })
  afterEach(cleanup)

  it('uses exact category filters and deferred ledger search', async () => {
    const user = userEvent.setup()
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) =>
        String(input).endsWith('/api/auth/me')
          ? new Response(
              JSON.stringify({
                user: {
                  id: 'u1',
                  name: 'Resident',
                  email: 'r@x.test',
                  role: 'resident',
                  mustChangePassword: false,
                },
              }),
            )
          : new Response(
              JSON.stringify({
                assets: [],
                pagination: { page: 1, pageSize: 25, total: 0, pages: 0 },
              }),
            ),
      )
    renderWithClient(<AssetsPage />)
    expect(
      await screen.findByText('No assets match current ledger filters.'),
    ).toBeVisible()
    expect(screen.getByRole('option', { name: 'Lift' })).toBeVisible()
    expect(screen.getByRole('option', { name: 'Plumbing' })).toBeVisible()
    expect(screen.getByRole('option', { name: 'Electrical' })).toBeVisible()
    await user.type(screen.getByLabelText('Search assets'), 'lobby')
    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith(
        expect.stringContaining('search=lobby'),
        expect.anything(),
      ),
    )
  })

  it('reports a failed ledger load with a retry instead of an empty ledger', async () => {
    const user = userEvent.setup()
    let assetRequests = 0
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/api/auth/me'))
        return new Response(
          JSON.stringify({
            user: {
              id: 'u1',
              name: 'Admin',
              email: 'a@x.test',
              role: 'admin',
              mustChangePassword: false,
            },
          }),
        )
      if (assetRequests++ === 0)
        return new Response(
          JSON.stringify({
            error: { code: 'UNAVAILABLE', message: 'Unavailable.' },
          }),
          { status: 503 },
        )
      return new Response(
        JSON.stringify({
          assets: [asset],
          pagination: { page: 1, pageSize: 25, total: 1, pages: 1 },
        }),
      )
    })
    renderWithClient(<AssetsPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Assets are unavailable.',
    )
    expect(
      screen.queryByText('No assets match current ledger filters.'),
    ).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Passenger lift')).toBeVisible()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('confirms a created asset once and links to its record', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ asset }), { status: 201 }),
    )
    renderWithClient(<AssetCreatePage />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Register an asset.' }),
    ).toBeVisible()
    await user.type(screen.getByLabelText('Asset name'), 'Passenger lift')
    await user.type(screen.getByLabelText('Location'), 'Tower A lobby')
    await user.click(screen.getByRole('button', { name: 'Create asset' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Passenger lift created as LFT-4F2A91.',
    )
    expect(
      screen.getByRole('link', { name: 'Open asset record' }),
    ).toHaveAttribute('href', '/assets/a1')
    expect(screen.queryByRole('button', { name: 'Create asset' })).toBeNull()

    await user.click(
      screen.getByRole('button', { name: 'Create another asset' }),
    )
    expect(screen.getByLabelText('Asset name')).toHaveValue('')
  })

  it('shows mutation controls only to admins', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            user: {
              id: 'u1',
              name: 'Admin',
              email: 'a@x.test',
              role: 'admin',
              mustChangePassword: false,
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            assets: [],
            pagination: { page: 1, pageSize: 25, total: 0, pages: 0 },
          }),
          { status: 200 },
        ),
      )
    renderWithClient(<AssetsPage />)
    expect(
      await screen.findByRole('link', { name: 'Create asset' }),
    ).toBeVisible()
    cleanup()
    queryClient.clear()
    vi.restoreAllMocks()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            id: 'u2',
            name: 'Resident',
            email: 'r@x.test',
            role: 'resident',
            mustChangePassword: false,
          },
        }),
        { status: 200 },
      ),
    )
    renderWithClient(<AppShell />)
    expect(
      (await screen.findAllByRole('link', { name: 'Asset ledger' }))[0],
    ).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Admin assets' })).toBeNull()
  })

  it('submits only asset form fields', async () => {
    const user = userEvent.setup()
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify({ asset }), { status: 201 }),
      )
    renderWithClient(<AssetForm />)
    await user.type(screen.getByLabelText('Asset name'), 'Passenger lift')
    await user.selectOptions(screen.getByLabelText('Category'), 'lift')
    await user.type(screen.getByLabelText('Location'), 'Tower A lobby')
    fireEvent.change(screen.getByLabelText('Install date'), {
      target: { value: '2024-04-12' },
    })
    await user.click(screen.getByRole('button', { name: 'Create asset' }))
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/assets',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          name: 'Passenger lift',
          category: 'lift',
          locationDescription: 'Tower A lobby',
          installDate: '2024-04-12T00:00:00.000Z',
        }),
      }),
    )
  })

  it('shows and downloads the QR from the approved SVG endpoint', async () => {
    trackObjectUrls()
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('svg', { status: 200 }))
    renderWithClient(<AssetIdentityPlate asset={asset} allowQr />)

    expect(
      await screen.findByRole('img', { name: 'QR code for LFT-4F2A91' }),
    ).toHaveAttribute('src', 'blob:test-1')
    const download = screen.getByRole('link', { name: 'Download QR' })
    expect(download).toHaveAttribute('href', 'blob:test-1')
    expect(download).toHaveAttribute('download', 'LFT-4F2A91.svg')
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      '/api/assets/a1/qr.svg',
      expect.objectContaining({ credentials: 'include' }),
    )
  })

  it('renders identity plate fields', () => {
    renderWithClient(<AssetIdentityPlate asset={asset} />)
    expect(screen.getByText('LFT-4F2A91')).toBeVisible()
    expect(screen.getByText('Passenger lift')).toBeVisible()
    expect(screen.getByText('ASSET IDENTITY / Lift')).toBeVisible()
    expect(screen.getByText('Tower A lobby')).toBeVisible()
    expect(screen.getByText('April 12, 2024')).toBeVisible()
  })

  it('formats install date using UTC date components', () => {
    renderWithClient(
      <AssetIdentityPlate
        asset={{ ...asset, installDate: '2024-04-12T00:00:00.000Z' }}
      />,
    )
    expect(screen.getByText('April 12, 2024')).toBeVisible()
  })

  it('prints identity plate while hiding shell and actions', () => {
    expect(printCss).not.toMatch(/\.app-frame[^}]*display:\s*none/)
    expect(printCss).toMatch(/\.utility-spine[^}]*display:\s*none/)
    expect(printCss).toMatch(/\.asset-actions[^}]*display:\s*none/)
    expect(printCss).toMatch(/\.identity-plate\s*\{/)
  })

  it('cancels a late QR and leaves no object URL after the plate unmounts', async () => {
    let resolveResponse!: (response: Response) => void
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockReturnValue(
      new Promise<Response>((resolve) => {
        resolveResponse = resolve
      }),
    )
    const urls = trackObjectUrls()
    const view = renderWithClient(<AssetIdentityPlate asset={asset} allowQr />)

    view.unmount()
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true)
    await act(async () => resolveResponse(new Response('svg')))
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(urls.live.size).toBe(0)
  })

  it('replaces the QR when the plate shows another asset', async () => {
    const urls = trackObjectUrls()
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () => new Response('svg'),
    )
    const plate = (shown: typeof asset) => (
      <QueryClientProvider client={queryClient}>
        <AssetIdentityPlate asset={shown} allowQr />
      </QueryClientProvider>
    )
    const view = render(plate(asset))
    await screen.findByRole('img', { name: 'QR code for LFT-4F2A91' })

    view.rerender(plate({ ...asset, id: 'a2', assetCode: 'LFT-SECOND' }))
    await waitFor(() =>
      expect(
        screen.getByRole('img', { name: 'QR code for LFT-SECOND' }),
      ).toHaveAttribute('src', 'blob:test-2'),
    )
    expect([...urls.live]).toEqual(['blob:test-2'])
  })

  it('releases the QR when the session changes', async () => {
    const urls = trackObjectUrls()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('svg'))
    renderWithClient(<AssetIdentityPlate asset={asset} allowQr />)
    await screen.findByRole('img', { name: 'QR code for LFT-4F2A91' })

    await act(() => advanceSession({ clearCaches: false }))
    expect(screen.queryByRole('img')).toBeNull()
    expect(urls.live.size).toBe(0)
  })

  it('uses one indistinguishable unavailable state for scan failures', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('unavailable'))
    renderWithClient(
      <Routes>
        <Route path="/scan/:qrToken" element={<ScanAssetPage />} />
      </Routes>,
      ['/scan/unknown'],
    )
    expect(
      await screen.findByText(
        'This asset is unavailable. Check the label or ask the society admin.',
      ),
    ).toBeVisible()
  })

  it('retries an unavailable Asset record and shows it', async () => {
    let failing = true
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url === '/api/assets/a1' && !failing)
        return new Response(JSON.stringify({ asset }))
      if (url.startsWith('/api/tickets/for-asset/'))
        return new Response(
          JSON.stringify({
            tickets: [],
            pagination: { page: 1, pageSize: 25, total: 0, pages: 0 },
          }),
        )
      return new Response('{}', { status: 503 })
    })
    renderWithClient(
      <Routes>
        <Route path="/assets/:id" element={<AssetDetailPage />} />
      </Routes>,
      ['/assets/a1'],
    )
    expect(
      await screen.findByRole('heading', { name: 'Asset unavailable.' }),
    ).toBeVisible()
    expect(screen.getAllByRole('alert')).toHaveLength(1)

    failing = false
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(
      await screen.findByRole('heading', { name: 'Passenger lift' }),
    ).toBeVisible()
    expect(
      await screen.findByText('No active tickets visible to you.'),
    ).toBeVisible()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('animates the resolved scan into view', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      String(input).startsWith('/api/scan/')
        ? new Response(JSON.stringify({ asset }))
        : new Response(
            JSON.stringify({
              tickets: [],
              pagination: { page: 1, pageSize: 25, total: 0, pages: 0 },
            }),
          ),
    )
    renderWithClient(
      <Routes>
        <Route path="/scan/:qrToken" element={<ScanAssetPage />} />
      </Routes>,
      ['/scan/token'],
    )
    expect(await screen.findByTestId('scan-result')).toHaveAttribute(
      'data-revealed',
      'false',
    )
    await waitFor(() =>
      expect(screen.getByTestId('scan-result')).toHaveAttribute(
        'data-revealed',
        'true',
      ),
    )
  })

  it('returns to encoded scan path after login', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            id: 'u1',
            name: 'Resident',
            email: 'r@x.test',
            role: 'resident',
            mustChangePassword: false,
          },
        }),
        { status: 200 },
      ),
    )
    renderWithClient(
      <>
        <LoginPage />
        <LocationProbe />
      </>,
      ['/login?returnTo=%2Fscan%2Ftoken'],
    )
    await user.type(screen.getByLabelText('Email'), 'r@x.test')
    await user.type(screen.getByLabelText('Password'), 'password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent('/scan/token'),
    )
  })

  it('renders detail identity plate', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            user: {
              id: 'u1',
              name: 'Admin',
              email: 'a@x.test',
              role: 'admin',
              mustChangePassword: false,
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ asset }), { status: 200 }),
      )
    renderWithClient(
      <Routes>
        <Route path="/assets/:id" element={<AssetDetailPage />} />
      </Routes>,
      ['/assets/a1'],
    )
    expect(await screen.findByText('Passenger lift')).toBeVisible()
  })
})
