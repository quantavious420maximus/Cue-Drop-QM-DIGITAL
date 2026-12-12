import { BufferGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Shape } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Unit shapes for the decor (about one unit across, centred on the origin) so a row of instances can scale each to its size. All rounded, none flat boxes. */
const merge = (parts: BufferGeometry[]): BufferGeometry => {
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))
  parts.forEach((p) => p.dispose())
  g.deleteAttribute('uv')
  return g
}
const rbox = (x: number, y: number, z: number, r = 0.08): RoundedBoxGeometry => new RoundedBoxGeometry(x, y, z, 3, r)

export type ShapeName = 'car' | 'bus' | 'van' | 'container' | 'bell' | 'tent' | 'umbrella' | 'kiosk'

export function makeShape(name: ShapeName): BufferGeometry {
  switch (name) {
    case 'car':
      return merge([rbox(1, 0.5, 1, 0.2).translate(0, -0.22, 0), rbox(0.5, 0.42, 0.9, 0.16).translate(-0.05, 0.22, 0)])
    case 'bus':
      return merge([rbox(1, 0.8, 1, 0.16).translate(0, 0, 0), rbox(1.01, 0.24, 0.9, 0.05).translate(0, 0.12, 0)])
    case 'van':
      return merge([rbox(1, 0.62, 1, 0.14).translate(0, -0.18, 0), rbox(1, 0.4, 0.38, 0.12).translate(0, 0.3, 0.3)])
    case 'container':
      return merge([rbox(1, 1, 1, 0.05), rbox(0.96, 0.04, 1.02, 0.01).translate(0, 0.3, 0)])
    case 'bell': {
      const roof = new ConeGeometry(0.52, 0.62, 14).translate(0, 0.19, 0)
      const wall = new CylinderGeometry(0.46, 0.46, 0.26, 14).translate(0, -0.37, 0)
      return merge([roof, wall])
    }
    case 'tent': {
      const s = new Shape()
      s.moveTo(-0.5, -0.5)
      s.lineTo(0.5, -0.5)
      s.lineTo(0, 0.5)
      s.closePath()
      const g = new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })
      g.translate(0, 0, -0.5)
      return merge([g])
    }
    case 'umbrella': {
      const pole = new CylinderGeometry(0.02, 0.02, 1, 5).translate(0, 0, 0)
      const top = new ConeGeometry(0.5, 0.22, 10).translate(0, 0.42, 0)
      return merge([pole, top])
    }
    case 'kiosk':
      return merge([rbox(1, 0.62, 1, 0.1).translate(0, -0.19, 0), rbox(1.2, 0.08, 1.2, 0.03).translate(0, 0.28, 0.05)])
  }
}
