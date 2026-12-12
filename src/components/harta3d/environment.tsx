'use client'

/* eslint-disable react-hooks/immutability -- three.js objects, uniforms and DOM nodes are written imperatively in frame callbacks, which is the point of this file */
import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { BackSide, Color, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry } from 'three'

/**
 * Image-based light made in code: a soft sky dome (bright sky, warm ground, a pale sun glow) baked once into a prefiltered cube map. It
 * gives the clay materials the gentle ambient and sheen of an overcast-bright day; the hour of the day only changes how much of it counts.
 */
export function Environment() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const dome = new Scene()
    const geo = new SphereGeometry(50, 32, 16)
    const mat = new ShaderMaterial({
      side: BackSide,
      uniforms: { top: { value: new Color('#cfe4ff') }, mid: { value: new Color('#f4f8fc') }, ground: { value: new Color('#b8c6a4') }, sun: { value: new Color('#fff0d8') } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 ground; uniform vec3 sun; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.8, h)) : mix(mid, ground, smoothstep(0.0, 0.5, -h)); float s = pow(max(dot(vP, normalize(vec3(-0.4,0.7,0.5))), 0.0), 24.0); gl_FragColor = vec4(c + sun * s * 1.5, 1.0); }',
    })
    dome.add(new Mesh(geo, mat))
    const pmrem = new PMREMGenerator(gl)
    const target = pmrem.fromScene(dome, 0.04)
    scene.environment = target.texture
    return () => {
      if (scene.environment === target.texture) scene.environment = null
      target.dispose()
      pmrem.dispose()
      geo.dispose()
      mat.dispose()
    }
  }, [gl, scene])
  return null
}
