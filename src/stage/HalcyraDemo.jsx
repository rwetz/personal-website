// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
import { useEffect, useRef, useState } from 'react'
// A URL only: nothing downloads until someone hovers, taps or presses the module.
import demoTrack from '../assets/showcase/halcyon-demo.mp3?url'

const volume = .7
const fadeSeconds = .12
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The resting trace: one still wavetable cycle, drawn twice.
const restingWave = phase => .55 * Math.sin(phase) + .22 * Math.sin(2 * phase + .6) + .12 * Math.sin(3 * phase)

function drawTrace(canvas, samples) {
  const context = canvas.getContext('2d')
  if (!context) return
  const { width, height } = canvas.getBoundingClientRect()
  const scale = window.devicePixelRatio || 1
  if (canvas.width !== Math.round(width * scale)) canvas.width = Math.round(width * scale)
  if (canvas.height !== Math.round(height * scale)) canvas.height = Math.round(height * scale)
  context.setTransform(scale, 0, 0, scale, 0, 0)
  context.clearRect(0, 0, width, height)
  context.strokeStyle = getComputedStyle(canvas).color
  context.lineWidth = 1.5
  context.lineJoin = 'round'
  context.beginPath()
  const count = samples ? samples.length : Math.max(2, Math.round(width))
  for (let index = 0; index < count; index++) {
    const position = index / (count - 1)
    // Doubled so the quiet intro still reads as a moving trace.
    const value = samples ? Math.max(-1, Math.min(1, (samples[index] / 128 - 1) * 2)) : restingWave(position * Math.PI * 4)
    const y = height / 2 - value * (height / 2 - 2)
    if (index) context.lineTo(position * width, y)
    else context.moveTo(position * width, y)
  }
  context.stroke()
}

// A small rack module on Halcyra's faceplate. Hovering plays the demo and leaving stops it;
// it is a real button, so touch and keyboard reach the same sound by pressing it.
export default function HalcyraDemo() {
  const [status, setStatus] = useState('idle')
  const canvas = useRef(null)
  const engine = useRef(null)
  const wanted = useRef(false)
  const stopTimer = useRef(0)

  const ensureEngine = () => {
    if (engine.current) return engine.current
    const audio = new Audio()
    audio.loop = true
    audio.preload = 'auto'
    audio.src = demoTrack
    audio.addEventListener('timeupdate', () => {
      if (audio.duration) canvas.current?.parentElement?.style.setProperty('--demo-progress', audio.currentTime / audio.duration)
    })
    audio.addEventListener('error', () => { wanted.current = false; setStatus('idle') })
    const next = { audio }
    // The fade and the live trace need Web Audio; without it the track still plays at a set volume.
    try {
      const context = new AudioContext()
      const gain = context.createGain()
      const analyser = context.createAnalyser()
      analyser.fftSize = 1024
      gain.gain.value = 0
      context.createMediaElementSource(audio).connect(gain).connect(analyser).connect(context.destination)
      Object.assign(next, { context, gain, analyser })
    } catch {
      audio.volume = volume
    }
    engine.current = next
    return next
  }

  const fadeTo = target => {
    const { context, gain } = engine.current ?? {}
    if (!gain) return
    gain.gain.cancelScheduledValues(context.currentTime)
    gain.gain.setTargetAtTime(target, context.currentTime, fadeSeconds / 3)
  }

  const play = () => {
    clearTimeout(stopTimer.current)
    wanted.current = true
    const { audio, context } = ensureEngine()
    context?.resume().catch(() => {})
    fadeTo(volume)
    audio.play().then(() => {
      if (wanted.current) setStatus('playing')
    }).catch(error => {
      if (!wanted.current) return
      wanted.current = false
      // Browsers hold sound back until the page has been clicked once; say so instead of failing quietly.
      setStatus(error.name === 'NotAllowedError' ? 'blocked' : 'idle')
    })
  }

  const stop = () => {
    wanted.current = false
    setStatus('idle')
    const current = engine.current
    if (!current) return
    fadeTo(0)
    clearTimeout(stopTimer.current)
    stopTimer.current = setTimeout(() => { if (!wanted.current) current.audio.pause() }, fadeSeconds * 1000 + 40)
  }

  useEffect(() => {
    const element = canvas.current
    if (status !== 'playing' || !engine.current?.analyser || reducedMotion()) {
      drawTrace(element)
      return
    }
    const { analyser } = engine.current
    const samples = new Uint8Array(analyser.fftSize / 2)
    let frame = requestAnimationFrame(function tick() {
      analyser.getByteTimeDomainData(samples)
      drawTrace(element, samples)
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [status])

  useEffect(() => {
    const onVisibility = () => {
      if (!document.hidden || !wanted.current) return
      wanted.current = false
      setStatus('idle')
      engine.current?.audio.pause()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      clearTimeout(stopTimer.current)
      wanted.current = false
      const current = engine.current
      engine.current = null
      if (!current) return
      current.audio.pause()
      current.audio.removeAttribute('src')
      current.context?.close().catch(() => {})
    }
  }, [])

  return <button type="button" className="halcyra-demo" data-status={status} aria-pressed={status === 'playing'} aria-label="Play demo, produced using Halcyra"
    onPointerEnter={event => { if (event.pointerType === 'mouse') play() }}
    onPointerLeave={event => { if (event.pointerType === 'mouse') stop() }}
    onClick={() => { if (status === 'playing') stop(); else play() }}>
    <span className="halcyra-demo-scope"><canvas ref={canvas} aria-hidden="true" /></span>
    <span className="halcyra-demo-text"><strong>Produced using Halcyra</strong>{status === 'blocked' && <small>Click once to listen</small>}</span>
  </button>
}
