import { Suspense } from 'react'
import { connection } from 'next/server'
import { currentAccess } from '../../../lib/session'
import { message } from '../../../lib/artist-demo'
import { getLang } from '../../../lib/i18n/server'
import { PageHeader } from '../../../components/ds/page'
import ArtistStudio from './studio'

async function Content() {
  await connection()
  const en=(await getLang())==='en'
  return <div className="grid gap-5">
    <PageHeader title={en?'Artists':'Artiști'} subtitle={en?'Personal video for a ticket buyer':'Mesaj video personalizat pentru cumpărătorul unui bilet'} />
    {(await currentAccess())?.kind==='owner' ? <ArtistStudio en={en} message={message} /> :
      <p>{en?'Only the owner can use this voice.':'Doar proprietarul contului poate folosi această voce.'}</p>}
  </div>
}
export default function Page() {
  return <Suspense fallback={<p>Orbit…</p>}><Content /></Suspense>
}
