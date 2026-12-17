export const stops = [
  { id: 0, title: 'تحليق فوق الوحدتين', pos: [32, 30, 40], yaw: 0.013, pitch: 0.61, flight: true },
  { id: 6, title: 'بوابة التجميع', pos: [12, 1.68, 6], yaw: -Math.PI / 2, pitch: -0.103 },
  { id: 7, title: 'ساحة المصنع', pos: [33, 1.68, 19], yaw: 0, pitch: -0.164 },
  { id: 8, title: 'التعبئة والتخزين', pos: [56.5, 1.68, 8.38], yaw: -0.779, pitch: -0.163 },
  { id: 9, title: 'بوابة العودة', pos: [55, 1.68, 6], yaw: Math.PI / 2, pitch: -0.103 },
]
export function area(x, z) {
  if (x < 18 && x >= -18 && Math.abs(z) < 12) return 'assembly'
  if (x > 50 && x <= 80 && z > -10 && z < 16) return 'packing'
  return 'yard'
}
export function onFoot(x, z, solids = []) {
  const gate = z > 4.33 && z < 7.67
  const inside =
    (x >= -16.7 && x <= 17.18 && Math.abs(z) <= 10.65) ||
    (x >= 50.7 && x <= 79.15 && z >= -9.1 && z <= 15.15) ||
    (x >= 18.65 && x <= 49.35 && z >= -22 && z <= 24) ||
    (gate && x >= 16.7 && x <= 51.1)
  return (
    inside && !solids.some(([a, b, w, d]) => Math.abs(a - x) < w + 0.32 && Math.abs(b - z) < d + 0.32)
  )
}
// Each fourth accepted module releases one carton. The arm's 3.6 s cycle
// limits releases to at most one carton per 14.4 running seconds.
export function packing(line) {
  const count = Math.floor(line.good / 4),
    loose = line.good % 4
  let n = loose,
    age = Infinity
  if (count)
    for (const job of line.archive)
      if (job.pass && n-- === 0) {
        age = line.running - job.arrival
        break
      }
  const moving = age < 12
  return { loose, count, moving, age: Number.isFinite(age) ? age : null, stored: count - Number(moving) }
}
