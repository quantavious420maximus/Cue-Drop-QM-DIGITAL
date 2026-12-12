import { describe, expect, it } from 'vitest'
import { OWNER, type Access } from '../../src/domain/acces/access'
import { createTwinYoga } from '../../src/twin/yoga'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { listReports } from '../../src/domain/incident/report'
import { fullStore, NOW } from '../integration/helpers'

const artist = (act: string): Access => ({ kind: 'role', claim: { role: 'artist', sub: act } })
const client: Access = { kind: 'role', claim: { role: 'client', sub: '-' } }

async function report(store: ReturnType<typeof fullStore>, access: Access | null, act: string) {
  const yoga = createTwinYoga(store, () => NOW, patternExtractor, undefined, undefined, null, null)
  const query = `mutation { scena_reportFromArtist(act: "${act}", kind: "intarziere", minutes: 30) { report { id } user_errors { code } } }`
  const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) }, { access })
  return (await res.json()) as { data: { scena_reportFromArtist: { report: { id: string } | null; user_errors: { code: string }[] } } }
}

describe('raportul vine doar de la artistul actului', () => {
  it('artistul altui act, clientul și lipsa sesiunii sunt refuzate, nu se scrie nimic', async () => {
    const s = fullStore()
    for (const access of [artist('alta-trupa'), client, null]) {
      const out = await report(s, access, 'trupa-nisipul-canta')
      expect(out.data.scena_reportFromArtist.report).toBeNull()
      expect(out.data.scena_reportFromArtist.user_errors[0].code).toBe('NEAUTORIZAT')
    }
    expect(listReports(s)).toEqual([])
  })

  it('artistul actului și proprietarul pot raporta', async () => {
    const s = fullStore()
    expect((await report(s, artist('trupa-nisipul-canta'), 'trupa-nisipul-canta')).data.scena_reportFromArtist.report).not.toBeNull()
    expect(listReports(s)).toHaveLength(1)
    expect((await report(fullStore(), OWNER, 'trupa-nisipul-canta')).data.scena_reportFromArtist.report).not.toBeNull()
  })
})
