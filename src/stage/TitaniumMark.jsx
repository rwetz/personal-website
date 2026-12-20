// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
// The home sculpture: the heptagram in titanium-coated glass, ray-marched from a distance
// field of the real mark. The oxide colours are thin-film interference, the way heated titanium
// gets them, and the pointer is the torch. Pointing at a project reforges it into that emblem.
import { useEffect, useRef, useState } from 'react'
import { detailedMark } from '../brand/mark'
import { emblems } from '../brand/emblems'
import { projects } from './projects'
import { SIZE, distanceField } from './distanceField'

const HEAT = 64 // Heat map resolution.
const SCRATCH = projects.length + 1 // The layer a morph interrupted halfway starts from.
const VIEW = 1.2 // Half the width the camera sees at the sculpture, in mark units.
const MAX_SIDE = 1300 // Canvas pixels per side, so 4K screens do not pay for detail nobody sees.
const REST = { yaw: -.42, pitch: .2 }
const shapes = ['home', ...projects.map(project => project.id)]
const paths = { ...emblems, home: detailedMark }

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uShapes;
uniform sampler2D uHeat;
uniform float uSide;
uniform float uFrom;
uniform float uTo;
uniform float uMorph;
uniform mat3 uTurn;
uniform vec2 uLight;
uniform vec3 uAccent;
uniform float uTint;
uniform float uSpectrum;
uniform float uWarm;
out vec4 outColor;
const float DEPTH = 0.085;
const float DISTANCE = 4.2;

