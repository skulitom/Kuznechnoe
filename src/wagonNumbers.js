// The same running number goes on both sides, both ends and every
// impression of the wagon. Keep the third bay of the first wagon unique.
export function wagonNumber(index) {
  const body = String(6154396 + index * 9719)
  let sum = 0
  for (let i = 0; i < body.length; i++) {
    const product = Number(body[i]) * (i % 2 ? 1 : 2)
    sum += product > 9 ? product - 9 : product
  }
  return body + ((10 - sum % 10) % 10)
}

export const sampleWagon = wagonNumber(0)
