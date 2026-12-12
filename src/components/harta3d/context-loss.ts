/** Only a mounted canvas can request fallback. Three releases the context on disposal. */
export function watchContext(canvas: EventTarget, onLost: (lost: boolean) => void, onError: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined
  function lost(event: Event) {
    event.preventDefault()
    onLost(true)
    clearTimeout(timer)
    timer = setTimeout(onError, 4000)
  }
  function restored() {
    clearTimeout(timer)
    onLost(false)
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)
  return () => {
    canvas.removeEventListener('webglcontextlost', lost)
    canvas.removeEventListener('webglcontextrestored', restored)
    clearTimeout(timer)
  }
}
