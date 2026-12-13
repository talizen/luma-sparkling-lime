import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/dm-sans/latin-500.css'
import '@fontsource/dm-sans/latin-700.css'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import { ocean } from './ocean'
import { sounds } from './sound'
import './style.css'

const stills = import.meta.glob<string>('./stills/*.webp', { eager: true, import: 'default' })
const photo = (name: string, aspect = 'wide') => stills['./stills/' + aspect + '-' + name + '.webp']

const chapters = [
  { at: 0, copy: 'Scroll to open', title: 'Light as air.' },
  { at: 0.194, copy: 'Lift the crown', title: 'Open the bottle' },
  { at: 0.342, copy: 'Follow the fizz', title: 'The first bubble' },
  { at: 0.545, copy: 'Brush the lime', title: 'Lime & ice' },
  { at: 0.735, copy: 'To the surface', title: 'At the surface' },
  { at: 1, copy: 'Serving notes', title: 'Luma Sparkling Lime' },
]
const steps = [
  [
    'Chill the glass',
    'Fill a tall glass with clear ice. Give it a slow turn until the outside begins to mist.',
  ],
  [
    'Add a twist',
    'Slide a thin wheel of fresh lime between the ice and the glass. Give a mint leaf a gentle tap to release its scent.',
  ],
  [
    'Let it sparkle',
    'Tip the glass and pour Luma slowly down the inside. Set it upright, add the mint and serve while the bubbles rise.',
  ],
]
function Arrow({ turn = 0 }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform={'rotate(' + turn + ' 12 12)'}>
        <path d="M12 3v17M5 13l7 7 7-7" />
      </g>
    </svg>
  )
}
function Logo() {
  return (
    <span className="mark">
      Luma
      <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true">
        <path fill="currentColor" d="M10 0Q11 9 20 10Q11 11 10 20Q9 11 0 10Q9 9 10 0" />
      </svg>
    </span>
  )
}
function App() {
  const canvas = useRef<HTMLCanvasElement>(null),
    reel = useRef<HTMLElement>(null),
    panel = useRef<HTMLDivElement>(null)
  const [sound, setSound] = useState(false),
    [shot, setShot] = useState(0),
    [serve, setServe] = useState(0)
  const [reduced, setReduced] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [failure, setFailure] = useState(() => !window.WebGL2RenderingContext)
  const audio = useRef<ReturnType<typeof sounds> | null>(null)
  const skip = useRef(0),
    quiet = reduced || failure
  function go(index: number) {
    skip.current = performance.now() + 1100
    if (quiet) {
      const target =
        document.getElementById('still-' + index) ??
        document.getElementById(index === 0 ? 'story' : 'drink')
      target?.scrollIntoView({ behavior: 'instant' })
    } else {
      const el = reel.current!,
        box = panel.current!
      const y = el.offsetTop + (el.offsetHeight - box.offsetHeight) * chapters[index].at
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }
  function read() {
    document.getElementById('serve')!.scrollIntoView({ behavior: quiet ? 'instant' : 'smooth' })
  }
  function toggle() {
    if (audio.current) {
      audio.current.close()
      audio.current = null
      setSound(false)
    } else if (window.AudioContext) {
      audio.current = sounds()
      audio.current.pop()
      setSound(true)
    }
  }
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)'),
      onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => {
      mq.removeEventListener('change', onChange)
      audio.current?.close()
    }
  }, [])
  useEffect(() => {
    if (quiet) {
      setShot(0)
      audio.current?.close()
      audio.current = null
      setSound(false)
      return
    }
    let last = -1,
      index = -1,
      disposed = false,
      end: (() => void) | undefined
    const el = reel.current!,
      box = panel.current!,
      screen = canvas.current!
    if (
      !screen.getContext('webgl2', {
        alpha: false,
        antialias: false,
        powerPreference: 'high-performance',
      })
    ) {
      setFailure(true)
      return
    }
    const value = () =>
      Math.max(
        0,
        Math.min(
          1,
          (window.scrollY - el.offsetTop) / Math.max(1, el.offsetHeight - box.offsetHeight),
        ),
      )
    function rendered(p: number) {
      if (disposed || p === last) return
      if (last === -1) {
        box.dataset.ready = 'true'
      }
      const next = [0.122, 0.266, 0.451, 0.66, 0.906].filter((v) => v <= p).length
      if (index !== next) {
        index = next
        setShot(next)
      }
      box.style.setProperty('--pos', String(p))
      box.style.setProperty('--intro', String(Math.max(0, 1 - p / 0.07)))
      box.style.setProperty('--reveal', String(Math.min(1, Math.max(0, (p - 0.9) / 0.076))))
      if (performance.now() > skip.current && last >= 0 && Math.abs(value() - p) < 0.125) {
        if (last < 0.174 && p >= 0.174) audio.current?.uncork()
        if (last < 0.49 && p >= 0.49) audio.current?.ice()
        if (last < 0.761 && p >= 0.761) audio.current?.pop()
      }
      last = p
    }
    function lost(e: Event) {
      e.preventDefault()
      setFailure(true)
    }
    screen.addEventListener('webglcontextlost', lost)
    ocean(screen, { progress: value, onFrame: rendered, onPop: () => audio.current?.pop() })
      .then((clean) => {
        if (disposed) clean()
        else end = clean
      })
      .catch((err) => {
        console.error(err)
        if (!disposed) setFailure(true)
      })
    return () => {
      disposed = true
      screen.removeEventListener('webglcontextlost', lost)
      end?.()
    }
  }, [quiet])
  return (
    <main>
      <section
        id="story"
        ref={reel}
        className={quiet ? 'reel quiet' : 'reel'}
        aria-label="Luma Sparkling Lime"
      >
        <div ref={panel} className="panel" data-chapter={shot}>
          <h1 className="sr">Luma Sparkling Lime. Light as air.</h1>
          {quiet ? (
            <Static go={read} />
          ) : (
            <>
              <canvas ref={canvas} aria-hidden="true" />
              <div className="loading">
                <Logo />
              </div>
              <div className="flavor">Sparkling lime</div>
              <div id="drink" className="closing" aria-hidden={shot !== 5}>
                <div>Sparkling lime</div>
                <button onClick={read} tabIndex={shot === 5 ? 0 : -1}>
                  How to serve <Arrow turn={-45} />
                </button>
              </div>
              <div className="base">
                <button className="advance" onClick={() => (shot === 5 ? read() : go(shot + 1))}>
                  <span className="round">
                    <Arrow />
                  </span>
                  <span>{chapters[shot].copy}</span>
                </button>
                <nav className="track" aria-label="Story chapters">
                  <span>0{shot + 1}</span>
                  <div className="rail">
                    {chapters.map((c, i) => (
                      <button
                        aria-current={shot === i ? 'step' : undefined}
                        key={c.title}
                        onClick={() => go(i)}
                        aria-label={c.title}
                        title={c.title}
                      />
                    ))}
                  </div>
                  <span>06</span>
                </nav>
              </div>
            </>
          )}
          <header>
            <button className="logo" onClick={() => go(0)} aria-label="Luma home">
              <Logo />
            </button>
            <div className="actions">
              {!quiet && (
                <button onClick={toggle} aria-pressed={sound} aria-label="Sound" className="sound">
                  <span className="waves" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <i key={i} />
                    ))}
                  </span>
                  Sound {sound ? 'on' : 'off'}
                </button>
              )}
              <button className="jump" onClick={() => (shot === 5 ? go(0) : go(5))}>
                {shot === 5 ? 'Replay' : 'The drink'} <Arrow turn={shot === 5 ? 180 : -45} />
              </button>
            </div>
          </header>
        </div>
      </section>
      <section className="notes" id="serve" aria-labelledby="notes">
        <div className="notes-inner">
          <div className="serve-view" data-view={serve}>
            <ServeImage index={serve} />
          </div>
          <div className="recipe">
            <span className="eyebrow">Luma &nbsp; / &nbsp; Serving notes</span>
            <h2 id="notes">
              The perfect <em>pour.</em>
            </h2>
            {steps.map(([step, text], i) => (
              <div className="step" key={step}>
                <button
                  onClick={() => setServe(i)}
                  aria-expanded={serve === i}
                  aria-controls={'tip' + i}
                >
                  <span>0{i + 1}</span>
                  {step}
                  <b>{serve === i ? '−' : '+'}</b>
                </button>
                <p id={'tip' + i} hidden={serve !== i}>
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
        <footer>
          <Logo />
          <span>Sparkling lime</span>
          <button onClick={() => go(0)}>
            Back to the sky <Arrow turn={180} />
          </button>
        </footer>
      </section>
    </main>
  )
}
function Static({ go }: { go: () => void }) {
  return (
    <div className="still">
      {['sky', 'open', 'bubble', 'lime', 'surface', 'glass'].map((name, i) => (
        <figure id={'still-' + i} key={name}>
          <picture>
            <source media="(max-aspect-ratio: 1/1)" srcSet={photo(name, 'phone')} />
            <img src={photo(name)} alt={chapters[i].title} loading={i === 0 ? 'eager' : 'lazy'} />
          </picture>
          {i === 5 && (
            <button onClick={go}>
              Serving notes <Arrow />
            </button>
          )}
        </figure>
      ))}
    </div>
  )
}
function ServeImage({ index }: { index: number }) {
  return (
    <img
      key={index}
      src={photo(['serve', 'lime', 'bubble'][index])}
      alt={
        [
          'An ice-cold glass beside a bottle of Luma',
          'Lime and mint fizzing in sparkling water',
          'A bubble gently lifting off the glass',
        ][index]
      }
    />
  )
}
createRoot(document.getElementById('root')!).render(<App />)
