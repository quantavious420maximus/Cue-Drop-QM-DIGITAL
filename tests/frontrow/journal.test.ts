import { describe, expect, it } from 'vitest'
import { appendPoints, balanceOf, earnedFrom, journalIsConsistent, lifetimeOf, rebuildBalances } from '../../src/domain/frontrow/journal'
import { codes, must, NOW } from './helpers'

describe('points journal', () => {
  it('sums the balance and the lifetime from the entries', () => {
    let j = must(appendPoints([], { fanId: 'f-1', delta: 100, reason: 'submission_approved', ref: 's-1' }, NOW)).journal
    j = must(appendPoints(j, { fanId: 'f-1', delta: 40, reason: 'views', ref: 's-1#40' }, NOW)).journal
    j = must(appendPoints(j, { fanId: 'f-1', delta: -60, reason: 'adjustment', ref: 'spend-1' }, NOW)).journal
    j = must(appendPoints(j, { fanId: 'f-2', delta: 7, reason: 'adjustment', ref: 'x' }, NOW)).journal
    expect(balanceOf(j, 'f-1')).toBe(80)
    expect(lifetimeOf(j, 'f-1')).toBe(140)
    expect(balanceOf(j, 'f-2')).toBe(7)
    expect(balanceOf(j, 'nobody')).toBe(0)
  })

  it('only adds: the input list is never changed', () => {
    const before = must(appendPoints([], { fanId: 'f-1', delta: 5, reason: 'adjustment', ref: 'a' }, NOW)).journal
    const frozen = JSON.stringify(before)
    must(appendPoints(before, { fanId: 'f-1', delta: 9, reason: 'adjustment', ref: 'b' }, NOW))
    expect(JSON.stringify(before)).toBe(frozen)
  })

  it('writes the same reason and reference only once', () => {
    const first = must(appendPoints([], { fanId: 'f-1', delta: 100, reason: 'submission_approved', ref: 's-1' }, NOW))
    const again = must(appendPoints(first.journal, { fanId: 'f-1', delta: 100, reason: 'submission_approved', ref: 's-1' }, NOW))
    expect(again.duplicate).toBe(true)
    expect(again.journal).toHaveLength(1)
    expect(again.entry).toEqual(first.entry)
  })

  it('refuses an entry without reason, reference or a whole non-zero number', () => {
    expect(codes(appendPoints([], { fanId: 'f-1', delta: 0, reason: 'views', ref: 'a' }, NOW))).toEqual(['journal_delta'])
    expect(codes(appendPoints([], { fanId: 'f-1', delta: 1.5, reason: 'views', ref: 'a' }, NOW))).toEqual(['journal_delta'])
    expect(codes(appendPoints([], { fanId: 'f-1', delta: 5, reason: 'views', ref: '  ' }, NOW))).toEqual(['journal_ref'])
    expect(codes(appendPoints([], { fanId: 'f-1', delta: 5, reason: '' as 'views', ref: 'a' }, NOW))).toEqual(['journal_reason'])
    expect(codes(appendPoints([], { fanId: '', delta: 5, reason: 'views', ref: 'a' }, NOW))).toEqual(['journal_fan'])
  })

  it('rebuilds every balance from the journal alone and checks its own sequence', () => {
    let j = must(appendPoints([], { fanId: 'f-1', delta: 10, reason: 'adjustment', ref: 'a' }, NOW)).journal
    j = must(appendPoints(j, { fanId: 'f-2', delta: 20, reason: 'adjustment', ref: 'b' }, NOW)).journal
    j = must(appendPoints(j, { fanId: 'f-1', delta: -3, reason: 'adjustment', ref: 'c' }, NOW)).journal
    expect(Object.fromEntries(rebuildBalances(j))).toEqual({ 'f-1': 7, 'f-2': 20 })
    expect(journalIsConsistent(j)).toBe(true)
    expect(journalIsConsistent([j[1], j[0]])).toBe(false)
    expect(journalIsConsistent([j[0], { ...j[0], seq: 2 }])).toBe(false)
  })

  it('counts what one submission brought, base and views, without mixing in the next number', () => {
    let j = must(appendPoints([], { fanId: 'f-1', delta: 100, reason: 'submission_approved', ref: 's-1' }, NOW)).journal
    j = must(appendPoints(j, { fanId: 'f-1', delta: 30, reason: 'views', ref: 's-1#30' }, NOW)).journal
    j = must(appendPoints(j, { fanId: 'f-1', delta: 500, reason: 'submission_approved', ref: 's-10' }, NOW)).journal
    expect(earnedFrom(j, 'f-1', 's-1')).toBe(130)
  })
})
