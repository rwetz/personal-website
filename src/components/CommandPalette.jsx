// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
import { useEffect, useState } from 'react'
import { User, FolderSimple, Copy, Check, DownloadSimple, ArrowSquareOut } from '@phosphor-icons/react'
import { projects } from '../stage/projects'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'

const EMAIL = 'rwetz00@gmail.com'

const navigate = [
  { id: 'home', label: 'Home / Selected work', icon: FolderSimple, hash: '#/' },
  ...projects.map(project => ({ id: project.id, label: project.name, icon: FolderSimple, hash: `#/${project.id}` })),
]

export default function CommandPalette({ open, onClose, onAbout }) {
  // The host handles Cmd+K; here close on hash change.
  useEffect(() => {
    const onHash = () => onClose()
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [onClose])

  const go = (hash) => () => { window.location.hash = hash; onClose() }
  // The command itself says what happened, then the palette closes.
  const [copied, setCopied] = useState(null)
  useEffect(() => {
    if (copied !== 'Copied') return
    const timer = setTimeout(onClose, 900)
    return () => clearTimeout(timer)
  }, [copied, onClose])
  const copyEmail = () => {
    Promise.resolve(navigator.clipboard?.writeText(EMAIL) ?? Promise.reject()).then(() => setCopied('Copied'), () => setCopied(`Couldn’t copy. The address is ${EMAIL}`))
  }
  const downloadResume = () => {
    const a = document.createElement('a')
    a.href = '/resume.pdf'
    a.download = 'Ryan_Wetzstein_Comprehensive_Master_Resume.pdf'
    a.click()
    onClose()
  }
  const openExternal = (url) => () => { window.open(url, '_blank', 'noopener,noreferrer'); onClose() }

  return (
    <CommandDialog open={open} onOpenChange={(v) => !v && onClose()}>
      <CommandInput placeholder="Type a command or search…" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        <CommandGroup heading="Navigate">
          <CommandItem onSelect={() => { onClose(); onAbout() }}><User /><span>About & contact</span></CommandItem>
          {navigate.map(({ id, label, icon: Icon, hash }) => (
            <CommandItem key={id} onSelect={go(hash)}>
              <Icon /> <span>{label}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Actions">
          <CommandItem onSelect={copyEmail}>
            {copied === 'Copied' ? <Check /> : <Copy />} <span aria-live="polite">{copied ?? 'Copy email address'}</span>
          </CommandItem>
          <CommandItem onSelect={downloadResume}>
            <DownloadSimple /> <span>Download resume</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="External">
          <CommandItem onSelect={openExternal('https://nexisdev.org')}>
            <ArrowSquareOut /> <span>Nexis</span>
          </CommandItem>
          <CommandItem onSelect={openExternal('https://github.com/rwetz/papers')}>
            <ArrowSquareOut /> <span>Papers</span>
          </CommandItem>
          <CommandItem onSelect={openExternal('https://github.com/rwetz')}>
            <ArrowSquareOut /> <span>GitHub</span>
          </CommandItem>
          <CommandItem onSelect={openExternal('https://linkedin.com/in/ryan-wetzstein')}>
            <ArrowSquareOut /> <span>LinkedIn</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
