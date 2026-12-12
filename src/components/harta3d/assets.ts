import { BoxGeometry, BufferGeometry, CanvasTexture, CapsuleGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, Float32BufferAttribute, RepeatWrapping, RingGeometry, SphereGeometry, SRGBColorSpace, TorusGeometry } from 'three'
import { seeded } from './coords'

/** Shared shapes, built once for the whole scene and freed with it. Unit sizes: scale them on the mesh. */
export interface Assets {
  box: BoxGeometry
  cylinder: CylinderGeometry
  pyramid: ConeGeometry
  cone: ConeGeometry
  sphere: SphereGeometry
  capsule: CapsuleGeometry
  disc: CircleGeometry
  ring: RingGeometry
  arch: TorusGeometry
  halo: TorusGeometry
  beam: BufferGeometry
  column: BufferGeometry
  poolTexture: CanvasTexture
  awningTexture: CanvasTexture
  ledTexture: CanvasTexture
  dispose(): void
}

const canvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('canvas 2d')
  return [c, ctx]
}

/** Gives a geometry a colour attribute with an alpha that fades from `top` to `bottom` along the vertical axis (between `y0` and `y1`). */
function fadeAlong(geometry: BufferGeometry, y0: number, y1: number, top: number, bottom: number): BufferGeometry {
  const pos = geometry.getAttribute('position')
  const data = new Float32Array(pos.count * 4)
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getY(i) - y1) / (y0 - y1)))
    data.set([1, 1, 1, bottom + (top - bottom) * t], i * 4)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(data, 4))
  return geometry
}

export function createAssets(): Assets {
  const pool = canvas(128, 128)
  const g = pool[1].createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,0.95)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.4)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  pool[1].fillStyle = g
  pool[1].fillRect(0, 0, 128, 128)
  const poolTexture = new CanvasTexture(pool[0])
  poolTexture.colorSpace = SRGBColorSpace

  // striped awning: warm bands that the colour of each booth tints
  const awn = canvas(128, 32)
  for (let i = 0; i < 8; i++) {
    awn[1].fillStyle = i % 2 === 0 ? '#ffffff' : '#5a4a58'
    awn[1].fillRect(i * 16, 0, 16, 32)
  }
  const awningTexture = new CanvasTexture(awn[0])
  awningTexture.colorSpace = SRGBColorSpace

  // LED wall content: soft bars of different heights on a dim base; the stage colour multiplies it
  const led = canvas(256, 128)
  led[1].fillStyle = '#3a3a3a'
  led[1].fillRect(0, 0, 256, 128)
  const rnd = seeded(77)
  for (let i = 0; i < 32; i++) {
    const h = 20 + rnd() * 90
    led[1].fillStyle = `rgba(255,255,255,${0.55 + rnd() * 0.45})`
    led[1].fillRect(i * 8 + 1, 128 - h, 6, h)
  }
  const ledTexture = new CanvasTexture(led[0])
  ledTexture.colorSpace = SRGBColorSpace
  ledTexture.wrapS = RepeatWrapping

  const ring = new RingGeometry(0.92, 1, 64)
  ring.rotateX(-Math.PI / 2)
  const disc = new CircleGeometry(1, 40)
  disc.rotateX(-Math.PI / 2)
  const pyramid = new ConeGeometry(1, 1, 4)
  pyramid.rotateY(Math.PI / 4)
  // a light beam: a narrow top at the origin opening downwards, fading out
  const beam = fadeAlong(new CylinderGeometry(0.1, 2.3, 20, 24, 1, true).translate(0, -10, 0), 0, -20, 0.5, 0.02)
  // a thin line of light that rises from the foot: bright at the bottom, gone at the top
  const column = fadeAlong(new BoxGeometry(0.07, 1, 0.07).translate(0, 0.5, 0), 1, 0, 0.0, 0.9)

  const all: { dispose(): void }[] = [ring, disc, pyramid, beam, column, poolTexture, awningTexture, ledTexture]
  const made = {
    box: new BoxGeometry(1, 1, 1),
    cylinder: new CylinderGeometry(1, 1, 1, 16),
    pyramid,
    cone: new ConeGeometry(1, 1, 7),
    sphere: new SphereGeometry(1, 14, 10),
    capsule: new CapsuleGeometry(0.28, 0.62, 4, 10),
    disc,
    ring,
    arch: new TorusGeometry(1, 0.1, 8, 40, Math.PI),
    halo: new TorusGeometry(1, 0.07, 8, 40),
    beam,
    column,
    poolTexture,
    awningTexture,
    ledTexture,
  }
  all.push(made.box, made.cylinder, made.cone, made.sphere, made.capsule, made.arch, made.halo)
  return { ...made, dispose: () => all.forEach((d) => d.dispose()) }
}
