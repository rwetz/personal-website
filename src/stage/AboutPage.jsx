// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowLeft, ArrowUpRight, Copy, Check, EnvelopeSimple, GithubLogo, LinkedinLogo } from '@phosphor-icons/react'
import FlexCarousel from '../components/gallery/FlexCarousel'
import profile480 from '../assets/profile-480.webp'
import profile960 from '../assets/profile-960.webp'
import photoBison from '../assets/about/photo-bison.webp'
import photoCoast from '../assets/about/photo-coast.webp'
import photoLondon from '../assets/about/photo-london.webp'
import photoFriends from '../assets/about/photo-friends.webp'
import './about.css'

// Ryan's own photos, supplied 5 November 2026.
const photos = [
  { src: photoBison, title: 'Game day', alt: 'Ryan at an NDSU tailgate in a yellow Bison number 12 jersey, drink and corn dog in hand' },
  { src: photoLondon, title: 'London', alt: 'Ryan in sunglasses and a black jacket outside the gates of Buckingham Palace' },
  { src: photoCoast, title: 'On the coast', alt: 'Ryan from behind in floral swim shorts on a rocky shoreline, blue water and a cruise ship on the horizon' },
  { src: photoFriends, title: 'With a friend', alt: 'Ryan in a blue hoodie smiling beside a friend at a bar table' },
]
const email = 'rwetz00@gmail.com'
// Four academic years ending at May 2027 graduation; position is computed from today.
const degree = { start: new Date('2023-08-21T00:00:00-05:00'), end: new Date('2027-05-15T00:00:00-05:00') }
const years = ['Freshman', 'Sophomore', 'Junior', 'Senior']
const campusTime = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' })

const motionQuery = () => window.matchMedia('(prefers-reduced-motion: reduce)')
const subscribe = callback => {
  const query = motionQuery()
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}

function useNow(interval) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), interval)
    return () => clearInterval(timer)
  }, [interval])
  return now
}

function DegreeProgress() {
  const now = useNow(60_000)
  const span = degree.end - degree.start
  const progress = Math.min(1, Math.max(0, (now - degree.start) / span))
  const months = Math.max(0, Math.round((degree.end - now) / (1000 * 60 * 60 * 24 * 30.44)))
  const remaining = progress >= 1 ? 'Graduated' : months <= 1 ? 'Graduating this month' : `About ${months} months to graduation`
  return <div className="degree">
    <div className="degree-heading"><span>Computer Science, minor in AI</span><span>{remaining}</span></div>
    <div className="degree-track" role="meter" aria-label="Progress through my degree" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-valuetext={`${Math.round(progress * 100)} percent, ${remaining.toLowerCase()}`}>
      <span className="degree-fill" style={{ '--progress': progress }} />
      <span className="degree-marker" style={{ '--progress': progress }} />
    </div>
    <ol className="degree-years">{years.map((year, index) => <li key={year} data-current={Math.floor(progress * 4) === index || undefined}>{year}</li>)}<li>May 2027</li></ol>
  </div>
}

function CampusClock() {
  const now = useNow(15_000)
  return <p className="campus-clock"><span className="campus-dot" aria-hidden="true" />Campus time in Fargo <time dateTime={now.toISOString()}>{campusTime.format(now)}</time></p>
}

function CopyEmail() {
  const [status, setStatus] = useState(null)
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(null), 2000)
    return () => clearTimeout(timer)
  }, [status])
  return <button type="button" className="about-copy" onClick={() => {
    navigator.clipboard?.writeText(email).then(() => setStatus('Copied'), () => setStatus('Couldn’t copy'))
  }}>{status === 'Copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}<span aria-live="polite">{status ?? 'Copy address'}</span></button>
}

