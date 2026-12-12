/**
 * The mark of a page that is shown inside a pane of the director's wall. It changes layout only: the big site header,
 * the demo banner (the wall shows it once) and the console's side menu are hidden. No access decision reads it.
 */
export const PANE_PARAM = 'in'
export const PANE_VALUE = 'perete'
/** The `name` of every pane's frame, so the mark survives links followed inside the pane. */
export const PANE_FRAME_NAME = 'perete'
/** Set on the `<html>` element; the stylesheet hides what is marked `data-hide-in-pane`. */
export const PANE_ATTRIBUTE = 'data-pane'

/** `/bilet/x` as `/bilet/x?in=perete`; keeps an existing query and fragment, and never adds the mark twice. */
export function withPaneFlag(href: string): string {
  const hash = href.indexOf('#')
  const base = hash === -1 ? href : href.slice(0, hash)
  const fragment = hash === -1 ? '' : href.slice(hash)
  const q = base.indexOf('?')
  const path = q === -1 ? base : base.slice(0, q)
  const params = new URLSearchParams(q === -1 ? '' : base.slice(q + 1))
  params.set(PANE_PARAM, PANE_VALUE)
  return `${path}?${params.toString()}${fragment}`
}

export const hasPaneFlag = (search: string): boolean => new URLSearchParams(search).get(PANE_PARAM) === PANE_VALUE

/** Runs before the page is drawn, so a pane never flashes the header. Only sets one attribute on `<html>`. */
export const PANE_SCRIPT = `(function(){try{var f=new URLSearchParams(location.search).get('${PANE_PARAM}')==='${PANE_VALUE}';if(f||window.name==='${PANE_FRAME_NAME}'){window.name='${PANE_FRAME_NAME}';document.documentElement.setAttribute('${PANE_ATTRIBUTE}','')}}catch(e){}})()`
