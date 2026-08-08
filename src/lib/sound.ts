let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioContext) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    audioContext = new Ctor()
  }
  return audioContext
}

/**
 * "Desbloquea" el audio dentro de un gesto de usuario real (p. ej. el tap en "Completar
 * serie"), para que el aviso pueda sonar más tarde sin gesto cuando termine el descanso.
 */
export function primeAudio() {
  const ctx = getAudioContext()
  if (ctx?.state === 'suspended') ctx.resume()
}

/** Doble aviso corto (dos tonos ascendentes) al terminar el descanso. */
export function playRestEndSound() {
  const ctx = getAudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') ctx.resume()

  const now = ctx.currentTime
  for (const [i, offset] of [0, 0.16].entries()) {
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = i === 0 ? 880 : 1108
    gain.gain.setValueAtTime(0, now + offset)
    gain.gain.linearRampToValueAtTime(0.25, now + offset + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14)
    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.start(now + offset)
    oscillator.stop(now + offset + 0.15)
  }
}
