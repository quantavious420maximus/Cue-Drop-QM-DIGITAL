'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { VIEW_PARAM, type StructureView } from '../../domain/structura/team-tree-view'
import { useT } from '../../lib/i18n/client'
import { Segmented } from '../ds/segmented'

/** „Listă | Arbore” on the structure page. The choice lives in the address, so a link to the tree opens the tree. */
export function ViewSwitch({ value }: { value: StructureView }) {
  const { t } = useT()
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Segmented<StructureView>
      label={t('arb.view.label')}
      className="w-fit"
      value={value}
      disabled={pending}
      options={[
        { id: 'lista', label: t('arb.view.list'), props: { 'data-testid': 'vedere-lista' } },
        { id: 'arbore', label: t('arb.view.tree'), props: { 'data-testid': 'vedere-arbore' } },
      ]}
      onChange={(next) => {
        if (next === value) return
        // what was looked for goes along; what was open in the tree does not mean anything in the list
        const params = new URLSearchParams(window.location.search)
        params.delete('nod')
        if (next === 'lista') params.set(VIEW_PARAM, 'lista')
        else params.delete(VIEW_PARAM)
        const query = params.toString()
        start(() => router.push(`/consola/structura${query ? `?${query}` : ''}`, { scroll: false }))
      }}
    />
  )
}
