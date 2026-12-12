import { describe, expect, it } from 'vitest'
import { parseDecimal, parseProductList, parseTicketList } from '../../src/domain/lansare/parse'

describe('parseTicketList', () => {
  it('citește o linie completă, cu virgulă zecimală și rate', () => {
    const r = parseTicketList('Acces general · 3 zile; 349,50; 12,5; 800; 3; 4; 2027-07-08')
    expect(r.errors).toEqual([])
    expect(r.products).toEqual([{ line: 1, name: 'Acces general · 3 zile', price: 34950, fee_amount: 12.5, stock: 800, nr_of_days: 3, installments_max_count: 4, starts_on: '2027-07-08' }])
  })

  it('ratele sunt opționale: gol sau câmp lipsă', () => {
    const r = parseTicketList('A; 100; 0; 10; 1; ; 2027-07-08\nB; 100,00; 5; 10; 2; 2027-07-08')
    expect(r.errors).toEqual([])
    expect(r.products.map((p) => p.installments_max_count)).toEqual([null, null])
  })

  it('o linie greșită nu le scoate pe cele bune, iar linia goală se numără', () => {
    const r = parseTicketList('Bun; 100; 5; 10; 1; 2027-07-08\n\nProst; mult; 5; zece; 1; 8 iulie\nAlt bun; 1.250,5; 0; 20; 2; 3; 2027-07-09')
    expect(r.products.map((p) => p.name)).toEqual(['Bun', 'Alt bun'])
    expect(r.products[1].price).toBe(125050)
    expect(r.errors).toHaveLength(1)
    expect(r.errors[0].line).toBe(3)
    expect(r.errors[0].message).toContain('Prețul')
    expect(r.errors[0].message).toContain('Stocul')
    expect(r.errors[0].message).toContain('AAAA-LL-ZZ')
  })

  it('număr greșit de câmpuri, dată inexistentă, rate în afara limitelor și nume repetat', () => {
    const r = parseTicketList('doar; trei; câmpuri\nX; 10; 0; 5; 1; 2027-02-30\nY; 10; 0; 5; 1; 1; 2027-07-08\nZ; 10; 0; 5; 1; 2027-07-08\nz; 10; 0; 5; 1; 2027-07-08')
    expect(r.errors.map((e) => e.line)).toEqual([1, 2, 3, 5])
    expect(r.errors[0].message).toContain('3 câmpuri')
    expect(r.errors[3].message).toContain('linia 4')
    expect(r.products.map((p) => p.name)).toEqual(['Z'])
  })

  it('textul gol și comentariile nu dau nici bilete, nici erori', () => {
    expect(parseTicketList('')).toEqual({ products: [], errors: [] })
    expect(parseTicketList('# format\n   \n')).toEqual({ products: [], errors: [] })
  })
})

describe('parseProductList', () => {
  it('cele patru tipuri', () => {
    const r = parseProductList('Autocar Cluj; transport; 80; 40\nCamping; cazare; 150,50; 10\nFast lane; fast_lane; 60; 100\nTricou; MERCH; 90; 50')
    expect(r.errors).toEqual([])
    expect(r.benefits.map((b) => [b.kind, b.value, b.stock])).toEqual([['transport', 8000, 40], ['accommodation', 15050, 10], ['fast_lane', 6000, 100], ['merch', 9000, 50]])
  })

  it('tip necunoscut și câmpuri greșite, pe linie', () => {
    const r = parseProductList('Ceva; magie; 10; 5\nFără preț; merch; ; 5\nBun; merch; 10; 5')
    expect(r.benefits).toHaveLength(1)
    expect(r.errors.map((e) => e.line)).toEqual([1, 2])
    expect(r.errors[0].message).toContain('transport, cazare, fast_lane, merch')
  })
})

describe('parseDecimal', () => {
  it('virgula, punctul de mii și respingerile', () => {
    expect(parseDecimal('199,50')).toBe(199.5)
    expect(parseDecimal('1.250,5')).toBe(1250.5)
    expect(parseDecimal('199.5')).toBe(199.5)
    expect(parseDecimal('199,555')).toBeNull()
    expect(parseDecimal('abc')).toBeNull()
    expect(parseDecimal('')).toBeNull()
  })
})
