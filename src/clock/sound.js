// Each tone is one loop: its length in seconds, then notes as [start, frequency, fade].
const tones = {
  Chime: [2.4, [[0, 659, 0.9], [0.25, 784, 0.9], [0.5, 1047, 1.4]]],
  Bell: [2, [[0, 880, 1.6], [0, 1760, 0.7]]],
  Pulse: [1.2, [[0, 988, 0.12], [0.18, 988, 0.12], [0.36, 988, 0.12]]],
  Marimba: [1.6, [[0, 523, 0.3], [0.2, 659, 0.3], [0.4, 784, 0.3], [0.6, 659, 0.3], [0.8, 523, 0.4]]],
}
export const toneNames = Object.keys(tones)

let context = null
let source = null
let ringing = ''

function play(name, loop) {
  source?.stop()
  source = null
  if (!context) return
  const [length, notes] = tones[name] ?? tones.Chime
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, Math.round(length * rate), rate)
  const samples = buffer.getChannelData(0)
  for (const [start, frequency, fade] of notes) {
    for (let index = Math.round(start * rate); index < samples.length; index += 1) {
      const time = index / rate - start
      // A short fade in, and silence by the end of the loop, so nothing clicks.
      const volume = Math.min(1, time / 0.005) * Math.exp(-4 * time / fade) * Math.min(1, (samples.length - index) / (0.02 * rate))
      samples[index] += 0.22 * volume * Math.sin(2 * Math.PI * frequency * time)
    }
  }
  source = context.createBufferSource()
  source.buffer = buffer
  source.loop = loop
  source.connect(context.destination)
  source.start()
}

// Browsers only allow sound after a click or key press, so this runs on the first one.
export function unlockSound() {
  if (!window.AudioContext) return
  context ??= new AudioContext()
  context.resume()
  if (ringing && !source) play(ringing, true)
}

export function ring(name) {
  ringing = name
  context?.resume()
  play(name, true)
}

export function stopRing() {
  ringing = ''
  source?.stop()
  source = null
}

export function previewTone(name) {
  unlockSound()
  if (!ringing) play(name, false)
}
