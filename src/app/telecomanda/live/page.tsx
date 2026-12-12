import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { refuseUnlessOwner } from '../../../lib/session'
import { Handset } from '../../../components/prezentare/live/handset'
import '../../../components/prezentare/live/live.css'

async function PrivateRemote() {
  await connection()
  if (await refuseUnlessOwner()) notFound()
  return <Handset />
}
export default function Page() {
  return <Suspense fallback={null}><PrivateRemote /></Suspense>
}
