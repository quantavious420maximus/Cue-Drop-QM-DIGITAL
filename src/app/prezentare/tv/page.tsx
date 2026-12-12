import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { refuseUnlessOwner } from '../../../lib/session'
import { OrbitStory } from '../../../components/orbit/story'
import { storyData } from '../../../components/orbit/data'
import { Audience } from '../../../components/prezentare/live/audience'
import '../../../components/orbit/orbit.css'
import '../../../components/prezentare/live/live.css'

async function Stage() {
  await connection()
  if (await refuseUnlessOwner()) notFound()
  return <Audience><OrbitStory lang="ro" controlHref="/control" data={storyData('ro')} /></Audience>
}
export default function Page() {
  return <Suspense fallback={null}><Stage /></Suspense>
}
