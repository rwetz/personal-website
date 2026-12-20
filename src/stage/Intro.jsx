// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
import { useEffect, useState } from 'react'
import { m } from 'framer-motion'
import { compact, projects } from './projects'
import ProjectPreview from './ProjectPreview'
import ateruSearch from '../assets/showcase/ateru-search.webp'
import ateruChronicle from '../assets/showcase/ateru-chronicle.webp'

// The sculpture in front of the name is the home world (TitaniumMark), drawn by the shell.
export default function Intro({ onPreview }) {
  const [hovered, setHovered] = useState(null)
  // Any pointer or focus reforges the sculpture; only desktop hover plays a video.
  const preview = id => {
    onPreview(id)
    if (window.matchMedia('(min-width: 960px) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) setHovered(id)
  }
  const leave = () => { setHovered(null); onPreview(null) }
  useEffect(() => () => onPreview(null), [onPreview])
  return <section className="hero" aria-labelledby="hero-name">
    <h1 id="hero-name" className="hero-name" tabIndex={-1}><span>Ryan</span> <span>Wetzstein</span></h1>
    <nav className="hero-work" aria-label="Choose a project">
      {projects.map(project => <m.a layoutId={`project-preview-${project.id}`} transition={{ duration: .6, ease: [.22, 1, .36, 1] }} key={project.id}
        className={`work-tile work-${project.id}`} href={`#/${project.id}`} style={{ '--tile-accent': project.palette.accent }}
        onMouseEnter={() => preview(project.id)} onMouseLeave={leave} onFocus={() => preview(project.id)} onBlur={leave}>
        <span className="work-image"><img src={project.media.src} srcSet={`${project.media.thumb} 460w, ${project.media.src} ${compact ? 960 : 1600}w`} sizes={compact ? '64px' : '19vw'} alt="" width="460" height="192" />
          {project.id === 'ateru' && <><img src={ateruSearch} loading="lazy" alt="" width="393" height="852" /><img src={ateruChronicle} loading="lazy" alt="" width="393" height="852" /></>}
          {hovered === project.id && project.media.animated && <ProjectPreview id={project.id} />}
        </span>
        <span className="work-label"><strong>{project.name}</strong> <small>{project.kind}</small></span>
      </m.a>)}
    </nav>
  </section>
}
