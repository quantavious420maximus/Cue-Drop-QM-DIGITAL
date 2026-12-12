/** GLSL for the crowd: where every figure is at the shader's time, worked out on the GPU from a few numbers per figure and the routes texture. */

export const FIGURE_DECLARATIONS = /* glsl */ `
attribute vec4 aMode;
attribute vec4 aPlace;
attribute vec4 aWalk;
attribute vec4 aPrev;
attribute vec3 aColor;
attribute float aPart;
attribute float aBone;
uniform float uTime;
uniform float uScale;
uniform float uStill;
uniform float uGrow;
uniform float uLod;
uniform float uRouteK;
uniform sampler2D uRoutes;
varying vec3 vTint;
varying float vY;
varying float vSkin;
varying vec3 vWash;
varying float vWave;
varying float vVar;
uniform vec4 uStageP[6];
uniform vec3 uStageC[6];
uniform float uNight;

/** The colour the lights of the stages throw on the ground at a spot: only at night, only near a stage with an act. */
vec3 washAt(vec2 p) {
  vec3 w = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    float d = distance(p, uStageP[i].xy);
    w += uStageC[i] * uStageP[i].w * smoothstep(uStageP[i].z, 0.0, d);
  }
  return w * uNight;
}

vec2 routeSample(int row, float u) {
  float f = clamp(u, 0.0, 1.0) * (uRouteK - 1.0);
  int i0 = int(floor(f));
  float t = f - float(i0);
  int i1 = min(i0 + 1, int(uRouteK) - 1);
  vec2 p0 = texelFetch(uRoutes, ivec2(i0, row), 0).xy;
  vec2 p1 = texelFetch(uRoutes, ivec2(i1, row), 0).xy;
  return mix(p0, p1, t);
}

struct Figure { vec2 pos; float yaw; float lift; float scale; float roll; float skin; float wave; float swing; float cheer; float ph; };

Figure figure() {
  Figure f;
  float t = uTime;
  float mode = aMode.x;
  float sk = floor(aMode.w * 0.1);
  float h = aMode.w - sk * 10.0;
  float phase = aMode.z;
  float grow = smoothstep(0.0, 1.0, (t - aWalk.w) / 0.9);
  float fade = 1.0;
  float moving = 0.0;
  float sway = 0.0;
  float wave = 1.0;
  vec2 pos = aPlace.xy;
  float yaw = aPlace.w;
  if (mode < 0.5) {
    float k = smoothstep(0.0, 1.0, clamp((t - aPrev.z) / aPrev.w, 0.0, 1.0));
    pos = mix(aPrev.xy, aPlace.xy, k);
    if (k > 0.001 && k < 0.999) {
      moving = 1.0;
      vec2 d = aPlace.xy - aPrev.xy;
      yaw = atan(d.x, d.y);
    }
    sway = aPlace.z;
  } else {
    float ph = fract(t / aWalk.x + phase);
    float u = ph;
    float sgn = 1.0;
    if (mode < 1.5) {
      fade = smoothstep(0.0, 0.05, ph) * (1.0 - smoothstep(0.95, 1.0, ph));
      moving = 1.0;
      // a wave of light and shade that runs along the stream in the way it walks: a stream reads as flowing even when each figure is a few pixels
      wave = 0.8 + 0.34 * (0.5 + 0.5 * sin(u * aWalk.x * 1.1 - t * 2.8));
    } else {
      float p = ph * 2.0;
      float w = p < 1.0 ? p : 2.0 - p;
      sgn = p < 1.0 ? 1.0 : -1.0;
      float d = aWalk.z;
      u = clamp((w - d) / (1.0 - 2.0 * d), 0.0, 1.0);
      moving = step(0.003, u) * step(u, 0.997);
    }
    int row = int(aMode.y + 0.5);
    vec2 here = routeSample(row, u);
    vec2 dir = routeSample(row, min(1.0, u + 0.04)) - routeSample(row, max(0.0, u - 0.04));
    float len = length(dir);
    vec2 dn = len > 1e-4 ? dir / len : vec2(0.0, 1.0);
    pos = here + vec2(-dn.y, dn.x) * aWalk.y * sgn;
    yaw = atan(dn.x * sgn, dn.y * sgn);
  }
  float calm = 1.0 - uStill;
  float bob = moving * abs(sin(t * 6.5 + phase * 40.0)) * 0.05 + step(0.8, sway) * abs(sin(t * 4.0 + phase * 20.0)) * 0.11;
  f.pos = pos;
  f.yaw = yaw;
  f.lift = bob * calm;
  f.roll = sin(t * 4.0 + phase * 6.2831) * 0.2 * sway * calm;
  f.scale = uScale * h * fade * grow * uLod;
  f.skin = sk;
  f.wave = wave;
  // the walk: legs and arms swing with the bob of the step; in front of a stage about half the crowd has its arms up
  f.swing = moving * sin(t * 6.5 + phase * 40.0) * 0.62 * calm;
  f.cheer = step(0.8, sway) * step(0.45, fract(phase * 13.7));
  f.ph = phase;
  return f;
}

/** How far a limb is turned about its joint (the shoulder or the hip), and where that joint is: x = angle, y = height of the joint. */
vec2 limbTurn(Figure fg) {
  if (aBone < 0.5) return vec2(0.0);
  bool isArm = aBone < 2.5;
  float side = (aBone < 1.5 || (aBone > 2.5 && aBone < 3.5)) ? 1.0 : -1.0;
  float a = fg.swing * side * (isArm ? -0.8 : 1.0);
  if (isArm) {
    float up = -2.75 + 0.3 * sin(uTime * 5.0 + fg.ph * 50.0 + side * 1.3) * (1.0 - uStill);
    a = mix(a, up, fg.cheer * step(0.3, fract(fg.ph * 7.9 + side * 0.37)));
  }
  return vec2(a, isArm ? 0.755 : 0.475);
}

vec3 limbApply(vec3 p, Figure fg) {
  vec2 lt = limbTurn(fg);
  if (lt.y > 0.0) {
    float c = cos(lt.x);
    float s = sin(lt.x);
    vec2 q = vec2(p.y - lt.y, p.z);
    p.y = lt.y + c * q.x - s * q.y;
    p.z = s * q.x + c * q.y;
  }
  // build: some figures are a little broader, some slimmer
  p.x *= 0.9 + 0.22 * fract(fg.ph * 3.31);
  return p;
}

vec3 figureApply(vec3 p, Figure fg) {
  p = limbApply(p, fg);
  p *= fg.scale;
  float cr = cos(fg.roll);
  float sr = sin(fg.roll);
  p.xy = vec2(cr * p.x - sr * p.y, sr * p.x + cr * p.y);
  float cy = cos(fg.yaw);
  float sy = sin(fg.yaw);
  p.xz = vec2(cy * p.x + sy * p.z, -sy * p.x + cy * p.z);
  return p + vec3(fg.pos.x, fg.lift, fg.pos.y);
}

vec3 figureNormal(vec3 n, Figure fg) {
  vec2 lt = limbTurn(fg);
  if (lt.y > 0.0) {
    float lc = cos(lt.x);
    float ls = sin(lt.x);
    n.yz = vec2(lc * n.y - ls * n.z, ls * n.y + lc * n.z);
  }
  float cr = cos(fg.roll);
  float sr = sin(fg.roll);
  n.xy = vec2(cr * n.x - sr * n.y, sr * n.x + cr * n.y);
  float cy = cos(fg.yaw);
  float sy = sin(fg.yaw);
  n.xz = vec2(cy * n.x + sy * n.z, -sy * n.x + cy * n.z);
  return n;
}
`

