// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
import CaptureScene from '../CaptureScene'
import synth from '../../assets/showcase/halcyra.webp'
import mod from '../../assets/showcase/halcyra-mod.webp'
import fx from '../../assets/showcase/halcyra-fx.webp'
import presets from '../../assets/showcase/halcyra-presets.webp'
import wavetable from '../../assets/showcase/halcyra-wavetable.webp'
// The real standalone synth on its Growl Bass preset, captured 5 November 2026.
const size = { width: 1742, height: 1346 }
const captures = [
  { label: 'Synth', src: synth, ...size, alt: 'Halcyra’s Growl Bass patch in the real synthesizer: wavetable oscillators, two filters, sub, envelopes and on-screen keyboard' },
  { label: 'Mod', src: mod, ...size, alt: 'Halcyra’s modulation page with four LFOs and an eight-slot mod matrix routing LFO 1 to the oscillator and filter' },
  { label: 'FX', src: fx, ...size, alt: 'Halcyra’s reorderable effects rack: EQ, distortion, compressor, chorus, phaser, delay and reverb with live curves' },
  { label: 'Presets', src: presets, ...size, alt: 'Halcyra’s preset browser with categories, search and 26 factory presets' },
  { label: 'Wavetable', src: wavetable, ...size, alt: 'Halcyra’s wavetable editor showing a frame’s waveform above its editable harmonics' },
]
export default function HalcyraScene({ project, onReady }) { return <CaptureScene project={project} captures={captures} onReady={onReady} /> }
