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

/** Un tono corto (envolvente rápida, sin clics) en `offset` segundos a partir de ahora. */
function playTone(frequency: number, offset: number, duration: number, peakGain: number) {
  const ctx = getAudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') ctx.resume()

  const now = ctx.currentTime
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0, now + offset)
  gain.gain.linearRampToValueAtTime(peakGain, now + offset + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.001, now + offset + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(now + offset)
  oscillator.stop(now + offset + duration + 0.01)
}

/** Doble aviso corto (dos tonos ascendentes) al terminar el descanso o al llegar al objetivo
 * de un ejercicio por tiempo (Fase 19). */
export function playRestEndSound() {
  playTone(880, 0, 0.14, 0.25)
  playTone(1108, 0.16, 0.14, 0.25)
}

/** Tic sutil, uno por segundo, durante la cuenta atrás de preparación (Fase 22). */
export function playPrepTickSound() {
  playTone(660, 0, 0.08, 0.15)
}

/** Señal distinta (más brillante) al terminar la preparación y arrancar el cronómetro (Fase 22). */
export function playPrepGoSound() {
  playTone(1320, 0, 0.16, 0.28)
}
