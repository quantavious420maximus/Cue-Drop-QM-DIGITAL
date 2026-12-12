import { connection } from 'next/server'
import { Suspense } from 'react'
import { OrbitBrand } from '../components/orbit/brand'
import { OrbitStory } from '../components/orbit/story'
import { storyData } from '../components/orbit/data'
import { currentAccess } from '../lib/session'
import { organiserHref } from '../lib/header-links'
import { getLang } from '../lib/i18n/server'
import '../components/orbit/orbit.css'

export const metadata = {
  title: 'Orbit Nibiru · The Crossing Point',
  description: 'Cum leagă Orbit Nibiru platforma de bilete de echipa din teren, artiști și fani.',
}

async function Story() {
  await connection() // The organiser link depends on session expiry at request time.
  const [lang, access] = await Promise.all([getLang(), currentAccess()])
  return <OrbitStory lang={lang} controlHref={organiserHref(access).href} data={storyData(lang)} />
}

export default function Home() {
  return (
    <Suspense fallback={<div className="orbit-loading" aria-busy="true"><OrbitBrand /></div>}>
      <Story />
    </Suspense>
  )
}
