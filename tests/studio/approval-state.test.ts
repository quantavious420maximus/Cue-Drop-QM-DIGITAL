import { describe, expect, it } from 'vitest'
import { approvalState } from '../../src/domain/studio/approval-state'
import type { ClipStatus } from '../../src/domain/studio/types'

const clips = (...statuses: ClipStatus[]) => statuses.map((status) => ({ status }))

describe('starea cozii de aprobare, pentru pasul 9 al turului', () => {
  it('fără niciun clip nu e nimic de arătat', () => {
    expect(approvalState([])).toBe('none')
  })

  it('un clip trimis așteaptă un om, chiar dacă altul a fost deja aprobat', () => {
    expect(approvalState(clips('trimis'))).toBe('waiting')
    expect(approvalState(clips('aprobat', 'trimis'))).toBe('waiting')
  })

  it('coada goală după o aprobare nu e „nu s-a întâmplat nimic”: clipul a fost aprobat deja', () => {
    expect(approvalState(clips('aprobat'))).toBe('approved')
    // a scheduled, stopped or published clip was approved first
    for (const status of ['programat', 'oprit', 'publicat'] as const) expect(approvalState(clips(status)), status).toBe('approved')
  })

  it('o ciornă sau un clip respins nu înseamnă aprobare', () => {
    expect(approvalState(clips('ciorna'))).toBe('none')
    expect(approvalState(clips('respins'))).toBe('none')
    expect(approvalState(clips('ciorna', 'respins'))).toBe('none')
    expect(approvalState(clips('respins', 'aprobat'))).toBe('approved')
  })
})
