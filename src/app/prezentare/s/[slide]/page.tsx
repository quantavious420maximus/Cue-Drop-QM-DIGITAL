import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Slide } from '../../../../components/prezentare/slides'
import { isSlideId } from '../../../../domain/prezentare/steps'
import { getT } from '../../../../lib/i18n/server'
import { pageTitle } from '../../../../lib/i18n/titles'
import { requireView } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Prezentare')
}

async function Content({ params }: { params: PageProps<'/prezentare/s/[slide]'>['params'] }) {
  await connection()
  const { slide } = await params
  await requireView(await readStore(), { page: 'prezentare' })
  if (!isSlideId(slide)) notFound()
  const { t } = await getT()
  return <Slide id={slide} t={t} />
}

/** One slide of the pitch, on the whole screen: one idea, large type. The owner only. The site header steps aside; the demo banner stays. */
export default function SlidePage(props: PageProps<'/prezentare/s/[slide]'>) {
  return (
    <Suspense fallback={<main className="pz-slide" aria-busy="true" />}>
      <Content params={props.params} />
    </Suspense>
  )
}
