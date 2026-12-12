import { describe, expect, it } from 'vitest'
import { advanceHandoff, assignTask, createHandoff, listOpenHandoffs } from '../../src/domain/mesaje/handoffs'
import { cleanText, mentionCandidates, sendMessage, sendMessageToDepartment, sendMessageToPost, visibleThreads } from '../../src/domain/mesaje/messages'
import { threadVisible } from '../../src/domain/mesaje/access'
import { MENTIONS_MAX, MESSAGE_MAX } from '../../src/domain/mesaje/types'
import { ALL_SCOPE, freshStore, NOW, postOf, scopeFor } from './helpers'

const DUE = '2026-11-26T18:00:00.000Z'

describe('mesajele sunt text simplu', () => {
  it('cel mult 2000 de caractere, nu goale, fără caractere de control', () => {
    expect(cleanText('a'.repeat(MESSAGE_MAX)).ok).toBe(true)
    expect(cleanText('a'.repeat(MESSAGE_MAX + 1))).toMatchObject({ ok: false, errors: [{ code: 'TEXT_TOO_LONG' }] })
    expect(cleanText('   \n ')).toMatchObject({ ok: false, errors: [{ code: 'EMPTY_TEXT' }] })
    expect(cleanText(42)).toMatchObject({ ok: false })
    expect(cleanText('una\u0000 \u0007doua\r\ntrei')).toEqual({ ok: true, value: 'una doua\ntrei' })
  })

  it('un mesaj cu etichetă de script se păstrează întocmai: nu se interpretează, nu se transformă, nu se leagă', () => {
    const s = freshStore()
    const payload = '<script>alert(1)</script> <b>gros</b> [click](https://rau.example.test) https://rau.example.test **bold** <img src=x onerror=alert(1)>'
    const from = postOf(s, '47')
    const r = sendMessageToDepartment(s, ALL_SCOPE, { from_post_id: from.id, department_id: 'dep-46', text: payload }, NOW)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value.message.text).toBe(payload)
    expect(s.messages.get(r.value.message.id)?.text).toBe(payload)
  })

  it('mențiunile sunt posturi alese din listă: un nume tastat în text nu leagă pe nimeni, un id care nu există e refuzat', () => {
    const s = freshStore()
    const from = postOf(s, '47')
    const other = postOf(s, '49')
    const typed = sendMessageToDepartment(s, ALL_SCOPE, { from_post_id: from.id, department_id: 'dep-46', text: `Spune-i lui @${other.holder} (${other.id}) să vină` }, NOW)
    expect(typed.ok && typed.value.message.mentions).toEqual([])
    expect(typed.ok && s.threads.get(typed.value.thread.id)!.post_ids).not.toContain(other.id)
    expect(sendMessageToDepartment(s, ALL_SCOPE, { from_post_id: from.id, department_id: 'dep-46', text: 'ok', mentions: ['nu-exista'] }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'POST_NOT_FOUND' }] })
    const many = [...s.posts.values()].slice(0, MENTIONS_MAX + 1).map((p) => p.id)
    expect(sendMessageToDepartment(s, ALL_SCOPE, { from_post_id: from.id, department_id: 'dep-46', text: 'ok', mentions: many }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'TOO_MANY_MENTIONS' }] })
    const picked = sendMessageToDepartment(s, ALL_SCOPE, { from_post_id: from.id, department_id: 'dep-46', text: 'ok', mentions: [other.id, other.id] }, NOW)
    expect(picked.ok && picked.value.message.mentions).toEqual([other.id])
    expect(picked.ok && s.threads.get(picked.value.thread.id)!.post_ids).toContain(other.id)
    const list = mentionCandidates(s, ALL_SCOPE, null, from.id)
    expect(list.length).toBeGreaterThan(0)
    expect(list.length).toBeLessThanOrEqual(80)
    expect(list.some((c) => c.post_id === from.id)).toBe(false)
  })
})

