import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, SphereGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * The near figure of the crowd: a small person (head, neck, trunk, two arms, two legs, shoes), one unit tall, looking along +z.
 * One shape, drawn once per figure by the GPU; what makes the figures differ (clothes, skin, hair, shorts, build, raised arms, the
 * swing of the walk) is decided per figure in the shader from two numbers on every vertex:
 *   `aPart`  what the vertex belongs to, as the fragment shader reads it (see PART and FIGURE_COLOR)
 *   `aBone`  which limb it moves with (see BONE): limbs turn about the shoulder or the hip in the vertex shader
 */
export const PART = { shoe: 0.1, thigh: 0.2, calf: 0.25, trunk: 0.5, sleeve: 0.55, arm: 0.6, face: 0.8 } as const
export const BONE = { body: 0, armLeft: 1, armRight: 2, legLeft: 3, legRight: 4 } as const

/** Where the limbs turn: the height of the shoulders and of the hips. The shader uses the same two numbers. */
export const SHOULDER_Y = 0.755
export const HIP_Y = 0.475

function tag(g: BufferGeometry, part: number, bone: number): BufferGeometry {
  const n = g.getAttribute('position').count
  g.setAttribute('aPart', new Float32BufferAttribute(new Float32Array(n).fill(part), 1))
  g.setAttribute('aBone', new Float32BufferAttribute(new Float32Array(n).fill(bone), 1))
  return g
}

/** A tapered round bar standing between two heights. */
const bar = (rTop: number, rBottom: number, y0: number, y1: number, sides: number): BufferGeometry => new CylinderGeometry(rTop, rBottom, y1 - y0, sides, 1).translate(0, (y0 + y1) / 2, 0)

function leg(x: number, bone: number): BufferGeometry[] {
  return [
    tag(bar(0.058, 0.046, 0.27, HIP_Y + 0.02, 6).translate(x, 0, 0), PART.thigh, bone),
    tag(bar(0.044, 0.034, 0.05, 0.27, 6).translate(x, 0, 0), PART.calf, bone),
    tag(new BoxGeometry(0.075, 0.05, 0.15).translate(x, 0.025, 0.028), PART.shoe, bone),
  ]
}

function arm(side: number, bone: number): BufferGeometry[] {
  const x = side * 0.148
  return [
    tag(bar(0.038, 0.031, 0.585, SHOULDER_Y + 0.012, 6).translate(x, 0, 0), PART.sleeve, bone),
    tag(bar(0.03, 0.024, 0.44, 0.585, 6).translate(x, 0, 0), PART.arm, bone),
    tag(new SphereGeometry(0.031, 6, 4).scale(0.85, 1.15, 1).translate(x, 0.415, 0), PART.arm, bone),
  ]
}

function head(): BufferGeometry {
  const r = 0.078
  const cy = 0.905
  const g = new SphereGeometry(r, 9, 7).scale(0.93, 1.14, 1).translate(0, cy, 0)
  const pos = g.getAttribute('position')
  const part = new Float32Array(pos.count)
  for (let i = 0; i < pos.count; i++) {
    // hair covers the top and the back of the head; the face (front, lower) stays skin
    const up = (pos.getY(i) - cy) / (r * 1.14)
    const back = -pos.getZ(i) / r
    const hair = Math.min(1, Math.max(0, (Math.max(up * 1.25, back * 0.95 + up * 0.55) - 0.28) / 0.3))
    part[i] = PART.face + 0.2 * hair
  }
  g.setAttribute('aPart', new Float32BufferAttribute(part, 1))
  g.setAttribute('aBone', new Float32BufferAttribute(new Float32Array(pos.count).fill(BONE.body), 1))
  return g
}

export function humanGeometry(): BufferGeometry {
  const pieces: BufferGeometry[] = [
    // trunk: hips to chest, wider than deep, then the slope of the shoulders, then the neck
    tag(bar(0.118, 0.092, 0.45, 0.72, 8).scale(1.22, 1, 0.7), PART.trunk, BONE.body),
    tag(bar(0.05, 0.118, 0.72, 0.785, 8).scale(1.22, 1, 0.7), PART.trunk, BONE.body),
    tag(bar(0.03, 0.034, 0.775, 0.84, 6), PART.face, BONE.body),
    head(),
    ...leg(-0.062, BONE.legLeft),
    ...leg(0.062, BONE.legRight),
    ...arm(-1, BONE.armLeft),
    ...arm(1, BONE.armRight),
  ]
  const merged = mergeGeometries(pieces, false)
  pieces.forEach((p) => p.dispose())
  merged.deleteAttribute('uv')
  return merged
}
