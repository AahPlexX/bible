/**
 * Gentle background textures generated on the device with Web Audio, so nothing is
 * downloaded and they work offline.
 */
import { create } from 'zustand'

export const SOUNDSCAPES = [
  { value: 'off', label: 'Silence' },
  { value: 'rain', label: 'Soft rain' },
  { value: 'stream', label: 'Stream' },
  { value: 'wind', label: 'Wind' },
  { value: 'chords', label: 'Quiet chords' },
] as const

export type Soundscape = (typeof SOUNDSCAPES)[number]['value']

export const FADE_OUT_SECONDS = 20

export const useSoundscape = create<{ playing: boolean }>()(() => ({ playing: false }))

let context: AudioContext | undefined
let output: GainNode | undefined
let volume = 0.4
/** Audio-clock time at which a pending fade reaches silence; 0 when there is none. */
let endsAt = 0
let stopper = 0

function noise(audio: AudioContext) {
  const buffer = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1
  const source = new AudioBufferSourceNode(audio, { buffer, loop: true })
  source.start()
  return source
}

/** A slow oscillator that nudges a parameter up and down. */
function sway(audio: AudioContext, target: AudioParam, hertz: number, depth: number) {
  const oscillator = new OscillatorNode(audio, { frequency: hertz })
  oscillator.connect(new GainNode(audio, { gain: depth })).connect(target)
  oscillator.start()
}

function build(audio: AudioContext, kind: Exclude<Soundscape, 'off'>, to: AudioNode) {
  if (kind === 'chords') {
    const soften = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 900 })
    soften.connect(to)
    for (const [index, frequency] of [130.81, 196, 261.63, 329.63].entries()) {
      const gain = new GainNode(audio, { gain: 0.09 })
      sway(audio, gain.gain, 0.03 + index * 0.017, 0.07)
      const tone = new OscillatorNode(audio, { frequency })
      tone.connect(gain).connect(soften)
      tone.start()
    }
    return
  }
  const shape = {
    rain: { type: 'highpass', frequency: 900, q: 0.5, gain: 0.25 },
    stream: { type: 'bandpass', frequency: 650, q: 0.9, gain: 0.9 },
    wind: { type: 'lowpass', frequency: 420, q: 1.2, gain: 0.8 },
  } as const
  const { type, frequency, q, gain } = shape[kind]
  const filter = new BiquadFilterNode(audio, { type, frequency, Q: q })
  const level = new GainNode(audio, { gain })
  if (kind === 'stream') sway(audio, filter.frequency, 0.35, 180)
  if (kind === 'wind') {
    sway(audio, filter.frequency, 0.07, 220)
    sway(audio, level.gain, 0.11, 0.3)
  }
  const softener = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 6500 })
  noise(audio).connect(filter).connect(softener).connect(level).connect(to)
}

/**
 * Moves to the chosen volume, then re-plans any pending fade. Fades run on the
 * audio clock, so they happen even while the page is in the background.
 */
function schedule(rampSeconds: number) {
  window.clearTimeout(stopper)
  if (!context || !output) return
  const now = context.currentTime
  const { gain } = output
  gain.cancelScheduledValues(now)
  gain.setValueAtTime(gain.value, now)
  gain.linearRampToValueAtTime(volume, now + rampSeconds)
  if (!endsAt) return
  gain.setValueAtTime(volume, Math.max(now + rampSeconds, endsAt - FADE_OUT_SECONDS))
  gain.linearRampToValueAtTime(0, Math.max(now + rampSeconds, endsAt))
  stopper = window.setTimeout(stopSoundscape, (endsAt - now + 0.5) * 1000)
}

export function stopSoundscape() {
  window.clearTimeout(stopper)
  void context?.close()
  context = output = undefined
  endsAt = 0
  useSoundscape.setState({ playing: false })
}

/** Must be called from a tap or key press, which browsers require before playing audio. */
export function playSoundscape(kind: Soundscape, level: number) {
  stopSoundscape()
  if (kind === 'off' || !('AudioContext' in window)) return
  volume = level
  context = new AudioContext()
  output = new GainNode(context, { gain: 0 })
  output.connect(context.destination)
  build(context, kind, output)
  schedule(1.5)
  useSoundscape.setState({ playing: true })
}

export function setSoundVolume(level: number) {
  volume = level
  schedule(0.1)
}

/** Fades to silence so that it finishes `seconds` from now. */
export function fadeSoundscapeIn(seconds: number) {
  if (!context) return
  endsAt = context.currentTime + Math.max(1, seconds)
  schedule(0.1)
}

export function cancelSoundscapeFade() {
  if (!endsAt) return
  endsAt = 0
  schedule(0.5)
}
