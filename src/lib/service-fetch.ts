import { errorClassOf, recordFail, type ServiceId } from './ops-runtime'

/** One bounded retry only for safe reads. The caller validates the body before recording success. */
export async function serviceFetch(service: ServiceId, fetcher: typeof fetch, url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const read = (init.method ?? 'GET') === 'GET'
  for (let attempt = 0; ; attempt++) {
    const signal = AbortSignal.timeout(timeoutMs)
    try {
      const res = await fetcher(url, { ...init, signal: init.signal ? AbortSignal.any([signal, init.signal]) : signal })
      if (res.ok) return res
      recordFail(service, errorClassOf(res))
      if (!read || attempt || (res.status !== 429 && res.status < 500)) return res
      const header = res.headers.get('retry-after')
      const delay = header === null ? 250 : Math.max(250, Number(header) * 1000)
      if (!Number.isFinite(delay) || delay > 1500) return res
      await res.body?.cancel().catch(() => undefined)
      await new Promise(resolve => setTimeout(resolve, delay))
    } catch (error) {
      const kind = errorClassOf(error)
      recordFail(service, kind === 'other' ? 'network' : kind)
      if (!read || attempt || kind !== 'timeout' || init.signal?.aborted) throw error
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
}
