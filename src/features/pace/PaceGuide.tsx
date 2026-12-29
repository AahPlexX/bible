/**
 * A soft reading band that dims the lines around it, with optional slow auto-scroll
 * that a single tap pauses.
 */
import { useEffect, useState } from 'react'
import { Minus, Pause, Play, Plus, X } from 'lucide-react'
import { updateSettings, useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button, IconButton } from '../../ui/Button'
import { Peek, Range } from '../../ui/controls'

/** Scrolls by whole pixels while accumulating the fraction, so slow speeds stay smooth. */
function useAutoScroll(running: boolean, pixelsPerSecond: number) {
  useEffect(() => {
    if (!running) return
    let frame = 0
    let last = performance.now()
    let owed = 0
    const step = (now: number) => {
      owed += ((now - last) / 1000) * pixelsPerSecond
      last = now
      const whole = Math.floor(owed)
      if (whole >= 1) {
        window.scrollBy(0, whole)
        owed -= whole
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [running, pixelsPerSecond])
}

export function PaceGuide() {
  const { paceSpeed, paceDim } = useSettings()
  const [running, setRunning] = useState(false)
  useAutoScroll(running, paceSpeed)
  const dim = { backgroundColor: `color-mix(in srgb, var(--page) ${paceDim * 100}%, transparent)` }
  const nudge = (delta: number) =>
    updateSettings({ paceSpeed: Math.min(120, Math.max(5, paceSpeed + delta)) })

  return (
    <div className="no-print">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-10 h-[30dvh]"
        style={dim}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-[58dvh] bottom-0 z-10"
        style={dim}
      />
      {running && (
        <button
          type="button"
          aria-label="Pause scrolling"
          className="fixed inset-0 z-10 w-full cursor-pointer"
          onClick={() => setRunning(false)}
        />
      )}
      <div
        role="region"
        aria-label="Reading guide"
        className="fixed bottom-[calc(var(--nav-height)+var(--player-height,0px)+0.5rem)] left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-line bg-surface px-2 py-1 shadow-xl"
      >
        <IconButton label="Scroll slower" onClick={() => nudge(-5)}>
          <Minus aria-hidden="true" className="size-4" />
        </IconButton>
        <IconButton
          label={running ? 'Pause auto-scroll' : 'Start auto-scroll'}
          onClick={() => setRunning(!running)}
        >
          {running ? (
            <Pause aria-hidden="true" className="size-5" />
          ) : (
            <Play aria-hidden="true" className="size-5" />
          )}
        </IconButton>
        <IconButton label="Scroll faster" onClick={() => nudge(5)}>
          <Plus aria-hidden="true" className="size-4" />
        </IconButton>
        <Peek label="Reading guide settings" trigger={<Button variant="ghost">Dim</Button>}>
          <Range
            label="Dim surrounding lines"
            value={paceDim}
            min={0}
            max={0.85}
            step={0.05}
            format={(value) => `${Math.round(value * 100)}%`}
            onCommit={(value) => updateSettings({ paceDim: value })}
          />
          <Range
            label="Scroll speed"
            value={paceSpeed}
            min={5}
            max={120}
            step={5}
            onCommit={(value) => updateSettings({ paceSpeed: value })}
          />
        </Peek>
        <IconButton label="Turn off reading guide" onClick={() => useUi.getState().setPace(false)}>
          <X aria-hidden="true" className="size-4" />
        </IconButton>
      </div>
    </div>
  )
}
