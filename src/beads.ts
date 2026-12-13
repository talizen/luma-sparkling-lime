import * as T from 'three'
import type { Uniforms } from './models'
import bubble from './bubble.glsl?raw'
import common from './common.glsl?raw'
import { random } from './textures'
const vertex = `
attribute vec4 body,extra;
varying vec2 local;
varying vec4 info;
varying float radius;
void main(){
  info=extra;local=position.xy*2.7;
  radius=body.z;
  vec2 p=body.xy+local*body.z*vec2(1.,body.w);
  gl_Position=vec4(2.*p.x/ar,2.*p.y,0.,1.);
}`
export class Beads {
  data = new Float32Array(8 * 1650)
  stream = new T.InstancedInterleavedBuffer(this.data, 8)
  mesh: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>
  total = 0
  dots = Array.from(
    { length: 1200 },
    (() => {
      const rand = random(219)
      return () => [rand(), rand(), rand(), rand()]
    })(),
  )
  constructor(uniforms: Uniforms, scene: T.Scene) {
    const g = new T.InstancedBufferGeometry()
    const ref = new T.PlaneGeometry()
    g.setIndex(ref.index)
    g.setAttribute('position', ref.attributes.position)
    g.setAttribute('body', new T.InterleavedBufferAttribute(this.stream, 4, 0))
    g.setAttribute('extra', new T.InterleavedBufferAttribute(this.stream, 4, 4))
    const m = new T.ShaderMaterial({
      uniforms,
      vertexShader: 'uniform float ar;' + vertex,
      fragmentShader: common + bubble,
      depthWrite: false,
      depthTest: false,
      transparent: true,
    })
    this.mesh = new T.Mesh(g, m)
    this.mesh.frustumCulled = false
    scene.add(this.mesh)
  }
  add(x: number, y: number, r: number, id: number, alpha = 1, blur = 0, role = 0, squash = 1) {
    if (r <= 0 || alpha <= 0 || this.total >= 1650) return
    const i = this.total++ * 8,
      d = this.data
    d[i] = x
    d[i + 1] = y
    d[i + 2] = r
    d[i + 3] = squash
    d[i + 4] = id
    d[i + 5] = blur
    d[i + 6] = alpha
    d[i + 7] = role
  }
  send() {
    this.stream.needsUpdate = true
    this.mesh.geometry.instanceCount = this.total
    this.total = 0
  }
}
