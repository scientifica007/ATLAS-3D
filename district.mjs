import * as T from './vendor/three.module.min.js'
import { randomSource } from './atmosphere.mjs'
export function district({
  scene,
  box,
  group,
  mesh,
  texture,
  cyl,
  beam,
  sign,
  ao,
  batch,
  solids,
  light,
  ink,
  white,
  dark,
  steel,
  yellow,
  orange,
  blue,
  aqua,
  spot,
  ends,
}) {
  const random = randomSource(877),
    PI = Math.PI
  const estate = group(),
    town = group(),
    street = group(),
    trees = group(),
    lights = group()
  const cement = 0xb4afa0,
    basalt = 0x51585b,
    teal = 0x116775
  const material = (map, roughness = 0.87) =>
    new T.MeshStandardMaterial({ map, roughness, metalness: 0.07 })
  function surface(bg, strength, lines, scale) {
    const map = texture(512, 512, (c, w, h) => {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      const img = c.getImageData(0, 0, w, h)
      for (let j = 0; j < w * h; j++) {
        const g = random() - 0.5
        for (let k = 0; k < 3; k++) img.data[j * 4 + k] += g * strength
      }
      c.putImageData(img, 0, 0)
      for (let j = 0; j < 450; j++) {
        const a = random() * w,
          b = random() * h
        const shade = c.createRadialGradient(a, b, 0, a, b, random() * 65 + 8)
        shade.addColorStop(0, j % 2 ? '#120d090c' : '#fffffb0d')
        shade.addColorStop(1, '#66666600')
        c.fillStyle = shade
        c.fillRect(a - 74, b - 74, 148, 148)
      }
      if (lines) {
        c.strokeStyle = '#20201b68'
        c.lineWidth = 3
        c.strokeRect(0, 0, w, h)
        c.strokeStyle = '#ffffff56'
        c.lineWidth = 1
        c.strokeRect(2, 2, w - 4, h - 4)
      }
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(...scale)
    return material(map)
  }
  const asphalt = surface('#55585d', 42, false, [44, 44])
  const path = surface('#beb8a9', 24, true, [21, 3])
  box(street, asphalt, 29, -0.12, 0, 790, 0.18, 790).castShadow = false
  box(street, path, 34, -0.049, 6, 32, 0.1, 3.64).castShadow = false
  for (const z of [4.26, 7.74]) {
    box(street, yellow, 34, 0.009, z, 32, 0.012, 0.08)
    for (let x = 18.4; x < 50; x += 0.68)
      box(street, white, x, 0.01, z + (z > 6 ? 0.11 : -0.11), 0.45, 0.012, 0.087)
  }
  // Paint the crosswalk, road edges, expansion joints and drainage channels.
  for (let s of [-1, 1]) {
    for (let z of [-24, 32]) {
      box(street, white, 34 + s * 5.32, -0.021, z, 0.103, 0.012, 45)
      box(street, basalt, 34 + s * 6.16, 0.047, z, 0.32, 0.145, 45)
      for (let j = -22; j <= 22; j += 2)
        box(street, cement, 34 + s * 6.16, 0.049, z + j, 0.337, 0.157, 1.95)
    }
    for (let z of [-6, 16]) {
      for (let j = 0; j < 5; j++)
        box(street, ink, 34 + s * (5.68 + j * 0.042), -0.016, z, 0.023, 0.015, 1)
    }
  }
  for (let i = -9; i <= 9; i++)
    if (Math.abs(i * 5 - 6) > 4) box(street, white, 34, -0.017, i * 5, 0.135, 0.012, 2.54)
  for (let x = 29.27; x < 39.5; x += 0.91) box(street, white, x, 0.013, 6, 0.42, 0.016, 3.28)
  for (let z of [2.68, 9.32]) box(street, white, 34, -0.015, z, 10.72, 0.018, 0.27)
  for (let x of [20, 26.4, 41.6, 48])
    for (let z of [3.75, 8.25]) {
      cyl(street, ink, x, 0.06, z, 0.23, 0.13)
      cyl(street, yellow, x, 0.55, z, 0.106, 1)
      for (let y of [0.38, 0.7, 0.98]) cyl(street, ink, x, y, z, 0.109, 0.146)
      ao(street, x, z, 1.5, 1.5)
      solids.push([x, z, 0.14, 0.14])
    }
  for (const x of [18, 50]) {
    const s = x === 18 ? 1 : -1,
      p = x === 18 ? ends[1] : estate,
      theme = x === 18 ? teal : orange
    const z0 = x === 18 ? 0 : 3,
      w = x === 18 ? 24 : 26,
      h = x === 18 ? 8.68 : 9.36
    // Portal frame, deep canopy and ribbed facade
    for (let side of [-1, 1]) {
      const z = 6 + side * 2.25
      box(p, ink, x + s * 0.17, 2.44, z, 0.58, 4.88, 0.42)
      box(p, theme, x + s * 0.49, 2.47, z, 0.09, 4.94, 0.28)
      box(p, light, x + s * 0.551, 2.4, z, 0.035, 4.16, 0.056)
      box(p, dark, x - s * 0.21, 2.45, z, 0.18, 4.9, 0.23)
      for (let j = 0; j < 6; j++) box(p, yellow, x - s * 0.315, 0.29 + j * 0.24, z, 0.031, 0.098, 0.22)
    }
    box(p, ink, x + s * 0.22, 5.02, 6, 0.63, 0.35, 5.1)
    box(p, dark, x + s * 1.37, 4.82, 6, 3.07, 0.16, 6.1)
    box(p, theme, x + s * 2.9, 4.82, 6, 0.102, 0.22, 6.1)
    box(p, light, x + s * 2.45, 4.725, 6, 0.08, 0.035, 5.45)
    for (let d of [-2.76, 2.76])
      beam(p, steel, [x + s * 0.27, 5.9, 6 + d], [x + s * 2.7, 4.9, 6 + d], 0.041)
    box(p, ink, x + s * 0.1, 7.31, z0, 0.21, 1.95, w)
    for (let j = 0; j < w * 3; j++) {
      const z = z0 - w / 2 + j / 3
      if (z < 3.49 || z > 8.51) box(p, 0xb0b8ba, x + s * 0.064, 3.55, z, 0.099, 5.45, 0.042)
    }
    box(p, theme, x + s * 0.16, 6.39, z0, 0.24, 0.19, w)
    box(p, steel, x + s * 0.11, h - 0.08, z0, 0.37, 0.23, w + 0.21)
    sign(
      p,
      x === 18 ? '01    /    ASSEMBLY' : '02    /    PACKING',
      x + s * 0.225,
      7.39,
      5.64,
      10.6,
      1.18,
      '#152633',
      '#f2fbff',
      (s * PI) / 2,
    )
    sign(
      p,
      x === 18 ? 'UNIT 02   ↑' : 'UNIT 01   ↑',
      x - s * 0.39,
      5.56,
      6,
      4.4,
      0.83,
      '#0a695d',
      '#ffffff',
      (-s * PI) / 2,
    )
    // Bumper rails and the overhead wayfinding strip on the interior face.
    for (let j = 0; j < 4; j++) box(p, dark, x - s * 0.21, 3.42 + j * 0.23, 10.14, 0.13, 0.12, 2.19)
    const badge = x === 18 ? '01' : '02'
    sign(
      p,
      badge,
      x + s * 0.19,
      3.79,
      10.27,
      2.43,
      2.42,
      x === 18 ? '#166572' : '#d46414',
      '#fffbec',
      (s * PI) / 2,
    )
    for (let j = 0; j < 3; j++) box(p, theme, x + s * 0.162, 1.24 + 0.27 * j, 10.28, 0.12, 0.128, 2.42)
    for (let z of [-7.25, -2.19]) {
      box(p, ink, x + s * 0.284, 5.43, z, 0.58, 0.159, 1.53)
      box(p, light, x + s * 0.47, 5.329, z, 0.32, 0.06, 1.411)
      const beamLight = new T.MeshBasicMaterial({
        color: 0xffedbd,
        map: spot,
        blending: T.AdditiveBlending,
        transparent: true,
        opacity: 0.305,
        depthWrite: false,
      })
      ao(lights, x + s * 1.55, z, 7.1, 5.4, 0.02, beamLight)
      const halo = new T.Sprite(
        new T.SpriteMaterial({
          color: 0xffedb8,
          map: spot,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        }),
      )
      halo.position.set(x + s * 0.621, 5.302, z)
      halo.scale.set(2.48, 0.913, 1)
      lights.add(halo)
      box(p, dark, x + s * 0.17, 2.45, z, 0.39, 4.9, 4.43)
      box(p, steel, x + s * 0.386, 2.24, z, 0.085, 4.43, 4.1)
      for (let j = 0; j <= 21; j++)
        box(p, 0x59656a, x + s * 0.438, 0.06 + j * 0.207, z, 0.032, 0.019, 4.1)
      for (let j of [-1, 1]) box(p, ink, x + s * 0.48, 0.37, z + j * 1.87, 0.18, 0.73, 0.24)
      for (let j = -1; j <= 1; j++) box(p, ink, x + s * 0.47, 2.86, z + j * 1.04, 0.09, 0.41, 0.88)
      box(p, theme, x + s * 0.48, 4.62, z, 0.21, 0.19, 4.42)
      ao(p, x + s * 0.062, z, 3.2, 7)
    }
    for (const z of [z0 - w / 2 + 0.12, z0 + w / 2 - 0.12]) {
      box(p, dark, x + s * 0.11, 4, z, 0.39, 8, 0.23)
      for (let q = 0; q < 5; q++) box(p, steel, x + s * 0.18, 0.56 + q * 0.38, z, 0.3, 0.14, 0.25)
    }
  }
  // Roof plant and ventilation. Leave the assembly cutaway clear.
  const roofPlant = group()
  for (let [x0, z0, y] of [
    [0, 0, 8.74],
    [65, 3, 9.39],
  ]) {
    for (let j = -2; j <= 2; j++) {
      const x = x0 + j * 5.14,
        z = z0 - 6.4
      box(roofPlant, steel, x, y + 0.67, z, 3.16, 1.34, 2.43)
      for (let k = -2; k <= 2; k++)
        box(roofPlant, dark, x, y + 0.65 + k * 0.176, z + 1.23, 2.79, 0.087, 0.036)
      for (let k of [-1, 1]) {
        cyl(roofPlant, ink, x + k * 0.72, y + 1.38, z, 0.626, 0.128)
        cyl(roofPlant, steel, x + k * 0.72, y + 1.46, z, 0.146, 0.12)
        for (let a = 0; a < 6; a++)
          box(roofPlant, basalt, x + k * 0.72, y + 1.465, z, 0.064, 0.036, 1.16).rotation.y =
            (a * PI) / 6
      }
    }
    for (let j = -3; j <= 3; j++)
      for (let k = 0; k < 3; k++) {
        const x = x0 + j * 3.86,
          z = z0 + k * 3.11
        box(roofPlant, steel, x, y + 0.45, z, 3.71, 0.107, 2.69).rotation.x = 0.236
        box(roofPlant, 0x19364c, x, y + 0.51, z, 3.58, 0.053, 2.55).rotation.x = 0.236
        for (let i = -2; i <= 2; i++)
          box(roofPlant, 0x577486, x + i * 0.602, y + 0.544, z, 0.017, 0.014, 2.55).rotation.x = 0.236
      }
  }
  batch(roofPlant)
  // Recessed glazing, varied apartment blocks, parapets and rooftop services.
  const windowMats = []
  function windows(tint) {
    const tex = texture(512, 512, (c, w, h) => {
      c.fillStyle = tint
      c.fillRect(0, 0, w, h)
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 9; i++) {
          const x = 57 * i + 6,
            y = j * 64 + 14
          c.fillStyle = '#201f25aa'
          c.fillRect(x - 3, y - 4, 48, 43)
          c.fillStyle = ['#162939', '#456278', '#2f4954', '#597481'][Math.floor(random() * 4)]
          c.fillRect(x, y, 42, 35)
          if (random() > 0.63) {
            c.fillStyle = '#ded6bc'
            c.fillRect(x, y, 42, random() * 31)
          }
          c.fillStyle = '#726c5e'
          c.fillRect(x + 20, y, 2, 35)
          c.fillStyle = '#fff8eaaa'
          c.fillRect(x - 4, y + 36, 49, 3)
        }
    })
    const e = texture(512, 512, (c) => {
      c.fillStyle = 'black'
      c.fillRect(0, 0, 512, 512)
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 9; i++)
          if (random() < 0.32) {
            c.fillStyle = random() > 0.3 ? '#ffd290' : '#b9e6ff'
            c.fillRect(i * 57 + 6, j * 64 + 14, 20, 34)
            c.fillRect(i * 57 + 28, j * 64 + 14, 20, 34)
          }
    })
    const m = new T.MeshLambertMaterial({ map: tex, emissiveMap: e, emissive: 0xffffff })
    windowMats.push(m)
    return m
  }
  const facades = ['#d4c6af', '#b4bab8', '#e0cfb5', '#bda28d'].map(windows)
  for (let i = 0; i < 76; i++) {
    let a = (i * 2 * PI) / 76,
      r = 113 + random() * 45,
      x = 31 + r * Math.cos(a),
      z = r * Math.sin(a)
    const h = (9 + random() * 23) * (z < 0 ? 0.73 : 1),
      w = 11 + random() * 9,
      d = 12 + random() * 7
    box(town, facades[i % 4], x, h / 2 - 0.4, z, w, h, d)
    box(town, cement, x, h - 0.23, z, w + 0.45, 0.52, d + 0.45)
    box(town, 0xb89b78, x + 1, h + 0.53, z - 1, w * 0.47, 1.28, d * 0.48)
    if (i % 3 === 0) cyl(town, steel, x - 3, h + 1, z + 3, 1.54, 2.35, 'y', 10)
  }
  for (let [x, z, w, d, h] of [
    [-15, -46, 45, 27, 11],
    [75, -56, 46, 22, 12],
    [91, 41, 41, 23, 13],
    [28, 66, 63, 31, 9],
    [-38, 45, 36, 20, 13],
    [-62, 0, 31, 25, 12],
    [117, -8, 33, 45, 11],
  ]) {
    box(estate, 0xc0c5bf, x, h / 2, z, w, h, d)
    box(estate, basalt, x, 1, z, w + 0.3, 2.05, d + 0.3)
    for (let y of [h - 0.25, h - 1.7, h - 4.1]) box(estate, teal, x, y, z, w + 0.4, 0.22, d + 0.4)
    box(estate, 0x335160, x, h - 2.93, z, w + 0.13, 2.24, d + 0.13)
    for (let s of [-1, 1])
      for (let j = 1; j < w; j += 2.52)
        box(estate, steel, x - w / 2 + j, h * 0.5, z + (s * d) / 2, 0.11, h, 0.27)
    for (let j = -1; j < 2; j++) box(estate, steel, x + w * 0.28 * j, h + 0.68, z, 5, 1.37, 2)
  }
  // Cylindrical silos and industrial services, separate from the distant city.
  for (let [x, z, r, h] of [
    [14, -30, 3.36, 14],
    [6, -30, 3.36, 14],
    [-2, -30, 3.36, 14],
    [58, -27, 3.24, 11],
    [66, -27, 3.24, 11],
    [8, 35, 4, 13],
    [17, 35, 4, 13],
  ]) {
    cyl(estate, 0xd3d4cb, x, h / 2, z, r, h, 'y', 36)
    cyl(estate, teal, x, h - 1.44, z, r + 0.02, 1.02, 'y', 36)
    cyl(estate, steel, x, h + 0.23, z, r * 0.93, 0.46, 'y', 36)
    cyl(estate, dark, x, h + 0.82, z, 0.61, 0.79)
    for (let y of [0.25, h - 2.4, h - 0.21, h + 0.97])
      cyl(estate, steel, x, y, z, r + 0.057, 0.09, 'y', 36)
    for (let i = 0; i < 14; i++) {
      let a = (PI * i) / 7
      cyl(estate, steel, x + r * Math.sin(a), h + 0.5, z + r * Math.cos(a), 0.034, 1.06, 'y', 6)
    }
    for (let d of [-0.35, 0.35])
      cyl(estate, dark, x + d, h / 2 + 0.48, z + r + 0.19, 0.042, h + 1, 'y', 8)
    for (let i = 0.44; i < h + 1; i += 0.42) box(estate, steel, x, i, z + r + 0.19, 0.77, 0.042, 0.078)
    ao(estate, x, z, r * 3.62, r * 3.62, 0.003)
  }
  for (const x of [-28, 82, 92]) {
    let z = -61
    cyl(estate, cement, x, 13, z, 1.41, 26)
    for (let j = 0; j < 3; j++) cyl(estate, 0xaf4930, x, 24.8 - 4 * j, z, 1.42, 2)
    cyl(estate, ink, x, 26, z, 1.56, 0.39)
  }
  for (let i = 0; i < 3; i++) {
    cyl(estate, [steel, dark, teal][i], 34, 5.96 + i * 0.46, -24, 0.181, 78, 'x')
  }
  for (let i = -3; i <= 3; i++) {
    box(estate, dark, 34 + i * 11, 3.49, -24, 0.31, 7, 0.43)
    box(estate, steel, 34 + i * 11, 5.65, -24, 2.61, 0.18, 0.67)
  }
  for (let s of [-1, 1])
    for (let z of [-19, -7, 15, 27]) {
      let x = 34 + s * 6.59
      cyl(street, ink, x, 3.55, z, 0.079, 7.1, 'y', 10)
      cyl(street, steel, x, 0.46, z, 0.157, 0.95)
      beam(street, ink, [x, 7, z], [x - s * 1.64, 7.37, z], 0.097)
      box(street, ink, x - s * 1.84, 7.38, z, 0.88, 0.126, 0.41)
      box(street, light, x - s * 1.84, 7.306, z, 0.78, 0.058, 0.32)
      ao(street, x, z, 1.82, 1.82)
      solids.push([x, z, 0.21, 0.21])
      const lamp = new T.Sprite(
        new T.SpriteMaterial({
          map: spot,
          color: 0xffd89e,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        }),
      )
      lamp.scale.set(2.02, 1.35, 1)
      lamp.position.set(x - s * 1.84, 7.25, z)
      lights.add(lamp)
      ao(
        lights,
        x - s * 2.6,
        z,
        12,
        15,
        0.028,
        new T.MeshBasicMaterial({
          color: 0xffbb68,
          map: spot,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          opacity: 0.32,
        }),
      )
    }
  // Date palms. Folded leaflets are individually pitched along arched fronds.
  const verts = [],
    colors = []
  for (let [x, z] of [
    [24, -16],
    [24, -6],
    [44, -14],
    [44, -4],
    [24, 16],
    [44, 19],
    [23, 27],
    [46, 28],
    [-11, 24],
    [-3, 24],
    [85, 21],
    [94, 21],
    [-24, -21],
    [10, 17],
    [65, 25],
    [71, 25],
    [2, -20],
    [53, -20],
  ]) {
    const h = 4.4 + random() * 2.1
    cyl(trees, cement, x, 0.21, z, 1.36, 0.45, 'y', 16)
    cyl(trees, 0x5b4932, x, 0.448, z, 1.2, 0.036, 'y', 16)
    cyl(trees, 0x745237, x, h / 2, z, 0.225, h, 'y', 10)
    for (let j = 0.56; j < h; j += 0.19)
      cyl(trees, j % 1 < 0.5 ? 0x936a45 : 0x644530, x, j, z, 0.245, 0.14, 'y', 9)
    ao(trees, x, z, 5, 5)
    solids.push([x, z, 1.31, 1.31])
    for (let f = 0; f < 23; f++) {
      let a = f * 2.399 + random() * 0.2,
        u = Math.cos(a),
        v = Math.sin(a),
        k = f / 22
      let len = 1.35 + 1.55 * Math.sin(Math.PI * k * 0.75) + random() * 0.25
      const pt = (t, w = 0, sag = 0) => [
        x + t * len * u - w * v,
        h + t * (2.86 - 2.61 * k) - t * t * (1.4 + k * 0.46) - sag,
        z + t * len * v + w * u,
      ]
      const color = new T.Color().setHSL(
        0.19 + random() * 0.076,
        0.3 + random() * 0.27,
        0.135 + random() * 0.112,
      )
      for (let j = 0; j < 17; j++) {
        let t = j / 17,
          width = (0.12 + 0.28 * Math.sin(t * PI)) * (0.82 + random() * 0.35)
        for (let side of [-1, 1]) {
          const leaf = color.clone().multiplyScalar(0.6 + random() * 0.8)
          verts.push(...pt(t), ...pt(t + 0.07), ...pt(t + 0.18, width * side, width * 0.58))
          for (let n = 0; n < 3; n++) colors.push(...leaf.toArray())
        }
      }
    }
  }
  const crown = new T.BufferGeometry()
  crown.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  crown.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  crown.computeVertexNormals()
  mesh(trees, crown, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), 0, 0, 0)
  for (let i = 0; i < 10; i++) {
    const x = i % 2 ? 15 : 56,
      z = 23 + Math.floor(i / 4) * 3.06,
      y = 1.36 + (Math.floor(i / 2) % 2) * 2.65,
      col = [teal, 0xa64129, 0x356899, 0x745239][i % 4]
    box(estate, col, x, y, z, 12, 2.56, 2.56)
    for (let s of [-1, 1]) {
      for (let j = 0; j < 36; j++)
        box(estate, col, x - 5.8 + j * 0.332, y, z + s * 1.29, 0.12, 2.41, 0.11)
      for (let k of [-1, 1]) box(estate, dark, x + s * 6, y + k * 1.21, z, 0.11, 0.11, 2.64)
      for (let j of [-0.95, -0.28, 0.28, 0.95])
        cyl(estate, steel, x + s * 6.04, y, z + j, 0.039, 2.31, 'y', 8)
    }
    ao(estate, x, z, 15, 5)
  }
  // Parked delivery lorry on the service apron.
  for (const [x, z] of [
    [47, -15.3],
    [22.62, 22.16],
    [36, -38],
  ]) {
    const g = group(street, x, 0, z)
    box(g, ink, 0, 0.76, 0, 2.41, 0.44, 8.72)
    box(g, 0xdfe6e6, 0, 2.33, -1.09, 2.64, 2.68, 6.47, 0.07)
    for (let s of [-1, 1]) {
      box(g, teal, s * 1.327, 1.49, -1.09, 0.026, 0.48, 6.36)
      for (let j = 0; j < 9; j++) box(g, steel, s * 1.337, 2.57, -4.16 + j * 0.753, 0.031, 2.12, 0.04)
      box(g, ink, s * 1.25, 2.52, 2.46, 0.085, 1, 1.21)
    }
    box(g, 0x197794, 0, 1.72, 3.36, 2.49, 2.51, 2.24, 0.128)
    box(g, ink, 0, 2.42, 4.471, 2.31, 0.93, 0.051, 0.02)
    box(g, white, 0, 2.95, 3.38, 2.48, 0.31, 2.15, 0.133)
    box(g, dark, 0, 1.19, 4.49, 1.55, 0.74, 0.09)
    for (let i = 0; i < 5; i++) box(g, steel, 0, 0.94 + i * 0.12, 4.554, 1.46, 0.032, 0.019)
    for (let s of [-1, 1]) {
      box(g, ink, s * 1.239, 2.41, 3.67, 0.051, 0.93, 1.23)
      box(g, ink, s * 1.428, 2.38, 4.02, 0.18, 0.47, 0.205)
      box(g, light, s * 0.98, 0.956, 4.475, 0.4, 0.23, 0.055)
      for (let zz of [-3.37, -2.26, 3.36]) {
        cyl(g, 0x16181d, s * 1.14, 0.48, zz, 0.495, 0.37, 'x')
        cyl(g, steel, s * 1.33, 0.48, zz, 0.291, 0.045, 'x')
        cyl(g, dark, s * 1.36, 0.48, zz, 0.128, 0.067, 'x')
      }
    }
    ao(g, 0, 0, 5.6, 14)
    solids.push([x, z, 1.45, 4.6])
  }
  // The edge of the industrial estate steps down to a service road and a tree belt.
  // The broad gap along x=34 keeps the vista up the main road clear.
  const outer = group()
  for (const x of [-26, 92]) {
    box(outer, 0xa99c85, x, 1.09, -73, 101, 2.18, 0.31)
    for (let j = -49; j <= 49; j += 4) box(outer, cement, x + j, 1.24, -73, 0.33, 2.46, 0.49)
  }
  for (const z of [-69, 60]) {
    for (let j = -20; j <= 20; j++) box(outer, white, 34 + j * 7, -0.014, z, 3.24, 0.012, 0.12)
    for (let s of [-1, 1])
      for (let x of [-39, 107]) box(outer, cement, x, 0.11, z + 5.8 * s, 131, 0.3, 0.29)
  }
  for (const z of [-58, 70])
    for (let s of [-1, 1]) box(outer, white, 34 + s * 5.33, -0.018, z, 0.1, 0.012, 55)
  for (let j = 0; j < 50; j++) {
    const x = j * 4.95 - 85
    if (Math.abs(x - 34) < 7) continue
    for (const z of [-77, 83]) {
      const y = 2.3 + random() * 4
      cyl(outer, 0x6b5438, x, y * 0.41, z, 0.22, y * 0.82, 'y', 6)
      const geo = new T.IcosahedronGeometry(1, 1)
      const color = [0x495a33, 0x36533a, 0x758451, 0x606c39][j % 4]
      for (let s of [-1, 1])
        mesh(outer, geo, color, x + s * 0.72, y + s * 0.52, z).scale.set(1.84, y * 0.56, 2.08)
      ao(outer, x, z, 8.5, 8.5)
    }
  }
  for (let j = 0; j < 26; j++) {
    let x = -60 + j * 7.22
    if (Math.abs(x - 34) < 8) continue
    const h = 3.36 + random() * 6.2,
      z = -91 - random() * 5
    box(outer, j % 2 ? 0xdbbea2 : 0xd8cfb3, x, h / 2, z, 7, h, 9.2)
    box(outer, cement, x, h, z, 7.17, 0.36, 9.5)
    box(outer, 0x405d6b, x, h - 1.38, z + 4.635, 5.78, 0.88, 0.061)
    box(outer, steel, x + 1.45, h + 0.69, z, 2, 1.23, 1.49)
  }
  for (let x of [11, 57])
    for (let z of [-19, 20]) {
      for (let s of [-1, 1]) {
        const zz = z + (z < 0 ? -1 : 1) * s * 2.55
        for (let i = 0; i < 7; i++) box(outer, white, x + 3 * i - 9, -0.016, zz, 0.077, 0.01, 4.2)
      }
    }
  batch(outer)
  // Avoid double batching of the custom canopy geometry.
  for (const g of [town, street, estate, trees]) batch(g)
  town.traverse((o) => {
    o.castShadow = false
    o.receiveShadow = false
  })
  return {
    roofPlant,
    light(night, golden) {
      lights.visible = night || golden
      windowMats.forEach((m) => (m.emissiveIntensity = night ? 1 : golden ? 0.32 : 0))
    },
  }
}
