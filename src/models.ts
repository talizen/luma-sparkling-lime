import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import common from './common.glsl?raw'
import glass from './glass.glsl?raw'
import fruit from './fruit.glsl?raw'
export type Uniforms = Record<string, T.IUniform>
const vertex = `
varying vec3 wp,lp,nrm;
void main(){
 lp=position;wp=(modelMatrix*vec4(position,1.)).xyz;
 nrm=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
function skin(u: Uniforms, kind: number, surface = glass) {
  return new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: common + surface,
    uniforms: {
      ...u,
      kind: { value: kind },
      opacity: { value: 1 },
      glassSize: { value: 1 },
      roll: { value: 0 },
    },
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
  })
}
// Profile revolution and surface normals adapted from talizen/hd2d-lab (MIT).
function spun(profile: number[][], steps = 168) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    steps,
    -Math.PI,
    2 * Math.PI,
  )
}
function crown() {
  const profile = [
    [0.0001, -0.007],
    [0.068, -0.007],
    [0.077, -0.009],
    [0.078, -0.024],
    [0.081, -0.025],
    [0.081, -0.022],
    [0.076, -0.008],
    [0.075, 0.011],
    [0.073, 0.016],
    [0.068, 0.018],
    [0.066, 0.016],
    [0.06, 0.015],
    [0.0001, 0.015],
  ]
  const model = spun(profile, 252)
  const p = model.attributes.position
  for (let j = 0; j < p.count; j++) {
    const pos = new T.Vector3().fromBufferAttribute(p, j)
    const a = Math.atan2(pos.x, pos.z),
      wave = 0.5 + 0.5 * Math.cos(a * 21)
    const k = Math.min(1, Math.max(0, (0.013 - pos.y) / 0.033))
    const factor = 1 + k * (0.122 * wave - 0.027)
    if (Math.hypot(pos.x, pos.z) > 0.069)
      p.setXYZ(j, pos.x * factor, pos.y + k * 0.005 * (wave - 0.5), pos.z * factor)
  }
  model.computeVertexNormals()
  return model
}
function wheel() {
  const geo = spun([
    [0.0001, -0.109],
    [0.94, -0.109],
    [0.98, -0.105],
    [0.998, -0.1],
    [1, -0.088],
    [1, 0.088],
    [0.998, 0.1],
    [0.98, 0.105],
    [0.94, 0.109],
    [0.0001, 0.109],
  ])
  geo.rotateX(Math.PI * 0.5)
  return geo
}
function leaf() {
  const geo = new T.PlaneGeometry(1, 2, 32, 80)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      x = p.getX(i) * Math.pow(Math.max(0, 1 - y * y), 0.73) * (1 + 0.025 * Math.sin(69 * y))
    p.setXYZ(
      i,
      x + 0.08 * y * y,
      y,
      0.21 * y * y + 0.24 * Math.abs(x) + 0.084 * Math.sin(y * 8) * x,
    )
  }
  geo.computeVertexNormals()
  return geo
}
export function setupModels(u: Uniforms, scene: T.Scene) {
  const bottleShape = [
    [0.0001, 0.008],
    [0.089, 0.008],
    [0.105, 0.012],
    [0.116, 0.002],
    [0.129, 0.003],
    [0.137, 0.009],
    [0.141, 0.021],
    [0.142, 0.033],
    [0.142, 0.039],
    [0.14, 0.042],
    [0.14, 0.046],
    [0.141, 0.05],
    [0.142, 0.057],
    [0.142, 0.101],
    [0.141, 0.45],
    [0.141, 0.527],
    [0.14, 0.565],
    [0.137, 0.592],
    [0.132, 0.619],
    [0.124, 0.642],
    [0.109, 0.67],
    [0.09, 0.701],
    [0.078, 0.728],
    [0.071, 0.76],
    [0.068, 0.789],
    [0.065, 0.849],
    [0.063, 0.893],
    [0.063, 0.913],
    [0.067, 0.921],
    [0.073, 0.926],
    [0.074, 0.932],
    [0.071, 0.938],
    [0.065, 0.943],
    [0.064, 0.952],
    [0.07, 0.956],
    [0.074, 0.96],
    [0.075, 0.971],
    [0.074, 0.981],
    [0.072, 0.986],
    [0.064, 0.99],
    [0.057, 0.991],
    [0.054, 0.988],
    [0.053, 0.981],
    [0.053, 0.961],
    [0.05, 0.951],
  ]
  const carafe = [
    [0.0001, 0.009],
    [0.105, 0.009],
    [0.121, 0.001],
    [0.13, 0.003],
    [0.135, 0.014],
    [0.135, 0.035],
    [0.15, 0.592],
    [0.149, 0.601],
    [0.146, 0.603],
    [0.142, 0.601],
    [0.141, 0.595],
    [0.127, 0.058],
  ]
  const bottle = new T.Mesh(spun(bottleShape), skin(u, 0))
  bottle.renderOrder = 3
  const cap = new T.Mesh(crown(), skin(u, 2))
  cap.renderOrder = 4
  const cup = new T.Mesh(spun(carafe), skin(u, 1))
  cup.material.side = T.FrontSide
  cup.renderOrder = 9
  const lime = new T.Mesh(wheel(), skin(u, 0, fruit))
  lime.renderOrder = 6
  const mint = new T.Mesh(leaf(), skin(u, 1, fruit))
  mint.renderOrder = 5
  const ice = Array.from({ length: 3 }, (_, i) => {
    const box = new T.Mesh(new RoundedBoxGeometry(1, 1, 1, 5, 0.09), skin(u, 2, fruit))
    const pos = box.geometry.attributes.position
    for (let j = 0; j < pos.count; j++) {
      const v = new T.Vector3().fromBufferAttribute(pos, j)
      const amount =
        1 + 0.023 * Math.sin(v.x * 8 + v.y * 17) * Math.sin(v.z * 14 + v.y * 6) + 0.035 * v.z * v.x
      pos.setXYZ(j, v.x * amount, v.y * amount, v.z * amount)
    }
    box.geometry.computeVertexNormals()
    box.renderOrder = 5 + i
    return box
  })
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { alpha: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 st;uniform float alpha;void main(){vec2 p=st-.5; float d=dot(p*vec2(5.,8.),p*vec2(5.,8.));gl_FragColor=vec4(.013,.235,.34,alpha*(.52*exp(-d)+.25*exp(-d*.32)));}',
    }),
  )
  const shade2 = shadow.clone()
  scene.add(bottle, cap, cup, lime, mint, ...ice, shadow, shade2)
  return { bottle, cap, lime, mint, ice, cup, shadow, shade2 }
}
