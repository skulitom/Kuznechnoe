// This is the loose top layer. The older packed snow on winter roads,
// trees and fields stays put when the weather changes.
export function settleSnow(s, dt) {
  const before = s.freshSnow || 0
  if (!before && s.weather !== 'snow') return false
  const wet = s.weather === 'rain' || s.weather === 'thunderstorm'
  const melt = wet ? 55 : s.season === 3 ? 300 : s.season === 1 ? 95 : 165
  s.freshSnow = Math.max(0, Math.min(1, before + dt * (s.weather === 'snow' ? 1 / 48 : -1 / melt)))
  // A still scene need only repaint when the cover visibly changes.
  return Math.round(before * 255) !== Math.round(s.freshSnow * 255)
}

// A dusting collects in the hollows first. It clings less to steep
// ground, and thinner patches show through first during the thaw.
export const snowCoverGLSL = `
  if (freshSnow > 0.) {
    vec2 atSnow = (cameraPosition - vViewPosition * mat3(viewMatrix)).xz;
    float exposedSnow = smoothstep(.48, .95, dot(normal, viewMatrix[1].xyz));
    float driftSnow = .5 + .21*sin(atSnow.x*.87 + 1.33*sin(atSnow.y*.68))
      + .18*sin(atSnow.y*2.6 - atSnow.x*1.71) + .09*sin(atSnow.x*8.1 + atSnow.y*14.2);
    float capSnow = smoothstep(.08, .81, freshSnow + .68*(driftSnow - .5)) * smoothstep(0., .28, freshSnow);
    vec3 cleanSnow = vec3(.79,.86,.94)*(.87 + .19*driftSnow);
    diffuseColor.rgb = mix(diffuseColor.rgb, cleanSnow, .86*capSnow*exposedSnow);
  }`
