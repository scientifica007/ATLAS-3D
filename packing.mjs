import * as T from './vendor/three.module.min.js'
import { packing } from './site.mjs'
export function warehouse({
  scene,
  group,
  box,
  beam,
  cyl,
  sign,
  texture,
  mesh,
  ao,
  batch,
  solids,
  light,
  ink,
  dark,
  steel,
  blue,
  white,
  aqua,
  orange,
  yellow,
}) {
  const hall = group(),
    roof = group(),
    equipment = group(),
    shelves = group(),
    PI = Math.PI
  const carton = 0xc1925c,
    seal = 0xe2bb80
  const paving = texture(256, 256, (c, w, h) => {
    c.fillStyle = '#71848d'
    c.fillRect(0, 0, w, h)
    c.lineWidth = 2
    c.strokeStyle = '#374557'
    c.strokeRect(0, 0, w, h)
    for (let i = 0; i < 18000; i++) {
      c.fillStyle = i % 2 ? '#ffffff0c' : '#09081411'
      c.fillRect((i * 101.31) % 256, (i * i * 33.7157) % 256, 1, 1)
    }
  })
  paving.wrapS = paving.wrapT = T.RepeatWrapping
  paving.repeat.set(12, 10)
  box(
    hall,
    new T.MeshStandardMaterial({ map: paving, roughness: 0.42, metalness: 0.21 }),
    65,
    -0.095,
    3,
    30,
    0.19,
    26,
  )
  box(hall, white, 50.1, 4.65, -3, 0.2, 9.3, 14)
  box(hall, white, 50.1, 4.65, 12, 0.2, 9.3, 8)
  box(hall, white, 50.1, 7.09, 6, 0.2, 4.42, 4)
  box(hall, white, 79.9, 4.65, 3, 0.2, 9.3, 26)
  for (let z of [-10, 16]) {
    box(hall, white, 65, 2.06, z, 30, 4.12, 0.19)
    box(hall, ink, 65, 0.65, z, 30, 1.33, 0.24)
    box(hall, orange, 65, 1.36, z, 30, 0.106, 0.27)
    box(hall, dark, 65, 8.75, z, 30, 1.22, 0.22)
    for (let x = 50; x <= 80; x += 2.5) {
      box(hall, steel, x, 6.17, z, 0.082, 4.19, 0.12)
      if (x % 5 === 0) box(hall, ink, x, 4.61, z, 0.29, 9.2, 0.45)
    }
    for (let y of [4.12, 6.18, 8.12]) box(hall, dark, 65, y, z, 30, 0.094, 0.15)
  }
  box(roof, 0x546875, 65, 9.27, 3, 30.22, 0.2, 26.32).castShadow = false
  for (let x = 50; x <= 80; x += 5) {
    for (let y of [7.68, 8.99]) box(roof, steel, x, y, 3, 0.165, 0.18, 26)
    for (let i = 0; i < 13; i++)
      beam(
        roof,
        steel,
        [x, i % 2 ? 7.68 : 8.99, -10 + 2 * i],
        [x, i % 2 ? 8.99 : 7.68, -8 + i * 2],
        0.112,
      )
    for (let z of [-7, -2, 3, 8, 13]) box(roof, light, x, 7.51, z, 0.35, 0.08, 3.84)
  }
  for (let z of [4.13, 7.84]) {
    box(hall, yellow, 65, 0.009, z, 29.9, 0.015, 0.085)
    box(hall, ink, 65, 0.009, z + (z > 6 ? 0.11 : -0.11), 29.9, 0.015, 0.113)
  }
  for (let x = 50; x < 80; x += 2.5) box(hall, white, x, 0.01, 6, 1.24, 0.016, 0.09)
  for (let x of [52, 54, 76, 78])
    for (let s of [-1, 1])
      box(hall, white, x, 0.019, 5 + s * 0.27, 0.14, 0.011, 0.84).rotation.y = s * 0.83
  // End bay with service room, glazing and a recessed dock.
  for (let k of [-1, 0, 1]) {
    const z = 6 + k * 5.82
    box(hall, ink, 79.65, 2.48, z, 0.25, 4.95, 5.33)
    for (let j = 0; j < 22; j++) box(hall, steel, 79.46, 0.115 + j * 0.205, z, 0.12, 0.192, 4.92)
    for (let d of [-1, 0, 1]) box(hall, dark, 79.365, 2.27, z + d * 1.38, 0.125, 0.48, 1.11)
    box(hall, orange, 79.32, 4.72, z, 0.133, 0.16, 5.01)
  }
  sign(hall, '02    /    DISPATCH', 79.64, 5.8, 6, 7.33, 1.05, '#102437', '#ffffff', -PI / 2)
  for (let z of [3.1, 8.87])
    for (let x of [54, 60, 66, 72, 78]) {
      cyl(hall, ink, x, 0.063, z, 0.19, 0.125)
      cyl(hall, yellow, x, 0.54, z, 0.086, 0.97)
      for (let y of [0.51, 0.82]) cyl(hall, ink, x, y, z, 0.089, 0.095)
      solids.push([x, z, 0.118, 0.118])
    }
  for (let x of [56, 60, 64, 68, 72]) {
    ao(hall, x, 0, 6.21, 5.32)
  }
  for (let z of [3.52, 8.47]) {
    box(hall, ink, 65, 0.016, z, 19.1, 0.015, 0.32)
    for (let j = 0; j < 55; j++)
      box(hall, yellow, 55.77 + j * 0.34, 0.03, z, 0.15, 0.012, 0.31).rotation.y = 0.443
  }
  // Empty bins at startup. A finite bank of 32 positions visualizes stored cartons.
  const slots = []
  for (let z of [-5, 12]) {
    for (let i = 0; i <= 8; i++) {
      let x = 54.6 + i * 2.6
      for (let s of [-1, 1]) {
        box(shelves, blue, x, 3.23, z + s * 0.85, 0.12, 6.43, 0.12)
        box(shelves, yellow, x, 0.49, z + s * 0.85, 0.19, 0.95, 0.2)
      }
      for (let j = 0; j < 4; j++)
        beam(shelves, steel, [x, 0.25 + j * 1.54, z - 0.83], [x, 1.78 + j * 1.54, z + 0.83], 0.074)
    }
    for (let k = 0; k < 4; k++) {
      let y = 0.31 + k * 1.54
      box(shelves, dark, 65, y, z, 20.94, 0.105, 1.78)
      for (let s of [-1, 1]) box(shelves, orange, 65, y, z + s * 0.913, 21, 0.135, 0.102)
      for (let i = 0; i < 8; i++) {
        let x = 55.9 + i * 2.6
        if (z < 0) slots.push([x, y + 0.071, z])
        else {
          box(shelves, 0x507994, x, y + 0.63, z, 2.25, 1.14, 1.46, 0.048)
          for (let u = -3; u <= 3; u++)
            box(shelves, steel, x + u * 0.29, y + 0.66, z - 0.75, 0.063, 0.95, 0.041)
          box(shelves, white, x + 0.68, y + 0.79, z - 0.784, 0.44, 0.28, 0.034)
        }
      }
    }
    solids.push([65, z, 10.6, 1.09])
  }
  // Infeed, rollers, sealing arch and vertical transfer carriage.
  solids.push([65, 0, 9.47, 1.53], [65, -2.86, 10.72, 0.87])
  for (let s of [-1, 1]) {
    box(equipment, dark, 65, 0.92, s * 0.887, 18.57, 0.33, 0.17)
    box(equipment, orange, 65, 1.05, s * 0.984, 18.55, 0.081, 0.045)
    for (let x = 56; x < 75; x += 2) {
      box(equipment, steel, x, 0.45, s * 0.88, 0.14, 0.9, 0.14)
      cyl(equipment, ink, x, 0.061, s * 0.88, 0.21, 0.115)
    }
  }
  for (let i = 0; i < 80; i++) cyl(equipment, steel, 55.93 + 0.23 * i, 1.016, 0, 0.108, 1.65, 'z', 10)
  for (let x of [56.72, 63.43]) {
    for (let s of [-1, 1]) {
      box(equipment, white, x, 1.57, 1.133 * s, 1.67, 3.05, 0.357, 0.061)
      box(equipment, ink, x, 1.72, s * 1.319, 1.36, 2.58, 0.055)
      for (let i = 0; i < 7; i++)
        box(equipment, steel, x, 0.35 + i * 0.128, s * 1.365, 0.95, 0.044, 0.036)
      box(equipment, blue, x, 1.99, s * 1.38, 0.93, 0.61, 0.066)
      box(equipment, aqua, x, 2.06, s * 1.425, 0.65, 0.12, 0.03)
    }
    box(equipment, white, x, 3.26, 0, 1.87, 0.65, 2.75, 0.096)
    box(equipment, orange, x, 2.956, 0, 1.91, 0.151, 2.78)
    box(equipment, light, x, 2.845, 0, 1.39, 0.105, 1.74)
    sign(equipment, x < 60 ? 'P01   /   INFEED' : 'P02   /   SEAL', x, 3.29, 1.393, 1.66, 0.362)
    ao(equipment, x, 0, 4.7, 5.4)
  }
  box(equipment, ink, 65, 0.162, -2.34, 21.29, 0.24, 1.39)
  box(equipment, orange, 65, 6.97, -2.34, 21.27, 0.32, 0.53)
  for (let x of [54.48, 75.52]) box(equipment, ink, x, 3.49, -2.34, 0.38, 6.89, 0.42)
  const crane = group(),
    lift = group(crane),
    fork = group(lift)
  for (const s of [-1, 1]) {
    box(crane, yellow, s * 0.949, 3.53, -2.34, 0.195, 6.55, 0.31)
    box(crane, ink, s * 1.054, 3.53, -2.34, 0.071, 6.46, 0.24)
    box(fork, steel, s * 0.46, -0.065, 0, 0.19, 0.104, 1.42)
  }
  box(crane, ink, 0, 0.43, -2.34, 2.31, 0.345, 1.17)
  box(lift, orange, 0, -0.206, -2.34, 2.17, 0.279, 1.38)
  box(lift, aqua, 0, -0.159, -1.637, 1.39, 0.071, 0.032)
  function parcel(p) {
    box(p, carton, 0, 0.515, 0, 1.54, 1.025, 1.23, 0.035)
    box(p, seal, 0, 1.033, 0, 0.21, 0.012, 1.213)
    box(p, seal, 0, 0.945, 0.618, 0.21, 0.165, 0.013)
    box(p, white, 0.342, 0.58, 0.623, 0.53, 0.314, 0.011)
    for (let j = 0; j < 11; j++)
      box(p, ink, 0.143 + j * 0.039, 0.59, 0.631, 0.009 + (j % 3) * 0.006, 0.17, 0.009)
    for (let s of [-1, 1]) box(p, dark, s * 0.65, 0.51, 0, 0.056, 1.041, 1.245)
  }
  const load = group(),
    stored = group()
  parcel(load)
  batch(load)
  const meshes = []
  for (const part of load.children) {
    const inst = new T.InstancedMesh(part.geometry, part.material, slots.length)
    part.updateMatrix()
    slots.forEach(([x, y, z], i) =>
      inst.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y, z).multiply(part.matrix)),
    )
    inst.castShadow = inst.receiveShadow = true
    stored.add(inst)
    meshes.push(inst)
  }
  const board = texture(1024, 192, () => {}),
    ctx = board.image.getContext('2d')
  box(equipment, ink, 65, 6.47, -2.05, 11.09, 2.09, 0.27, 0.054)
  mesh(
    equipment,
    new T.PlaneGeometry(10.91, 1.928),
    new T.MeshBasicMaterial({ map: board }),
    65,
    6.47,
    -1.906,
  )
  for (let x of [60.13, 69.88]) box(equipment, steel, x, 6.53, -2.02, 0.082, 1.86, 0.095)
  for (let g of [equipment, shelves, roof, hall]) batch(g)
  let last = ''
  function update(l, section) {
    roof.visible = !section
    const b = packing(l),
      key = [b.stored, b.moving, b.loose, l.stopped].join('/')
    if (key !== last) {
      last = key
      for (let m of meshes) m.count = Math.min(32, b.stored)
      ctx.fillStyle = '#081d2d'
      ctx.fillRect(0, 0, 1024, 192)
      ctx.fillStyle = '#ffa944'
      ctx.fillRect(0, 0, 14, 192)
      ctx.font = 'bold 35px monospace'
      ctx.fillText('02   /   PACKING', 46, 62)
      ctx.fillStyle = '#69f7df'
      ctx.fillText(l.stopped ? 'PAUSED' : b.moving ? 'TRANSFER' : 'READY', 736, 62)
      ctx.fillStyle = 'white'
      ctx.font = 'bold 40px monospace'
      ctx.fillText(
        'STORED  ' + b.stored + '    IN LINE  ' + Number(b.moving) + '    LOOSE  ' + b.loose + '/4',
        46,
        147,
        935,
      )
      board.needsUpdate = true
    }
    load.visible = b.moving
    const t = b.age ?? 17,
      slot = slots[(b.count + 31) % 32]
    const smooth = (a, b) => {
      const q = Math.min(1, Math.max(0, (t - a) / (b - a)))
      return q * q * (3 - 2 * q)
    }
    const progress = smooth(7, 10) - smooth(13, 17)
    const x = 72 + (slot[0] - 72) * progress
    const y = 1.134 + (slot[1] - 1.134) * progress
    const z = -2.34 * smooth(5.5, 7) - 2.66 * smooth(10, 12)
    crane.position.x = t < 5.5 ? 72 : x
    lift.position.y = t < 5.5 ? 1.134 : y
    fork.position.z = t >= 12 ? -5 + 2.66 * smooth(12, 13) : -2.34 + 2.34 * smooth(4.5, 5.5) + z
    load.position.set(t < 5.5 ? 56 + 16 * smooth(0, 5.5) : x, y, z)
  }
  return { update }
}
