import { describe, expect, it } from 'vitest'
import { rightCover, rightMaxWidth, setOpen, toggled } from '../../src/components/control/right-panel'

describe('o singură suprafață pe dreapta hărții', () => {
  it('deschizi Mesaje: QM se închide, și invers', () => {
    expect(toggled('qm', 'messages')).toBe('messages')
    expect(toggled('messages', 'qm')).toBe('qm')
    expect(setOpen('messages', 'qm', true)).toBe('qm')
    expect(setOpen('qm', 'messages', true)).toBe('messages')
  })
  it('același buton o închide pe cea deschisă; o închidere cerută de cealaltă nu o atinge', () => {
    expect(toggled('messages', 'messages')).toBeNull()
    expect(toggled(null, 'qm')).toBe('qm')
    expect(setOpen('qm', 'qm', false)).toBeNull()
    expect(setOpen('messages', 'qm', false)).toBe('messages')
  })
  it('acoperirea pentru cameră e a celei deschise; una închisă nu lasă o lățime veche', () => {
    expect(rightCover('messages', { messages: 440, qm: 376 })).toBe(440)
    expect(rightCover('qm', { messages: 440, qm: 376 })).toBe(376)
    expect(rightCover(null, { messages: 440, qm: 376 })).toBe(0)
  })
  it('sertarul de mesaje nu ajunge la cel din stânga', () => {
    expect(rightMaxWidth(0)).toBe('100%')
    expect(rightMaxWidth(412)).toContain('412px')
  })
})
