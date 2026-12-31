import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { cleanup, render } from '@testing-library/react'
import { parse, type ChildNode } from 'postcss'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { LandingPage } from '../features/landing/LandingPage'

/**
 * A feature sheet stays loaded after its route closes, so `landing.css` may
 * only select inside `.landing-page`. `@media print` is exempt because a print
 * sheet has to hide the shell around its page.
 */
function isInRoot(selector: string, feature: string): boolean {
  let compound = selector.replace(/\[[^\]]*\]/g, '')
  while (/\([^()]*\)/.test(compound))
    compound = compound.replace(/\([^()]*\)/g, '')
  return new RegExp(
    String.raw`^\.${feature}-page(?=$|[\s>.:#])(?!\S*\s*[+~])`,
  ).test(compound)
}

function strayRules(css: string, feature: string): string[] {
  function stray(node: ChildNode): string[] {
    if (node.type === 'comment') return []
    if (node.type === 'rule') {
      const nested = node.nodes.filter((child) => child.type !== 'decl')
      return [
        ...node.selectors.filter((selector) => !isInRoot(selector, feature)),
        ...nested.flatMap(stray),
      ]
    }
    if (node.type === 'atrule') {
      if (node.name === 'media' && node.params === 'print') return []
      if (node.name === 'media' || node.name === 'supports') {
        return (node.nodes ?? []).flatMap(stray)
      }
      if (node.name === 'keyframes' && node.params.startsWith(`${feature}-`)) {
        return []
      }
      return [`@${node.name} ${node.params}`]
    }
    return [String(node)]
  }

  return parse(css).nodes.flatMap(stray)
}

const resets = [
  'margin-block: 0',
  'padding: 0',
  'list-style: none',
  'color: inherit',
]

/**
 * Selectors that style a Ticket preview without naming one of its classes. The
 * page may still apply `resets` to a bare element.
 */
function selectorsReachingPreview(css: string, page: ParentNode): string[] {
  const bareElement = /^\.landing-page (?:[a-z\d]+|:is\([a-z\d, ]+\))$/
  const reaching: string[] = []
  const sheet = parse(css)
  sheet.walkAtRules('keyframes', (frames) => {
    frames.remove()
  })
  sheet.walkRules((rule) => {
    const isReset = rule.nodes.every(
      (node) =>
        node.type === 'comment' ||
        (node.type === 'decl' &&
          resets.includes(`${node.prop}: ${node.value}`)),
    )
    for (const selector of rule.selectors) {
      const named = selector.replace(
        /:(?:not|has)\((?:[^()]|\([^()]*\))*\)/g,
        '',
      )
      if (/\.(?:product-)?preview\b/.test(named)) continue
      if (isReset && bareElement.test(selector)) continue
      const target = selector.replace(
        /::[\w-]+|:(?:hover|active|focus-visible)/g,
        '',
      )
      const matches = [...page.querySelectorAll(target)]
      if (matches.some((match) => match.closest('.product-preview'))) {
        reaching.push(selector)
      }
    }
  })
  return reaching
}

const featureSheets = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.css') && !path.startsWith('styles'))
  .map((path) => join('src', path))
const landingCss = readFileSync('src/features/landing/landing.css', 'utf8')

describe('feature style scope', () => {
  afterEach(cleanup)

  it.each(featureSheets)('%s selects only inside its page root', (path) => {
    expect(
      strayRules(readFileSync(path, 'utf8'), basename(path, '.css')),
    ).toEqual([])
  })

  it.each([
    ['.brand-mark { color: red }', '.brand-mark'],
    ['.landing-page a, .brand-mark { color: red }', '.brand-mark'],
    ['@media (width < 1px) { .brand-mark { color: red } }', '.brand-mark'],
    [
      '@supports (color: red) { @media (width < 1px) { .brand-mark {} } }',
      '.brand-mark',
    ],
    [':is(.landing-page, .app-frame) a {}', ':is(.landing-page, .app-frame) a'],
    ['.landing-pages a {}', '.landing-pages a'],
    ['.landing-page + .app-frame {}', '.landing-page + .app-frame'],
    [
      '.landing-page:is(div, section) + .app-frame {}',
      '.landing-page:is(div, section) + .app-frame',
    ],
    ['.landing-page { & + .app-frame {} }', '& + .app-frame'],
    ['@layer base { .brand-mark {} }', '@layer base'],
    ['@keyframes fade {}', '@keyframes fade'],
  ])('rejects %s', (css, stray) => {
    expect(strayRules(css, 'landing')).toEqual([stray])
  })

  it.each([
    '.landing-page {}',
    '.landing-page.is-ready > main, .landing-page :is(ol, ul) {}',
    '@supports (color: red) { .landing-page a + a {} }',
    '.landing-page[data-x~="a"]:has(+ .next) p {}',
    '@keyframes landing-fade { from { opacity: 0 } }',
    '@media print { .utility-spine { display: none } }',
  ])('accepts %s', (css) => {
    expect(strayRules(css, 'landing')).toEqual([])
  })

  it('keeps landing panel rules out of the nested Ticket preview', () => {
    const { container } = render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )
    const reaching = [
      '.landing-page .benefit-section:nth-child(2) p',
      '.landing-page .benefit-section :not(.product-preview) p',
      '.landing-page .benefit-section:has(.product-preview) p',
      '.landing-page p',
    ]

    expect(selectorsReachingPreview(landingCss, container)).toEqual([])
    expect(
      selectorsReachingPreview(
        `${reaching.join(',')} { display: none }`,
        container,
      ),
    ).toEqual(reaching)
  })
})
