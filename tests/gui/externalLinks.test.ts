import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { handleLinkClick, installExternalLinks } from '@/gui/lib/externalLinks'

const APP_URL = 'wails://wails/'
const TOKEN_URL = 'https://id.atlassian.com/manage-profile/security/api-tokens'

const openInBrowser = vi.fn()

// The suite runs in plain node, so these stand in for the DOM. `url` resolves the href
// the way a browser does.
function linkTarget(href: string) {
    const url = new URL(href, APP_URL)
    const link = {
        href: url.href,
        // Node gives an opaque origin ("null") for wails:, WebKit gives the real one.
        origin: url.protocol === 'wails:' ? 'wails://wails' : url.origin,
        protocol: url.protocol,
        getAttribute: () => href,
    }
    return { closest: () => link }
}

function click(target: unknown) {
    const event = { target: target as EventTarget, preventDefault: vi.fn() }
    handleLinkClick(event)
    return { prevented: event.preventDefault.mock.calls.length > 0 }
}

beforeEach(() => {
    openInBrowser.mockReset()
    vi.stubGlobal('window', {
        location: { origin: 'wails://wails' },
        runtime: { BrowserOpenURL: openInBrowser },
    })
})

afterEach(() => vi.unstubAllGlobals())

describe('handleLinkClick', () => {
    it.each([TOKEN_URL, 'http://example.com/', 'mailto:qa@example.com'])(
        'opens %s once in the system browser and cancels the webview navigation',
        href => {
            expect(click(linkTarget(href)).prevented).toBe(true)
            expect(openInBrowser.mock.calls).toEqual([[href]])
        }
    )

    // Wails drops a URL holding any of these characters without an error in the UI.
    it.each([
        [
            'https://github.com/a/b/blob/main/app/[orgSlug]/(auth)/page.tsx',
            'https://github.com/a/b/blob/main/app/%5BorgSlug%5D/%28auth%29/page.tsx',
        ],
        [
            'https://example.com/~qa/a%20b?q=$1;2*!',
            'https://example.com/%7Eqa/a%20b?q=%241%3B2%2A%21',
        ],
        ['https://example.com/a?x=1&y=2#z', 'https://example.com/a?x=1&y=2#z'],
    ])('hands %s to Wails in a form it accepts', (href, opened) => {
        click(linkTarget(href))
        expect(openInBrowser.mock.calls).toEqual([[opened]])
    })

    it.each(['notes.md', '/other', 'file:///etc/hosts'])(
        'neither navigates to nor opens %s',
        href => {
            expect(click(linkTarget(href)).prevented).toBe(true)
            expect(openInBrowser).not.toHaveBeenCalled()
        }
    )

    it('leaves an in-page anchor alone', () => {
        expect(click(linkTarget('#footnote-1')).prevented).toBe(false)
        expect(openInBrowser).not.toHaveBeenCalled()
    })

    it('leaves a click outside any link alone', () => {
        expect(click({ closest: () => null }).prevented).toBe(false)
        expect(openInBrowser).not.toHaveBeenCalled()
    })
})

describe('installExternalLinks', () => {
    it('listens in the capture phase, ahead of any component handler', () => {
        const addEventListener = vi.fn()
        vi.stubGlobal('document', { addEventListener })
        installExternalLinks()
        expect(addEventListener.mock.calls).toEqual([['click', handleLinkClick, { capture: true }]])
    })
})
