/**
 * Web Audio API iOS Taptic Engine Detent Tick & Focus Ambience Engine
 * Replicates the crisp ~7ms mechanical click of iPhone UIPickerView wheel scrolling
 * plus optional gentle chime & Lo-Fi brown/rain ambient focus noise.
 */

let ctx: AudioContext | null = null
let lastTickMs = 0
let soundEnabled = true

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    ctx = new AudioCtx()
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {})
  }
  return ctx
}

export function setTapticSoundEnabled(enabled: boolean) {
  soundEnabled = enabled
}

/**
 * Plays a crisp iOS UIPickerView-like mechanical click detent.
 * Throttled gently so rapid wheel spinning sounds silky rather than harsh.
 */
export function playTapticTick(intensity = 1) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    const activation = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }).userActivation
    if (!activation || activation.hasBeenActive) {
      try {
        navigator.vibrate(4)
      } catch {
        // ignore unsupported vibration
      }
    }
  }
  if (!soundEnabled) return

  const nowMs = performance.now()
  if (nowMs - lastTickMs < 24) return
  lastTickMs = nowMs

  const audio = ensureContext()
  if (!audio) return

  const now = audio.currentTime
  const gain = audio.createGain()
  const filter = audio.createBiquadFilter()
  const osc = audio.createOscillator()

  // Short crisp mechanical impulse resembling iPhone picker click
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(1420 + Math.random() * 110, now)
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.0085)

  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(1750, now)
  filter.Q.setValueAtTime(1.6, now)

  const peak = Math.min(0.11, 0.068 * intensity)
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(peak, now + 0.0012)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.011)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(audio.destination)

  osc.start(now)
  osc.stop(now + 0.014)
}

/**
 * Gentle two-note Apple-like chime when Pomodoro finishes or major action succeeds.
 */
export function playFocusChime() {
  if (!soundEnabled) return
  const audio = ensureContext()
  if (!audio) return
  const now = audio.currentTime
  const notes = [587.33, 880] // D5 -> A5 warm fifth

  notes.forEach((freq, i) => {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + i * 0.14)
    gain.gain.setValueAtTime(0.0001, now + i * 0.14)
    gain.gain.linearRampToValueAtTime(0.08, now + i * 0.14 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.55)
    osc.connect(gain)
    gain.connect(audio.destination)
    osc.start(now + i * 0.14)
    osc.stop(now + i * 0.14 + 0.6)
  })
}

// ── Ambient Focus Noise (Brown / Soft Rain) ──
export type AmbienceMode = 'off' | 'brown' | 'rain'

let ambienceSource: AudioBufferSourceNode | null = null
let ambienceGain: GainNode | null = null

export function setFocusAmbience(mode: AmbienceMode) {
  if (ambienceSource) {
    try {
      ambienceSource.stop()
      ambienceSource.disconnect()
    } catch {
      // ignore
    }
    ambienceSource = null
  }
  if (ambienceGain) {
    try {
      ambienceGain.disconnect()
    } catch {
      // ignore
    }
    ambienceGain = null
  }
  if (mode === 'off') return

  const audio = ensureContext()
  if (!audio) return

  const sampleRate = audio.sampleRate
  const length = sampleRate * 4
  const buffer = audio.createBuffer(1, length, sampleRate)
  const data = buffer.getChannelData(0)

  if (mode === 'brown') {
    let lastOut = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      data[i] = (lastOut + 0.02 * white) / 1.02
      lastOut = data[i]
      data[i] *= 2.4
    }
  } else {
    // Soft pink-ish rain texture
    let b0 = 0, b1 = 0, b2 = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.997 * b0 + white * 0.029
      b1 = 0.985 * b1 + white * 0.032
      b2 = 0.950 * b2 + white * 0.048
      data[i] = (b0 + b1 + b2 + white * 0.05) * 0.45
    }
  }

  const src = audio.createBufferSource()
  src.buffer = buffer
  src.loop = true

  const filter = audio.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = mode === 'brown' ? 420 : 1450

  const gain = audio.createGain()
  gain.gain.value = mode === 'brown' ? 0.09 : 0.05

  src.connect(filter)
  filter.connect(gain)
  gain.connect(audio.destination)
  src.start()

  ambienceSource = src
  ambienceGain = gain
}
