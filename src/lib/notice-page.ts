import { BANNER_TEXT } from './brand'

/**
 * The few answers that are not React pages (an old code at /intra, too many password tries) are one small HTML document. It cannot
 * load the stylesheet, so it carries the colours of tokens.css itself; tests/ui/notice-page.test.ts checks every value against that file.
 */
export const NOTICE_COLOURS = { canvas: '#0e0d12', surface: '#1b1922', ink: '#f5f2ea', ink3: '#aaa3b4', edge: '#393441', brand: '#ffb547' } as const

const STYLE = `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:1.5rem 1rem 4rem;background:${NOTICE_COLOURS.canvas};color:${NOTICE_COLOURS.ink};font:15px/1.5 Inter,-apple-system,BlinkMacSystemFont,'SF Pro Text',system-ui,'Segoe UI',Roboto,sans-serif}main{width:100%;max-width:26rem;padding:1.75rem;background:${NOTICE_COLOURS.surface};border:1px solid ${NOTICE_COLOURS.edge};border-radius:18px;box-shadow:0 4px 10px rgb(5 9 14/.35),0 30px 64px -14px rgb(5 9 14/.7)}.mark{display:block;width:2.5rem;height:2.5rem;margin-bottom:.75rem;border-radius:12px;background:${NOTICE_COLOURS.brand}}h1{margin:0 0 .5rem;font-size:1.5rem;line-height:1.9rem;letter-spacing:-.02em}p{margin:0;color:${NOTICE_COLOURS.ink3}}footer{position:fixed;left:0;right:0;bottom:0;padding:.4rem 1rem;text-align:center;font-size:.75rem;color:${NOTICE_COLOURS.ink3};background:rgb(20 27 36/.92);border-top:1px solid rgb(164 179 197/.14)}`

/** A calm card with a title and a sentence, and the demo banner under it. */
export function noticeHtml(title: string, text: string, lang: 'ro' | 'en' = 'ro'): string {
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Acces · Orbit Nibiru</title><style>${STYLE}</style><body><main><span class="mark"></span><h1>${title}</h1><p>${text}</p></main><footer role="note">${BANNER_TEXT}</footer></body></html>`
}
