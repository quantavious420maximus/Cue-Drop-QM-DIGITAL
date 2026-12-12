import { redirect } from 'next/navigation'
import { Suspense } from 'react'

async function Forward({ searchParams }: { searchParams: PageProps<'/consola'>['searchParams'] }): Promise<null> {
  const params = await searchParams
  const keep = new URLSearchParams()
  for (const key of ['punct', 'dep'] as const) {
    const v = params[key]
    if (typeof v === 'string' && v !== '') keep.set(key, v)
  }
  const query = keep.toString()
  return redirect(query ? `/control?${query}` : '/control')
}

/** The console's home is Event Control now: the map that used to be here is inside it. A place or a department asked for in the address goes along. */
export default function Harta({ searchParams }: PageProps<'/consola'>) {
  return (
    <Suspense fallback={null}>
      <Forward searchParams={searchParams} />
    </Suspense>
  )
}
