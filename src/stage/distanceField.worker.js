// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
import { distanceField } from './distanceField'

self.onmessage = ({ data: { id, path } }) => {
  let field = null
  try { field = distanceField(path) } catch { /* The page measures it instead. */ }
  self.postMessage({ id, field }, field ? [field.buffer] : [])
}
