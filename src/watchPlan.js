export const watchParts = ['rezistory', 'tranzistor']

// The dial gets one lamp for each ordinary beat of a town minute.
// A more advanced watch in the group can lend the middle beat.
export function watchLights(watch, grade, worn) {
  if (!grade || !watch?.day) return
  const beats = 1 + (worn ? Math.max(grade, watch.tier ?? 0) : grade)
  if (!worn || !Number.isFinite(watch.minutes)) return { beats }
  // A third of a minute is inexact. Round at each inner division but
  // never light the first bar until the printed minute rolls over.
  const end = Math.floor(watch.minutes) * beats + beats - 1
  return { beats, tick: Math.min(end, Math.floor(watch.minutes * beats + 1e-9)) }
}