float shape(vec2 p) {
  vec2 uv = vec2(0.5 + p.x * 0.5, 0.5 - p.y * 0.5);
  float d = textureLod(uShapes, vec3(uv, uTo), 0.0).r;
  if (uMorph < 1.0) d = mix(textureLod(uShapes, vec3(uv, uFrom), 0.0).r, d, uMorph) - 0.035 * sin(uMorph * 3.14159);
  return d;
}
// The mark extruded, with a wide chamfer so every stroke has a cut face to catch light.
float map(vec3 p) {
  float d = shape(p.xy);
  float z = abs(p.z) - DEPTH;
  return max(max(d, z), (d + z + 0.052) * 0.7071);
}
vec3 normalAt(vec3 p) {
  const vec2 e = vec2(1.0, -1.0) * 0.011;
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float softbox(vec2 p, vec2 size, float blur) {
  vec2 d = smoothstep(size + blur, size - blur, abs(p));
  return d.x * d.y;
}
// A dark studio: one large key, a thin strip, a low fill, and a light that follows the pointer.
vec3 studio(vec3 r) {
  vec3 light = mix(vec3(0.035, 0.045, 0.065), vec3(0.20, 0.24, 0.30), smoothstep(-0.7, 1.0, r.y));
  light += vec3(1.75, 1.82, 1.95) * softbox(r.xy - vec2(-0.45, 0.55), vec2(0.34, 0.20), 0.16);
  light += vec3(1.25, 1.30, 1.40) * softbox(r.xy - vec2(0.68, 0.05), vec2(0.07, 0.60), 0.09);
  light += vec3(0.42, 0.46, 0.55) * softbox(r.xy - vec2(-0.10, -0.72), vec2(0.60, 0.07), 0.12);
  vec2 d = r.xy - uLight * 0.8;
  return light + vec3(1.15, 1.18, 1.25) * exp(-dot(d, d) * 9.0);
}
// Light reflected through an oxide layer this many nanometres thick: raw, straw, purple, blue, gold.
vec3 oxide(float nm, float facing) {
  float path = nm * 2.4 * sqrt(1.0 - (1.0 - facing * facing) / 5.76);
  return 0.5 + 0.5 * cos(12.5664 * path / vec3(640.0, 540.0, 450.0));
}
void main() {
  vec2 ndc = gl_FragCoord.xy / uSide * 2.0 - 1.0;
  vec3 ro = vec3(0.0, 0.0, DISTANCE) * uTurn;
  vec3 view = normalize(vec3(ndc * ${VIEW.toFixed(1)}, -DISTANCE));
  vec3 rd = view * uTurn;
  float pixel = 2.0 * ${VIEW.toFixed(1)} / uSide;

  // A soft shadow on whatever is behind, so the metal sits in front of the type.
  float back = (-0.30 - ro.z) / rd.z;
  vec2 below = (ro + rd * back).xy + vec2(-0.04, 0.09);
  float outside = length(max(abs(below) - 1.0, 0.0));
  float shadow = rd.z < -0.1 ? 0.16 * smoothstep(0.11, -0.04, shape(below) + outside) * uWarm : 0.0;
  outColor = vec4(0.0, 0.0, 0.0, shadow);

  vec3 inv = 1.0 / rd;
  vec3 a = (-vec3(1.0, 1.0, DEPTH) - ro) * inv;
  vec3 b = (vec3(1.0, 1.0, DEPTH) - ro) * inv;
  vec3 near = min(a, b), far = max(a, b);
  float t = max(near.x, max(near.y, near.z));
  float end = min(far.x, min(far.y, far.z));
  if (t > end) return;
  float closest = 1e3, at = t;
  for (int i = 0; i < 56; i++) {
    float d = map(ro + rd * t);
    if (d < closest) { closest = d; at = t; }
    if (d < 0.0006 || t > end) break;
    t += max(d * 0.85, 0.0012);
  }
  float coverage = clamp(1.0 - (closest - 0.0006) / pixel, 0.0, 1.0);
  if (coverage <= 0.0) return;

  vec3 p = ro + rd * at;
  vec3 n = normalAt(p);
  float grain = noise(p.xy * vec2(7.0, 230.0)) - 0.5;
  n = normalize(n + vec3(0.0, grain * 0.07, 0.0));
  vec3 world = uTurn * n;
  float facing = clamp(dot(world, -view), 0.0, 1.0);
  vec3 light = studio(reflect(view, world));

  float heat = texture(uHeat, p.xy * 0.5 + 0.5).r;
  float drift = noise(p.xy * 2.3 + 4.0);
  // Resting metal is raw in the middle and heat-tinted towards the points.
  float nm = uWarm * 92.0 * smoothstep(0.42, 1.0, length(p.xy) + (drift - 0.5) * 0.5);
  nm = mix(nm, 50.0 + 95.0 * (0.5 + 0.35 * (p.x - p.y)) + 25.0 * drift, uSpectrum);
  vec3 film = oxide(nm + heat * 105.0, facing);
  film = mix(film, uAccent * (0.75 + 0.5 * drift), uTint * (1.0 - heat * 0.85));
  vec3 color = light * vec3(0.80, 0.84, 0.90) * mix(vec3(1.0), film * 1.25, 0.94);
  color += film * 0.06 + light * pow(1.0 - facing, 4.0) * 0.5;
  color *= 1.0 + grain * 0.16;
  color = pow(1.0 - exp(-color * 1.5), vec3(0.9));
  // Glass: faces pass most of what is behind them, while reflections and cut edges hold their light.
  float shine = dot(color, vec3(0.3, 0.5, 0.2));
  float body = clamp(0.08 + 0.46 * smoothstep(0.3, 1.0, shine) + 0.45 * pow(1.0 - facing, 2.0) + 0.15 * heat, 0.0, 0.85);
  // The brand's frost, white to glacier blue down the mark, glows through where the metal is thin.
  vec3 frost = mix(vec3(0.55, 0.74, 0.91), vec3(0.94, 0.95, 0.97), 0.5 + 0.5 * p.y) * mix(vec3(1.0), film, 0.8);
  color = min(color * (0.24 + 0.72 * body) + frost * 0.11, vec3(1.0));
  outColor = vec4(color * coverage, body * coverage + shadow * (1.0 - body * coverage));
}`

// Measuring an emblem takes a phone's main thread about 150 ms, so a worker does it, once per visit.
const measured = {}
let measurer = null
let turn = Promise.resolve()
const measureHere = id => {
  const idle = id === 'home' ? Promise.resolve() : new Promise(resolve => (window.requestIdleCallback ?? (run => setTimeout(run, 120)))(resolve))
  turn = Promise.all([turn, idle]).then(() => distanceField(paths[id]))
  return turn
}
const measureAway = id => new Promise((resolve, reject) => {
  measurer ??= new Worker(new URL('./distanceField.worker.js', import.meta.url), { type: 'module' })
  measurer.addEventListener('error', reject, { once: true })
  measurer.addEventListener('message', function done({ data }) {
    if (data.id !== id) return
    measurer.removeEventListener('message', done)
    if (data.field) resolve(data.field)
    else reject(new Error('No 2D canvas in this worker'))
  })
  measurer.postMessage({ id, path: paths[id] })
})
const measure = id => measured[id] ??= (window.Worker && window.OffscreenCanvas ? measureAway(id).catch(() => measureHere(id)) : measureHere(id))

function createProgram(gl) {
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null
}

const ease = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2
const rgb = hex => [1, 3, 5].map(at => (parseInt(hex.slice(at, at + 2), 16) / 255) ** 1.4)
const accents = Object.fromEntries(projects.map(project => [project.id, rgb(project.palette.accent)]))

function start(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
  const program = gl && createProgram(gl)
  if (!program) return null
  const uniform = Object.fromEntries(['Shapes', 'Heat', 'Side', 'From', 'To', 'Morph', 'Turn', 'Light', 'Accent', 'Tint', 'Spectrum', 'Warm']
    .map(name => [name, gl.getUniformLocation(program, `u${name}`)]))
  const vao = gl.createVertexArray()
  const texture = (unit, target) => {
    const handle = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(target, handle)
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(target, key, gl.LINEAR)
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(target, key, gl.CLAMP_TO_EDGE)
    return handle
  }
  const textures = [texture(0, gl.TEXTURE_2D_ARRAY), texture(1, gl.TEXTURE_2D)]
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, HEAT, HEAT)
  gl.activeTexture(gl.TEXTURE0) // Stays active, so shape uploads land here.
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R16F, SIZE, SIZE, SCRATCH + 1)
  gl.useProgram(program)
  gl.bindVertexArray(vao)
  gl.uniform1i(uniform.Shapes, 0)
  gl.uniform1i(uniform.Heat, 1)

  const fields = {}
  const upload = (layer, field) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, SIZE, SIZE, 1, gl.RED, gl.FLOAT, field)

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const look = { accent: [1, 1, 1], tint: 0, spectrum: 0 }
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, moved: false, last: null }
  const heat = new Float32Array(HEAT * HEAT)
  const heatBytes = new Uint8Array(HEAT * HEAT)
  let morph = null // Nothing to draw until the mark itself has been measured.
  let wanted = 'home'
  let stopped = false
  let hot = false
  let age = 0
  let clock = 0
  let last = 0
  let raf = 0
  let scale = 1
  let slow = 0

  const resize = () => {
    const side = Math.max(1, Math.round(Math.min(MAX_SIDE, canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)) * scale))
    if (canvas.width !== side) canvas.width = canvas.height = side
  }
  // Heat the metal along the pointer's path, so a fast stroke leaves a line and not dots.
  const torch = () => {
    const box = canvas.getBoundingClientRect()
    const x = ((pointer.x - box.left) / box.width * 2 - 1) * VIEW
    const y = (1 - (pointer.y - box.top) / box.height * 2) * VIEW
    const from = pointer.last ?? { x, y }
    pointer.last = { x, y }
    hot = true
    const steps = Math.min(24, Math.ceil(Math.hypot(x - from.x, y - from.y) / .05) + 1)
    const radius = 10
    for (let step = 1; step <= steps; step++) {
      const cx = ((from.x + (x - from.x) * step / steps) * .5 + .5) * HEAT
      const cy = ((from.y + (y - from.y) * step / steps) * .5 + .5) * HEAT
      for (let j = Math.max(0, Math.floor(cy - radius)); j < Math.min(HEAT, cy + radius); j++) {
        for (let i = Math.max(0, Math.floor(cx - radius)); i < Math.min(HEAT, cx + radius); i++) {
          const near = 1 - ((i - cx) ** 2 + (j - cy) ** 2) / radius ** 2
          if (near > 0) heat[j * HEAT + i] = Math.min(1, heat[j * HEAT + i] + near * near * .16)
        }
      }
    }
  }
  const settle = (rate, id) => {
    const tinted = id !== 'home' && id !== 'nexis' ? 1 : 0
    look.tint += (tinted - look.tint) * rate
    look.spectrum += ((id === 'nexis' ? 1 : 0) - look.spectrum) * rate
    if (tinted) look.accent = look.accent.map((value, i) => value + (accents[id][i] - value) * rate)
  }
  const draw = () => {
    const still = motion.matches
    const entrance = still ? 1 : 1 - (1 - Math.min(1, age / 2)) ** 4
    const yaw = REST.yaw + (entrance - 1) * 3.6 + (still ? 0 : Math.sin(clock * .42) * .16 + pointer.sx * .5)
    const pitch = REST.pitch + (still ? 0 : Math.sin(clock * .31) * .07 + pointer.sy * .34)
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
    resize()
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform1f(uniform.Side, canvas.width)
    gl.uniform1f(uniform.From, morph.layer)
    gl.uniform1f(uniform.To, shapes.indexOf(morph.to))
    gl.uniform1f(uniform.Morph, ease(morph.progress))
    gl.uniformMatrix3fv(uniform.Turn, false, [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy])
    gl.uniform2f(uniform.Light, pointer.sx, -pointer.sy)
    gl.uniform3fv(uniform.Accent, look.accent)
    gl.uniform1f(uniform.Tint, look.tint)
    gl.uniform1f(uniform.Spectrum, look.spectrum)
    gl.uniform1f(uniform.Warm, still ? 1 : ease(Math.min(1, Math.max(0, (age - .5) / 1.8))))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const frame = now => {
    raf = requestAnimationFrame(frame)
    const elapsed = last ? (now - last) / 1000 : 1 / 60
    last = now
    const dt = Math.min(.05, elapsed)
    age += dt
    clock += dt
    // A GPU that cannot keep up gets fewer pixels before it gets fewer frames.
    slow = elapsed > .026 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 24 && scale > .45) { scale *= .75; slow = 0 }
    const follow = 1 - Math.exp(-dt * 4)
    pointer.sx += (pointer.x / window.innerWidth * 2 - 1 - pointer.sx) * (pointer.last ? follow : 0)
    pointer.sy += (pointer.y / window.innerHeight * 2 - 1 - pointer.sy) * (pointer.last ? follow : 0)
    morph.progress = Math.min(1, morph.progress + dt / .75)
    settle(1 - Math.exp(-dt * 6), morph.to)
    if (pointer.moved) { torch(); pointer.moved = false }
    if (hot) { // Cold metal, which is all a touch screen ever has, costs nothing here.
      const cool = Math.exp(-dt / 1.9)
      hot = false
      for (let i = 0; i < heat.length; i++) { heat[i] *= cool; heatBytes[i] = heat[i] * 255; hot ||= heatBytes[i] > 0 }
      gl.activeTexture(gl.TEXTURE1)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, HEAT, HEAT, gl.RED, gl.UNSIGNED_BYTE, heatBytes)
      gl.activeTexture(gl.TEXTURE0)
    }
    draw()
  }
  const sync = () => {
    cancelAnimationFrame(raf)
    raf = 0
    last = 0
    if (document.hidden || !morph) return
    if (motion.matches) {
      morph.progress = 1
      settle(1, morph.to)
      heat.fill(0)
      gl.activeTexture(gl.TEXTURE1)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, HEAT, HEAT, gl.RED, gl.UNSIGNED_BYTE, heatBytes.fill(0))
      gl.activeTexture(gl.TEXTURE0)
      draw()
    } else raf = requestAnimationFrame(frame)
  }
  const onMove = event => {
    if (event.pointerType === 'touch') return
    pointer.x = event.clientX
    pointer.y = event.clientY
    pointer.moved = true
  }
  const observer = new ResizeObserver(() => { if (morph && motion.matches && !document.hidden) draw() })
  observer.observe(canvas)
  window.addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('visibilitychange', sync)
  motion.addEventListener('change', sync)
  sync()

  const reforge = id => {
    if (id === morph.to) return
    const current = fields[morph.to]
    const mix = ease(morph.progress)
    if (mix < 1) {
      const blend = current.map((value, i) => morph.from[i] + (value - morph.from[i]) * mix)
      upload(SCRATCH, blend)
      morph = { from: blend, layer: SCRATCH, to: id, progress: 0 }
    } else morph = { from: current, layer: shapes.indexOf(morph.to), to: id, progress: 0 }
    if (look.tint < .05 && accents[id]) look.accent = accents[id]
    if (motion.matches) sync()
  }
  for (const id of shapes) measure(id).then(field => {
    if (stopped) return
    fields[id] = field
    upload(shapes.indexOf(id), field)
    if (id === 'home') { morph = { from: field, layer: 0, to: 'home', progress: 1 }; sync() }
    if (morph && fields[wanted]) reforge(wanted)
  })

  return {
    // An emblem still being measured is taken up as soon as it arrives.
    show(id) {
      wanted = id
      if (morph && fields[id]) reforge(id)
    },
    stop() {
      cancelAnimationFrame(raf)
      stopped = true
      observer.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', sync)
      motion.removeEventListener('change', sync)
      textures.forEach(handle => gl.deleteTexture(handle))
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
    },
  }
}

export default function TitaniumMark({ shape = 'home' }) {
  const canvas = useRef(null)
  const sculpture = useRef(null)
  const [flat, setFlat] = useState(false)
  useEffect(() => {
    sculpture.current = start(canvas.current)
    if (!sculpture.current) setFlat(true)
    return () => { sculpture.current?.stop(); sculpture.current = null }
  }, [])
  useEffect(() => { sculpture.current?.show(shape) }, [shape])
  return <div className="titanium">
    {flat
      ? <svg className="titanium-canvas" viewBox="-102 -102 1228 1228"><path d={paths[shape]} fill="var(--t-steel)" fillRule="evenodd" /></svg>
      : <canvas ref={canvas} className="titanium-canvas" />}
  </div>
}
TitaniumMark.shaderPrograms = [[VERTEX, FRAGMENT]]
