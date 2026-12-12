import { ticketMessage } from '../../domain/mesaj-artist/views'
import type { Store } from '../../domain/store'
import type { TFn } from '../../lib/i18n'
import { Card } from '../ds/card'
import { ClipPlayer } from './clip-player'
import { AwaitApproval } from './await-approval'

/**
 * The artist's message on „Biletul meu”. It says what is true of this ticket: nothing when no artist was chosen; that the message comes after the
 * approval when the artist is not approved yet (and nothing was generated); that its text is being written while the clip waits for the session; the real status of the clip while it is made; the clip with its AI label
 * when it is ready; or, when it failed or the consent was withdrawn, exactly that and no stand-in clip.
 */
export function TicketMessageCard({ store, barcode, t }: { store: Store; barcode: string; t: TFn }) {
  const m = ticketMessage(store, barcode)
  if (m.kind === 'none') return null
  const writing = m.kind === 'clip' && m.job.status === 'awaiting_script'
  const working = m.kind === 'clip' && (m.job.status === 'queued' || m.job.status === 'processing')
  return (
    <Card aria-labelledby="mesaj-bilet" className="grid gap-3 p-5" data-testid="ticket-mesaj" data-kind={m.kind} data-status={m.kind === 'clip' ? m.job.status : undefined}>
      <h2 id="mesaj-bilet" className="ds-section-title">{writing ? t('ma.tk.writing') : working ? t('ma.tk.preparing') : t('ma.tk.title', { name: m.artist_name })}</h2>
      {m.kind === 'awaiting' && (
        <>
          <p className="ds-subtitle">{t('ma.tk.awaiting', { name: m.artist_name })}</p>
          <AwaitApproval barcode={barcode} canStart={m.can_start} />
        </>
      )}
      {m.kind === 'withdrawn' && <p className="ds-subtitle">{t('ma.tk.withdrawn', { name: m.artist_name })}</p>}
      {m.kind === 'clip' && (
        <>
          {m.job.prepared && <p className="ds-subtitle" data-testid="ticket-mesaj-prepared" data-premade={m.job.premade ? 'true' : undefined}>{t(m.job.premade ? 'ma.tk.premade' : 'ma.tk.prepared')}</p>}
          <ClipPlayer key={m.job.id} clipId={m.job.id} initial={m.job.status} scriptBy={m.job.script_by} audience="buyer" name={m.artist_name} />
        </>
      )}
    </Card>
  )
}
