import { vi } from 'vitest'

export function trackObjectUrls() {
  const created: string[] = []
  const live = new Set<string>()
  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
    const url = `blob:test-${created.length + 1}`
    created.push(url)
    live.add(url)
    return url
  })
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url) => {
    if (!live.delete(url)) throw new Error(`${url} was not live.`)
  })
  return { created, live }
}
