import { openExternal } from './ipc'

const OPENABLE_PROTOCOLS = ['http:', 'https:', 'mailto:']

// Decides what a click on a link does. Two webview behaviors make the default wrong:
// Wails implements no new-window handler on macOS, so WKWebView drops a
// target="_blank" click without an error, and any other link replaces the app's own
// page, with no way back. So a link never navigates here: an external one opens in the
// system browser, and only an in-page #anchor keeps its default.
export function handleLinkClick(event: Pick<MouseEvent, 'target' | 'preventDefault'>): void {
    // closest(), because the target is the innermost element: an icon or bold text
    // inside the link, not the link itself.
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href]')
    if (!link || link.getAttribute('href')?.startsWith('#')) return

    event.preventDefault()
    const isExternal = link.origin !== window.location.origin
    if (isExternal && OPENABLE_PROTOCOLS.includes(link.protocol)) openExternal(link.href)
}

// One listener for the whole app, so a plain <a> or <Anchor target="_blank"> works
// wherever it is written. Capture phase: a component that stops propagation must not
// bring the dead click back.
export function installExternalLinks(): void {
    document.addEventListener('click', handleLinkClick, { capture: true })
}
