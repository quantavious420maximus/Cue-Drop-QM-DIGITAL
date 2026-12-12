/** The demo note: on every page that had it, a quiet translucent strip at the bottom (ds.css [data-demo-banner]). The text comes in the page's language. */
export function DemoBanner({ text }: { text: string }) {
  return (
    <div role="note" data-demo-banner data-hide-in-pane className="fixed inset-x-0 bottom-0 px-4 py-1.5 text-center">
      {text}
    </div>
  )
}
