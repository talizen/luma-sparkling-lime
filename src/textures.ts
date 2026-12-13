import * as T from 'three'

export function random(seed: number) {
  return () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
}
function image(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}
export function words() {
  const p = image(1024, 512)
  p.fillStyle = '#fff'
  p.textAlign = 'center'
  p.textBaseline = 'alphabetic'
  p.font = '400 422px "Instrument Serif"'
  p.letterSpacing = '-17px'
  p.fillText('Luma', 494, 308)
  p.font = '700 32px "DM Sans"'
  p.letterSpacing = '10px'
  p.fillText('SPARKLING LIME', 508, 409)
  const star = new Path2D('M914 38 Q914 93 971 96 Q914 99 914 154 Q910 99 856 96 Q910 92 914 38')
  p.fill(star)
  return new T.CanvasTexture(p.canvas)
}
export function headline() {
  const p = image(1024, 1024)
  const map = new T.CanvasTexture(p.canvas)
  let last = ''
  function draw(w: number, h: number, final: boolean) {
    const key = [w, h, final].join()
    if (key === last) return
    last = key
    const portrait = w / h < 1.03
    const d = Math.min(2400 / Math.max(w,h), 2.8)
    // WebGL texture storage has fixed dimensions. Reallocate when the
    // viewport changes, including a rotation between portrait and landscape.
    if(p.canvas.width!==Math.round(w*d)||p.canvas.height!==Math.round(h*d)) map.dispose()
    p.canvas.width = Math.round(w * d)
    p.canvas.height = Math.round(h * d)
    p.scale(d, d)
    const centerY = portrait ? (final ? 0.228 : 0.256) : 0.47
    const size =
      Math.min((portrait ? 0.241 : 0.137) * w, (portrait ? 0.17 : 0.268) * h) * (final ? 1.16 : 1)
    p.textAlign = 'center'
    p.font = '400 ' + size + 'px "Instrument Serif"'
    p.letterSpacing = -0.045 * size + 'px'
    const text = final ? 'Luma' : 'Light as air.'
    const b = p.measureText(text)
    const sx = (w * (portrait ? (final ? 0.59 : 0.874) : final ? 0.34 : 0.516)) / b.width
    p.translate(w * (portrait ? 0.5 : final ? 0.287 : 0.32), centerY * h)
    p.scale(sx, 1)
    p.fillStyle = final ? '#06497d' : '#ffffff'
    p.fillText(text, 0, (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2)
    map.needsUpdate = true
  }
  return { map, draw }
}

// Backlit lime pulp, fine white membranes and irregular juice vesicles.
export function lime() {
  const p = image(1024, 1024),
    r = random(23)
  p.translate(512, 512)
  const disc = (radius: number, color: string | CanvasGradient) => {
    p.beginPath()
    p.arc(0, 0, radius, 0, 6.284)
    p.fillStyle = color
    p.fill()
  }
  const edge = p.createRadialGradient(0, 0, 432, 0, 0, 511)
  edge.addColorStop(0, '#eef391')
  edge.addColorStop(0.42, '#daed73')
  edge.addColorStop(0.74, '#aacf30')
  edge.addColorStop(1, '#509100')
  disc(512, edge)
  disc(474, '#eff4bd')
  disc(448, '#dbe960')
  const N = 10
  for (let j = 0; j < N; j++) {
    p.save()
    p.rotate((j * Math.PI * 2) / N)
    const len = 433 + r() * 15
    p.beginPath()
    p.moveTo(27, 0)
    p.quadraticCurveTo(37, -19, len * 0.92, -len * 0.28)
    p.quadraticCurveTo(len * 0.99, -len * 0.304, len, -len * 0.21)
    p.quadraticCurveTo(len * 1.046, 0, len, len * 0.21)
    p.quadraticCurveTo(len * 0.99, len * 0.3, len * 0.92, len * 0.28)
    p.quadraticCurveTo(41, 20, 27, 0)
    const base = p.createLinearGradient(26, 0, 452, 0)
    base.addColorStop(0, '#faffb2')
    base.addColorStop(0.33, '#e4ec74')
    base.addColorStop(0.8, '#ccdd3c')
    base.addColorStop(1, '#96b42c')
    p.fillStyle = base
    p.fill()
    p.save()
    p.clip()
    for (let i = 0; i < 700; i++) {
      const x = Math.sqrt(r()) * 475,
        y = (r() - 0.5) * x * 0.625
      p.save()
      p.translate(x, y)
      p.rotate(Math.atan2(y, x) + 0.33 * (r() - 0.5))
      const width = 2.6 + 6.6 * r(),
        l = 8 + r() * 41
      p.beginPath()
      p.ellipse(0, 0, l, width, 0, 0, Math.PI * 2)
      p.fillStyle =
        'hsla(' +
        (62 + r() * 15) +
        ',' +
        (68 + r() * 28) +
        '%,' +
        (39 + 22 * r() + 16 * (1 - x / 480)) +
        '%,.51)'
      p.fill()
      p.lineWidth = 0.8 + r() * 0.9
      p.strokeStyle = 'rgba(255,255,193,.42)'
      p.stroke()
      p.beginPath()
      p.ellipse(-l * 0.12, -width * 0.38, l * r() * 0.79, width * 0.27, 0, 0, 6.29)
      p.fillStyle = 'rgba(255,255,222,' + (0.15 + 0.5 * r()) + ')'
      p.fill()
      p.restore()
    }
    p.restore()
    p.beginPath()
    p.moveTo(12, 0)
    p.lineTo(429, -137)
    p.strokeStyle = '#f7fcc1'
    p.lineWidth = 5 + r() * 6
    p.stroke()
    p.restore()
  }
  disc(31, '#fbfcc8')
  const pixels = p.getImageData(0, 0, 1024, 1024)
  for (let i = 0; i < pixels.data.length; i += 4) {
    let d = (r() - 0.5) * 34
    for (let k = 0; k < 3; k++) pixels.data[i + k] += d
  }
  p.putImageData(pixels, 0, 0)
  const map = new T.CanvasTexture(p.canvas)
  map.anisotropy = 4
  return map
}
