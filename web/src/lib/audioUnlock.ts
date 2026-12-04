const SILENT_SRC =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='

let sharedAudio: HTMLAudioElement | null = null
let unlocked = false

export const getSharedAudio = (): HTMLAudioElement | null => {
  if (typeof window === 'undefined') return null
  if (!sharedAudio) {
    sharedAudio = new Audio()
    sharedAudio.preload = 'auto'
  }
  return sharedAudio
}

export const primeAudio = () => {
  if (typeof window === 'undefined' || unlocked) return
  const audio = getSharedAudio()
  if (!audio) return
  try {
    audio.src = SILENT_SRC
    void audio.play().catch(() => undefined)
    unlocked = true
  } catch {
    // Ignore; playback will be retried on the next user gesture.
  }
}
