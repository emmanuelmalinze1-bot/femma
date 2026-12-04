const SILENT_SRC =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='

const BOOST_GAIN = 2

let sharedAudio: HTMLAudioElement | null = null
let unlocked = false
let inUse = false
let audioContext: AudioContext | null = null
let amplifierReady = false
let amplifierFailed = false

const getAudioContextCtor = () => {
  if (typeof window === 'undefined') return null
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext ||
    null
  )
}

export const resumeAudioContext = () => {
  if (audioContext && audioContext.state === 'suspended') {
    void audioContext.resume().catch(() => undefined)
  }
}

const setupAmplifier = (audio: HTMLAudioElement) => {
  if (amplifierReady) {
    resumeAudioContext()
    return
  }
  if (amplifierFailed) return

  const Ctor = getAudioContextCtor()
  if (!Ctor) return

  try {
    audioContext = new Ctor()
    const source = audioContext.createMediaElementSource(audio)
    const gain = audioContext.createGain()
    gain.gain.value = BOOST_GAIN
    const limiter = audioContext.createDynamicsCompressor()
    limiter.threshold.value = -1
    limiter.knee.value = 0
    limiter.ratio.value = 20
    limiter.attack.value = 0.001
    limiter.release.value = 0.2
    source.connect(gain)
    gain.connect(limiter)
    limiter.connect(audioContext.destination)
    amplifierReady = true
  } catch {
    amplifierReady = false
    amplifierFailed = true
  }

  resumeAudioContext()
}

export const getSharedAudio = (): HTMLAudioElement | null => {
  if (typeof window === 'undefined') return null
  if (!sharedAudio) {
    sharedAudio = new Audio()
    sharedAudio.preload = 'auto'
  }
  return sharedAudio
}

export const unlockAudio = () => {
  if (typeof window === 'undefined') return
  const audio = getSharedAudio()
  if (!audio) return
  setupAmplifier(audio)
  resumeAudioContext()
}

export const setAudioInUse = (value: boolean) => {
  inUse = value
}

export const primeAudio = () => {
  if (typeof window === 'undefined' || unlocked || inUse) return
  const audio = getSharedAudio()
  if (!audio) return
  setupAmplifier(audio)
  try {
    audio.src = SILENT_SRC
    void audio.play().catch(() => undefined)
    unlocked = true
  } catch {
    // Ignore; playback will be retried on the next user gesture.
  }
}
