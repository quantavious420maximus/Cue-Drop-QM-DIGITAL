import { Suspense } from 'react'
import { SignInCard } from '../../components/auth/sign-in-card'
import { safeNext } from '../../lib/gate'

export const metadata = { title: 'Acces', description: 'Acces cu parolă.' }

async function Gate({ searchParams }: { searchParams: PageProps<'/parola'>['searchParams'] }) {
  const { eroare, inapoi } = await searchParams
  const back = safeNext(typeof inapoi === 'string' ? inapoi : null)
  return <SignInCard error={Boolean(eroare)} back={back} />
}

/**
 * A calm sign-in card (the demo banner comes from the layout) and a password field: nothing here says what the site is.
 * The fallback is the same card, so the form is reachable even before the request data arrives.
 */
export default function Parola({ searchParams }: PageProps<'/parola'>) {
  return (
    <Suspense fallback={<SignInCard error={false} back="/" />}>
      <Gate searchParams={searchParams} />
    </Suspense>
  )
}
