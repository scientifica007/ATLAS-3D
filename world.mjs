import { controlWall, circuit, die } from './art.mjs'
import { reflectionPass, floorGloss } from './optics.mjs'
import * as T from './vendor/three.module.min.js'
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js'
import { pose, level, press, gate, clamp } from './line.mjs'
const PI = Math.PI,
  V = (...a) => new T.Vector3(...a),
  white = 0xe7eff4,
  steel = 0xa2b2bd,
  ink = 0x182631,
  dark = 0x263846,
  blue = 0x086884,
  orange = 0xff6905,
  yellow = 0xffb626,
  teal = 0x10ffcf,
  black = 0x08131d
export const focus = [
  [-7, 1.78, 1.25],
  [0.1, 1, 0],
  [press, 1.62, 0],
  [gate, 1.45, 0],
  [7, 1.78, 1.25],
]
export function build(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.045, 125)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  scene.background = new T.Color(0xc1e3f7)
  scene.fog = new T.FogExp2(0xcde5fa, 0.014)
  const sceneLight = new T.HemisphereLight(0xe7f4ff, 0xb1a69d, 1.43)
  scene.add(sceneLight)
  const sun = new T.DirectionalLight(0xfff2d9, 2.27)
  sun.position.set(-9, 16, -7)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -18, right: 18, bottom: -16, top: 16, near: 1, far: 54 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00024
  sun.shadow.normalBias = 0.023
  scene.add(sun)
  const fill = new T.DirectionalLight(0xd6f3ff, 1.12)
  fill.position.set(6, 6, 9)
  scene.add(fill)
  function texture(w, h, fn) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    fn(c.getContext('2d'), w, h)
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  const sky = texture(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    ;['#b8cfde', '#586877', '#323947', '#d4e5f0', '#637180', '#87919a'].forEach((v, i) =>
      g.addColorStop(i / 5, v),
    )
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = 'white'
    for (let i = 0; i < 16; i++) {
      c.fillRect(i * 64, 196, 46, 55)
      c.fillRect(i * 64, 110, 57, 8)
    }
  })
  sky.mapping = T.EquirectangularReflectionMapping
  scene.environment = sky
  scene.environmentIntensity = 0.67
  const matCache = new Map(),
    geoCache = new Map(),
    groups = [],
    lamps = [],
    solids = []
  function mat(color) {
    if (color?.isMaterial) return color
    if (!matCache.has(color))
      matCache.set(
        color,
        new T.MeshStandardMaterial({
          color,
          roughness: color === steel ? 0.23 : color === orange ? 0.27 : color === white ? 0.32 : 0.49,
          metalness: color === steel ? 0.81 : color === orange ? 0.34 : 0.24,
        }),
      )
    return matCache.get(color)
  }
  const lit = (color) => new T.MeshBasicMaterial({ color })
  const light = lit(0xf2ffff),
    aqua = lit(0x53fff4),
    glass = new T.MeshStandardMaterial({
      color: 0x58bccc,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      metalness: 0.55,
      roughness: 0.14,
      side: T.DoubleSide,
    })
  function group(parent = scene, x = 0, y = 0, z = 0) {
    let o = new T.Group()
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  function mesh(p, g, m, x, y, z) {
    let o = new T.Mesh(g, mat(m))
    o.position.set(x, y, z)
    o.receiveShadow = true
    o.castShadow = !o.material.transparent && !o.material.isMeshBasicMaterial
    p.add(o)
    return o
  }
  function box(p, m, x, y, z, w, h, d, r = 0) {
    let key = r ? [w, h, d, r].join('/') : 'box'
    if (!geoCache.has(key))
      geoCache.set(key, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry())
    let o = mesh(p, geoCache.get(key), m, x, y, z)
    if (!r) o.scale.set(w, h, d)
    return o
  }
  function cyl(p, m, x, y, z, r, h, axis = 'y', n = 20) {
    if (!geoCache.has(n)) geoCache.set(n, new T.CylinderGeometry(1, 1, 1, n))
    let o = mesh(p, geoCache.get(n), m, x, y, z)
    o.scale.set(r, h, r)
    if (axis === 'z') o.rotation.x = PI / 2
    if (axis === 'x') o.rotation.z = PI / 2
    return o
  }
  function beam(p, m, a, b, w, d = w) {
    const v = V(...b).sub(V(...a)),
      mid = V(...a).addScaledVector(v, 0.5)
    const o = box(p, m, ...mid.toArray(), w, v.length(), d)
    o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize())
    return o
  }
  // Collapse static objects per moving link / pickable assembly. Preserve material and UVs.
  function batch(p) {
    p.updateWorldMatrix(true, true)
    const inv = p.matrixWorld.clone().invert(),
      sets = new Map()
    p.traverse((o) => {
      if (!o.isMesh || o.userData.live) return
      if (!sets.has(o.material)) sets.set(o.material, [])
      sets.get(o.material).push(o)
    })
    for (const [m, items] of sets) {
      if (items.length < 2) continue
      const size = items.reduce(
        (s, o) => s + (o.geometry.index?.count ?? o.geometry.attributes.position.count),
        0,
      )
      const g = new T.BufferGeometry()
      for (const [name, n] of [
        ['position', 3],
        ['normal', 3],
        ['uv', 2],
      ])
        g.setAttribute(name, new T.BufferAttribute(new Float32Array(size * n), n))
      let k = 0
      for (let o of items) {
        let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
        q.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
        for (let attr in g.attributes)
          g.attributes[attr].array.set(q.attributes[attr].array, k * g.attributes[attr].itemSize)
        k += q.attributes.position.count
        o.removeFromParent()
      }
      mesh(p, g, m, 0, 0, 0)
    }
  }
  function sign(p, txt, x, y, z, w, h, bg = '#102837', fg = '#f5fbff', angle = 0) {
    const tex = texture(512, 128, (c, W, H) => {
      c.fillStyle = bg
      c.fillRect(0, 0, W, H)
      c.fillStyle = fg
      c.font = 'bold 90px DejaVu Sans'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(txt, W / 2, 68, W - 44)
    })
    let o = mesh(p, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }), x, y, z)
    o.rotation.y = angle
    return o
  }
  const spot = texture(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 4, 64, 64, 64)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(0.52, '#ffffff99')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const shade = new T.MeshBasicMaterial({
    map: spot,
    transparent: true,
    color: 0x030a12,
    depthWrite: false,
    opacity: 0.79,
  })
  function ao(p, x, z, w, d, y = 0.013, m = shade) {
    let o = mesh(p, new T.PlaneGeometry(w, d), m, x, y, z)
    o.rotation.x = -PI / 2
    return o
  }
  const floor = texture(512, 512, (c, w, h) => {
    c.fillStyle = '#8195a0'
    c.fillRect(0, 0, w, h)
    let seed = 33
    for (let i = 0; i < 95000; i++) {
      seed = (seed * 16807) % 2147483647
      c.fillStyle = i % 2 ? '#ffffff0d' : '#0000000d'
      c.fillRect(seed % w, (seed >> 10) % h, 2, 2)
    }
    c.strokeStyle = '#526371'
    c.lineWidth = 2
    c.strokeRect(0, 0, w, h)
    c.strokeStyle = '#b2c3cc'
    c.lineWidth = 1
    c.strokeRect(2, 2, w - 4, h - 4)
  })
  floor.wrapS = floor.wrapT = T.RepeatWrapping
  floor.repeat.set(12, 8)
  const ground = box(
    scene,
    new T.MeshStandardMaterial({ map: floor, roughness: 0.36, metalness: 0.23 }),
    0,
    -0.08,
    0,
    36,
    0.16,
    24,
  )
  const hall = group(),
    roof = group(),
    decor = group(),
    rack = group(),
    buffer = group(),
    sides = {},
    ends = {},
    skies = {}
  for (let s of [-1, 1]) {
    sides[s] = group()
    ends[s] = group()
  }
  for (const s of [-1, 1]) {
    let z = s * 11.95
    box(sides[s], white, 0, 1.6, z, 36, 3.2, 0.24)
    box(sides[s], blue, 0, 0.66, z - s * 0.13, 36, 1.32, 0.06)
    for (let k = -6; k <= 6; k++) {
      let x = k * 3
      box(sides[s], dark, x, 5.7, z, 0.105, 5, 0.12)
      if (k % 2 === 0) {
        box(sides[s], steel, x, 4.2, z - s * 0.4, 0.36, 8.4, 0.45)
        box(sides[s], ink, x, 1, z - s * 0.4, 0.5, 2, 0.6)
        box(sides[s], yellow, x, 1.62, z - s * 0.4, 0.51, 0.18, 0.61)
        ao(sides[s], x, z - s * 0.4, 2.5, 3)
      }
    }
    for (let y of [3.2, 4.8, 6.4, 8]) box(sides[s], dark, 0, y, z, 36, 0.085, 0.14)
    for (let i = 0; i < 3; i++)
      cyl(sides[s], [orange, steel, blue][i], 0, 2.23 + i * 0.245, z - s * 0.7, 0.087, 36, 'x')
    let x = s * 17.9
    box(ends[s], white, x, 4, 0, 0.2, 8, 24)
    for (let k = -11; k <= 11; k++) box(ends[s], steel, x - s * 0.13, 4, k, 0.1, 8, 0.035)
    box(ends[s], ink, x - s * 0.15, 1, 0, 0.2, 2, 24)
    for (let k = -1; k <= 1; k++) {
      box(ends[s], dark, x - s * 0.32, 2.45, k * 7, 0.25, 4.9, 5.4)
      for (let i = 0; i < 22; i++)
        box(ends[s], steel, x - s * 0.48, 0.12 + i * 0.2, k * 7, 0.1, 0.187, 5)
      sign(
        ends[s],
        'DOCK  0' + (k + 2),
        x - s * 0.5,
        5.51,
        k * 7,
        3.2,
        0.74,
        '#153544',
        '#ffffff',
        (-s * PI) / 2,
      )
    }
    for (let z0 of [4.08, 6.4]) box(hall, yellow, 0, 0.005, s * z0, 32, 0.008, 0.08)
    for (let k = -7; k <= 7; k++) box(hall, white, k * 2, 0.005, s * 5.24, 0.81, 0.009, 0.05)
    for (let x0 of [-10.6, 10.6]) box(hall, yellow, x0, 0.006, s * 2.04, 0.08, 0.01, 4.1)
  }
  box(roof, 0x637483, 0, 8.64, 0, 36, 0.2, 24).castShadow = false
  for (let k = -3; k <= 3; k++) {
    let x = k * 6
    for (let y of [7.38, 8.32]) box(roof, dark, x, y, 0, 0.23, 0.18, 24)
    for (let j = -8; j < 8; j++)
      beam(roof, steel, [x, j % 2 ? 8.32 : 7.38, j * 1.5], [x, j % 2 ? 7.38 : 8.32, (j + 1) * 1.5], 0.1)
  }
  for (let j = -3; j <= 3; j++) {
    box(roof, ink, 0, 7.17, j * 3.3, 36, 0.1, 0.14)
    for (let i = -2; i <= 2; i++) {
      box(roof, white, i * 6, 7.05, j * 3.3, 4.85, 0.13, 0.33)
      box(roof, light, i * 6, 6.97, j * 3.3, 4.7, 0.04, 0.29)
    }
  }
  for (let z of [-7.45, 7.45]) {
    box(roof, yellow, 0, 6.02, z, 35, 0.54, 0.48)
    for (let y of [5.73, 6.32]) box(roof, ink, 0, y, z, 35, 0.06, 0.63)
  }
  sign(roof, 'A T L A S    /    0 1', 0, 6, -7.19, 5, 0.5, '#f5a813', '#182537')
  // racking
  for (let x of [-12, -6, 7, 13]) {
    let z = -9
    solids.push([x, z, 2.75, 1.08])
    ao(rack, x, z, 8, 4)
    for (let a of [-2.62, 0, 2.62])
      for (let b of [-0.93, 0.93]) box(rack, blue, x + a, 2.38, z + b, 0.11, 4.76, 0.11)
    for (let i = 0; i < 3; i++) {
      let y = 0.23 + i * 1.54
      box(rack, orange, x, y, z, 5.35, 0.15, 1.89)
      for (let a of [-1.3, 1.3]) {
        if (i === 2 && a * x < 0) continue
        box(rack, 0xa88050, x + a, y + 0.15, z, 2.24, 0.14, 1.67)
        for (let b of [-0.54, 0.54]) {
          box(rack, i === 1 ? steel : 0xc7a276, x + a + b, y + 0.75, z, 1.04, 1.08, 1.54, 0.03)
          box(rack, dark, x + a + b, y + 0.75, z, 0.053, 1.09, 1.56)
          box(rack, white, x + a + b + 0.26, y + 0.83, z + 0.78, 0.28, 0.2, 0.02)
        }
      }
    }
  }
  // control booth
  box(rack, ink, 0.55, 1.86, -9.45, 6, 3.72, 3.45, 0.11)
  solids.push([0.55, -9.45, 3, 1.8])
  box(rack, blue, 0.55, 0.57, -7.69, 5.96, 1.07, 0.13)
  const wall = controlWall(texture)
  box(rack, steel, 0.55, 2.03, -7.62, 5.89, 1.91, 0.26, 0.055)
  box(rack, black, 0.55, 2.03, -7.47, 5.81, 1.83, 0.09, 0.034)
  mesh(
    rack,
    new T.PlaneGeometry(5.66, 1.75),
    new T.MeshBasicMaterial({ map: wall.map }),
    0.55,
    2.03,
    -7.42,
  )
  for (let i = -2; i <= 2; i++) {
    box(rack, dark, 0.55 + i * 1.15, 0.57, -7.58, 1.1, 0.9, 0.08, 0.04)
    for (let j = 0; j < 4; j++)
      box(rack, ink, 0.55 + i * 1.15, 0.34 + j * 0.096, -7.53, 0.74, 0.052, 0.04)
    box(rack, aqua, 0.55 + i * 1.15, 0.87, -7.53, 0.32, 0.018, 0.04)
  }
  sign(rack, '01    /    CONTROL', 0.55, 3.29, -7.67, 4.66, 0.61)
  for (let x of [-12, 12]) {
    solids.push([x, 0, 0.65, 3.4])
    for (let z of [-2.3, 0, 2.3]) {
      box(decor, white, x, 1.28, z, 1.2, 2.56, 2.15, 0.07)
      for (let i = 0; i < 7; i++)
        box(decor, dark, x - Math.sign(x) * 0.61, 0.43 + i * 0.065, z, 0.03, 0.034, 1.5)
      box(decor, blue, x - Math.sign(x) * 0.61, 2.17, z, 0.025, 0.23, 2.1)
    }
  }
  batch(decor)
  batch(roof)
  batch(hall)
  // Architectural context, maintenance access and floor markings.
  const paint = group()
  function stencil(txt, x, z, w, d, back, fg) {
    const o = sign(paint, txt, x, 0.016, z, w, d, back, fg)
    o.rotation.x = -PI / 2
  }
  for (let s of [-1, 1]) {
    stencil('L I N E    /    0 1', s * 2.3, 3.38, 3.55, 0.68, '#344856', '#e1ecf2')
    stencil(
      s < 0 ? '01   /   INBOUND' : '02   /   SHIPPING',
      s * 11,
      -5.23,
      4.42,
      0.83,
      '#364655',
      '#ffffff',
    )
    for (let x of [-9.8, -4.45, 4.45, 9.8]) {
      let z = s * 3.57
      cyl(paint, ink, x, 0.07, z, 0.185, 0.14)
      cyl(paint, yellow, x, 0.48, z, 0.097, 0.88)
      for (let y of [0.44, 0.69]) cyl(paint, black, x, y, z, 0.098, 0.102)
      cyl(paint, ink, x, 0.92, z, 0.106, 0.046)
      ao(paint, x, z, 0.9, 0.9)
      solids.push([x, z, 0.11, 0.11])
    }
    for (let xx of [-7.1, 7.1]) {
      let z = s * 3.84
      box(paint, ink, xx, 0.009, z, 5, 0.008, 0.23)
      for (let i = -9; i < 10; i++)
        box(paint, yellow, xx + i * 0.257, 0.015, z, 0.128, 0.008, 0.22).rotation.y = 0.47
    }
    for (let x of [-14, -10, -6, -2, 2, 6, 10, 14])
      for (let j of [-1, 1]) {
        box(paint, white, x, 0.016, s * 5.26 + j * 0.26, 0.146, 0.013, 0.735).rotation.y = s * j * 0.75
      }
    // suspended service pipes
    for (let i = 0; i < 3; i++) {
      let y = 5.04 + i * 0.205
      cyl(sides[s], [blue, steel, orange][i], 0, y, s * 10.89, 0.072, 35, 'x')
      for (let x = -16; x <= 16; x += 4) cyl(sides[s], ink, x, y, s * 10.89, 0.097, 0.106, 'x')
    }
    for (let x of [-15, -9, -3, 3, 9, 15]) {
      let z = 9.55 * s
      box(sides[s], dark, x, 5.78, z, 4.9, 0.105, 0.28)
      box(sides[s], light, x, 5.706, z, 4.75, 0.048, 0.228)
      for (let a of [-2, 2]) beam(sides[s], steel, [x + a, 5.81, z], [x + a, 7.65, 11.35 * s], 0.046)
    }
  }
  for (let x of [-13, -7, 0, 7, 13]) {
    // materials buffer on opposite side
    const z = 9.85
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        const xx = x + a * 1.05,
          zz = z + b * 0.87
        box(buffer, ink, xx, 0.145, zz, 1.96, 0.29, 1.58, 0.045)
        box(buffer, blue, xx, 0.787, zz, 1.87, 1.04, 1.5, 0.06)
        for (let i = -3; i <= 3; i++) box(buffer, dark, xx + i * 0.24, 0.746, zz, 0.094, 0.82, 1.555)
        box(buffer, steel, xx, 1.336, zz, 1.96, 0.13, 1.582, 0.025)
      }
    ao(buffer, x, z, 6, 5)
    solids.push([x, z, 2.1, 1.78])
  }
  for (let x of [-12, 12]) {
    const s = Math.sign(x)
    for (let z of [-2.3, 0, 2.3]) {
      box(paint, ink, x - s * 0.617, 1.6, z, 0.048, 0.57, 1.02)
      for (let i = -1; i <= 1; i++)
        box(paint, i === 1 ? aqua : steel, x - s * 0.647, 1.6, z + 0.24 * i, 0.019, 0.28, 0.136)
      for (let a of [-1, 1]) box(paint, steel, x - s * 0.623, 1.21, z + 0.88 * a, 0.08, 0.46, 0.06)
      ao(paint, x, z, 3.15, 4.14)
    }
  }
  batch(paint)
  batch(rack)
  batch(buffer)
  for (let s of [-1, 1]) {
    batch(sides[s])
    batch(ends[s])
  }
  // Distant skyline behind clerestory glazing. Hand-drawn procedural texture.
  function outside(night) {
    return texture(2048, 512, (c, w, h) => {
      const bg = c.createLinearGradient(0, 0, 0, h)
      bg.addColorStop(0, night ? '#071423' : '#84b8dd')
      bg.addColorStop(0.72, night ? '#16578a' : '#fbffff')
      bg.addColorStop(1, night ? '#b27245' : '#ffefd8')
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      for (let k = 0; k < 2; k++)
        for (let j = 0; j < 34; j++) {
          let x = j * 62,
            y = 276 + k * 90 + Math.sin(j * 16 + k) * 77
          c.fillStyle = night ? ['#223951', '#162639'][k] : ['#bed2dc', '#a7bbc5'][k]
          c.fillRect(x, y, 70, h)
          for (let a = 0; a < 6; a++)
            for (let b = 0; b < 9; b++) {
              c.fillStyle =
                night && Math.sin(a + b * j) > 0.4 ? '#ffc278' : night ? '#102232' : '#adc2cf'
              c.fillRect(x + a * 10 + 4, y + 8 + b * 14, 5, 8)
            }
        }
    })
  }
  const daySky = outside(false),
    nightSky = outside(true),
    panorama = new T.MeshBasicMaterial({ map: daySky, side: T.DoubleSide, fog: false })
  const skyline = group()
  for (let s of [-1, 1]) skies[s] = mesh(skyline, new T.PlaneGeometry(46, 10), panorama, 0, 5.3, s * 14)
  const optics = reflectionPass(renderer, scene, ground)
  const amberSky = texture(2048, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    for (const [i, k] of ['#546588', '#ec9772', '#ffc479', '#fff7bb'].entries()) g.addColorStop(i / 3, k)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    const haze = c.createRadialGradient(714, 294, 5, 714, 294, 428)
    haze.addColorStop(0, '#ffffdc')
    haze.addColorStop(0.14, '#fff3bcdd')
    haze.addColorStop(1, '#ffb77600')
    c.fillStyle = haze
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 2; j++) {
      c.beginPath()
      c.moveTo(0, h)
      for (let x = 0; x <= w; x += 6)
        c.lineTo(
          x,
          303 +
            84 * j +
            40 * Math.cos(x * 0.008 + j) +
            13 * Math.sin(x * 0.022) +
            7 * Math.sin(x * 0.053) +
            2 * Math.sin(x * 0.31),
        )
      c.lineTo(w, h)
      c.fillStyle = j ? '#533e52' : '#945f5caa'
      c.fill()
    }
  })
  const sunset = { value: 0 }
  const nightValue = { value: 0 }
  ground.material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, optics.uniforms, { nightValue, sunset })
    shader.vertexShader =
      'varying vec3 plantPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n plantPos=(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 plantPos;uniform float nightValue,sunset,reflectionStrength;uniform mat4 reflectionVP;uniform sampler2D reflectionTexture;\n' +
      shader.fragmentShader
        .replace('#include <opaque_fragment>', floorGloss)
        .replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 vec2 coord=plantPos.xz;
 vec2 delta=abs(coord);
 float edge=1.-smoothstep(9.,12.,delta.y);
 float aisle=smoothstep(4.05,4.13,delta.y)*(1.-smoothstep(6.36,6.44,delta.y));
 diffuseColor.rgb*=mix(vec3(.68,.79,.86),vec3(.31,.52,.58),aisle)*(.65+.35*edge);
 vec2 local=mod(coord+vec2(3.,3.),6.)-3.;
 float pool=exp(-.26*dot(local,local));
 diffuseColor.rgb*=.68+.51*pool;
 `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
 #include <emissivemap_fragment>
 totalEmissiveRadiance+=nightValue*vec3(.051,.114,.164)*pool;
 totalEmissiveRadiance+=vec3(.003,.074,.09)*exp(-.75*dot(coord-vec2(2.25,0.),coord-vec2(2.25,0.)));
 `,
        )
  }
  const warm = new T.DirectionalLight(0xffb579, 0)
  warm.position.set(-4, 3, 7)
  scene.add(warm)
  const rim = new T.DirectionalLight(0xacdfff, 1)
  rim.position.set(2, 4, -8)
  scene.add(rim)
  function lighting(night, golden = false) {
    sunset.value = golden ? 1 : 0
    nightValue.value = night ? 1 : 0
    warm.intensity = night ? 1.75 : golden ? 0.42 : 0.14
    warm.color.set(night ? 0xff9663 : 0xffca93)
    sceneLight.intensity = night ? 0.31 : golden ? 0.66 : 0.87
    sceneLight.color.set(night ? 0x8eaaff : 0xe7f4ff)
    sceneLight.groundColor.set(night ? 0x253777 : 0x938278)
    sun.color.set(night ? 0x6ca6ff : golden ? 0xffaf58 : 0xffe5c0)
    sun.position.set(-9, golden ? 10 : 16, golden ? -14 : -7)
    sun.intensity = night ? 0.85 : golden ? 4.45 : 3.18
    fill.color.set(night ? 0x50afff : 0xb6dcff)
    fill.intensity = night ? 0.8 : golden ? 0.69 : 0.89
    rim.intensity = night ? 2.25 : golden ? 1.12 : 0.65
    rim.color.set(night ? 0x1fe5ff : golden ? 0xffb070 : 0x9beaff)
    scene.background.set(night ? 0x081734 : golden ? 0xf7ac72 : 0xc1e3f7)
    scene.fog.color.set(night ? 0x102645 : golden ? 0xfcb682 : 0xcde5fa)
    scene.fog.density = night ? 0.025 : golden ? 0.018 : 0.011
    scene.environmentIntensity = night ? 0.29 : golden ? 0.47 : 0.62
    panorama.map = night ? nightSky : golden ? amberSky : daySky
  }
  lighting(false)
  const assemblies = focus.map((_, i) => {
    let g = group()
    g.userData.unit = i
    return g
  })
  const belt = assemblies[1]
  solids.push([0, 0, 6.6, 0.78], [-1.35, 0, 1.24, 1.29], [gate, 0, 0.75, 1])
  for (let x = -6; x <= 6; x += 1.5) {
    ao(belt, x, 0, 3.4, 2.99)
    for (let s of [-1, 1]) {
      box(belt, steel, x, 0.44, s * 0.54, 0.105, 0.85, 0.105)
      cyl(belt, ink, x, 0.05, s * 0.54, 0.128, 0.1)
      box(belt, dark, x, 0.34, 0, 0.1, 0.1, 1.18)
    }
  }
  for (let s of [-1, 1]) {
    box(belt, white, 0, 0.88, s * 0.62, 13, 0.28, 0.11, 0.028)
    box(belt, blue, 0, 0.87, s * 0.68, 12.98, 0.11, 0.019)
    for (let i = -10; i <= 10; i++) cyl(belt, steel, i * 0.61, 0.9, s * 0.699, 0.037, 0.024, 'z', 8)
  }
  box(belt, ink, 0, 0.923, 0, 12.96, 0.2, 1.15)
  for (let x of [-6, 6]) cyl(belt, steel, x, 0.86, 0, 0.17, 1.51, 'z')
  const ribs = group(),
    zones = []
  for (let i = 0; i < 12; i++) {
    const g = group(ribs, i - 6, 0, 0)
    for (let k = 0; k < 5; k++) box(g, dark, k * 0.2 + 0.005, 1.03, 0, 0.173, 0.02, 1.1)
    batch(g)
    zones.push(g)
  }
  ribs.userData.unit = 1
  const glow = new T.SpriteMaterial({
    map: spot,
    color: 0x00ddff,
    transparent: true,
    opacity: 0.3,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const covers = group(),
    shoe = group(),
    scan = group()
  covers.userData.unit = shoe.userData.unit = 2
  scan.userData.unit = 3
  for (let k of [2, 3]) {
    const x = k === 2 ? press : gate,
      p = assemblies[k],
      w = k === 2 ? 2.38 : 1.3,
      h = k === 2 ? 3.22 : 2.69
    ao(p, x, 0, w * 2, 4.8)
    box(p, dark, x, 0.37, 0, w, 0.74, 2.16, 0.09)
    box(p, white, x, 0.44, 1.08, w - 0.16, 0.55, 0.075, 0.03)
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        box(p, white, x + a * (w / 2 - 0.127), 1.74, b * 0.936, 0.218, h - 1, 0.26, 0.044)
        box(p, ink, x + a * (w / 2 - 0.127), 1.74, b * 1.08, 0.064, h - 1, 0.035)
      }
    box(p, white, x, h - 0.19, 0, w + 0.04, 0.59, 2.23, 0.11)
    box(p, blue, x, h - 0.39, 0, w + 0.055, 0.13, 2.247)
    box(p, aqua, x, h - 0.501, 0, w - 0.35, 0.022, 1.77)
    sign(p, k === 2 ? 'M01    /    ASSEMBLY' : 'Q01   /   VISION', x, h - 0.12, 1.12, w - 0.25, 0.27)
    box(p, dark, x, 1.69, -1, w - 0.28, 1.85, 0.17)
    for (let a of [-1, 1]) box(p, aqua, x + a * 0.37, 1.71, -0.9, 0.04, 1.38, 0.033)
    if (k === 2) {
      box(covers, glass, x, 1.7, 1, w - 0.43, 1.98, 0.04)
      box(covers, ink, x, 1.07, 1.077, w - 0.45, 0.092, 0.08)
      for (let s of [-1, 1]) {
        cyl(p, steel, x + s * 0.77, 1.81, 0, 0.083, 1.75)
        cyl(shoe, steel, x + s * 0.29, 2.61, 0, 0.118, 1.07)
      }
      box(shoe, orange, x, 2.12, 0, 1.34, 0.31, 1.21, 0.047)
      box(shoe, ink, x, 2.12, 0.607, 1.25, 0.193, 0.01)
      for (let j = -4; j <= 4; j++)
        box(shoe, yellow, x + j * 0.134, 2.12, 0.615, 0.068, 0.17, 0.009).rotation.z = -0.44
      for (let side of [-1, 1]) {
        cyl(shoe, steel, x + side * 0.629, 2.122, 0.617, 0.027, 0.025, 'z', 8)
        cyl(shoe, dark, x + side * 0.29, 2.31, 0, 0.169, 0.105)
        for (let h = 0; h < 4; h++)
          box(p, steel, x + side * 0.62, 1.51 + h * 0.216, -0.889, 0.22, 0.034, 0.026)
      }
      box(shoe, steel, x, 1.915, 0, 0.93, 0.105, 0.88, 0.02)
    } else {
      const g = new T.Sprite(glow)
      g.scale.set(1.66, 1.33, 1)
      g.position.set(x, 1.47, 0.48)
      scan.add(g)
      box(scan, aqua, x, 1.37, 0, 0.025, 0.016, 1.12)
      box(
        scan,
        new T.MeshBasicMaterial({
          color: 0x14f7ff,
          transparent: true,
          opacity: 0.27,
          depthWrite: false,
        }),
        x,
        1.78,
        0,
        0.015,
        0.85,
        1.09,
      )
      cyl(p, ink, x, 2.1, 0, 0.23, 0.24)
      cyl(p, aqua, x, 1.975, 0, 0.177, 0.022)
    }
  }
  function beacon(i, x, y, z) {
    let p = assemblies[i]
    cyl(p, ink, x, y + 0.145, z, 0.043, 0.29)
    const m = lit(teal),
      dot = new T.Sprite(
        new T.SpriteMaterial({
          map: spot,
          color: teal,
          transparent: true,
          opacity: 0.55,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      )
    dot.scale.setScalar(0.83)
    dot.position.set(x, y + 0.36, z)
    p.add(dot)
    lamps.push([i, m, dot])
    cyl(p, m, x, y + 0.36, z, 0.08, 0.23)
    cyl(p, dark, x, y + 0.49, z, 0.085, 0.045)
  }
  beacon(2, press + 0.88, 3.325, 0.82)
  beacon(3, gate + 0.43, 2.79, 0.82)
  beacon(1, -3.7, 1, 0.595)
  function robot(n) {
    const i = n ? 4 : 0,
      p = assemblies[i],
      side = n ? 1 : -1,
      x = side * 7.35,
      z = 1.35
    solids.push([x, z, 1.97, 2.25])
    ao(p, x, z, 3.9, 3.9)
    box(p, ink, x, 0.139, z, 1.57, 0.278, 1.5, 0.078)
    for (let s of [-1, 1])
      for (let a of [-1, 1]) cyl(p, steel, x + s * 0.62, 0.302, z + a * 0.59, 0.076, 0.078, 'y', 6)
    for (let [y, r, h, m] of [
      [0.43, 0.637, 0.305, orange],
      [0.612, 0.591, 0.078, ink],
      [0.7, 0.56, 0.1, steel],
      [0.866, 0.54, 0.259, orange],
    ])
      cyl(p, m, x, y, z, r, h, 'y', 36)
    for (let a of [6, ...(n ? [8.65] : [])]) {
      let xx = side * a
      ao(p, xx, 2.7, 2.6, 2.6)
      box(p, dark, xx, 0.5, 2.7, 1.275, 1, 1.31, 0.065)
      box(p, a === 8.65 ? 0xc64728 : blue, xx, 0.67, 2.7, 1.29, 0.5, 1.326, 0.042)
      box(p, steel, xx, 1, 2.7, 1.35, 0.08, 1.335, 0.026)
      box(p, black, xx, 1.041, 2.7, 0.988, 0.004, 0.934)
      for (let d of [-1, 1]) box(p, ink, xx, 0.881, 2.7 + d * 0.515, 0.99, 0.239, 0.061)
      sign(p, a === 8.65 ? 'NG  /  HOLD' : n ? 'OUT  /  01' : 'IN  /  01', xx, 0.683, 3.37, 1, 0.28)
    }
    beacon(i, x, 0.29, z - 0.63)
    const base = group(scene, x, 1.46, z)
    base.userData.unit = i
    box(base, orange, 0, -0.297, 0, 0.756, 0.83, 0.807, 0.157)
    function joint(g, y, r) {
      cyl(g, orange, 0, y, 0, r, 0.77, 'z', 36)
      for (let s of [-1, 1]) {
        cyl(g, ink, 0, y, s * 0.397, r * 0.84, 0.082, 'z', 32)
        cyl(g, steel, 0, y, s * 0.45, r * 0.64, 0.04, 'z', 32)
        cyl(g, dark, 0, y, s * 0.476, r * 0.41, 0.036, 'z')
        for (let k = 0; k < 6; k++)
          cyl(
            g,
            white,
            r * 0.676 * Math.cos((k * PI) / 3),
            y + r * 0.676 * Math.sin((k * PI) / 3),
            s * 0.47,
            0.025,
            0.024,
            'z',
            6,
          )
      }
    }
    joint(base, 0, 0.435)
    batch(base)
    const A = 1.76,
      B = 1.61,
      upper = group(base),
      fore = group(base),
      hand = group(base)
    box(upper, orange, 0, A * 0.5, 0, 0.61, A, 0.59, 0.133)
    for (let s of [-1, 1]) {
      box(upper, ink, 0, A * 0.52, s * 0.293, 0.32, 0.79, 0.05, 0.022)
      box(upper, orange, 0, A * 0.52, s * 0.321, 0.229, 0.65, 0.025, 0.012)
    }
    cyl(upper, ink, -0.35, 0.685, 0, 0.135, 0.8)
    cyl(upper, steel, -0.35, 1.267, 0, 0.075, 0.49)
    box(upper, dark, -0.235, 1.484, 0, 0.43, 0.132, 0.19, 0.04)
    joint(upper, A, 0.369)
    box(fore, orange, 0, 0.56, 0, 0.511, 1.35, 0.538, 0.106)
    cyl(fore, orange, 0, 1.23, 0, 0.217, 0.72)
    cyl(fore, ink, 0, 1.176, 0, 0.24, 0.12)
    cyl(fore, steel, 0, 1.27, 0, 0.224, 0.065)
    box(fore, ink, 0, -0.325, 0, 0.417, 0.445, 0.479, 0.065)
    for (let s of [-1, 1]) {
      box(fore, ink, 0, 0.651, s * 0.264, 0.174, 0.574, 0.031, 0.014)
      for (let k = 0; k < 4; k++) box(fore, steel, 0, 0.51 + k * 0.09, s * 0.285, 0.116, 0.027, 0.012)
    }
    const hose = new T.CatmullRomCurve3([
      V(-0.12, -0.25, 0),
      V(-0.39, 0.12, 0),
      V(-0.36, 0.89, 0),
      V(-0.229, 1.34, 0),
    ])
    mesh(fore, new T.TubeGeometry(hose, 16, 0.052, 8, false), ink, 0, 0, 0)
    joint(fore, B, 0.215)
    cyl(hand, steel, 0, -0.176, 0, 0.138, 0.23)
    cyl(hand, ink, 0, -0.31, 0, 0.22, 0.12)
    box(hand, dark, 0, -0.41, 0, 0.56, 0.104, 0.45, 0.025)
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        cyl(hand, steel, a * 0.176, -0.49, b * 0.127, 0.038, 0.109)
        cyl(hand, black, a * 0.176, -0.566, b * 0.127, 0.063, 0.05)
      }
    ;[upper, fore, hand].forEach(batch)
    return (t, reject) => {
      let [X, Y, Z] = pose(n, t, reject)
      const dx = X - x,
        dz = Z - z,
        r = Math.hypot(dx, dz),
        dy = Y + (n ? 0.88 : 0.747) - 1.46
      base.rotation.y = Math.atan2(-dz, dx)
      const b = Math.acos(clamp((r * r + dy * dy - A * A - B * B) / (2 * A * B), -1, 1))
      const a = Math.atan2(dy, r) + Math.atan2(B * Math.sin(b), A + B * Math.cos(b))
      upper.rotation.z = a - PI / 2
      fore.position.set(A * Math.cos(a), A * Math.sin(a), 0)
      fore.rotation.z = a - b - PI / 2
      hand.position.set(r, dy, 0)
    }
  }
  // Local panels, guide rails and conveyor drives
  for (const k of [2, 3]) {
    const p = assemblies[k],
      x = k === 2 ? press : gate
    for (let i = -2; i <= 2; i++) box(p, ink, x - 0.24, 0.41 + i * 0.057, 1.127, 0.314, 0.029, 0.023)
    box(p, ink, x + 0.256, 0.456, 1.137, 0.488, 0.308, 0.057, 0.023)
    box(p, blue, x + 0.21, 0.456, 1.17, 0.294, 0.22, 0.019)
    for (let j = 0; j < 3; j++)
      box(p, aqua, x + 0.208, 0.508 - j * 0.055, 1.181, 0.17 - j * 0.036, 0.012, 0.012)
    for (let j = 0; j < 2; j++)
      cyl(p, j ? orange : teal, x + 0.426, 0.523 - j * 0.131, 1.185, 0.042, 0.04, 'z')
    for (let s of [-1, 1]) {
      cyl(p, steel, x + s * 0.386, 0.097, 0.976, 0.082, 0.172)
      box(p, ink, x + s * 0.426, 0.083, 1.074, 0.163, 0.112, 0.147)
    }
  }
  for (let x of [-5.36, -3.5, 0.58, 4.51]) {
    cyl(belt, steel, x, 0.715, 0.776, 0.168, 0.416, 'z')
    cyl(belt, blue, x, 0.715, 1.033, 0.136, 0.154, 'z')
    for (let j = -2; j <= 2; j++) box(belt, ink, x + j * 0.039, 0.715, 1.117, 0.018, 0.156, 0.018)
    box(belt, ink, x, 0.955, 0.624, 0.287, 0.136, 0.165, 0.027)
    box(belt, aqua, x, 0.954, 0.717, 0.091, 0.038, 0.021)
  }
  for (let a of [-1, 1]) {
    let x = 7.35 * a,
      z = 1.35,
      p = assemblies[a < 0 ? 0 : 4]
    for (let i = 0; i < 12; i++)
      cyl(
        p,
        steel,
        x + 0.51 * Math.cos((i * PI) / 6),
        0.766,
        z + 0.51 * Math.sin((i * PI) / 6),
        0.044,
        0.134,
        'y',
        6,
      )
    for (let x0 of [6 * a, ...(a > 0 ? [8.65] : [])]) {
      box(p, ink, x0, 0.24, 3.358, 0.92, 0.243, 0.034)
      for (let j = -4; j <= 4; j++) box(p, steel, x0 + j * 0.086, 0.24, 3.38, 0.036, 0.163, 0.021)
      for (let s of [-1, 1]) box(p, orange, x0 + s * 0.567, 1.076, 2.7, 0.07, 0.094, 1.12, 0.013)
    }
  }
  const arms = [robot(0), robot(1)]
  assemblies.forEach(batch)
  batch(shoe)
  const traces = new T.MeshStandardMaterial({
    map: texture(512, 448, circuit),
    metalness: 0.36,
    roughness: 0.39,
  })
  const chip = new T.MeshStandardMaterial({ map: texture(256, 256, die), roughness: 0.46 })
  const boardPlane = new T.PlaneGeometry(0.79, 0.682),
    chipPlane = new T.PlaneGeometry(0.34, 0.307)
  const pool = Array.from({ length: 14 }, () => {
    const p = group()
    box(p, ink, 0, 0.052, 0, 0.893, 0.098, 0.78, 0.045)
    box(p, 0x168d7b, 0, 0.119, 0, 0.83, 0.056, 0.72, 0.018)
    mesh(p, boardPlane, traces, 0, 0.1478, 0).rotation.x = -PI / 2
    mesh(p, chipPlane, chip, 0, 0.17, 0).rotation.x = -PI / 2
    for (let u of [-1, 1])
      for (let v of [-1, 1]) cyl(p, steel, 0.365 * u, 0.15, 0.303 * v, 0.021, 0.009, 'y', 8)
    box(p, black, 0, 0.157, 0, 0.341, 0.025, 0.31)
    for (let s of [-1, 1])
      for (let i = -2; i <= 2; i++) box(p, 0xf9b735, s * 0.324, 0.157, i * 0.124, 0.112, 0.023, 0.061)
    batch(p)
    const lid = group(p)
    box(lid, white, 0, 0.212, 0, 0.862, 0.141, 0.742, 0.051)
    box(lid, ink, 0, 0.283, 0, 0.584, 0.02, 0.42, 0.009)
    for (let u of [-1, 1])
      for (let v of [-1, 1]) cyl(lid, steel, 0.337 * u, 0.283, 0.26 * v, 0.023, 0.011, 'y', 8)
    for (let i = -4; i <= 4; i++) box(lid, steel, i * 0.047, 0.294, 0.128, 0.021, 0.005, 0.059)
    batch(lid)
    const status = lit(teal)
    box(lid, status, 0, 0.296, 0, 0.358, 0.008, 0.072)
    return { p, lid, status }
  })
  const ring = mesh(scene, new T.RingGeometry(0.72, 0.75, 56), aqua, 0, 0.023, 0)
  ring.rotation.x = -PI / 2
  function draw(l, selected, section, orbit, reflect = false) {
    wall.refresh(l)
    const eye = camera.position
    for (let s of [-1, 1]) {
      sides[s].visible = !orbit || s * eye.z < 9.3 || eye.y > 12
      ends[s].visible = !orbit || s * eye.x < 16 || eye.y > 12
      skies[s].visible = s * eye.z < 12
    }
    rack.visible = !orbit || eye.z > -7.5 || eye.y > 11
    buffer.visible = !orbit || eye.z < 7.5 || eye.y > 8

    ring.visible = selected != null
    if (ring.visible) {
      let [x, , z] = focus[selected]
      ring.position.set(x, 0.026, z)
      ring.scale.setScalar([2.8, 1.55, 2.32, 1.96, 2.8][selected])
    }
    skyline.visible = camera.position.y < 8.4
    roof.visible = eye.y < 5.42 && !section
    covers.visible = !section
    zones.forEach((g, i) => (g.position.x = i - 6 + (l.zones[i] % 0.2)))
    let a = l.jobs.find((j) => j.stage === 2),
      q = l.jobs.find((j) => j.stage === 4)
    shoe.position.y = a ? -0.537 * Math.min(1, Math.sin(PI * a.t) * 1.5) : 0
    scan.visible = !!q
    scan.position.x = q ? (q.t - 0.5) * 0.9 : 0
    arms.forEach((fn, i) => fn(l.robot[i], l.reject))
    for (let [i, m, dot] of lamps) {
      m.color.set(
        l.m[i].fault || l.trip
          ? 0xff183d
          : l.m[i].off || l.paused
            ? yellow
            : l.m[i].active
              ? teal
              : 0x6a9199,
      )
      dot.material.color.copy(m.color)
      dot.material.opacity = l.m[i].fault || l.trip ? 0.64 + 0.35 * Math.sin(l.clock * 11) : 0.46
    }
    // Short dwell after the hand-off, then withdraw through a recessed port.
    const delivered = l.archive[0],
      age = delivered ? l.running - delivered.arrival : 99
    pool.forEach(({ p, lid, status }, k) => {
      let j = l.jobs[k] ?? (k === l.jobs.length && age < 1.21 ? delivered : null)
      p.visible = !!j
      if (!j) return
      p.userData.job = j.id
      p.position.set(j.x, j.y - (j.stage === 7 ? 0.48 * clamp((age - 0.52) / 0.69) : 0), j.z)
      lid.visible = j.stage > 2 || (j.stage === 2 && j.t > 0.5)
      status.color.set(j.pass === undefined ? 0x2999ff : j.pass ? teal : 0xff3020)
    })
    optics.render(camera, reflect)
    renderer.render(scene, camera)
  }
  return {
    lighting,
    scene,
    renderer,
    camera,
    draw,
    solids,
    targets: [...pool.map((t) => t.p), ...scene.children.filter((o) => o.userData.unit != null)],
  }
}
