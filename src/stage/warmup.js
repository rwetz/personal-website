// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
import { projects, projectFromHash } from './projects'
import { backgroundLoaders, sceneLoaders } from './backgrounds'

// The first press to a page used to freeze the whole site while its shaders compiled: up to
// a second for Logscope. Compiling them here first, off the main thread, fills the browser's
// program cache, so the real mount finds them ready. This draws nothing and downloads no video.
const pollMs = 60
const maxPolls = 400
const posters = Object.fromEntries(projects.map(project => [project.id, project.media.src]))
const warmed = new Set()
let queue = []
let running = false
let shaders

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const whenIdle = () => new Promise(resolve => {
  if ('requestIdleCallback' in window) requestIdleCallback(resolve, { timeout: 1500 })
  else setTimeout(resolve, 200)
})

function shaderContext() {
  if (shaders !== undefined) return shaders
  const gl = document.createElement('canvas').getContext('webgl2')
  const parallel = gl?.getExtension('KHR_parallel_shader_compile')
  // Without the extension, waiting on a compile would block, which is the problem being solved.
  shaders = gl && parallel ? { gl, parallel } : null
  return shaders
}

function releaseShaderContext() {
  shaders?.gl.getExtension('WEBGL_lose_context')?.loseContext()
  shaders = undefined
}

async function compileProgram([vertexSource, fragmentSource]) {
  const context = shaderContext()
  if (!context) return
  const { gl, parallel } = context
  const program = gl.createProgram()
  const stages = [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]].map(([type, source]) => {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    return shader
  })
  gl.linkProgram(program)
  for (let polls = 0; polls < maxPolls && !gl.isContextLost(); polls++) {
    if (gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) break
    await sleep(pollMs)
  }
  stages.forEach(shader => gl.deleteShader(shader))
  gl.deleteProgram(program)
}

async function warm(id) {
  const [background] = await Promise.allSettled([
    backgroundLoaders[id](),
    sceneLoaders[id]?.(),
    posters[id] ? Object.assign(new Image(), { src: posters[id] }).decode() : null,
  ])
  for (const source of background.value?.default.shaderPrograms ?? []) await compileProgram(source)
}

async function pump() {
  if (running) return
  running = true
  while (queue.length) {
    const id = queue.shift()
    if (warmed.has(id)) continue
    warmed.add(id)
    await warm(id).catch(() => {})
    if (queue.length) await whenIdle()
  }
  running = false
  releaseShaderContext()
}

// A hovered or focused tab jumps the queue: that page is probably next.
export function warmPage(id) {
  if (warmed.has(id) || !backgroundLoaders[id]) return
  queue = [id, ...queue.filter(item => item !== id)]
  pump()
}

export async function startWarmup() {
  if (navigator.connection?.saveData) return
  await whenIdle()
  const current = projectFromHash(window.location.hash)?.id ?? 'home'
  warmed.add(current) // Already compiled by being on screen.
  const pages = [...projects.map(project => project.id), 'home'].filter(id => !warmed.has(id) && !queue.includes(id))
  const start = Math.max(0, projects.findIndex(project => project.id === current))
  queue = [...queue, ...pages.slice(start), ...pages.slice(0, start)]
  pump()
}
