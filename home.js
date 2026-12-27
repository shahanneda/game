import * as T from './three.module.min.js'

// Floor plan coordinates are metres right, back and up from the main floor.
// The exterior uses Three's Y-up frame, with negative Z going into the house.
export function buildHome({
  scene,
  sprays,
  box,
  rod,
  put,
  mat,
  bake,
  rand,
  contact,
  fridge,
  oven,
  boards,
  brocade,
  runner,
  quilt,
  marble,
  closet,
  carving,
  linen,
  bark,
  glass,
  obstacles,
}) {
  const top = 2.72,
    H = 2.53,
    pi = Math.PI
  const v = (x, d, h) => new T.Vector3(x, top + h, -d)
  const b = (x, d, h, w, l, t, m, a = 0, r = 0) =>
    box(x, top + h, -d, w, t, l, m, 0, a, 0, Math.min(r, w / 2, l / 2, t / 2))
  const line = (x, d, h, X, D, Y, r, m, r2 = r) =>
    rod(v(x, d, h), v(X, D, Y), r, m, r2)
  const orb = (x, d, h, w, l, t, m, a = 0) =>
    put(new T.SphereGeometry(1, 12, 9).scale(w, t, l), m, x, top + h, -d, 0, a)
  const disc = (x, d, h, r, t, m, r2 = r) =>
    line(x, d, h, x, d, h + t, r, m, r2)
  const shade = (x, d, w, l, h = 0.009) => contact(x, -d, w, l, h + top)
  function solid(x, d, w, l, pad = 0.17) {
    obstacles.push([
      x - w / 2 - pad,
      x + w / 2 + pad,
      -d - l / 2 - pad,
      -d + l / 2 + pad,
    ])
  }
  function slab(x1, x2, d1, d2, y1, y2, m) {
    b((x1 + x2) / 2, (d1 + d2) / 2, (y1 + y2) / 2, x2 - x1, d2 - d1, y2 - y1, m)
  }
  const paint = 0xf5efe4,
    white = 0xfefdf9,
    cream = 0xefe1ce,
    walnut = 0x653d28,
    bronze = 0xbd935b,
    dark = 0x21232a,
    ink = 0x111219
  const chrome = mat(0xbfc1c3, null, { metalness: 0.8, roughness: 0.24 }),
    brass = mat(0xe0b264, null, { metalness: 0.69, roughness: 0.22 })
  const rail = mat(0x99d1e2, null, {
    transparent: true,
    opacity: 0.14,
    roughness: 0.08,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const glow = new T.MeshBasicMaterial({ color: new T.Color(3.8, 3.46, 2.95) })
  const floor = mat(0xf8f6ee, boards, {
    roughness: 0.56,
    bumpMap: boards,
    bumpScale: 0.015,
  })
  floor.size = 2.1
  const quartz = mat(0xfdfdfc, marble, { roughness: 0.23 })
  quartz.size = 1.9
  const silk = mat(0xffefdb, brocade, { bumpMap: brocade, bumpScale: 0.018 })
  const rosy = mat(0xffefdf, quilt, { bumpMap: quilt, bumpScale: 0.049 })
  const carpet = mat(0xe8d3b7, runner, { roughness: 1 })
  const lit = (x, d, h, power, dist, color = 0xffedcf) => {
    const light = new T.PointLight(color, power, dist, 2)
    light.position.copy(v(x, d, h))
    scene.add(light)
    return light
  }
  // Batched housings for the recessed lights. Only the major pools of light need point sources.
  function down(x, d) {
    disc(x, d, H - 0.028, 0.082, 0.025, white)
    disc(x, d, H - 0.032, 0.055, 0.006, glow)
  }
  function wall(x1, x2, d1, d2) {
    slab(x1, x2, d1, d2, 0, H, paint)
    slab(x1 - 0.016, x2 + 0.016, d1 - 0.016, d2 + 0.016, 0, 0.096, white)
    solid((x1 + x2) / 2, (d1 + d2) / 2, x2 - x1, d2 - d1)
  }
  // A hollow shell, including a proper stairwell cutout instead of a floor across the stairs.
  slab(0.22, 4.79, 0.1, 3.19, -0.11, 0, floor)
  slab(-4.8, -2.58, 3.18, 6.78, -0.13, 0, floor)
  slab(-0.12, 4.8, 3.18, 6.78, -0.13, 0, floor)
  slab(-4.8, 4.8, 6.78, 16.07, -0.13, 0, floor)
  slab(-4.8, 4.8, 3.14, 16.08, H, H + 0.07, paint)
  slab(0.18, 4.78, 0.09, 3.16, H, H + 0.07, paint)
  for (const side of [-1, 1])
    wall(side * 4.74 - 0.045, side * 4.74 + 0.045, 3.18, 16.07)
  wall(-4.79, 4.79, 15.97, 16.07)
  wall(0.18, 4.76, 0.1, 0.19)
  wall(0.17, 0.25, 0.12, 3.22)
  wall(4.65, 4.74, 0.1, 3.24)
  wall(-4.78, -2.57, 3.2, 3.29)
  solid(2.45, 0.04, 4.7, 0.22)
  solid(-3.34, 3.15, 3.06, 0.16)
  solid(-0.24, 3.15, 0.78, 0.16)
  solid(-0.332, 3.829, 0.142, 1.297)
  solid(-1.94, 1.06, 0.11, 3.92)
  solid(-0.055, 1.06, 0.11, 3.92)
  // The glazing on the door faces the porch. Hinge on the right when entering.
  bake(scene)
  const entrance = new T.Group()
  entrance.position.set(-0.405, 1.37, -3.105)
  function panel(x, h, z, w, t, l, m) {
    box(x, h, z, w, t, l, m)
  }
  for (const x of [-0.064, -1.118]) panel(x, 1.08, 0, 0.128, 2.16, 0.078, white)
  panel(-0.59, 0.284, 0, 0.96, 0.568, 0.078, white)
  panel(-0.59, 2.072, 0, 0.96, 0.176, 0.078, white)
  panel(
    -0.59,
    1.27,
    0,
    0.942,
    1.416,
    0.023,
    mat(0x566370, null, {
      roughness: 0.38,
      metalness: 0.15,
      opacity: 0.78,
      transparent: true,
    }),
  )
  for (let j = 0; j < 35; j++)
    panel(-0.59, 0.59 + j * 0.04, 0, 0.94, 0.006, 0.032, 0x7b8385)
  for (let s of [-1, 1]) {
    panel(-1.1, 1.046, s * 0.048, 0.099, 0.28, 0.023, dark)
    panel(-1.1, 1.087, s * 0.064, 0.082, 0.139, 0.016, 0x42474d)
    panel(-1.044, 0.951, s * 0.101, 0.161, 0.039, 0.046, chrome)
    panel(-1.1, 0.944, s * 0.074, 0.042, 0.045, 0.077, chrome)
    panel(-0.59, 0.284, s * 0.041, 0.85, 0.36, 0.02, paint)
  }
  bake(entrance)
  entrance.traverse((o) => {
    o.castShadow = false
  })
  scene.add(entrance)
  b(-1, 3.14, 0.9, 1.65, 0.14, 0.18, white)
  for (let x of [-1.62, -0.354]) b(x, 3.14, -0.275, 0.073, 0.16, 2.2, white)
  b(-1.72, 3.135, -0.28, 0.17, 0.15, 2.18, cream)
  b(-1.715, 3.14, 0.02, 0.103, 0.172, 1.46, glass)
  slab(-2.59, -1.8, 3.17, 3.27, -1.38, H, paint)
  slab(-0.33, 0.2, 3.17, 3.27, -1.38, H, paint)
  slab(-1.8, -0.32, 3.17, 3.27, 0.86, H, paint)
  // Lower landing, patterned entry mat, shoe cabinet, footwear and tennis bag.
  slab(-2.59, -0.12, 3.07, 4.51, -1.53, -1.36, quartz)
  slab(-2.63, -2.55, 3.22, 6.8, -2.78, H, paint)
  solid(-2.59, 4.94, 0.08, 3.65)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 3; j++) {
      let x = -1.72 + i * 0.244,
        d = 3.42 + j * 0.29
      b(
        x,
        d,
        -1.35,
        0.245,
        0.29,
        0.015,
        [0x8a7761, 0x493b31, 0xbba58e][(i + j) % 3],
      )
      b(x, d, -1.34, 0.123, 0.195, 0.009, 0xd6c6a6)
      b(x, d, -1.332, 0.083, 0.146, 0.008, 0x625045)
    }
  b(-2.37, 3.77, -0.58, 0.3, 0.81, 1.54, white)
  for (let i = 0; i < 4; i++) {
    b(-2.207, 3.77, -1.14 + i * 0.373, 0.029, 0.789, 0.359, paint)
    b(-2.19, 3.77, -1.01 + i * 0.373, 0.018, 0.154, 0.029, dark)
  }
  solid(-2.38, 3.77, 0.32, 0.8)
  for (let i = 0; i < 5; i++)
    for (let s of [-1, 1]) {
      const x = (i < 3 ? -0.335 : -1.94) + s * 0.061,
        d = 3.46 + (i % 3) * 0.355,
        c = [cream, dark, 0xa7a5a2, ink, 0xc59b7a][i]
      b(x, d, -1.327, 0.106, 0.253, 0.043, 0x706457, 0.14, 0.02)
      orb(x, d + 0.032, -1.28, 0.052, 0.095, 0.046, c, 0.14)
      b(
        x,
        d + 0.012,
        -1.247,
        0.1,
        0.065,
        0.024,
        c === dark ? white : c,
        0.14,
        0.012,
      )
    }
  // Wall hooks and the small entry shelf.
  b(-2.39, 3.744, 0.232, 0.33, 1.022, 0.062, white)
  for (let d of [3.45, 3.71, 3.99]) {
    b(-2.45, d, 0.333, 0.105, 0.14, 0.16, d < 3.5 ? walnut : dark, 0, 0.023)
    line(-2.543, d, 0.634, -2.457, d, 0.644, 0.013, chrome)
  }
  b(-2.32, 4.5, -0.975, 0.32, 0.2, 0.92, dark, 0.2, 0.084)
  for (const x of [-2.45, -2.21])
    b(x, 4.38, -0.99, 0.044, 0.067, 0.83, 0xe34112, 0, 0.02)
  // Eight risers to the main level. The shorter flight beside it ends at the unfilmed lower hall.
  for (let i = 0; i < 8; i++) {
    let d = 4.515 + i * 0.283,
      h = -1.36 + (i + 1) * 0.17
    slab(-1.63, -0.12, d, d + 0.284, -2.74, h, floor)
    b(-0.875, d + 0.131, h, 1.525, 0.314, 0.026, floor)
    b(-0.875, d - 0.018, h - 0.017, 1.53, 0.022, 0.035, 0xb4a99b)
    slab(-2.55, -1.64, d, d + 0.284, -2.92, -1.36 - (i + 1) * 0.155, floor)
  }
  slab(-2.55, -1.64, 6.78, 7.92, -2.8, -2.6, floor)
  slab(-2.6, -1.62, 7.91, 8.03, -2.78, 0, paint)
  b(-2.1, 7.91, -1.52, 0.8, 0.063, 2.13, white)
  b(-2.1, 7.87, -1.52, 0.66, 0.016, 1.86, 0xc9c3ba)
  solid(-2.11, 6.73, 0.96, 0.17)
  slab(-1.69, -1.6, 5.31, 6.8, -2.72, H, paint)
  solid(-1.647, 5.64, 0.092, 2.28)
  slab(-2.58, -1.63, 6.77, 6.86, 0, H, paint)
  solid(-2.11, 6.8, 1.05, 0.14)
  // Clear stair guards with metal shoe fittings and continuous stainless caps.
  slab(-0.19, -0.12, 3.22, 6.78, -1.45, 0, paint)
  solid(-0.155, 4.97, 0.11, 3.51)
  b(-0.15, 4.92, 0.45, 0.023, 3.41, 0.85, rail)
  b(-0.15, 4.95, 0.91, 0.062, 3.55, 0.054, chrome)
  for (let d of [3.3, 4.4, 5.5, 6.62]) {
    b(-0.15, d, 0.084, 0.061, 0.066, 0.175, chrome)
    b(-0.15, d, 0.46, 0.025, 0.025, 0.89, chrome)
  }
  line(-1.53, 4.49, -0.47, -1.53, 6.77, 0.9, 0.033, chrome)
  line(-1.53, 6.77, 0.9, -1.53, 6.89, 0.9, 0.033, chrome)
  line(-1.68, 4.5, -0.53, -1.68, 6.71, -1.83, 0.031, chrome)
  box(-1.646, 2.72 - 0.665, -4.897, 0.026, 0.83, 0.91, rail, 0.54)
  // Winter coats and the cream cover hanging over the glass rail.
  for (const [d, length, m, h] of [
    [3.77, 0.94, linen, 0.65],
    [4.315, 0.451, dark, 0.82],
    [4.782, 0.486, 0x19304c, 0.64],
  ]) {
    b(-0.15, d, 0.934, 0.186, length, 0.091, m, 0, 0.044)
    for (let j = 0; j < 21; j++) {
      const t = (j + 0.5) / 21
      const depth = h + 0.058 * Math.sin(t * 6.1) + 0.031 * Math.cos(t * 11)
      b(
        -0.236 + 0.017 * Math.cos(t * 23.6),
        d + (t - 0.5) * length,
        0.932 - depth / 2,
        0.044,
        length / 20,
        depth,
        m,
      )
    }
  }
  b(-0.15, 6.74, 1.26, 0.15, 0.15, 2.52, white)
  // Pendant with staggered glass shades above both flights.
  line(-1.36, 4.22, H, -1.36, 4.22, 0.76, 0.016, chrome)
  disc(-1.36, 4.22, 2.48, 0.118, 0.05, chrome)
  for (let i = 0; i < 5; i++) {
    let a = i * 2.4,
      x = -1.36 + 0.147 * Math.cos(a),
      d = 4.22 + 0.147 * Math.sin(a),
      h = 0.81 + i * 0.231
    line(-1.36, 4.22, h, x, d, h, 0.022, chrome)
    orb(x, d, h, 0.107, 0.107, 0.102, rail)
    orb(x, d, h, 0.037, 0.037, 0.039, glow)
  }
  lit(-1, 4.53, 1.18, 8, 4.8)
  bake(scene)
  // The jamb stays clear while the player approaches from either side.
  let angle = 0
  function tick(dt, x, z) {
    const open = Math.abs(x + 1) < 1.57 && z < -0.97 && z > -5.94
    angle = T.MathUtils.damp(angle, open ? 1 : 0, open ? 16 : 5, dt)
    entrance.rotation.y = -1.59 * angle
  }
  function contains(x, z) {
    const d = -z
    return (
      (x > -4.83 && x < 4.8 && d > 3.105 && d < 16.08) ||
      (x > 0.1 && x < 4.79 && d > 0.1 && d < 3.3)
    )
  }
  function ground(x, z, outside) {
    const d = -z
    if (x > -1.94 && x < -0.05 && d > -1.04 && d < 3.22)
      return T.MathUtils.lerp(outside, 1.36, Math.min(1, (d + 1.04) / 2.4))
    if (x > -2.57 && x < -0.125 && d >= 3.1 && d < 6.78) {
      const run = Math.max(0, (d - 4.48) / 2.3)
      return 1.36 + (x < -1.64 ? -1.24 : 1.36) * run
    }
    if (contains(x, z)) return top
    return outside
  }
  // Zebra blinds and white window casings.
  function windowAt(
    x,
    d,
    w,
    h = 1.49,
    sill = 0.74,
    side = false,
    back = false,
  ) {
    const frame = (u, y, a, l, t, c, p) =>
      b(
        x + (side ? -p : u),
        d + (side ? u : back ? -p : p),
        y,
        side ? l : a,
        side ? a : l,
        t,
        c,
      )
    frame(0, sill + h / 2, w + 0.13, 0.079, h + 0.15, white, 0)
    frame(0, sill + h / 2, w, 0.024, h, glass, 0.048)
    frame(0, sill + h / 2, 0.042, 0.059, h, white, 0.065)
    frame(0, sill, w + 0.22, 0.189, 0.054, white, 0.08)
    const mesh = mat(0xf5f4ee, null, {
      opacity: 0.47,
      transparent: true,
      depthWrite: false,
    })
    frame(0, sill + h * 0.6, w, 0.01, h * 0.83, mesh, 0.094)
    for (let i = 0; i < 10; i++)
      frame(
        0,
        sill + h - 0.045 - i * h * 0.082,
        w,
        0.018,
        h * 0.051,
        cream,
        0.107,
      )
    frame(0, sill + h + 0.031, w + 0.14, 0.12, 0.11, white, 0.112)
  }
  windowAt(2.45, 0.23, 3.44, 1.66, 0.66)
  windowAt(4.668, 0.89, 0.91, 1.61, 0.66, true)
  windowAt(4.667, 8.38, 1.01, 1.31, 0.85, true)
  windowAt(4.666, 10.72, 1.52, 1.21, 1.07, true)
  for (let x of [0.91, 2.61, 4.24])
    for (let d of [1.41, 3.57, 5.78, 7.8, 9.71, 11.6, 13.36, 15.33]) down(x, d)
  lit(2.22, 2.81, 2.31, 8.8, 5.6)
  lit(2.37, 7.58, 2.34, 9, 5.3)
  lit(2.66, 11.49, 2.34, 9, 5.2)
  lit(2.74, 14.63, 2.34, 7.8, 4.8)
  solid(0.77, 3.11, 1.01, 3.11)
  solid(2.36, 0.773, 2.3, 1.06)
  solid(2.38, 2.76, 1, 1.58)
  solid(4.43, 3.09, 0.68, 3.19)
  solid(4.37, 6.43, 0.705, 1.78)
  solid(3.33, 6.43, 0.37, 1.03)
  solid(4.04, 0.81, 0.78, 0.76)
  b(2.14, 5.27, 0.018, 1.4, 2.24, 0.03, carpet)
  // Framed textile, cushions and a draped throw behind the entry.
  for (const [w, t, m, x] of [
    [1.44, 1.13, walnut, 0.288],
    [1.351, 1.05, brass, 0.307],
    [1.23, 0.93, 0xffefd6, 0.324],
    [1.07, 0.86, carpet, 0.337],
  ])
    b(x, 2.22, 1.65, w, 0.028, t, m, pi / 2)
  for (let i = 0; i < 4; i++)
    b(
      0.78,
      1.95 + i * 0.706,
      0.85,
      0.233,
      0.55,
      0.52,
      i % 2 ? silk : rosy,
      -0.35,
      0.102,
    )
  b(0.51, 3.51, 1.104, 0.32, 0.83, 0.094, 0x283e51, 0.08, 0.04)
  b(0.32, 3.49, 0.86, 0.068, 0.801, 0.54, 0x283e51)
  // Decorated fir by the guard, with a low wooden stool.
  const fir = mat(0x09221a),
    needles = mat(0x1a4437)
  const foliage = mat(0x53925d, sprays, { side: T.DoubleSide, alphaTest: 0.43 })
  const twinkle = new T.MeshBasicMaterial({ color: new T.Color(7, 3.99, 1.3) })
  const treeX = 0.58,
    treeD = 5.57
  solid(treeX, treeD, 0.9, 0.91)
  disc(treeX, treeD, 0.02, 0.21, 0.61, bark, 0.073)
  const baubles = [
    mat(0xce1d19, null, { metalness: 0.53, roughness: 0.18 }),
    chrome,
    brass,
    mat(0xf0e9df),
  ]
  for (let i = 0; i < 13; i++) {
    const h = 0.29 + i * 0.14,
      r = 0.55 - 0.038 * i
    disc(treeX, treeD, h, r, 0.36, fir, 0.025)
    for (let j = 0; j < 24; j++) {
      const a = j * 2.4 + i * 0.893,
        rad = r * (0.8 + rand() * 0.25),
        x = treeX + rad * Math.cos(a),
        d = treeD + rad * Math.sin(a)
      const end = h + rand() * 0.11
      line(
        x,
        d,
        end,
        treeX + rad * 0.45 * Math.cos(a),
        treeD + rad * 0.45 * Math.sin(a),
        h + 0.19,
        0.009,
        j % 2 ? fir : needles,
        0.072,
      )
      const branch = new T.PlaneGeometry(0.13 + r * 0.37, 0.16 + r * 0.43)
      branch.rotateX(-0.65 + rand() * 0.49).rotateY(a * 1.8)
      put(branch, foliage, x, top + end + 0.05, -d)
      if (j % 4 === 0)
        orb(x, d, end - 0.014, 0.043, 0.043, 0.048, baubles[(i + j / 4) % 4])
      if (j % 4 === 2) orb(x, d, end, 0.014, 0.014, 0.014, twinkle)
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = (2 * pi * i) / 5
    line(
      treeX,
      treeD,
      2.26,
      treeX + 0.154 * Math.cos(a),
      treeD,
      2.26 + 0.154 * Math.sin(a),
      0.075,
      chrome,
      0.002,
    )
  }
  shade(treeX, treeD, 1.6, 1.6)
  b(0.43, 6.32, 0.446, 0.404, 0.4, 0.05, 0xd4a169, 0, 0.02)
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      b(0.43 + 0.16 * i, 6.32 + 0.16 * j, 0.21, 0.056, 0.06, 0.43, 0xb47a43)
  solid(0.43, 6.32, 0.38, 0.38)
  // Dining suite and the carved, glass-topped table seen beyond the piano.
  const chairs = mat(0xbebdc2, brocade, { bumpMap: brocade, bumpScale: 0.01 })
  const clear = mat(0x9db8bd, null, {
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    roughness: 0.12,
    metalness: 0.21,
  })
  function chair(x, d, a, colour = chairs) {
    const part = (u, f, h, w, l, t, c, r = 0.024) =>
      b(
        x + u * Math.cos(a) - f * Math.sin(a),
        d + u * Math.sin(a) + f * Math.cos(a),
        h,
        w,
        l,
        t,
        c,
        a,
        r,
      )
    for (let s of [-1, 1]) {
      for (let q of [-1, 1])
        part(0.192 * s, 0.19 * q, 0.22, 0.049, 0.05, 0.44, bronze)
      part(0.226 * s, 0.231, 0.815, 0.047, 0.064, 0.683, bronze)
    }
    part(0, 0, 0.477, 0.541, 0.505, 0.125, colour, 0.06)
    part(0, 0.225, 0.842, 0.506, 0.11, 0.707, colour, 0.055)
    part(0, 0.225, 1.18, 0.354, 0.133, 0.113, colour, 0.05)
    shade(x, d, 0.84, 0.76)
  }
  const tx = 2.8,
    td = 8.34
  b(tx, td, 0.803, 1.54, 2.06, 0.042, clear, 0, 0.015)
  b(tx, td, 0.726, 1.37, 1.86, 0.085, mat(0xf7deb1, carving))
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      let x = tx + 0.59 * i,
        d = td + 0.826 * j
      disc(x, d, 0.015, 0.043, 0.72, brass, 0.075)
      orb(x, d, 0.58, 0.11, 0.11, 0.155, brass)
    }
  function plate(x, d, h) {
    disc(x, d, h, 0.116, 0.023, white, 0.153)
    disc(x, d, h + 0.021, 0.126, 0.005, cream)
    b(x + 0.203, d, h + 0.012, 0.018, 0.218, 0.016, chrome)
  }
  for (let j of [-1, 1]) {
    chair(tx, td + j * 1.22, j === 1 ? 0 : pi)
    plate(tx, td + j * 0.787, 0.829)
    for (let i of [-1, 1]) {
      chair(tx + i * 0.951, td + j * 0.498, (-i * pi) / 2)
      plate(tx + i * 0.505, td + j * 0.453, 0.83)
    }
  }
  solid(tx, td, 2.28, 2.81)
  shade(tx, td, 3.1, 3.5)
  function pitcher(x, d, h, c = white) {
    disc(x, d, h, 0.063, 0.166, c, 0.074)
    disc(x, d, h + 0.164, 0.073, 0.033, c, 0.033)
    disc(x, d, h + 0.193, 0.033, 0.066, c)
  }
  function mug(x, d, h, c) {
    disc(x, d, h, 0.036, 0.104, c, 0.046)
    disc(x, d, h + 0.103, 0.04, 0.002, walnut)
    put(
      new T.TorusGeometry(0.031, 0.007, 7, 16),
      c,
      x + 0.05,
      top + h + 0.056,
      -d,
    )
  }
  pitcher(tx + 0.115, td, 0.83, brass)
  for (let j = 0; j < 5; j++)
    mug(
      tx - 0.14 + rand() * 0.22,
      td - 0.4 + j * 0.19,
      0.833,
      j % 2 ? cream : white,
    )
  // The long cream kitchen, facing the patio sliders.
  const offwhite = 0xf4efe2,
    silver = mat(0x9b9d9d, null, { roughness: 0.32, metalness: 0.64 })
  function cabinet(x, d, w, h, l, y, side) {
    b(x, d, y, w, l, h, offwhite)
    const a = side ? pi / 2 : 0
    const front = (u, z, xw, th, hh, c, offset) =>
      b(
        x + (side ? -w / 2 - offset : u),
        d + (side ? u : -l / 2 - offset),
        y + z,
        xw,
        th,
        hh,
        c,
        a,
      )
    const width = side ? l : w
    front(0, 0, width - 0.017, 0.033, h - 0.018, white, 0.016)
    front(0, 0, width - 0.107, 0.016, h - 0.119, offwhite, 0.033)
    front(width / 2 - 0.093, -h * 0.21, 0.017, 0.03, 0.19, chrome, 0.068)
  }
  solid(4.39, 12.57, 0.79, 6.54)
  b(4.67, 12.1, 1.38, 0.064, 5.5, 0.93, quartz)
  for (let j = 0; j < 9; j++) {
    const d = 9.61 + j * 0.53
    cabinet(4.39, d, 0.59, 0.84, 0.526, 0.46, true)
    if (j !== 2 && j !== 3 && j !== 5 && j !== 6)
      cabinet(4.492, d, 0.35, 0.91, 0.529, 2.02, true)
  }
  // Worktop split around a double sink
  for (const [a, c] of [
    [9.32, 10.23],
    [11.22, 14.16],
  ])
    b(4.38, (a + c) / 2, 0.92, 0.744, c - a, 0.079, quartz)
  for (const x of [4.08, 4.655]) b(x, 10.725, 0.92, 0.155, 1, 0.079, quartz)
  for (let i of [-1, 1]) {
    b(4.377, 10.723 + i * 0.244, 0.889, 0.43, 0.476, 0.045, chrome)
    b(4.377, 10.723 + i * 0.244, 0.916, 0.387, 0.43, 0.02, 0x53616b, 0, 0.01)
  }
  line(4.632, 10.73, 0.955, 4.632, 10.73, 1.27, 0.019, chrome)
  line(4.632, 10.73, 1.27, 4.358, 10.73, 1.27, 0.019, chrome)
  line(4.358, 10.73, 1.27, 4.358, 10.73, 1.18, 0.023, chrome)
  b(4.023, 9.93, 0.483, 0.069, 0.58, 0.8, silver)
  b(3.984, 9.93, 0.819, 0.041, 0.57, 0.071, ink)
  b(4.376, 12.53, 0.972, 0.601, 0.85, 0.047, ink)
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      disc(4.38 + i * 0.133, 12.53 + j * 0.211, 0.997, 0.106, 0.022, chrome)
  disc(4.359, 12.736, 1.02, 0.123, 0.153, silver)
  disc(4.359, 12.736, 1.169, 0.127, 0.02, chrome)
  disc(4.359, 12.736, 1.182, 0.038, 0.03, ink)
  b(4.398, 12.53, 1.744, 0.671, 0.94, 0.115, silver)
  b(4.53, 12.53, 2.17, 0.321, 0.445, 0.75, silver)
  b(4.202, 12.53, 1.68, 0.208, 0.63, 0.012, glow)
  cabinet(4.375, 14.364, 0.69, 2.48, 0.774, 1.25, true)
  for (let i of [0, 1])
    b(
      3.958,
      14.36,
      0.818 + i * 0.605,
      0.734,
      0.096,
      0.59,
      mat(white, oven, { roughness: 0.31 }),
      pi / 2,
    )
  b(4.346, 15.275, 1.11, 0.78, 1.0, 2.21, silver, 0, 0.045)
  b(
    3.937,
    15.275,
    1.115,
    0.976,
    0.048,
    2.162,
    mat(white, fridge, { roughness: 0.36 }),
    pi / 2,
  )
  for (let s of [-1, 1])
    b(3.884, 15.275 + s * 0.06, 1.32, 0.05, 0.026, 0.84, chrome)
  b(3.884, 15.275, 0.508, 0.044, 0.847, 0.026, chrome)
  // Cupboard mouldings, utensil crock and a wooden knife block
  for (let d of [9.61, 10.14, 11.73, 13.32, 13.85]) {
    b(4.484, d, 2.498, 0.44, 0.534, 0.059, cream)
    b(4.484, d, 1.56, 0.44, 0.534, 0.044, cream)
    b(4.292, d, 1.538, 0.051, 0.49, 0.01, glow)
  }
  b(4.509, 12.028, 1.04, 0.192, 0.166, 0.18, walnut, 0, 0.01)
  for (let i = 0; i < 4; i++) {
    b(4.504, 11.976 + i * 0.035, 1.183, 0.034, 0.021, 0.117, ink)
    disc(4.56, 11.272 + i * 0.017, 1.014, 0.008, 0.239, walnut)
  }
  disc(4.56, 11.297, 0.953, 0.066, 0.141, white)
  // Peninsula with open shelves, kitchen cart and small appliances
  b(1.25, 12.82, 0.876, 1.14, 4.09, 0.113, quartz)
  solid(1.25, 12.82, 1.14, 4.09)
  for (let i = 0; i < 4; i++) {
    b(1.28, 11.25 + i, 0.408, 0.914, 0.94, 0.818, offwhite)
    for (let j = 0; j < 3; j++) {
      b(1.75, 11.25 + i, 0.18 + j * 0.259, 0.062, 0.934, 0.24, white)
      b(1.808, 11.25 + i, 0.21 + j * 0.259, 0.033, 0.393, 0.018, chrome)
    }
  }
  b(1.295, 10.743, 0.42, 0.521, 0.069, 0.796, silver)
  b(1.295, 10.698, 0.728, 0.518, 0.038, 0.051, ink)
  b(2.162, 13.76, 0.48, 0.501, 0.487, 0.15, cream, 0, 0.05)
  b(2.42, 13.76, 0.75, 0.084, 0.506, 0.551, cream, 0, 0.04)
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      b(2.16 + i * 0.18, 13.76 + j * 0.18, 0.24, 0.067, 0.067, 0.48, walnut)
  solid(2.2, 13.76, 0.46, 0.52)
  const runnerMat = mat(0xb2bec8, runner)
  for (const d of [10.28, 12.74, 15.04]) {
    b(3.452, d, 0.023, 0.763, 1.733, 0.031, 0x514d4b)
    b(3.452, d, 0.038, 0.694, 1.656, 0.008, runnerMat)
  }
  b(1.03, 12.25, 1.107, 0.41, 0.45, 0.34, 0x252b32, 0, 0.03)
  b(1.247, 12.25, 1.106, 0.055, 0.396, 0.256, silver)
  for (let i = 0; i < 4; i++) {
    const x = 1.08 + 0.16 * i
    b(
      x,
      14,
      1.038,
      0.049,
      0.35,
      0.208,
      [0x4a5847, 0xbf935b, 0x854430, 0x343950][i],
      0,
      0.007,
    )
  }
  for (let i = 0; i < 18; i++) {
    const x = i < 10 ? 4.33 + rand() * 0.2 : 0.773 + rand() * 0.52
    const d =
      i < 5
        ? 11.36 + i * 0.135
        : i < 10
          ? 13.06 + (i - 5) * 0.167
          : 11 + (i - 10) * 0.163
    const c = [cream, 0x476799, 0x72855b, 0xaa3a19, white][i % 5]
    if (i % 3) pitcher(x, d, i < 10 ? 0.96 : 0.936, c)
    else mug(x, d, i < 10 ? 0.96 : 0.936, c)
  }
  b(1.29, 13.23, 0.95, 0.46, 0.6, 0.035, 0xcdab7a)
  for (let i = 0; i < 5; i++)
    orb(
      1.27 + rand() * 0.17,
      13.01 + rand() * 0.41,
      1.022,
      0.051,
      0.051,
      0.058,
      i % 2 ? 0xd87c22 : 0x9d2015,
    )
  // Slider, dark glass and storage boxes against the back wall
  const slider = mat(0x202830, null, { roughness: 0.095, metalness: 0.7 })
  b(2.408, 15.87, 1.15, 2.95, 0.048, 2.3, slider)
  for (let i = 0; i < 4; i++)
    b(1.01 + i * 0.94, 15.818, 1.15, 0.066, 0.08, 2.33, white)
  for (let i = 0; i < 7; i++)
    b(3.22 + i * 0.088, 15.736, 1.131, 0.077, 0.038, 2.22, paint, 0.27)
  // Open shelf, woven baskets and potted plants beside the sliding door.
  for (let x of [0.482, 1.128]) b(x, 15.32, 0.549, 0.042, 0.637, 1.099, white)
  for (let i = 0; i < 3; i++) {
    b(0.805, 15.32, 0.159 + i * 0.37, 0.56, 0.58, 0.301, 0xc29e73)
    b(0.805, 15.32, 0.331 + i * 0.37, 0.611, 0.604, 0.061, white)
    for (let j = 0; j < 11; j++)
      b(
        1.086,
        15.32,
        0.032 + i * 0.37 + j * 0.024,
        0.013,
        0.567,
        0.007,
        0x9a7554,
      )
    b(1.094, 15.32, 0.205 + i * 0.37, 0.02, 0.124, 0.024, walnut)
  }
  solid(0.81, 15.32, 0.52, 0.6)
  bake(scene)
  // Bedroom wing. Hinged leaves rest open against their jambs.
  function door(x, d, a = 0, hinge = 1) {
    const piece = (u, f, y, w, l, h, m, r = 0) =>
      b(
        x + u * Math.cos(a) - f * Math.sin(a),
        d + u * Math.sin(a) + f * Math.cos(a),
        y,
        w,
        l,
        h,
        m,
        a,
        r,
      )
    for (let s of [-1, 1]) piece(s * 0.52, 0, 1.056, 0.082, 0.162, 2.112, white)
    piece(0, 0, 2.138, 1.13, 0.165, 0.08, white)
    piece(0, 0, 2.346, 1.06, 0.108, 0.361, paint)
    piece(0.491 * hinge, 0.474, 1.045, 0.042, 0.94, 2.09, white)
    for (const y of [0.462, 1.534]) {
      piece(0.461 * hinge, 0.47, y, 0.026, 0.769, 0.813, paint)
      piece(0.446 * hinge, 0.47, y, 0.011, 0.687, 0.731, white)
    }
    piece(0.416 * hinge, 0.803, 0.987, 0.111, 0.055, 0.067, chrome, 0.023)
    const sideways = Math.abs(Math.sin(a)) > 0.5
    solid(
      x + 0.495 * hinge * Math.cos(a) - 0.46 * Math.sin(a),
      d + 0.495 * hinge * Math.sin(a) + 0.46 * Math.cos(a),
      sideways ? 0.89 : 0.04,
      sideways ? 0.04 : 0.89,
      0.105,
    )
  }
  wall(-4.78, -4.46, 6.78, 6.89)
  wall(-3.42, -2.58, 6.78, 6.89)
  door(-3.94, 6.84, pi, -1)
  wall(-4.78, -2.12, 8.19, 8.31)
  wall(-0.94, 0.44, 8.19, 8.31)
  wall(0.32, 0.44, 8.29, 15.99)
  // Outlets, paper roll and a hanging towel along the kitchen work surface.
  for (let d of [11.54, 13.67]) {
    b(0.457, d, 1.148, 0.031, 0.102, 0.167, white)
    for (let y of [1.115, 1.185])
      for (let j of [-1, 1])
        b(0.478, d + 0.014 * j, y, 0.008, 0.006, 0.019, dark)
  }
  disc(0.748, 13.24, 0.946, 0.073, 0.264, white)
  disc(0.748, 13.24, 1.206, 0.023, 0.014, walnut)
  b(1.861, 12.695, 0.633, 0.061, 0.327, 0.384, 0x424e5d, 0, 0.026)
  for (let i = 0; i < 3; i++)
    b(1.893, 12.695, 0.482 + i * 0.018, 0.007, 0.317, 0.011, cream)
  wall(-2.19, -2.08, 8.25, 8.935)
  wall(-2.19, -2.08, 9.975, 12.14)
  door(-2.135, 9.455, pi / 2, -1)
  wall(-0.967, -0.858, 8.25, 9.348)
  wall(-0.967, -0.858, 10.388, 12.14)
  door(-0.912, 9.868, -pi / 2, 1)
  wall(-4.76, -2.05, 12.1, 12.21)
  wall(-1.01, 0.34, 12.1, 12.21)
  door(-1.53, 12.155, 0, -1)
  wall(-3.02, -2.92, 12.16, 12.69)
  wall(-3.02, -2.92, 13.73, 15.99)
  door(-2.97, 13.21, pi / 2, 1)
  // Small framed print, thermostats, switches and the upright vacuum at the hall entrance.
  b(-0.359, 8.139, 1.553, 0.272, 0.04, 0.354, walnut)
  b(-0.359, 8.116, 1.553, 0.24, 0.014, 0.319, white)
  b(-0.359, 8.105, 1.553, 0.192, 0.012, 0.247, mat(0x8093af, carving))
  for (let x of [-0.641, -2.348, -3.083]) {
    b(x, 8.169, 1.19, 0.087, 0.023, 0.122, white)
    b(x, 8.151, 1.19, 0.044, 0.017, 0.069, cream)
  }
  disc(-0.84, 7.45, H - 0.052, 0.086, 0.044, cream)
  disc(-0.84, 7.45, H - 0.056, 0.062, 0.018, white)
  const lime = 0x9eae33
  b(-1.926, 8.785, 0.069, 0.247, 0.33, 0.108, dark, 0, 0.037)
  b(-1.926, 8.633, 0.069, 0.213, 0.034, 0.044, lime)
  disc(-1.926, 8.83, 0.115, 0.084, 0.308, dark)
  disc(-1.926, 8.83, 0.422, 0.091, 0.245, silver)
  disc(-1.926, 8.83, 0.668, 0.089, 0.038, lime)
  line(-1.931, 8.849, 0.639, -1.931, 8.962, 1.131, 0.026, ink)
  line(-1.931, 8.962, 1.131, -1.931, 8.83, 1.116, 0.033, lime)
  solid(-1.936, 8.789, 0.211, 0.359, 0.109)
  // Hallway linen cupboards, hardware and exercise bar
  for (let i = 0; i < 2; i++) {
    b(-4.608, 7.17 + i * 0.535, 1.1, 0.138, 0.519, 2.2, white)
    b(-4.529, 7.17 + i * 0.535, 1.1, 0.025, 0.398, 1.993, paint)
    orb(-4.489, 7.38 + i * 0.122, 1, 0.032, 0.04, 0.04, chrome)
  }
  line(-2.11, 8.24, 2.053, -0.95, 8.24, 2.053, 0.029, ink)
  for (let x of [-4.04, -1.68]) down(x, 7.47)
  for (let d of [9.46, 11.56]) down(-1.513, d)
  lit(-1.65, 7.45, 2.19, 6.2, 3.4)
  lit(-1.5, 10.58, 2.17, 5.8, 3.7)
  for (let d of [4.41, 5.96]) down(-3.65, d)
  for (let d of [9.13, 11.21]) down(-3.44, d)
  for (let x of [-3.81, -2.067, -0.44]) for (let d of [13.06, 15.28]) down(x, d)
  lit(-3.64, 5.03, 2.18, 6.6, 3.17)
  lit(-3.55, 10.45, 2.18, 6.8, 3.33)
  lit(-1.27, 14.13, 2.15, 8.7, 4.3)
  function bed(x, d, width, duvet, dir = 1) {
    b(x, d, 0.238, width, 2.08, 0.375, dir === 1 ? cream : dark, 0, 0.054)
    b(
      x,
      d + dir * 0.992,
      0.648,
      width,
      0.128,
      1.06,
      dir === 1 ? linen : ink,
      0,
      0.042,
    )
    b(x, d, 0.472, width, 1.964, 0.227, linen, 0, 0.105)
    // A continuous quilt with soft, uneven folds falling over the mattress.
    const cover = new T.PlaneGeometry(width + 0.49, 1.93, 56, 68)
    const points = cover.attributes.position
    for (let i = 0; i < points.count; i++) {
      const u = points.getX(i),
        v = points.getY(i)
      const edge = Math.max(0, Math.abs(u) - width * 0.5 + 0.049)
      const foot = Math.max(0, -v - 0.754)
      const folds =
        0.009 * Math.sin(29 * u + 3 * Math.sin(v * 5)) +
        0.013 * Math.cos(14 * v + 5 * u) +
        0.006 * Math.sin(26 * v - 9 * u)
      const side = Math.sign(u) * (edge - 0.097 * Math.tanh(10 * edge))
      points.setXYZ(
        i,
        u - side,
        0.699 + folds - Math.hypot(edge, foot) * 0.94,
        -dir * (v + 0.68 * foot),
      )
    }
    cover.computeVertexNormals()
    const fabric = duvet.clone()
    fabric.side = T.DoubleSide
    put(cover, fabric, x, top, -d + 0.158 * dir)
    b(x, d + 0.471 * dir, 0.694, width + 0.024, 0.261, 0.111, duvet, 0, 0.05)
    for (let i of [-1, 1])
      b(
        x + i * width * 0.224,
        d + dir * 0.746,
        0.674,
        width * 0.46,
        0.397,
        0.231,
        i === 1 ? linen : rosy,
        0.08 * i,
        0.111,
      )
    solid(x, d, width, 2.01)
    shade(x, d, width * 1.62, 3.3)
  }
  function monitor(x, d, h, w, a = 0) {
    const add = (u, y, W, t, c, offset = 0.032) =>
      b(
        x + u * Math.cos(a) + offset * Math.sin(a),
        d + u * Math.sin(a) - offset * Math.cos(a),
        y,
        W,
        0.011,
        t,
        c,
        a,
      )
    b(x, d, h, w, 0.057, w * 0.59, ink, a, 0.022)
    add(0, h, w - 0.044, w * 0.54, 0x17263b)
    for (let j = 0; j < 13; j++) {
      const len = w * (0.13 + rand() * 0.45)
      add(
        -w * 0.34 + len * 0.5,
        h + w * (0.22 - 0.034 * j),
        len,
        0.008,
        [0x77a19f, 0x647e9b, 0xc08a6a][j % 3],
        0.042,
      )
    }
    b(x, d, h - 0.201, 0.047, 0.048, 0.373, ink)
    b(x, d, h - 0.33, 0.28, 0.176, 0.022, ink, a)
  }
  function desk(x, d, a) {
    b(x, d, 0.738, 1.01, 0.495, 0.078, white, a, 0.014)
    for (let i of [-1, 1])
      b(
        x + i * 0.431 * Math.cos(a),
        d + i * 0.431 * Math.sin(a),
        0.368,
        0.067,
        0.449,
        0.736,
        white,
        a,
      )
    monitor(x, d, 1.105, 0.643, a)
    b(
      x + 0.135 * Math.sin(a),
      d - 0.135 * Math.cos(a),
      0.792,
      0.45,
      0.135,
      0.022,
      ink,
      a,
    )
    solid(x, d, a ? 0.48 : 1, a ? 1 : 0.48)
  }
  function bookshelf(x, d, w) {
    b(x, d, 1.01, w, 0.314, 2.02, walnut)
    for (let j = 0; j < 6; j++) {
      b(x, d - 0.173, 0.308 + j * 0.293, w, 0.065, 0.25, 0x352d2d)
      for (let i = 0; i < 10; i++) {
        const h = 0.145 + 0.09 * rand()
        b(
          x + (i - 4.5) * w * 0.088,
          d - 0.218,
          0.183 + j * 0.293 + h / 2,
          w * 0.081,
          0.104,
          h,
          [0x7a2c27, 0x404e6d, 0xb99c65, cream, 0x496655][
            Math.floor(rand() * 5)
          ],
        )
      }
    }
  }
  // Two workstations, guitar, instrument keyboard and beds from the two smaller rooms.
  bed(-3.149, 4.445, 0.962, linen, -1)
  windowAt(-3.624, 3.321, 1.436, 1.07, 1.16)
  desk(-4.439, 4.142, pi / 2)
  b(-4.51, 5.52, 1.036, 0.221, 1.19, 2.072, white)
  b(-4.387, 5.52, 1.16, 1.068, 0.033, 1.68, mat(white, closet), pi / 2)
  b(-3.178, 6.682, 1.5, 0.718, 0.031, 0.345, 0x223047)
  bed(-4.126, 10.86, 1.013, silk, 1)
  b(-3.46, 10.658, 0.022, 1.864, 2.405, 0.018, carpet)
  desk(-2.882, 11.785, 0)
  bookshelf(-3.49, 12.016, 0.41)
  // Desk chairs, keyboards, casters, mice and cables
  function taskChair(x, d, a) {
    const part = (u, f, h, w, l, t, c, r = 0) =>
      b(
        x + u * Math.cos(a) - f * Math.sin(a),
        d + u * Math.sin(a) + f * Math.cos(a),
        h,
        w,
        l,
        t,
        c,
        a,
        r,
      )
    disc(x, d, 0.058, 0.037, 0.388, chrome)
    part(0, 0, 0.453, 0.456, 0.424, 0.097, dark, 0.046)
    part(0, -0.201, 0.687, 0.051, 0.036, 0.45, ink)
    part(0, -0.203, 0.856, 0.448, 0.087, 0.49, dark, 0.042)
    for (let i = 0; i < 5; i++) {
      const f = (i * 2 * pi) / 5,
        u = x + 0.223 * Math.sin(f),
        z = d + 0.223 * Math.cos(f)
      line(x, d, 0.146, u, z, 0.07, 0.018, dark)
      orb(u, z, 0.052, 0.04, 0.033, 0.04, ink)
    }
    for (let i of [-1, 1]) {
      part(i * 0.217, -0.035, 0.54, 0.025, 0.029, 0.207, ink)
      part(i * 0.217, -0.035, 0.641, 0.043, 0.245, 0.037, dark, 0.017)
    }
    shade(x, d, 0.92, 0.896)
    solid(x, d, 0.427, 0.42, 0.085)
  }
  taskChair(-2.922, 11.202, 0.19)
  taskChair(-3.87, 4.048, -pi / 2)
  for (const [x, d, a] of [
    [-2.882, 11.785, 0],
    [-4.439, 4.142, pi / 2],
  ]) {
    const obj = (u, f, h, w, l, t, m) =>
      b(
        x + u * Math.cos(a) - f * Math.sin(a),
        d + u * Math.sin(a) + f * Math.cos(a),
        h,
        w,
        l,
        t,
        m,
        a,
      )
    obj(0.309, -0.137, 0.8, 0.062, 0.101, 0.041, dark)
    for (let i = -6; i <= 6; i++)
      for (let j = 0; j < 4; j++)
        obj(i * 0.032, -0.183 + j * 0.032, 0.806, 0.027, 0.026, 0.008, 0x353538)
  }
  b(-4.082, 9.41, 0.757, 1.164, 0.342, 0.122, ink)
  for (let i = 0; i < 36; i++) {
    b(-4.604 + i * 0.03, 9.412, 0.834, 0.028, 0.216, 0.047, white)
    if (i % 7 !== 2 && i % 7 !== 6)
      b(-4.59 + i * 0.03, 9.469, 0.869, 0.017, 0.117, 0.035, ink)
  }
  for (let s of [-1, 1])
    b(-4.08 + s * 0.47, 9.413, 0.374, 0.056, 0.255, 0.744, ink)
  solid(-4.08, 9.42, 1.12, 0.34)
  for (const [y, r] of [
    [0.22, 0.178],
    [0.445, 0.144],
  ])
    orb(-4.427, 8.551, y, r, 0.068, r, 0xa26729)
  orb(-4.427, 8.477, 0.377, 0.06, 0.008, 0.06, ink)
  for (let i = 0; i < 6; i++)
    line(
      -4.443 + i * 0.006,
      8.462,
      0.161,
      -4.443 + i * 0.006,
      8.512,
      1.09,
      0.0013,
      chrome,
    )
  b(-4.427, 8.55, 0.759, 0.053, 0.048, 0.688, walnut)
  b(-4.427, 8.55, 1.108, 0.089, 0.041, 0.157, walnut)
  for (let j = 0; j < 12; j++)
    b(-4.427, 8.523, 0.568 + j * 0.036, 0.057, 0.006, 0.005, chrome)
  line(-4.33, 8.362, 0.45, -4.33, 8.362, 1.82, 0.018, chrome)
  // Pink bedroom, padded headboard, side tables, ottoman, rug and wardrobe
  windowAt(-1.99, 15.775, 1.31, 1.195, 0.957, false, true)
  b(-1.24, 14.33, 0.021, 2.76, 3.208, 0.034, carpet)
  bed(-0.67, 14.61, 1.43, rosy, 1)
  for (let j = 0; j < 9; j++)
    b(-1.318 + j * 0.161, 15.57, 0.895, 0.152, 0.139, 0.81, linen, 0, 0.054)
  b(-2.42, 14.918, 0.414, 0.588, 0.817, 0.8, white, 0, 0.034)
  b(-2.42, 14.918, 0.838, 0.628, 0.841, 0.049, quartz)
  pitcher(-2.43, 14.81, 0.87, 0xc38371)
  mug(-2.43, 15.188, 0.87, white)
  b(-0.613, 13.14, 0.292, 1.128, 0.47, 0.499, cream, 0, 0.089)
  solid(-0.61, 13.14, 1.12, 0.452)

  b(-0.19, 12.417, 1.205, 0.91, 0.314, 2.383, white)
  b(-0.19, 12.612, 1.301, 0.823, 0.084, 1.874, mat(white, closet))
  b(-0.19, 12.694, 2.137, 0.887, 0.121, 0.048, cream)
  for (let i of [-1, 1])
    b(-0.19 + i * 0.437, 12.664, 1.122, 0.057, 0.124, 2.242, white)
  for (let i = 0; i < 3; i++) {
    b(
      -0.19,
      12.673,
      0.071 + i * 0.091,
      0.822,
      0.158,
      0.082,
      i === 2 ? dark : cream,
    )
    b(-0.19, 12.757, 0.071 + i * 0.091, 0.15, 0.019, 0.018, chrome)
  }
  // Drawers, lampshade and book on the bedside cabinet.
  for (let i = 0; i < 3; i++) {
    b(-2.42, 14.499, 0.141 + i * 0.252, 0.529, 0.044, 0.221, cream)
    b(-2.42, 14.467, 0.181 + i * 0.252, 0.143, 0.031, 0.019, brass)
  }
  disc(-2.438, 15.051, 0.822, 0.108, 0.021, brass)
  disc(-2.438, 15.051, 0.839, 0.018, 0.298, brass)
  disc(-2.438, 15.051, 1.095, 0.154, 0.218, linen, 0.109)
  b(-2.45, 14.68, 0.834, 0.213, 0.161, 0.035, 0x654b49, 0.11)

  // Bathrooms: full-height marble, framed sliding shower panels, vanity and mirror.
  function bath(x, width, d1, d2) {
    const span = d2 - d1
    b(x, (d1 + d2) / 2, 0.02, width, span, 0.034, quartz)
    b(x, d2 - 0.032, H / 2, width, 0.054, H, quartz)
    b(x, d2 - 0.45, 0.21, width - 0.08, 0.824, 0.39, white, 0, 0.034)
    b(x, d2 - 0.42, 0.412, width - 0.24, 0.624, 0.036, 0xc6ccd1, 0, 0.015)
    b(x, d2 - 0.873, 1.22, width, 0.026, 1.84, rail)
    for (let u of [-0.46, 0, 0.46])
      b(x + width * u, d2 - 0.877, 1.26, 0.033, 0.044, 1.856, chrome)
    for (let y of [0.43, 2.16]) b(x, d2 - 0.866, y, width, 0.057, 0.058, chrome)
    b(x, d2 - 0.907, 1.12, width * 0.77, 0.039, 0.028, chrome)
    b(x - 0.154, d2 - 0.934, 0.925, 0.294, 0.053, 0.489, 0x408c9e, 0, 0.023)
    line(x + 0.387, d2 - 0.117, 1.786, x + 0.387, d2 - 0.36, 2, 0.014, chrome)
    disc(x + 0.387, d2 - 0.36, 1.964, 0.09, 0.042, chrome)
    windowAt(x, d2 - 0.105, width * 0.66, 0.38, 1.964, false, true)
    b(x, d1 + 0.263, 0.474, width - 0.074, 0.484, 0.874, white)
    b(x, d1 + 0.274, 0.937, width - 0.058, 0.54, 0.055, quartz)
    orb(x, d1 + 0.289, 0.962, 0.207, 0.148, 0.033, 0xbcc4c6)
    disc(x, d1 + 0.099, 0.974, 0.018, 0.201, chrome)
    b(x, d1 + 0.118, 1.171, 0.037, 0.187, 0.035, chrome)
    b(x, d1 + 0.073, 1.639, width - 0.136, 0.046, 0.953, silver)
    for (let j of [-1, 1])
      pitcher(x + 0.327 * j, d1 + 0.224, 0.979, j > 0 ? white : 0x93b5b4)
    b(x + 0.102, d2 - 1.167, 0.539, 0.411, 0.19, 0.621, white, 0, 0.049)
    orb(x + 0.102, d2 - 1.453, 0.272, 0.19, 0.256, 0.255, white)
    orb(x + 0.102, d2 - 1.453, 0.479, 0.214, 0.297, 0.044, cream)
    solid(x, d1 + 0.26, width, 0.488)
    solid(x, d2 - 0.441, width, 0.865)
    solid(x + 0.102, d2 - 1.437, 0.408, 0.42, 0.117)
    b(x, (d1 + d2) / 2, 0.048, 0.642, 0.776, 0.022, 0x40474c)
    down(x, (d1 + d2) / 2)
    lit(x, (d1 + d2) / 2, 2.24, 4.4, 2.78)
  }
  bath(-0.287, 1.124, 8.367, 12.06)
  bath(-3.859, 1.596, 12.223, 15.93)
  bake(scene)
  return { tick, ground, contains, entrance, chrome, slider, steel: silver }
}