export const FIGURE_FRAGMENT = /* glsl */ `
uniform float uNight;
varying float vWave;
varying vec3 vWash;
varying vec3 vTint;
varying float vY;
varying float vSkin;
varying float vVar;
uniform vec3 uSkin[5];
uniform vec3 uTrousers;
`

export const FIGURE_COLOR = /* glsl */ `
{
  // vY says what the fragment belongs to (see PART in human.ts): shoe, thigh, calf, trunk, sleeve, bare arm, head (0.8 face to 1.0 hair)
  vec3 skin = uSkin[int(vSkin + 0.5)];
  float shorts = step(0.42, vVar);
  float bareArms = step(0.62, fract(vVar * 3.7));
  float fair = step(0.72, fract(vVar * 5.3));
  vec3 hair = mix(vec3(0.045, 0.036, 0.03), vec3(0.42, 0.29, 0.13), fair);
  vec3 legs = mix(uTrousers, vec3(0.085, 0.13, 0.26), step(0.5, fract(vVar * 9.1)));
  vec3 c = vTint;
  if (vY < 0.15) c = vec3(0.04, 0.042, 0.05);
  else if (vY < 0.225) c = legs;
  else if (vY < 0.3) c = mix(legs, skin, shorts);
  else if (vY < 0.525) c = vTint;
  else if (vY < 0.575) c = mix(vTint, skin, bareArms);
  else if (vY < 0.7) c = skin;
  else c = mix(skin, hair, smoothstep(0.88, 0.92, vY));
  diffuseColor.rgb *= c * vWave;
}
`
