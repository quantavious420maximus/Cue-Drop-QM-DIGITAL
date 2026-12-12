import { connection } from 'next/server'
import { Suspense } from 'react'
import { PageHeader } from '../../../components/ds/page'
import { AsideLink, Panel } from '../../../components/ds/panel'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { getLang } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { currentAccess, requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Presentation Mode')
}

async function Tools() {
  await connection()
  await requireView(await readStore(), { page: 'regie' })
  const owner = (await currentAccess())?.kind === 'owner'
  const ro = await getLang() === 'ro'
  return (
    <>
      <PageHeader section title="Presentation Mode" subtitle={ro ? 'Alege ce vrei să arăți și cum controlezi demonstrația.' : 'Choose what to show and how to run your demo.'} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel art="film" title={ro ? 'Demonstrație' : 'Demo'}>
          {owner && <AsideLink href="/start" title={ro ? 'Tur ghidat' : 'Guided tour'} sub={ro ? 'Alege un capitol sau pornește turul complet.' : 'Choose a chapter or run the full tour.'} />}
          <AsideLink href="/regie" title={ro ? 'Regie' : 'Director view'} sub={ro ? 'Controlează scenariile festivalului.' : 'Control festival scenarios.'} />
          <AsideLink href="/qr" prefetch={false} title={ro ? 'Coduri QR' : 'QR codes'} sub={ro ? 'Deschide experiența unui rol pe telefon.' : 'Open a role on a phone.'} />
        </Panel>
        {owner && <Panel art="mic" title={ro ? 'Prezentare pe scenă' : 'Stage presentation'}>
          <AsideLink href="/prezentare/tv" prefetch={false} title={ro ? 'Demo pe TV · Selfie și bilet' : 'TV demo · Selfie & ticket'} sub={ro ? 'Scanează codul cu telefonul pentru prompter și control.' : 'Scan to pair your phone and follow the script.'} />
          <AsideLink href="/prezentare/ecran" prefetch={false} title={ro ? 'Ecranul publicului' : 'Audience screen'} sub={ro ? 'Deschide pe proiector.' : 'Open on the projector.'} />
          <AsideLink href="/telecomanda" prefetch={false} title={ro ? 'Telecomandă' : 'Remote control'} sub={ro ? 'Controlează prezentarea de pe telefon.' : 'Run the presentation from your phone.'} />
        </Panel>}
      </div>
    </>
  )
}

export default function Presentation() {
  return <Suspense fallback={<PageSkeleton />}><Tools /></Suspense>
}
