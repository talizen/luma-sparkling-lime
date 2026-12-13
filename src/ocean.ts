import * as T from 'three'
import { setupModels } from './models'
import { Beads } from './beads'
import common from './common.glsl?raw'
import sky from './sky.glsl?raw'
import { words, headline, lime } from './textures'
import skyMap from './clouds.png'

const mix = (x: number, y: number, p: number) => x + (y - x) * p
const clamp = (x: number) => Math.max(0, Math.min(1, x))
function ease(a: number, b: number, p: number) {
  const k = clamp((p - a) / (b - a))
  return k * k * (3 - 2 * k)
}
const PI = Math.PI
const frac = (v: number) => v - Math.floor(v)
type Spray = { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number }
type Options = { progress: () => number; onFrame: (p: number) => void; onPop: () => void }
export async function ocean(canvas: HTMLCanvasElement, opts: Options) {
  await document.fonts.ready
  const skyTexture = await new T.TextureLoader().loadAsync(skyMap)
  skyTexture.flipY = true
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.autoClear = false
  const maxSamples = Math.min(4, renderer.capabilities.maxSamples)
  const aLayer = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const bLayer = new T.WebGLRenderTarget(1, 1, { samples: maxSamples })
  const ground = new T.Scene(),
    world = new T.Scene(),
    foam = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 0.5, -0.5, 0.02, 18)
  camera.position.z = 7
  const lettering = headline()
  const stamp = words(),
    citrus = lime()
  const u = {
    res: { value: new T.Vector2() },
    ptr: { value: new T.Vector2() },
    t: { value: 0 },
    phase: { value: 0 },
    ar: { value: 1 },
    small: { value: 0 },
    below: { value: 0 },
    finish: { value: 0 },
    tide: { value: 0 },
    flash: { value: 0 },
    weather: { value: skyTexture },
    baseTex: { value: aLayer.texture },
    art: { value: bLayer.texture },
    letters: { value: lettering.map },
    decal: { value: stamp },
    limeMap: { value: citrus },
    headline: { value: 1 },
    waterline: { value: 0.19 },
    tableY: { value: -0.1 },
    splashAt: { value: new T.Vector2(0, 0) },
    splashAge: { value: 5 },
    lens: { value: 0 },
  }
  const coverVert = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy*2.,0.,1.);}'
  function bg(s: T.Scene, fragmentShader: string) {
    const plane = new T.Mesh(
      new T.PlaneGeometry(),
      new T.ShaderMaterial({
        uniforms: u,
        vertexShader: coverVert,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
      }),
    )
    plane.frustumCulled = false
    plane.renderOrder = -20
    s.add(plane)
  }
  bg(ground, common + sky)
  const copy = 'varying vec2 vUv;uniform sampler2D '
  bg(world, copy + 'baseTex;void main(){gl_FragColor=texture2D(baseTex,vUv);}')
  bg(
    foam,
    copy +
      'art;uniform float flash;void main(){gl_FragColor=vec4(mix(texture2D(art,vUv).rgb,vec3(.88,.983,1.),flash),1.);}',
  )
  const { bottle, cap, lime: wheel, mint, ice, cup, shadow, shade2 } = setupModels(u, world)
  const beads = new Beads(u, foam)
  let width = 0,
    height = 0,
    ar = 1,
    mobile = false,
    unit = 1
  const pointer = new T.Vector2()
  let x0 = 0,
    y0 = 0,
    mouseTime = 0
  const spray: Spray[] = []
  let startTouch: { x: number; y: number } | undefined
  const pointerAt = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      if (e.type === 'pointerdown') {
        startTouch = { x: e.clientX, y: e.clientY }
        return
      }
      if (
        e.type !== 'pointerup' ||
        !startTouch ||
        Math.hypot(e.clientX - startTouch.x, e.clientY - startTouch.y) > 12
      )
        return
      startTouch = undefined
    } else if (e.type === 'pointerup') return
    const box = canvas.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width - 0.5) * ar,
      y = 0.5 - (e.clientY - box.top) / box.height
    pointer.set((x / ar) * 2, y * 2)
    const tap = e.type === 'pointerdown' || e.type === 'pointerup'
    const dist = Math.hypot(x - x0, y - y0)
    const p = u.phase.value
    if (e.pointerType === 'touch' && !tap) return
    if (tap || (p > 0.294 && p < 0.69 && dist > 0.031 * unit && u.t.value - mouseTime > 0.044)) {
      mouseTime = u.t.value
      if (tap) {
        opts.onPop()
        u.splashAt.value.set(x, y)
        u.splashAge.value = 0
      }
      for (let i = 0; i < (tap ? 19 : 4); i++) {
        const v = beads.dots[(i + Math.floor(mouseTime * 73)) % 1200]
        spray.push({
          x,
          y,
          vx: unit * (v[0] - 0.5) * 0.18,
          vy: 0.075 + 0.13 * v[1],
          r: (0.002 + 0.014 * v[2] ** 2) * unit,
          age: 0,
          life: 1.02 + v[3] * 1.46,
        })
      }
      if (spray.length > 170) spray.splice(0, spray.length - 170)
      x0 = x
      y0 = y
    }
  }
  const ac = new AbortController(),
    opt = { signal: ac.signal }
  canvas.addEventListener('pointermove', pointerAt, opt)
  canvas.addEventListener('pointerdown', pointerAt, opt)
  canvas.addEventListener('pointerup', pointerAt, opt)
  canvas.addEventListener(
    'pointercancel',
    () => {
      startTouch = undefined
    },
    opt,
  )
  canvas.addEventListener('pointerleave', () => pointer.set(0, 0), opt)
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    ar = width / height
    mobile = ar < 1.03
    unit = Math.min(1, ar)
    camera.left = -ar * 0.5
    camera.right = ar * 0.5
    camera.updateProjectionMatrix()
    const dpr = Math.min(
      devicePixelRatio || 1,
      1.75,
      2140 / Math.max(width, height),
      Math.sqrt(2460000 / (width * height)),
    )
    const w = Math.round(width * dpr),
      h = Math.round(height * dpr)
    renderer.setSize(w, h, false)
    aLayer.setSize(w, h)
    bLayer.setSize(w, h)
    u.res.value.set(w, h)
    u.ar.value = ar
    u.small.value = +mobile
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()
  const mobileF = () => Math.min(1, ar / 0.54)
  const temp = new T.Vector3()
  function pose(p: number, t: number) {
    const s = (lo: number, hi: number) => ease(lo, hi, p)
    const zoom = s(0.002, 0.171),
      open = s(0.151, 0.229),
      dive = s(0.224, 0.313)
    const sub = s(0.254, 0.311),
      citrusZoom = s(0.385, 0.507),
      rise = s(0.584, 0.7)
    const surf = s(0.643, 0.692) * (1 - s(0.788, 0.857)),
      exit = s(0.793, 0.855)
    const landing = s(0.767, 0.936)
    const idle = Math.sin(t * 0.89),
      px = u.ptr.value.x,
      py = u.ptr.value.y
    const final = p > 0.768
    u.phase.value = p
    u.t.value = t
    u.tide.value = surf
    u.below.value = sub * (1 - exit)
    u.finish.value = landing
    u.headline.value = 1 - s(0.008, 0.071) + s(0.858, 0.955)
    u.tableY.value = mix(-0.14, mobile ? 0.119 : 0.181, landing)
    u.waterline.value =
      0.208 - 0.303 * zoom + 1.24 * s(0.565, 0.644) - 0.662 * s(0.64, 0.761) - 0.209 * exit
    u.lens.value = s(0.352, 0.421) * (1 - s(0.433, 0.455))
    u.flash.value =
      0.49 * Math.exp(-(((p - 0.284) / 0.018) ** 2)) +
      0.28 * Math.exp(-(((p - 0.454) / 0.016) ** 2)) +
      0.21 * Math.exp(-(((p - 0.816) / 0.016) ** 2))
    lettering.draw(width, height, final)
    const grow = mobileF()
    // Keep the neck pinned to its projected path as the lens moves closer.
    const initial = mobile ? 0.457 * grow : Math.min(0.739, ar * 0.6)
    const tilting = mobile ? -0.207 : -0.246
    const roll = final ? 0 : mix(tilting + 0.019 * idle + 0.033 * px, 0.214, zoom) - 0.12 * dive
    const scale = final
      ? mobile
        ? 0.457 * grow
        : 0.726
      : initial * Math.exp(zoom * Math.log((mobile ? ar * 3.48 : 4.12) / initial) + dive * 1.11)
    const restX = ar * (mobile ? 0.077 : 0.207) + 0.008 * px
    const restY = (mobile ? -0.12 : -0.018) + 0.009 * idle + 0.005 * py
    const centerX = restX - Math.sin(roll) * 0.486 * initial
    const centerY = restY + Math.cos(roll) * 0.486 * initial
    const mouthX = mix(centerX, 0.087 * unit, zoom) - dive * unit * 0.15
    const mouthY = mix(centerY, -0.055, zoom) + dive * 0.91 * unit
    const bx = final
      ? ar * (mobile ? 0.135 : 0.271) + 0.14 * (1 - landing)
      : mouthX + Math.sin(roll) * 0.984 * scale
    const by = final
      ? u.tableY.value - 0.524 - 0.45 * (1 - landing)
      : mouthY - Math.cos(roll) * 0.984 * scale
    const pitch = final ? 0.08 : mix(-0.055, 0.125, zoom)
    bottle.visible = cap.visible = p < 0.31 || p > 0.768
    bottle.material.uniforms.opacity.value = final ? landing : 1 - sub
    bottle.material.uniforms.roll.value = roll
    bottle.material.uniforms.glassSize.value = scale
    bottle.scale.setScalar(scale)
    bottle.rotation.set(
      pitch,
      final ? -0.12 * (1 - landing) : 0.127 * px + 0.145 * zoom,
      roll,
      'ZXY',
    )
    bottle.position.set(bx, by, 0)
    cap.position
      .set(0, 0.986, 0)
      .multiplyScalar(scale)
      .applyEuler(bottle.rotation)
      .add(bottle.position)
    cap.rotation.copy(bottle.rotation)
    cap.scale.setScalar(scale)
    if (!final) {
      cap.position.x -= (open * 0.201 + dive * 0.69) * unit
      cap.position.y += (open * 0.423 + dive * 2.4) * unit
      cap.position.z += open * 0.32
      cap.rotation.z += open * 0.45
      cap.rotation.x -= open * 0.51
    }
    cap.material.uniforms.opacity.value = bottle.material.uniforms.opacity.value

    const cx = ar * (mobile ? -0.15 : 0.09) - 0.08 * (1 - landing)
    const cy = by - 0.029
    cup.visible = final
    cup.scale.setScalar(scale)
    cup.position.set(cx, cy, 0.275)
    cup.rotation.x = 0.094
    cup.material.uniforms.glassSize.value = scale
    cup.material.uniforms.opacity.value = landing
    shadow.position.set(bx + 0.024, by - 0.008, 0)
    shadow.scale.set(0.74 * scale, 0.152 * scale, 1)
    shade2.position.set(cx + 0.026, cy - 0.006, 0)
    shade2.scale.copy(shadow.scale)
    shadow.material.uniforms.alpha.value = landing
    shadow.visible = shade2.visible = final
    const macro = p > 0.34 && p < 0.75
    const onLime = 1 - s(0.012, 0.125) + s(0.433, 0.491) * (1 - s(0.61, 0.708)) + landing
    wheel.visible = onLime > 0.001
    wheel.material.uniforms.opacity.value = onLime
    if (macro) {
      const r = (0.481 + 0.05 * idle * 0.19) * unit
      wheel.position.set(
        (0.821 - 0.359 * citrusZoom) * unit + 0.03 * px,
        -0.335 * unit - rise * 0.76 + 0.11 * (1 - citrusZoom) + 0.026 * idle,
        0.15,
      )
      wheel.rotation.set(
        0.19 + 0.16 * py + 0.4 * (1 - citrusZoom),
        -0.47 + 0.153 * idle + 0.11 * px,
        0.32 + 0.71 * citrusZoom + 0.68 * rise + 0.06 * idle,
      )
      wheel.scale.setScalar(r)
    } else if (final) {
      wheel.position.set(cx + 0.026 * scale, cy + 0.34 * scale, 0.29)
      wheel.rotation.set(0.26, -0.67, t * 0.044)
      wheel.scale.setScalar(0.121 * scale)
    } else {
      wheel.position.set(
        ar * (mobile ? -0.155 : 0.066) - 0.075 * zoom,
        -0.236 + 0.015 * Math.sin(1.09 * t) - 0.74 * zoom - (mobile ? 0.028 : 0),
        0.32,
      )
      wheel.rotation.set(
        0.765 + py * 0.13 + 0.078 * idle,
        0.47 + 0.15 * px,
        -1.22 + 0.12 * idle,
        'ZXY',
      )
      wheel.scale.setScalar((mobile ? 0.144 * ar : 0.101) * (1 + 1.75 * zoom))
    }
    mint.visible = macro && onLime > 0.01
    mint.position.set(
      0.158 * unit,
      0.315 + 0.025 * idle - rise * 0.75 + (1 - citrusZoom) * 0.45,
      0.066,
    )
    mint.rotation.set(-0.52, 0.27, -1.05 + 0.19 * idle + 0.4 * rise)
    mint.scale.setScalar(0.098 * unit)
    mint.material.uniforms.opacity.value = onLime
    ice.forEach((cube, i) => {
      cube.visible = final || macro
      if (final) {
        cube.position.set(
          cx + [-0.047, 0.04, -0.04][i] * scale,
          cy + [0.462, 0.492, 0.54][i] * scale,
          0.24 + i * 0.024,
        )
        cube.scale.setScalar(scale * 0.132)
        cube.rotation.set(0.61 + i * 0.43, 0.39 + i, -0.55 + i * 0.66)
        cube.material.uniforms.opacity.value = landing * 0.84
      } else {
        cube.position.set(
          ([-0.465, -0.799, 0.85][i] - 0.28 * (1 - citrusZoom)) * unit + 0.018 * idle + 0.036 * px,
          [0.28, -0.33, 0.52][i] + 0.037 * idle + 0.58 * (1 - citrusZoom) - rise * 0.987,
          0.11,
        )
        cube.rotation.set(
          0.49 + i * 0.3 + 0.14 * idle,
          0.56 + citrusZoom * 0.47 + rise * 0.48,
          i - 0.47 + 0.08 * idle,
        )
        cube.scale.setScalar([0.341, 0.272, 0.202][i] * unit)
        cube.material.uniforms.opacity.value = onLime
      }
    })
    // The air layer is instanced after the bottle, so it can bend the label,
    // glass and sky in the same pass without a readback to the CPU.
    const add = (
      x: number,
      y: number,
      r: number,
      id: number,
      alpha = 1,
      blur = 0,
      role = 0,
      ratio = 1,
    ) => {
      if (Math.abs(x) < ar * 0.5 + r * 1.3 && Math.abs(y) < 0.5 + r * 1.3)
        beads.add(x, y, r, id, alpha, blur, role, ratio)
    }
    if (p < 0.17) {
      const intro = mobile
        ? [
            [-0.263, -0.008, 0.042],
            [0.32, 0.113, 0.022],
            [-0.234, 0.249, 0.027],
            [0.372, -0.234, 0.035],
          ]
        : [
            [0.075, 0.292, 0.049],
            [0.397, 0.109, 0.023],
            [-0.098, -0.184, 0.025],
            [-0.395, 0.159, 0.022],
          ]
      intro.forEach(([x, y, r], i) => {
        add(
          x * ar + 0.019 * Math.sin(t * 0.57 + i * 4) + 0.022 * px,
          y + 0.026 * Math.cos(t * 0.72 + 3 * i) + 0.014 * py + 0.25 * zoom,
          r * (mobile ? unit * 1.55 : 1),
          i + 14,
          1 - s(0.035, 0.137),
        )
      })
    }
    if (p > 0.153 && p < 0.31) {
      const age = s(0.153, 0.253)
      for (let i = 0; i < 98; i++) {
        const [a, b, d, h] = beads.dots[i]
        const x = mouthX + unit * ((a - 0.5) * (0.31 + 0.81 * age) + 0.123 * Math.sin(h * 6) * age)
        const y = mouthY + unit * (0.04 + (0.18 + b * 0.86) * age - 0.58 * age * age)
        add(x, y, unit * (0.0024 + 0.017 * d ** 3), i, Math.sin(PI * age), 0.032)
      }
    }
    let guide: { x: number; y: number; r: number; alpha: number; ratio: number } | null = null
    const main = s(0.253, 0.307) * (1 - s(0.75, 0.781))
    if (p > 0.228 && p < 0.82) {
      const birth = s(0.256, 0.343),
        escape = s(0.337, 0.437),
        into = s(0.394, 0.46),
        through = s(0.442, 0.516)
      const approach = s(0.569, 0.718)
      const r = (p < 0.458 ? 0.022 + 0.124 * birth - 0.047 * escape + 1.04 * into : 0.048) * unit
      const y = mix(mix(-0.075, 0.019, birth), 0.093, escape) - 0.13 * through + 0.031 * approach
      const x =
        mix(-0.17 * Math.min(ar, 1.4) - 0.35 * y + r, 0.021 * unit, escape) -
        0.106 * unit * through +
        0.085 * approach * unit +
        0.012 * Math.sin(t) * unit
      const burst = s(0.737, 0.776)
      const sy = mix(y, u.waterline.value - 0.5 - r * 0.61, s(0.69, 0.734))
      guide = {
        x,
        y: sy,
        r: r * (1 + 0.32 * burst),
        alpha: main * (1 - s(0.43, 0.457) + s(0.463, 0.513)),
        ratio: 1 - 0.64 * burst,
      }
      if (p > 0.745 && p < 0.82) {
        for (let i = 0; i < 26; i++) {
          const [k, m, l] = beads.dots[i + 260],
            age = s(0.751, 0.817)
          add(
            x + (k - 0.5) * age * 0.4,
            u.waterline.value - 0.5 + age * (m * 0.32 - 0.21 * age),
            0.004 * l,
            i,
            Math.sin(age * PI),
          )
        }
      }
    }
    if (p > 0.232 && p < 0.845) {
      const level = sub * (1 - s(0.767, 0.83)),
        wall = level * (1 - s(0.37, 0.482))
      // Background pinpricks and vertical trains of small gas bubbles.
      for (let i = 0; i < (mobile ? 410 : 735); i++) {
        const [d, e, h, j] = beads.dots[i]
        const deep = i < 164
        const y = frac(e + t * (0.026 + 0.062 * h) + p * (deep ? 1.3 : 2.1)) - 0.5
        let x = (d - 0.5) * ar + 0.02 * Math.sin(t * 0.77 + i + y * 6)
        if (i % 3 === 0)
          x =
            x * 0.084 +
            (mobile ? 0.078 : 0.132) * Math.sin((i % 5) * 1.42) +
            0.02 * Math.sin(t * 1.1 + y * 11)
        const opacity =
          level *
          (1 - s(0.65, 0.738) * smoothThreshold(y, u.waterline.value - 0.5)) *
          smoothThreshold(0.5 - Math.abs(y), 0.005)
        if (deep)
          add(x, y, (0.003 + 0.023 * h ** 5) * unit, i, opacity * (0.26 + 0.33 * d), 0.35, -1)
        else
          add(
            x,
            y,
            (0.0014 + 0.012 * j ** 3) * unit,
            i,
            opacity * (0.51 + 0.49 * h),
            0.008 + 0.063 * d,
          )
      }
      if (wall > 0) {
        for (let i = 0; i < 215; i++) {
          const [k, m, d, h] = beads.dots[i + 478]
          const y = frac(k + p * 0.59) - 0.5
          const r = (0.001 + 0.016 * h ** 5) * unit
          const x =
            -0.17 * Math.min(ar, 1.4) -
            y * 0.35 +
            0.12 * y * y -
            0.36 * s(0.375, 0.49) -
            m ** 2 * 0.085 +
            r
          add(x, y, r, i, wall * 0.96, d * 0.086)
        }
      }
      if (macro && wheel.visible) {
        for (let i = 0; i < 292; i++) {
          const [a, b, h, j] = beads.dots[i]
          const angle = a * PI * 2
          const off = frac(t * (0.106 + 0.084 * j) + b)
          const travel = i < 183 ? 0 : off ** 2
          temp
            .set(
              Math.cos(angle) * (0.99 + 0.055 * h),
              Math.sin(angle) * (0.99 + 0.055 * h),
              0.22 * (b - 0.5),
            )
            .multiply(wheel.scale)
            .applyEuler(wheel.rotation)
            .add(wheel.position)
          const alpha = level * onLime * (1 - travel) * (0.63 + 0.37 * h)
          add(
            temp.x + travel * 0.03 * Math.sin(18 * off + i),
            temp.y + travel * 0.6,
            unit * (0.001 + 0.011 * j ** 3),
            i,
            alpha,
          )
        }
      }
    }
    if (guide) add(guide.x, guide.y, guide.r, 2, guide.alpha, 0, 2, guide.ratio)
    if (final || p < 0.24) {
      const factor = final ? landing : 1 - s(0.195, 0.251)
      for (let i = 0; i < 280; i++) {
        const [a0, b0, c0, d0] = beads.dots[i]
        const inGlass = i > 180 && final
        const y = frac(b0 + t * (0.028 + 0.034 * c0))
        const z = 0.06 + y * (inGlass ? 0.46 : 0.77)
        const radius = inGlass ? 0.121 : mix(0.126, 0.049, ease(0.56, 0.751, z))
        const x = (a0 - 0.5) * radius * 1.96
        const bx0 = inGlass ? cx : bx,
          by0 = inGlass ? cy : by
        const X = bx0 + scale * (Math.cos(roll) * x - Math.sin(roll) * z),
          Y = by0 + scale * (Math.sin(roll) * x + Math.cos(roll) * z)
        add(
          X,
          Y,
          (0.00082 + 0.0031 * c0 ** 3) * scale,
          i,
          factor * 0.85 * (1 - ease(0.93, 1, y)) * ease(0, 0.09, y) * (0.47 + 0.53 * d0),
        )
      }
    }
    for (let i = spray.length - 1; i >= 0; i--) {
      const b = spray[i]
      b.age += delta
      if (b.age >= b.life) {
        spray.splice(i, 1)
        continue
      }
      b.x += delta * (b.vx + 0.033 * Math.sin(t * 3 + i))
      b.y += delta * b.vy
      b.vx *= Math.exp(-delta * 1.56)
      add(b.x, b.y, b.r * ease(0, 0.126, b.age), i, (1 - ease(0.47, 1, b.age / b.life)) * 0.94)
    }
    beads.send()
  }
  function smoothThreshold(x: number, edge: number) {
    return ease(edge - 0.035, edge + 0.018, x)
  }
  let frame = 0,
    start = 0,
    time = 0,
    delta = 0,
    p = opts.progress()
  function draw(ms: number) {
    delta = start ? Math.min((ms - start) * 0.001, 0.05) : 0
    start = ms
    time += delta
    const goal = opts.progress()
    p += (goal - p) * (1 - Math.exp(-delta * 14))
    if (Math.abs(goal - p) < 0.0001) p = goal
    u.ptr.value.lerp(pointer, 1 - Math.exp(-delta * 4.65))
    u.splashAge.value += delta
    pose(p, time)
    renderer.setRenderTarget(aLayer)
    renderer.clear()
    renderer.render(ground, camera)
    renderer.setRenderTarget(bLayer)
    renderer.clear()
    renderer.render(world, camera)
    renderer.setRenderTarget(null)
    renderer.clear()
    renderer.render(foam, camera)
    opts.onFrame(p)
    frame = requestAnimationFrame(draw)
  }
  let inView = true
  function startLoop() {
    if (!document.hidden && inView) frame = requestAnimationFrame(draw)
  }
  const watch = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    cancelAnimationFrame(frame)
    start = 0
    startLoop()
  })
  watch.observe(canvas)
  document.addEventListener(
    'visibilitychange',
    () => {
      cancelAnimationFrame(frame)
      start = 0
      startLoop()
    },
    opt,
  )
  startLoop()
  return () => {
    cancelAnimationFrame(frame)
    watch.disconnect()
    ro.disconnect()
    ac.abort()
    for (const root of [ground, world, foam])
      root.traverse((node) => {
        if (node instanceof T.Mesh) {
          node.geometry.dispose()
          node.material.dispose()
        }
      })
    for (const target of [skyTexture, citrus, lettering.map, stamp, aLayer, bLayer])
      target.dispose()
    renderer.dispose()
  }
}