describe('trimiterea către un departament sau un post', () => {
  it('un departament: firul e între cele două departamente, scris de un post al primului', () => {
    const s = freshStore()
    const from = postOf(s, '47')
    const r = sendMessageToDepartment(s, scopeFor(s, from.id), { from_post_id: from.id, department_id: 'dep-46', text: 'Aveți oameni liberi?' }, NOW)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value.thread).toMatchObject({ kind: 'departamente', department_ids: ['dep-47', 'dep-46'], message_count: 1, created_by_post_id: from.id })
    expect(r.value.message).toMatchObject({ n: 1, from_post_id: from.id, to_department_id: 'dep-46' })
  })

  it('un post: firul e direct, doar cei doi', () => {
    const s = freshStore()
    const from = postOf(s, '47')
    const to = postOf(s, '49')
    const r = sendMessageToPost(s, ALL_SCOPE, { from_post_id: from.id, post_id: to.id, text: 'Salut' }, NOW)
    expect(r.ok && r.value.thread).toMatchObject({ kind: 'directa', department_ids: [], post_ids: [from.id, to.id] })
  })

  it('fără destinatar și fără fir, nu se trimite; un răspuns merge în firul existent', () => {
    const s = freshStore()
    const from = postOf(s, '47')
    expect(sendMessage(s, ALL_SCOPE, { from_post_id: from.id, text: 'ok' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NO_RECIPIENT' }] })
    const first = sendMessageToDepartment(s, ALL_SCOPE, { from_post_id: from.id, department_id: 'dep-46', text: 'unu' }, NOW)
    if (!first.ok) throw new Error('first')
    const reply = sendMessage(s, ALL_SCOPE, { from_post_id: postOf(s, '46').id, thread_id: first.value.thread.id, text: 'doi' }, NOW)
    expect(reply.ok && reply.value.message.n).toBe(2)
    expect(s.threads.get(first.value.thread.id)?.message_count).toBe(2)
  })

  it('mesajele se scriu în jurnal fără text, doar cu ids', () => {
    const s = freshStore()
    const before = s.journal.all().length
    const from = postOf(s, '47')
    sendMessageToDepartment(s, ALL_SCOPE, { from_post_id: from.id, department_id: 'dep-46', text: 'secret de familie' }, NOW)
    const added = s.journal.all().slice(before)
    expect(added.map((e) => e.type)).toEqual(['mesaje.message_sent'])
    expect(JSON.stringify(added)).not.toContain('secret de familie')
  })
})

describe('cine vede ce', () => {
  const s = freshStore()
  const crowd = postOf(s, '47')
  const security = postOf(s, '46')
  const medical = postOf(s, '49')
  const crowdTeam = postOf(s, '47', 'sef_echipa', 'sector-1')
  const opened = sendMessageToDepartment(s, scopeFor(s, crowd.id), { from_post_id: crowd.id, department_id: 'dep-46', text: 'Aveți oameni liberi?' }, NOW)
  if (!opened.ok) throw new Error('setup')
  const thread = opened.value.thread

  it('departamentele din fir îl văd, și membrii lor; cele din afară nu', () => {
    expect(threadVisible(s, scopeFor(s, crowd.id), thread)).toBe(true)
    expect(threadVisible(s, scopeFor(s, security.id), thread)).toBe(true)
    expect(threadVisible(s, scopeFor(s, crowdTeam.id), thread)).toBe(true)
    expect(threadVisible(s, scopeFor(s, medical.id), thread)).toBe(false)
    expect(visibleThreads(s, scopeFor(s, medical.id)).some((t) => t.id === thread.id)).toBe(false)
  })

  it('proprietarul și organizatorul văd tot; fără sesiune nu se vede nimic', () => {
    expect(visibleThreads(s, ALL_SCOPE).length).toBe(s.threads.size)
    expect(visibleThreads(s, null)).toEqual([])
  })

  it('un post vede doar firele în care e implicat el sau departamentul lui', () => {
    for (const post of [crowd, security, medical, crowdTeam]) {
      const mine = visibleThreads(s, scopeFor(s, post.id))
      for (const t of mine) expect(t.post_ids.includes(post.id) || (post.department_id !== null && t.department_ids.includes(post.department_id))).toBe(true)
      for (const t of s.threads.values()) if (!mine.includes(t)) expect(t.post_ids.includes(post.id) || (post.department_id !== null && t.department_ids.includes(post.department_id)), `${post.id} ${t.id}`).toBe(false)
    }
  })

  it('un post scrie doar ca el însuși și nu răspunde într-un fir pe care nu îl vede', () => {
    expect(sendMessage(s, scopeFor(s, medical.id), { from_post_id: crowd.id, to_department_id: 'dep-46', text: 'în numele altuia' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(sendMessage(s, scopeFor(s, medical.id), { from_post_id: medical.id, thread_id: thread.id, text: 'intru în fir' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'THREAD_NOT_FOUND' }] })
    expect(sendMessage(s, null, { from_post_id: medical.id, to_department_id: 'dep-46', text: 'x' }, NOW)).toMatchObject({ ok: false })
  })

  it('un post nu scrie despre un obiect pe care nu îl vede: o problemă, un loc, un contract din afara domeniului', () => {
    const from = scopeFor(s, medical.id)
    expect(sendMessage(s, from, { from_post_id: medical.id, to_department_id: 'dep-46', text: 'x', object: { kind: 'loc', id: 'bar-3' } }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    const contract = [...s.contracts.values()].find((c) => c.department_id !== medical.department_id)!
    expect(sendMessage(s, from, { from_post_id: medical.id, to_department_id: 'dep-46', text: 'x', object: { kind: 'contract', id: contract.id } }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(sendMessage(s, from, { from_post_id: medical.id, to_department_id: 'dep-46', text: 'x', object: { kind: 'problema', id: 'sector_aglomerat:sector-1' } }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    // its own department's contract is fine
    const own = [...s.contracts.values()].find((c) => c.department_id === medical.department_id)!
    expect(sendMessage(s, from, { from_post_id: medical.id, to_department_id: 'dep-46', text: 'x', object: { kind: 'contract', id: own.id } }, NOW).ok).toBe(true)
  })
})

describe('predări', () => {
  const setup = () => {
    const s = freshStore()
    return { s, crowd: postOf(s, '47'), security: postOf(s, '46'), medical: postOf(s, '49') }
  }

  it('o predare are termen, stare „trimisă”, un fir și apare în lista departamentului primitor', () => {
    const { s, crowd } = setup()
    const r = createHandoff(s, scopeFor(s, crowd.id), { from_post_id: crowd.id, to_department_id: 'dep-46', subject: 'Doi agenți la intrare', detail: 'Pentru ora 22.', due: DUE }, NOW)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value).toMatchObject({ kind: 'predare', status: 'trimisa', to_department_id: 'dep-46', from_department_id: 'dep-47', due: DUE })
    expect(s.threads.get(r.value.thread_id)?.handoff_id).toBe(r.value.id)
    const incoming = listOpenHandoffs(s, ALL_SCOPE, 'dep-46').find((o) => o.handoff.id === r.value.id)
    expect(incoming?.direction).toBe('incoming')
    expect(listOpenHandoffs(s, ALL_SCOPE, 'dep-47').find((o) => o.handoff.id === r.value.id)?.direction).toBe('outgoing')
  })

  it('cere un termen valid, un titlu și un alt departament', () => {
    const { s, crowd } = setup()
    const base = { from_post_id: crowd.id, to_department_id: 'dep-46', subject: 'x', due: DUE }
    expect(createHandoff(s, ALL_SCOPE, { ...base, due: 'mâine' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_DUE' }] })
    expect(createHandoff(s, ALL_SCOPE, { ...base, subject: ' ' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'EMPTY_SUBJECT' }] })
    expect(createHandoff(s, ALL_SCOPE, { ...base, to_department_id: 'dep-47' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'SAME_DEPARTMENT' }] })
    expect(createHandoff(s, ALL_SCOPE, { ...base, to_department_id: 'dep-999' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'DEPARTMENT_NOT_FOUND' }] })
  })

  it('merge pe stări în ordine: primită, în lucru, închisă; doar destinatarul o mută', () => {
    const { s, crowd, security, medical } = setup()
    const h = createHandoff(s, ALL_SCOPE, { from_post_id: crowd.id, to_department_id: 'dep-46', subject: 'Doi agenți', due: DUE }, NOW)
    if (!h.ok) throw new Error('setup')
    const id = h.value.id
    expect(advanceHandoff(s, scopeFor(s, crowd.id), id, 'primeste', crowd.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(advanceHandoff(s, scopeFor(s, medical.id), id, 'primeste', medical.id, NOW)).toMatchObject({ ok: false })
    expect(advanceHandoff(s, scopeFor(s, security.id), id, 'in_lucru', security.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'STEP_ORDER' }] })
    expect(advanceHandoff(s, scopeFor(s, security.id), id, 'primeste', security.id, NOW)).toMatchObject({ ok: true, value: { status: 'primita' } })
    expect(advanceHandoff(s, scopeFor(s, security.id), id, 'in_lucru', security.id, NOW)).toMatchObject({ ok: true, value: { status: 'in_lucru' } })
    expect(advanceHandoff(s, scopeFor(s, security.id), id, 'inchide', security.id, NOW)).toMatchObject({ ok: true, value: { status: 'inchisa' } })
    expect(advanceHandoff(s, scopeFor(s, security.id), id, 'refuza', security.id, NOW, 'prea târziu')).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_CLOSED' }] })
    const kept = s.handoffs.get(id)!
    expect(kept.history.map((x) => x.status)).toEqual(['trimisa', 'primita', 'in_lucru', 'inchisa'])
    expect(listOpenHandoffs(s, ALL_SCOPE, 'dep-46').some((o) => o.handoff.id === id)).toBe(false)
    // every step is also a line in the thread, written by the one who took it
    expect(s.threads.get(kept.thread_id)!.message_count).toBe(4)
  })

  it('un refuz cere un motiv și rămâne cu el', () => {
    const { s, crowd, security } = setup()
    const h = createHandoff(s, ALL_SCOPE, { from_post_id: crowd.id, to_department_id: 'dep-46', subject: 'Doi agenți', due: DUE }, NOW)
    if (!h.ok) throw new Error('setup')
    expect(advanceHandoff(s, scopeFor(s, security.id), h.value.id, 'refuza', security.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'REASON_REQUIRED' }] })
    const r = advanceHandoff(s, scopeFor(s, security.id), h.value.id, 'refuza', security.id, NOW, 'Nu avem oameni liberi')
    expect(r).toMatchObject({ ok: true, value: { status: 'refuzata', refuse_reason: 'Nu avem oameni liberi' } })
  })

  it('o atribuire către un post: doar acel post confirmă primirea', () => {
    const { s, crowd } = setup()
    const lead = postOf(s, '47', 'sef_echipa', 'sector-1')
    const mate = postOf(s, '47', 'sef_echipa', 'sector-2')
    const r = assignTask(s, scopeFor(s, crowd.id), { from_post_id: crowd.id, to_post_id: lead.id, subject: 'Numără stewarzii', due: DUE }, NOW)
    expect(r.ok && r.value).toMatchObject({ kind: 'atribuire', to_post_id: lead.id, status: 'trimisa' })
    if (!r.ok) return
    expect(advanceHandoff(s, scopeFor(s, mate.id), r.value.id, 'primeste', mate.id, NOW)).toMatchObject({ ok: false })
    expect(advanceHandoff(s, scopeFor(s, crowd.id), r.value.id, 'primeste', crowd.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(advanceHandoff(s, scopeFor(s, lead.id), r.value.id, 'primeste', lead.id, NOW)).toMatchObject({ ok: true, value: { status: 'primita' } })
    expect(assignTask(s, ALL_SCOPE, { from_post_id: crowd.id, to_post_id: crowd.id, subject: 'x', due: DUE }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'SELF_ASSIGN' }] })
  })

  it('un post nu predă în numele altuia și nu vede lista altui departament', () => {
    const { s, crowd, medical } = setup()
    expect(createHandoff(s, scopeFor(s, medical.id), { from_post_id: crowd.id, to_department_id: 'dep-46', subject: 'x', due: DUE }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(listOpenHandoffs(s, scopeFor(s, medical.id), 'dep-46')).toEqual([])
    expect(listOpenHandoffs(s, scopeFor(s, postOf(s, '46').id), 'dep-46').length).toBeGreaterThan(0)
  })
})
