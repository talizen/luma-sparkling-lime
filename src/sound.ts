// User-initiated Web Audio. No sound files or network requests.
export function sounds() {
  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.value = 0.54
  master.connect(ctx.destination)
  function ping(freq: number, end: number, length: number, volume: number, delay = 0) {
    const o = ctx.createOscillator(),
      gain = ctx.createGain(),
      time = ctx.currentTime + delay
    o.frequency.setValueAtTime(freq, time)
    o.frequency.exponentialRampToValueAtTime(end, time + length * 0.66)
    gain.gain.setValueAtTime(0.00001, time)
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.00001, time + length)
    o.connect(gain).connect(master)
    o.start(time)
    o.stop(time + length + 0.03)
  }
  function pop() {
    ping(530, 1150, 0.14, 0.098)
    ping(750, 1420, 0.108, 0.035, 0.033)
  }
  function uncork() {
    ping(215, 93, 0.146, 0.44)
    ping(3875, 3740, 0.325, 0.069, 0.032)
    const size = Math.floor(ctx.sampleRate * 0.89)
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate),
      arr = buffer.getChannelData(0)
    for (let i = 0; i < size; i++)
      arr[i] = (Math.random() * 2 - 1) * Math.exp((-5.6 * i) / size) * 0.32
    const air = ctx.createBufferSource()
    air.buffer = buffer
    const eq = ctx.createBiquadFilter()
    eq.type = 'highpass'
    eq.frequency.value = 3450
    air.connect(eq).connect(master)
    air.start()
    for (let i = 0; i < 18; i++) ping(500 + i * 23, 1110 + i * 21, 0.114, 0.029, 0.028 * i + 0.06)
  }
  function ice() {
    for (const [i, k] of [1190, 2240, 3890, 5210].entries()) {
      ping(k, k * 0.98, 0.64, 0.068 / (1 + i), 0)
      ping(k * 0.86, k * 0.85, 0.31, 0.041 / (1 + i), 0.127)
    }
  }
  return { pop, ice, uncork, close: () => void ctx.close() }
}
