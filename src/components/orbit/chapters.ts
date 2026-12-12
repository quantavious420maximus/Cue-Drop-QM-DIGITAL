import type { Lang } from '../../lib/i18n/lang'

export const demoChapters = (lang: Lang) => {
  const ro = lang === 'ro'
  return [
    { href: '/control', label: 'Event Control' },
    { href: '/consola/mesaj-artist', label: ro ? 'Mesajul artistului' : 'Artist message' },
    { href: '/consola/studio/fani', label: 'Studio AI' },
    { href: '/consola/structura?vedere=arbore', label: ro ? 'Organigrama' : 'Team tree' },
    { href: '/consola/studio/jackpot/montaj', label: 'Jackpot UGC' },
    { href: '/frontrow', label: 'FrontRow' },
    { href: '/consola/parteneri', label: ro ? 'Parteneri' : 'Partners' },
  ]
}
