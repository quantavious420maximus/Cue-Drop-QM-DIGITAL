import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (p: string) => readFileSync(p, 'utf8')

describe('fiecare pagină cu date ale unei persoane sau ale unui rol își verifică singură sesiunea', () => {
  const pages: [string, string][] = [
    ['src/app/artist/[act]/page.tsx', "page: 'artist'"],
    ['src/app/bilet/[barcode]/page.tsx', "page: 'ticket'"],
    ['src/app/(magazin)/comanda/[order]/page.tsx', "page: 'order'"],
    ['src/app/campanii/[id]/participant/[fanId]/page.tsx', "page: 'participant'"],
    ['src/app/echipa/page.tsx', "page: 'team'"],
    ['src/app/regie/page.tsx', "page: 'regie'"],
    ['src/app/regie/perete/page.tsx', "page: 'wall'"],
    ['src/app/consola/incident/[id]/page.tsx', "page: 'incident'"],
    ['src/app/control/page.tsx', "page: 'control'"],
    ['src/app/consola/semnale/page.tsx', "page: 'harta'"],
    ['src/app/consola/punct/[id]/page.tsx', "page: 'harta'"],
    ['src/app/consola/departament/[id]/page.tsx', "page: 'departament'"],
    ['src/app/consola/post/[id]/page.tsx', "page: 'harta'"],
    ['src/app/consola/structura/page.tsx', "page: 'harta'"],
    ['src/app/consola/decizii/page.tsx', "page: 'harta'"],
    ['src/app/consola/firme/page.tsx', "page: 'harta'"],
    ['src/app/consola/contracte/page.tsx', "page: 'harta'"],
    ['src/app/consola/facturi/page.tsx', "page: 'harta'"],
    ['src/app/consola/bugete/page.tsx', "page: 'harta'"],
    ['src/app/consola/stoc/page.tsx', "page: 'harta'"],
    ['src/app/consola/salarizare/page.tsx', "page: 'harta'"],
    ['src/app/consola/venituri/page.tsx', "page: 'bani'"],
    ['src/app/consola/parteneri/page.tsx', "page: 'bani'"],
    ['src/app/consola/raport/page.tsx', "page: 'bani'"],
  ]
  it.each(pages)('%s cheamă requireView', (file, scope) => {
    const src = read(file)
    expect(src).toContain('requireView(')
    expect(src).toContain(scope)
  })

  it('/qr cere organizatorul în pagină, nu doar în matricea de căi', () => {
    for (const file of ['src/app/qr/page.tsx']) {
      const src = read(file)
      expect(src, file).toContain('requireView(')
    }
  })
})

describe('fiecare acțiune de server își verifică sesiunea', () => {
  const actions: [string, RegExp][] = [
    ['src/app/artist/[act]/actions.ts', /refuseUnlessAct\(/],
    ['src/app/consola/incident/[id]/actions.ts', /refuseUnless\('organizator'\)/],
    ['src/app/echipa/actions.ts', /refuseUnless\('echipa', 'organizator'\)/],
    ['src/app/qr/actions.ts', /refuseUnless\('organizator'\)/],
    ['src/app/bilet/[barcode]/choose.ts', /ownsTicket\(/],
    ['src/app/demo/client/actions.ts', /allows\(access, 'client'\)/],
    ['src/app/regie/actions.ts', /refuseUnless\('organizator'\)/],
    ['src/app/actions.ts', /refuseUnlessOwner()/],
    ['src/app/consola/punct/[id]/actions.ts', /refuseUnless\('organizator'\)/],
    ['src/app/consola/structura/actions.ts', /refuseUnless\('organizator'\)/],
    ['src/app/consola/decizii/actions.ts', /refuseUnless\('organizator'\)/],
    ['src/app/consola/facturi/actions.ts', /refuseUnless\('organizator'\)/],
    ['src/app/consola/contracte/actions.ts', /refuseUnless\('organizator'\)/],
    ['src/app/consola/stoc/actions.ts', /refuseUnless\('organizator'\)/],
  ]
  it.each(actions)('%s', (file, rule) => {
    expect(read(file)).toMatch(rule)
  })
})
