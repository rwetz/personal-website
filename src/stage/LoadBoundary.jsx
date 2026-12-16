// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
import { Component } from 'react'

// A page's code can fail to download: a dropped connection, or a tab left open across a deploy.
// That costs the one piece that failed and never the site around it, so the dock keeps working.
export default class LoadBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback ?? null : this.props.children }
}