export default function AboutPage({ returnProject }) {
  const reduced = useSyncExternalStore(subscribe, () => motionQuery().matches)
  const gallery = useRef(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); observer.disconnect() } },
      { root: document.getElementById('main-content'), rootMargin: '500px' })
    observer.observe(gallery.current)
    return () => observer.disconnect()
  }, [])
  useEffect(() => { document.getElementById('about-title')?.focus({ preventScroll: true }) }, [])
  return <article className="about-page" aria-labelledby="about-title">
    <a className="about-back" href={returnProject ? `#/${returnProject}` : '#/'}><ArrowLeft aria-hidden="true" /> Back to selected work</a>
    <section id="about" className="about-hero">
      <div className="about-intro">
        <p className="about-kicker">A little context</p>
        <h1 id="about-title" tabIndex={-1}>Hi, I’m Ryan<span>.</span></h1>
        <p className="about-lead">I build tools for the terminal, the everyday, and the things I can’t stop thinking about.</p>
        <div className="about-page-bio">
          <p>I’m in my senior year at North Dakota State University, studying Computer Science with a minor in Artificial Intelligence. I’m working toward graduation in May 2027.</p>
        </div>
      </div>
      <figure className="about-portrait">
        <img src={profile960} srcSet={`${profile480} 480w, ${profile960} 960w`} sizes="(max-width: 760px) 70vw, 380px" alt="Portrait of Ryan Wetzstein" width="480" height="640" />
        <figcaption><span>NDSU</span><span>Class of 2027</span></figcaption>
      </figure>
    </section>
    <section className="about-now" aria-label="Where things stand">
      <DegreeProgress />
      <CampusClock />
    </section>
    <section id="statement" className="about-statement" aria-labelledby="statement-title">
      <h2 id="statement-title">Why I build</h2>
      <div>
        <p>I believe LLM-assisted development is more than a force multiplier. It lets a developer spend their time on higher-level decisions, like system design and user-facing design, instead of on implementation details.</p>
        <p>Assisted development has real flaws, and plenty of them. So I work on two things at once: shipping products worth making, and refining the process I use to make them. I care a lot about consistency and taste, and current models are still sloppy at both. I built the <a href="https://github.com/rwetz/Nexis" target="_blank" rel="noopener noreferrer">Nexis</a> family of applications and its design language to test whether an LLM can stay consistent across very different kinds of application, and whether it can hold all of them to a real quality bar.</p>
        <p>Every project is iterative, and I keep finding problems, along with decisions the model made without me. My goal is to refine LLM-assisted programming with strict rules, so that I need to step into the implementation less and less.</p>
        <p>The projects I’ve built in the last year, pointless or not, would have taken me years without it. The time it has saved me in learning new languages, system design and software architecture far outweighs the time I’ve spent correcting agents, and that margin is worth the effort.</p>
        <p>I don’t think humans should ever be removed from the loop. But in an industry where efficiency and quality are always competing for priority, I’m working toward both, one step at a time.</p>
      </div>
    </section>
    <section id="contact" className="about-page-contact" aria-labelledby="contact-title">
      <div><p className="about-kicker">Get in touch</p><h2 id="contact-title">Let’s make something.</h2><p className="about-contact-note">Write about a project, an opportunity, or something you’re building.</p></div>
      <div>
        <div className="about-email-row">
          <a className="about-email" href={`mailto:${email}`}>{email} <ArrowUpRight aria-hidden="true" /></a>
          <CopyEmail />
        </div>
        <div className="about-socials">
          <a href={`mailto:${email}`}><EnvelopeSimple aria-hidden="true" /> Email</a>
          <a href="https://github.com/rwetz" target="_blank" rel="noopener noreferrer"><GithubLogo aria-hidden="true" /> GitHub <ArrowUpRight aria-hidden="true" /></a>
          <a href="https://linkedin.com/in/ryan-wetzstein" target="_blank" rel="noopener noreferrer"><LinkedinLogo aria-hidden="true" /> LinkedIn <ArrowUpRight aria-hidden="true" /></a>
        </div>
      </div>
    </section>
    <section className="about-gallery" aria-labelledby="about-gallery-title">
      <div className="about-gallery-heading"><h2 id="about-gallery-title">A few frames.</h2></div>
      <div className="about-photos" ref={gallery}>
        {!reduced && near && <FlexCarousel items={photos} preset="liquid" intro="none" cardHeight={.76} radius={16} fit="portrait" captions={false} autoplay={false} captureWheel={false} focusOnClick={false} />}
        <ul className="photo-fallback" aria-label="Personal photos">{photos.map(photo => <li key={photo.src}><img src={photo.src} alt={photo.alt} loading="lazy" width="600" height="760" /></li>)}</ul>
      </div>
      {!reduced && <p className="about-gallery-hint">Drag to explore, or focus the gallery and use the arrow keys.</p>}
    </section>
  </article>
}
