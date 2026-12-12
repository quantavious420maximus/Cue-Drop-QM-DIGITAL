/**
 * Keeps the test browser silent. QM speaks every answer, and the browser's own voice (and any audio element) would play through the real
 * speakers of the machine the suite runs on. In the page, `speechSynthesis.speak` and `HTMLMediaElement.play` are replaced by versions that
 * make no sound but fire the same events (`start`/`end`, `ended`), so the app's queue of sentences still advances and what the tests say about
 * speaking still holds. Used by `e2e/base.ts` for every context of the suite; scripts that drive the app by hand use the same text.
 */
export const SILENCE_SCRIPT = `(() => {
  const emit = (target, name) => { const e = new Event(name); const h = target['on' + name]; if (typeof h === 'function') h.call(target, e); target.dispatchEvent(e) }
  if (typeof SpeechSynthesis !== 'undefined') {
    SpeechSynthesis.prototype.speak = function (u) { (window.__spoken = window.__spoken || []).push(u.text); setTimeout(() => { emit(u, 'start'); setTimeout(() => emit(u, 'end'), 0) }, 0) }
  }
  if (typeof HTMLMediaElement !== 'undefined') {
    HTMLMediaElement.prototype.play = function () { const el = this; setTimeout(() => emit(el, 'ended'), 0); return Promise.resolve() }
  }
})()`
