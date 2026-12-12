import { NextResponse } from 'next/server'
import { canView } from '../../../../../domain/acces/access'
import { acreditariCsv } from '../../../../../domain/acreditari/export'
import { buclaCsv, isBuclaTable } from '../../../../../domain/bucla/export'
import { buclaView } from '../../../../../domain/bucla/funnel'
import { fanRanking } from '../../../../../domain/bucla/rank'
import { csvOf, isExportPage } from '../../../../../domain/bani/tables'
import { frontrowCsv, isFrontrowTable } from '../../../../../domain/frontrow/export'
import { readState } from '../../../../../domain/frontrow/store'
import { holderMap } from '../../../../../domain/frontrow/holder'
import { departmentCsv, isDepartmentTable } from '../../../../../domain/departament/export'
import { departmentHome } from '../../../../../domain/departament/home'
import { scopeForAccess } from '../../../../../domain/control/scope'
import { inviteeView } from '../../../../../domain/evenimente/invitee'
import { peopleCsv } from '../../../../../domain/oameni/export'
import { peopleScope } from '../../../../../domain/oameni/scope'
import { readMoneyStore } from '../../../../../lib/money'
import { currentAccess } from '../../../../../lib/session'
import { actionStore } from '../../../../../twin/active'
import { eventIdText } from '../../../../../domain/evenimente/active'
import { readinessCsv } from '../../../../../domain/evenimente/ready'
import { readStore } from '../../../../../twin/request'

const HEADERS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }

const csvResponse = (file: { filename: string; body: string }): NextResponse =>
  new NextResponse(file.body, { headers: { ...HEADERS, 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${file.filename}"` } })

/**
 * One table as a CSV file (UTF-8 with a BOM, `;` between fields).
 *  - The money pages: the organiser, the owner or a finance head; anybody else gets 403 and no data. `?partener=<id>` adds that partner's hours.
 *  - `oameni/oameni` and `oameni/acreditari`: the people page's reach (the organiser sees all, a department head its own part), the same rule as the page.
 *    With `?eveniment=ev1` they are the tables of a prepared event (organiser and owner only), and `evenimente/gata` is its „Gata de lucru” checklist.
 *  - `bucla/<tabel>`: a table of the Loop page, for who may open that page (`?seed=1` adds the demo history, marked as such).
 *  - `frontrow/<tabel>` (`pe-misiune`, `pe-artist`): the results of Frontrow, for who may open its console page (the organiser and the owner); the views in it are a model and every row says so.
 *  - `departament/<tabel>?dep=<id>`: a table of the home of a department, for whoever may open that home (the figures of Event Control carry their source).
 */
export async function GET(request: Request, { params }: RouteContext<'/consola/export/[pagina]/[tabel]'>): Promise<NextResponse> {
  const { pagina, tabel } = await params
  const now = new Date()
  const access = await currentAccess()
  const wanted = new URL(request.url).searchParams.get('eveniment')
  if (pagina === 'bucla') {
    // the Loop page's tables: the same reach as the page (the organiser, the owner, a post of the department „Social și creatori”); `?seed=1` adds the demo history as rows of its own
    const store = await readStore()
    if (!canView(store, access, { page: 'bucla' }, now)) return new NextResponse('Neautorizat.', { status: 403, headers: HEADERS })
    const slug = decodeURIComponent(tabel)
    if (!isBuclaTable(slug)) return new NextResponse('Tabelul nu există.', { status: 404, headers: HEADERS })
    return csvResponse(buclaCsv(buclaView(store, now, { seed: new URL(request.url).searchParams.get('seed') === '1' }), fanRanking(store), slug))
  }
  if (pagina === 'frontrow') {
    // the results of Frontrow: the same reach as the console page (the organiser, the owner); nobody else gets a byte
    const store = await readStore()
    if (!canView(store, access, { page: 'frontrow' }, now)) return new NextResponse('Neautorizat.', { status: 403, headers: HEADERS })
    const slug = decodeURIComponent(tabel)
    if (!isFrontrowTable(slug)) return new NextResponse('Tabelul nu există.', { status: 404, headers: HEADERS })
    const state = readState(store)
    return csvResponse(frontrowCsv(state, slug, now, holderMap(state, store)))
  }
  if (pagina === 'departament') {
    // the home of a department, with the same reach as the page: who may open it gets its tables, cut to what they may see. A person who came in through the invitation to a
    // prepared event reads that event (named by their link); an organiser may ask for one with `?eveniment=`; every other session reads the demo event.
    const real = await readStore()
    const id = new URL(request.url).searchParams.get('dep') ?? ''
    const invitee = inviteeView(real, access)
    const asked = wanted === null ? null : eventIdText(wanted)
    const store = invitee ? invitee.store : wanted !== null && asked === null ? null : actionStore(real, access, asked)
    const slug = decodeURIComponent(tabel)
    if (!store || !canView(store, access, { page: 'departament', id }, now)) return new NextResponse('Neautorizat.', { status: 403, headers: HEADERS })
    if (!isDepartmentTable(slug)) return new NextResponse('Tabelul nu există.', { status: 404, headers: HEADERS })
    const home = departmentHome(store, scopeForAccess(store, access, now), id, now)
    const file = home.ok ? departmentCsv(home.value, slug) : null
    if (!file) return new NextResponse('Tabelul nu există.', { status: 404, headers: HEADERS })
    return csvResponse(file)
  }
  if (pagina === 'oameni' || pagina === 'evenimente') {
    // `?eveniment=ev1` asks for a prepared event's table; without it, the demo event's. A prepared event is only open to who may prepare events.
    const id = wanted === null ? null : eventIdText(wanted)
    const store = wanted !== null && id === null ? null : actionStore(await readStore(), access, id)
    if (!store) return new NextResponse('Neautorizat.', { status: 403, headers: HEADERS })
    if (pagina === 'evenimente') {
      if (id === null || decodeURIComponent(tabel) !== 'gata') return new NextResponse('Tabelul nu există.', { status: 404, headers: HEADERS })
      return csvResponse(readinessCsv(store, now))
    }
    const scope = canView(store, access, { page: 'oameni' }, now) ? peopleScope(store, access, now) : null
    if (!scope) return new NextResponse('Neautorizat.', { status: 403, headers: HEADERS })
    const slug = decodeURIComponent(tabel)
    if (slug === 'oameni') return csvResponse(peopleCsv(store, scope, now))
    if (slug === 'acreditari') return csvResponse(acreditariCsv(store, scope, now))
    return new NextResponse('Tabelul nu există.', { status: 404, headers: HEADERS })
  }
  const store = await readMoneyStore(now)
  if (!canView(store, access, { page: 'bani' }, now)) return new NextResponse('Neautorizat.', { status: 403, headers: HEADERS })
  if (!isExportPage(pagina)) return new NextResponse('Pagina nu are exporturi.', { status: 404, headers: HEADERS })
  const partner = new URL(request.url).searchParams.get('partener') ?? undefined
  const file = csvOf(store, now, pagina, decodeURIComponent(tabel), partner)
  if (!file) return new NextResponse('Tabelul nu există.', { status: 404, headers: HEADERS })
  return csvResponse(file)
}
