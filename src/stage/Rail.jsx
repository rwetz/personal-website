// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
import { projects, projectFromHash } from './projects'
import { warmPage } from './warmup'
import Heptagram from '../brand/Heptagram'
import { emblems } from '../brand/emblems'
import RubberSegment from '../components/micro/RubberSegment'
const pageFromEvent = event => {
  const control = event.target.closest?.('[role=tab], #rail-home')
  return control && (control.id === 'rail-home' ? 'home' : control.id.replace('tab-', ''))
}

export default function Rail({ activeId, navigate, pageId, onPreview }) {
  // A pointed-at tab is probably next: warm its page, and on home the sculpture takes its shape.
  const point = event => {
    const id = pageFromEvent(event)
    if (id) warmPage(id)
    onPreview(pageId === 'home' && id !== 'home' ? id : null)
  }
  const onKeyDown = event => {
    // Read the address, not the last render, so two quick key presses both count.
    const index = projects.indexOf(projectFromHash(window.location.hash))
    let next
    if (['ArrowRight', 'ArrowDown'].includes(event.key)) next = (index + 1) % projects.length
    if (['ArrowLeft', 'ArrowUp'].includes(event.key)) next = (index - 1 + projects.length) % projects.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = projects.length - 1
    if (/^[0-4]$/.test(event.key)) next = Number(event.key)
    if (event.key === 'Escape') { event.preventDefault(); navigate(null); document.getElementById('rail-home')?.focus(); return }
    if (next === undefined) return
    event.preventDefault(); navigate(projects[next].id)
    document.getElementById(`tab-${projects[next].id}`)?.focus()
  }
  return (
    <nav className="showcase-rail" aria-label="Selected work" onPointerOver={point} onPointerLeave={() => onPreview(null)} onFocus={point} onBlur={() => onPreview(null)}>
      <a id="rail-home" href="#/" aria-label="Home" aria-current={pageId === 'home' ? 'page' : undefined}><Heptagram /></a>
      <RubberSegment value={activeId ?? null} onChange={navigate} onKeyDown={onKeyDown} aria-label="Projects"
        size="lg" inset={5} radius={pageId === 'logscope' ? 5 : 12} stretch={45} squash={2} speed={2.4} draggable={false}
        trackColor="transparent" thumbColor="color-mix(in srgb, var(--stage-accent) 16%, var(--stage-surface))" textColor="var(--chrome-muted)" activeTextColor="var(--stage-fg)"
        items={projects.map(project => ({ value: project.id, label: <><svg className="rail-emblem" viewBox="0 0 1024 1024" aria-hidden="true"><path d={emblems[project.id]} fill="currentColor" fillRule="evenodd" /></svg><span className="rail-name">{project.name}</span></> }))} />
    </nav>
  )
}
