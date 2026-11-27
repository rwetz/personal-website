// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { LazyMotion, MotionConfig } from 'framer-motion'
import { ArrowsOut } from '@phosphor-icons/react'
import CommandPaletteHost from './components/CommandPaletteHost'
import { Toaster } from '@/components/ui/sonner'
import { useStage } from './stage/useStage'
import Stage from './stage/Stage'
import { projects } from './stage/projects'
import ProjectBackground from './stage/ProjectBackground'
import AboutWorld from './stage/AboutWorld'
import Intro from './stage/Intro'
import Rail from './stage/Rail'
import AssetWarmup from './stage/AssetWarmup'
import LoadBoundary from './stage/LoadBoundary'
import { startWarmup } from './stage/warmup'
import Heptagram from './brand/Heptagram'
import './stage/stage.css'
import './stage/identities.css'
import './stage/refinements.css'
import './stage/product-buttons.css'
import './stage/worlds.css'

const AboutPage = lazy(() => import('./stage/AboutPage'))
const loadMotionFeatures = () => import('./lib/motion-features').then(mod => mod.default)

// Foreground and world drift apart a little with the pointer, so they read as layers.
function usePointerDepth(shell) {
  useEffect(() => {
    const element = shell.current
    const query = window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)')
    let frame = 0
    let x = 0
    let y = 0
    const apply = () => {
      frame = 0
      element.style.setProperty('--tilt-x', x.toFixed(3))
      element.style.setProperty('--tilt-y', y.toFixed(3))
    }
    const schedule = () => { frame ||= requestAnimationFrame(apply) }
    const onMove = event => {
      if (!query.matches) return
      x = event.clientX / window.innerWidth * 2 - 1
      y = event.clientY / window.innerHeight * 2 - 1
      schedule()
    }
    const reset = () => { x = 0; y = 0; schedule() }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', reset)
    query.addEventListener('change', reset)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', reset)
      query.removeEventListener('change', reset)
    }
  }, [shell])
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// How long the dock has to rest on a page before its field is built. Pages flicked past cost
// nothing, and the one-time setup of a first draw can no longer interrupt the thumb in flight.
const settleMs = 240
const leaveMs = 1100

// The outgoing world stays for a moment and dissolves as the next one fades in.
// Both keep their keys, so neither field is torn down and rebuilt on the way.
function useWorlds(pageId) {
  const [current, setCurrent] = useState(pageId)
  const [leaving, setLeaving] = useState(null)
  if (current !== pageId && reducedMotion()) {
    setCurrent(pageId)
    setLeaving(null)
  }
  useEffect(() => {
    if (current === pageId) return
    const timer = setTimeout(() => {
      setCurrent(pageId)
      setLeaving(current)
    }, settleMs)
    return () => clearTimeout(timer)
  }, [current, pageId])
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(() => setLeaving(null), leaveMs)
    return () => clearTimeout(timer)
  }, [leaving])
  return { current, worlds: leaving && leaving !== current ? [leaving, current] : [current] }
}

function World({ id, leaving, tint }) {
  if (id === 'about') return <AboutWorld leaving={leaving} />
  return <ProjectBackground project={projects.find(project => project.id === id)} leaving={leaving} tint={id === 'home' ? tint : null} />
}

export default function App() {
  const [immersed, setImmersed] = useState(false)
  const [tint, setTint] = useState(null)
  const shell = useRef(null)
  const stage = useStage({ onEscape: () => { if (!immersed) return false; setImmersed(false); return true } })
  const { current: world, worlds } = useWorlds(stage.pageId)
  useEffect(() => { startWarmup() }, [])
  const [returnProject, setReturnProject] = useState(null)
  usePointerDepth(shell)
  const openAbout = () => {
    if (stage.pageId !== 'about') setReturnProject(stage.project?.id ?? null)
    stage.navigate('about')
  }
  // Immersion belongs to a project: arrowing out to home ends it.
  if (immersed && !stage.project) setImmersed(false)
  const immersive = immersed && Boolean(stage.project)
  // Nothing is on screen in immersion, so keyboard focus comes back to the control that opened it.
  const wasImmersive = useRef(false)
  useEffect(() => {
    if (wasImmersive.current && !immersive) document.querySelector('.immerse-toggle')?.focus({ preventScroll: true })
    wasImmersive.current = immersive
  }, [immersive])
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <MotionConfig reducedMotion="user">
        <div ref={shell} className="showcase-shell" data-project={stage.pageId} data-immersed={immersive ? '' : undefined} onClick={() => {
          // Touch screens have no Esc and immersion has no controls, so a tap is the way back.
          if (immersive && window.matchMedia('(hover: none)').matches) setImmersed(false)
        }} onClickCapture={event => {
          if (stage.pageId !== 'logscope') return
          const control = event.target.closest('.showcase-header-actions button, .media-toggle, .showcase-rail button, .showcase-rail > a')
          if (!control) return
          control.classList.remove('ferrite-ack')
          void control.offsetWidth
          control.classList.add('ferrite-ack')
        }} onAnimationEnd={event => {
          if (event.animationName === 'ferrite-ack') event.target.classList.remove('ferrite-ack')
        }}>
          {worlds.map(id => <World key={id} id={id} leaving={id !== world} tint={tint} />)}
          <a className="showcase-skip" href="#main-content" onClick={event => {
            event.preventDefault()
            document.getElementById('main-content')?.focus()
          }}>Skip to project</a>
          <header className="showcase-header">
            <a href="#/" className="showcase-wordmark" aria-label="Ryan Wetzstein, home"><Heptagram activeId={stage.project?.id} /><span>Ryan Wetzstein</span></a>
            <div className="showcase-header-actions">
              <a href="https://github.com/rwetz/papers" target="_blank" rel="noopener noreferrer">Papers ↗</a>
              <a href="/resume.pdf" download="Ryan_Wetzstein_Comprehensive_Master_Resume.pdf">Resume ↓</a>
              <button id="about-trigger" onClick={openAbout} aria-current={stage.pageId === 'about' ? 'page' : undefined}>About & contact</button>
            </div>
          </header>
          <main id="main-content" tabIndex={-1} {...(stage.pageId === 'about' ? {} : stage.gestures)}>
            {stage.pageId === 'about' ? <LoadBoundary fallback={<p role="alert">About couldn’t load. Check your connection and refresh.</p>}><Suspense fallback={<p role="status">Loading about…</p>}><AboutPage returnProject={returnProject} /></Suspense></LoadBoundary> : immersive ? null : stage.project ? <Stage project={stage.project} /> : <Intro onTint={setTint} />}
          </main>
          <footer className="showcase-footer">
            <div className="showcase-footer-meta">
              <span>← → to explore <span className="footer-divider">/</span> Esc for home</span>
              {stage.project && <button type="button" className="immerse-toggle" onClick={() => setImmersed(true)}>
                <ArrowsOut aria-hidden="true" /><span className="immerse-label">Immerse</span>
              </button>}
            </div>
            <Rail activeId={stage.project?.id} navigate={stage.navigate} pageId={stage.pageId} />
          </footer>
          <span className="sr-only" role="status" aria-live="polite">{stage.pageId === 'about' ? 'About Ryan' : immersive ? `${stage.project.name}, immersive view. Press Escape or tap to leave.` : stage.project?.name ?? 'Home, selected work'}</span>
        </div>
        <AssetWarmup />
        <CommandPaletteHost onAbout={openAbout} />
        <Toaster />
      </MotionConfig>
    </LazyMotion>
  )
}
