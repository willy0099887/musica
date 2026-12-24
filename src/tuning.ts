// Normalized difference, then interpolate the first clear local minimum.
export function detectHz(samples: Float32Array, rate: number) {
  const n = Math.min(Math.floor(rate / 32), samples.length >> 1),
    d = new Float32Array(n + 1)
  let sum = 0,
    energy = 0
  for (let i = 0; i < n; i++) energy += samples[i] * samples[i]
  if (energy / n < 0.00002) return 0
  d[0] = 1
  for (let lag = 1; lag <= n; lag++) {
    let diff = 0
    for (let i = 0; i < n; i++) {
      const x = samples[i] - samples[i + lag]
      diff += x * x
    }
    sum += diff
    d[lag] = sum ? (diff * lag) / sum : 1
    const t = lag - 1
    if (t >= rate / 1250 && d[t] < 0.14 && d[t] < d[lag] && d[t] <= d[t - 1]) {
      const width = d[t - 1] + d[t + 1] - 2 * d[t]
      return rate / (t + (d[t - 1] - d[t + 1]) / (2 * width))
    }
  }
  return 0
}
