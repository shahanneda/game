import * as T from './three.module.min.js'
import { mergeGeometries } from './BufferGeometryUtils.js'
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js'
import { HDRLoader } from './HDRLoader.js'
import lots from './lots.js'
export const scene = new T.Scene(),
  room = new T.Scene(),
  obstacles = [],
  furniture = []
export const V = (...a) => new T.Vector3(...a),
  PI = Math.PI
let seed = 163,
  rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const loader = new T.TextureLoader()
function texture(name) {
  const t = loader.load('assets/' + name)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
function mat(color, map = null, extra = {}) {
  return new T.MeshStandardMaterial({ color, map, roughness: 0.83, ...extra })
}
function tex(name, color = 0xffffff, size = 3) {
  const m = mat(color, texture(name + '.jpg'))
  m.size = size
  return m
}
const cream = 0xeee9dc,
  trim = 0xb39d8b,
  black = 0x242329,
  white = 0xf7f7f3
const road = tex('asphalt_04', 0xd7d9da, 5),
  drive = tex('asphalt_02', 0x898684, 4),
  concrete = tex('brushed_concrete', 0xf3eee4),
  grass = tex('grass_ground', 0xddffaf),
  stone = tex('gravel_stones'),
  roof = tex('asphalt_02', 0x89888e),
  wood = tex('wood_floor'),
  bark = tex('bark_brown_01')
const glass = mat(0x16191c, null, { metalness: 0.38, roughness: 0.22 })
const pane = mat(0x60707a, null, {
  metalness: 0.88,
  roughness: 0.1,
  envMapIntensity: 0.92,
})
export function reflections(renderer) {
  const probe = new T.WebGLCubeRenderTarget(256, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const cube = new T.CubeCamera(0.3, 240, probe)
  cube.position.set(0, 3.4, 1.4)
  cube.update(renderer, scene)
  pane.envMap = probe.texture
  pane.needsUpdate = true
}
const c = document.createElement('canvas')
c.width = c.height = 128
const ctx = c.getContext('2d'),
  grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
grad.addColorStop(0, '#000c')
grad.addColorStop(0.52, '#0007')
grad.addColorStop(1, '#0000')
ctx.fillStyle = grad
ctx.fillRect(0, 0, 128, 128)
const shadow = new T.MeshBasicMaterial({
  transparent: true,
  map: new T.CanvasTexture(c),
  depthWrite: false,
})
function contact(x, z, w, d, y = null) {
  let g = new T.PlaneGeometry(w, d, 8, 1).rotateX(-PI / 2)
  let p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, y ?? slope(x + p.getX(i)) + 0.095)
  put(g, shadow, x, 0, z)
}

scene.background = new T.Color(0xbadaf5)
scene.fog = new T.FogExp2(0xcadbea, 0.007)
new HDRLoader().load('assets/kloofendal_48d_partly_cloudy_puresky.hdr', (t) => {
  t.mapping = T.EquirectangularReflectionMapping
  scene.background = scene.environment = room.environment = t
  scene.backgroundIntensity = 0.68
  scene.environmentIntensity = 0.38
  room.environmentIntensity = 0.34
})
let sun = new T.DirectionalLight(0xffe2b8, 2.65)
sun.position.set(-28, 34, 20)
sun.castShadow = true
sun.shadow.mapSize.set(4096, 4096)
Object.assign(sun.shadow.camera, {
  left: -40,
  right: 40,
  top: 40,
  bottom: -40,
  near: 1,
  far: 110,
})
sun.shadow.normalBias = 0.018
sun.shadow.bias = -0.00012
sun.shadow.radius = 2
scene.add(sun, sun.target, new T.HemisphereLight(0xd5e6ff, 0xc5aa91, 1.18))
const groups = new Map(),
  colors = new Map()
function put(g, m, x, y, z, rx = 0, ry = 0, rz = 0) {
  if (typeof m === 'number') {
    if (!colors.has(m)) colors.set(m, mat(m))
    m = colors.get(m)
  }
  g.rotateX(rx)
  g.rotateY(ry)
  g.rotateZ(rz)
  g.translate(x, y, z)
  if (!groups.has(m)) groups.set(m, [])
  groups.get(m).push(g.index ? g.toNonIndexed() : g)
}
function bake(target) {
  for (const [m, gs] of groups) {
    const mesh = new T.Mesh(mergeGeometries(gs), m)
    mesh.castShadow = !m.transparent
    mesh.receiveShadow = true
    target.add(mesh)
  }
  groups.clear()
}
function box(x, y, z, w, h, d, m, rx = 0, ry = 0, rz = 0, round = 0) {
  let g = round
    ? new RoundedBoxGeometry(w, h, d, 2, round)
    : new T.BoxGeometry(w, h, d)
  if (m.size) {
    let uv = g.attributes.uv
    for (let i = 0; i < 24; i++)
      uv.setXY(
        i,
        (uv.getX(i) * (i < 8 ? d : w)) / m.size,
        (uv.getY(i) * (i >= 8 && i < 16 ? d : h)) / m.size,
      )
  }
  put(g, m, x, y, z, rx, ry, rz)
}
function rod(a, b, r, m, rb = r) {
  const v = b.clone().sub(a),
    p = a.clone().lerp(b, 0.5),
    g = new T.CylinderGeometry(rb, r, v.length(), 12)
  g.applyQuaternion(
    new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize()),
  )
  put(g, m, ...p.toArray())
}
function block(x, z, w, d, list = obstacles) {
  list.push([
    x - w / 2 - 0.22,
    x + w / 2 + 0.22,
    z - d / 2 - 0.22,
    z + d / 2 + 0.22,
  ])
}
export function slope(x) {
  return x * (x > 0 ? 0.071 : 0.042)
}
function street(x) {
  return 14 + Math.min(0, (x + 17) * 0.063) + Math.max(0, (x - 42) * 0.21)
}
function land(x, z, w, d, m, lift = 0, curved = false) {
  let g = new T.PlaneGeometry(w, d, Math.max(1, Math.ceil(w / 2)), 1).rotateX(
    -PI / 2,
  )
  let { position: p, uv } = g.attributes
  for (let i = 0; i < p.count; i++) {
    let a = x + p.getX(i)
    p.setY(i, slope(a) + lift)
    if (curved) p.setZ(i, p.getZ(i) + street(a) - 14)
    if (m.size)
      uv.setXY(i, (uv.getX(i) * w) / m.size, (uv.getY(i) * d) / m.size)
  }
  g.computeVertexNormals()
  put(g, m, x, 0, z)
}
const aerial = mat(0xffffff, texture('aerial.jpg'))
land(-1.4, -10.7, 320, 320, aerial, -0.11)
land(0, 14, 172, 36, grass, 0, true)
land(0, 14, 174, 8.8, road, 0.032, true)
land(-94, 0, 13, 290, road, 0.04)
for (let i = -59; i < 58; i++) {
  let x = i * 1.5
  land(x, 8.78, 1.487, 1.53, concrete, 0.123, true)
  for (let s of [-1, 1])
    box(
      x,
      slope(x) + 0.053,
      street(x) + s * 4.36,
      1.499,
      0.19,
      0.24,
      concrete,
      0,
      -Math.atan((street(x + 0.75) - street(x - 0.75)) / 1.5),
      Math.atan(x > 0 ? 0.071 : 0.042),
    )
}
const atlas = texture('trees.png'),
  leaf = new T.MeshStandardMaterial({
    map: atlas,
    side: T.DoubleSide,
    alphaTest: 0.43,
    roughness: 1,
    emissiveMap: atlas,
    emissive: 0x333333,
  })
function tree(x, z, h, k = 1, w = h, y = slope(x)) {
  if (Math.abs(z - 14) < 16) contact(x, z, w * 1.27, w * 0.93)
  let [l, t, r, b] = [
    [0.006, 0.018, 0.493, 0.471],
    [0.51, 0.01, 0.991, 0.493],
    [0.02, 0.505, 0.476, 0.996],
    [0.516, 0.541, 0.987, 0.939],
  ][k]
  for (let j = 0; j < 3; j++) {
    let g = new T.PlaneGeometry(w, h),
      uv = g.attributes.uv
    for (let i = 0; i < 4; i++)
      uv.setXY(i, uv.getX(i) ? r : l, 1 - (uv.getY(i) ? t : b))
    put(g, leaf, x, y + h / 2 - 0.03, z, 0, (j * PI) / 3 + 0.14)
  }
}
for (let i = 0; i < 300; i++) {
  let x = rand() * 260 - 130,
    z = (i % 2 ? 1 : -1) * (30 + rand() * 93) + 10
  tree(x, z, 7 + rand() * 17, rand() < 0.7 ? 2 : 1, 6 + rand() * 8)
}
function gable(x, y, z, w, d, h, m, side = false) {
  const shape = new T.Shape()
  shape.moveTo(-w / 2, 0)
  shape.lineTo(w / 2, 0)
  shape.lineTo(0, h)
  shape.closePath()
  const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false })
  g.translate(0, 0, -d / 2)
  put(g, m, x, y, z, 0, side ? PI / 2 : 0)
  const a = Math.atan2(h, w / 2),
    len = Math.hypot(h, w / 2) + 0.47
  for (let s of [-1, 1]) {
    const offset = (s * len * Math.cos(a)) / 2
    if (side)
      box(
        x,
        y + h - (len * Math.sin(a)) / 2,
        z + offset,
        d + 0.82,
        0.16,
        len,
        roof,
        a * s,
      )
    else {
      box(
        x + offset,
        y + h - (len * Math.sin(a)) / 2,
        z,
        len,
        0.16,
        d + 0.82,
        roof,
        0,
        0,
        -s * a,
      )
      box(
        x + offset,
        y + h - (len * Math.sin(a)) / 2 - 0.085,
        z + d / 2 + 0.414,
        len,
        0.16,
        0.07,
        m,
        0,
        0,
        -s * a,
      )
    }
  }
}
function windowAt(x, y, z, w, h, sign = 1, blinds = false) {
  box(x, y, z, w + 0.19, h + 0.19, 0.16, white)
  box(x, y, z + 0.09 * sign, w, h, 0.04, pane)
  box(x, y, z + 0.12 * sign, 0.052, h, 0.04, white)
  box(x, y - h / 2 - 0.08, z + 0.06 * sign, w + 0.27, 0.09, 0.25, cream)
  if (blinds)
    for (let j = 0; j < 9; j++)
      box(
        x,
        y + h / 2 - 0.08 - j * 0.11,
        z + 0.13 * sign,
        w,
        0.073,
        0.02,
        0xacaea5,
      )
}
function garage(x, y, z, w, sign, m) {
  box(x, y + 1.23, z, w + 0.32, 2.55, 0.14, m)
  box(x, y + 1.14, z + 0.08 * sign, w, 2.28, 0.04, 0x695e56)
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 3; i++) {
      let a = x + (w * (i - 1)) / 3,
        b = y + 0.228 + j * 0.456
      box(a, b, z + 0.117 * sign, w / 3 - 0.012, 0.444, 0.05, m)
      box(a, b, z + 0.15 * sign, w / 3 - 0.12, 0.32, 0.035, m)
    }
}
const palette = [
  0xe5dacf, 0xc4b099, 0x83918f, 0xa9a49d, 0xf2e4bf, 0xa1a7ad, 0xdcd5c1,
]
for (let [x, z, w, d, e] of lots) {
  if (Math.abs(x) < 1 && Math.abs(z + 9) < 2) continue
  let y = slope(x),
    s = z < 14 ? 1 : -1,
    f = z + (s * d) / 2,
    m = palette[Math.floor(rand() * palette.length)],
    h = Math.max(4.8, Math.min(6.1, e - y - 0.45))
  w = Math.min(19, w - 0.65)
  d -= 0.6
  f -= s * 0.3
  contact(x, f, w * 1.53, 4)
  block(x, z, w, d)
  box(x, y + h / 2 - 0.45, z, w, h + 0.9, d, m)
  gable(x, y + h, z, d, w, 1.85, m, true)
  if (Math.abs(z - 14) > 34 || Math.abs(x) > 85) continue
  const a = (rand() < 0.5 ? 1 : -1) * w * 0.266
  let c = rand() < 0.5 ? 0x55483f : cream
  box(x + a, y + h / 2, f, w * 0.44, h, 1.35, m)
  if (rand() < 0.75) gable(x + a, y + h, f - 0.9 * s, w * 0.44, 3.4, 1.13, m)
  else box(x + a, y + 2.75, f + 0.46 * s, w * 0.5, 0.15, 2, roof, s * 0.35)
  garage(x + a, y, f + 0.7 * s, w * 0.34, s, c)
  windowAt(x + a, y + h - 1.22, f + 0.75 * s, w * 0.25, 1.42, s)
  for (let j of [1.43, h - 1.23])
    windowAt(x - a, j + y, f + 0.05 * s, w * 0.22, 1.18, s)
  box(x, y + 1.15, f + 0.04 * s, 1, 2.3, 0.13, c)
  box(x + w * 0.33, y + h, z, 1.1, 3, 0.77, m)
  const end = street(x) - s * (s === 1 ? 5.93 : 4.4)
  if ((end - f) * s > 0)
    land(
      x + a,
      (f + end) / 2,
      w * 0.44,
      Math.abs(end - f),
      rand() < 0.5 ? concrete : drive,
      0.065,
    )
  tree(x - a, f + s * 2, 1.43, 3, 2)
  if (rand() < 0.69) {
    let height = 4 + rand() * 4,
      type = rand() < 0.55 ? 0 : 1
    if (!(x < 0 && x > -15 && s === 1))
      tree(x - a, end - 1.7 * s, height, type, 5.8)
  }
}
// Split-level home
block(0, -9.65, 9.9, 13.1)
block(2.45, -1.65, 4.68, 3.28)
box(0, 2.34, -9.65, 9.8, 5.9, 13.1, cream)
gable(0, 5.29, -9.65, 13.1, 9.8, 2.38, cream, true)
box(2.45, 2.64, -1.6, 4.7, 5.32, 3.2, cream)
gable(2.45, 5.29, -2.05, 4.7, 4.76, 1.31, cream)
const siding = 0xd1c8b9
for (let j = 0; j < 35; j++) {
  let y = 0.13 + j * 0.148
  box(-2.4, y, -3.09, 5, 0.023, 0.048, siding)
  box(2.45, y, 0.016, 4.7, 0.022, 0.045, siding)
  box(-4.92, y, -9.65, 0.055, 0.024, 13.1, siding)
  box(4.92, y, -8.1, 0.055, 0.024, 16.2, siding)
  if (y > 2.6) box(0.084, y, -1.54, 0.05, 0.025, 3.1, siding)
  if (j < 8)
    box(2.45, 5.33 + j * 0.14, 0.35, 4.55 - j * 0.49, 0.03, 0.05, siding)
}
for (let x of [-4.88, 0.12, 4.79])
  box(x, 2.65, x < 0 ? -3.02 : 0.06, 0.12, 5.33, 0.12, cream)
box(4.95, 3.55, -2.55, 0.85, 7.3, 1.12, cream)
box(4.95, 7.2, -2.55, 1, 0.19, 1.24, trim)
rod(V(4.95, 7.3, -2.55), V(4.95, 7.6, -2.55), 0.23, black)
garage(2.46, 0.083, 0.08, 3.24, 1, trim)
box(2.45, 2.76, 0.11, 4.85, 0.27, 0.27, trim)
box(2.45, 4.14, 0.31, 2.65, 2.27, 0.74, trim)
windowAt(2.45, 4.13, 0.72, 2.25, 1.73, 1, true)
for (let s of [-1, 1]) {
  box(2.45 + s * 1.49, 4.14, 0.38, 0.58, 2.27, 0.41, trim, 0, s * 0.84)
  box(2.45 + s * 1.61, 4.14, 0.49, 0.48, 1.94, 0.15, white, 0, s * 0.84)
  box(2.45 + s * 1.68, 4.14, 0.55, 0.34, 1.75, 0.06, pane, 0, s * 0.84)
}
windowAt(-3.32, 4.09, -2.98, 1.76, 1.42)
windowAt(-3.32, 1.25, -2.98, 1.72, 0.98)
for (let x of [-4.94, 4.94])
  for (let z of [-6, -11]) {
    box(x, 4, z, 0.15, 1.38, 1.17, white)
    box(x * 1.018, 4, z, 0.04, 1.22, 1.02, glass)
  }
box(-1, 2.45, -3, 1.59, 2.39, 0.22, trim)
box(-1, 2.45, -2.86, 1.37, 2.31, 0.1, white)
box(-1, 2.72, -2.8, 0.72, 1.42, 0.04, glass)
box(-1.49, 2.27, -2.75, 0.1, 0.19, 0.09, 0xb89659)
box(-1, 3.78, -2.22, 2.77, 0.23, 2.34, trim)
put(new T.ConeGeometry(2.08, 0.85, 4), roof, -1, 4.26, -2.27, 0, PI / 4)
box(-1, 0.68, -2.22, 1.98, 1.36, 1.68, trim)
for (let j = 0; j < 8; j++) {
  let h = (j + 1) * 0.17,
    z = 0.88 - j * 0.303
  box(-1, h / 2, z, 1.94, h, 0.314, trim)
  box(-1, h, z, 2, 0.04, 0.34, 0xdac3ac)
  for (let s of [-1, 1])
    box(-1 + s * 0.94, h + 0.435, z, 0.066, 0.89, 0.067, trim)
}
for (let s of [-1, 1]) {
  box(-1 + s * 0.94, 1.65, -0.18, 0.115, 0.11, 2.83, trim, 0.51)
  box(-1 + s * 0.94, 2.57, -1.41, 0.13, 2.48, 0.13, cream)
}
land(1.69, 3.8, 7.4, 8.39, drive, 0.084)
land(-1.06, 6.8, 2.38, 2.4, stone, 0.155)
for (let s of [-1, 1]) {
  box(-1.06, 0.17, 6.8 + s * 1.21, 2.53, 0.17, 0.11, trim)
  box(-1.06 + 1.2 * s, 0.17, 6.8, 0.11, 0.17, 2.5, trim)
}
tree(-1.06, 6.8, 4.51, 0, 4.74, 0.17)
block(-1.06, 6.8, 0.5, 0.5)
tree(-2.54, -0.09, 2.31, 3, 1.94, 1.03)
rod(V(-2.54, 0, -0.09), V(-2.54, 2, -0.09), 0.12, bark)
for (let j = 0; j < 18; j++) {
  tree(-5.97, 8 - j * 0.79, 1.14 + rand() * 0.16, 3, 1.69)
  if (j < 12) tree(-5.12, 7.8 - j * 0.9, 1, 2, 0.62)
}
for (let i of [-24, 6, 34, -42, 66]) {
  let z = street(i) - 5.91,
    y = slope(i)
  rod(V(i, y, z), V(i, y + 7, z), 0.094, 0x37605b, 0.06)
  box(i, y + 7, z + 0.46, 0.25, 0.14, 1.03, 0x777b74)
}
// Driveway basket, facing across the driveway
export const rim = V(4.24, 3.38, 3.56)
const steel = 0x191b20,
  red = 0xdc4122
box(5.74, 0.5, 3.56, 1.41, 0.25, 1, steel, 0, 0, 0, 0.09)
block(5.74, 3.56, 1.35, 1)
rod(V(5.27, 0.56, 3.56), V(5.27, 3.67, 3.56), 0.064, steel)
for (let s of [-1, 1]) {
  rod(V(5.27, 1.55, 3.56), V(6.31, 0.59, 3.56 + s * 0.39), 0.027, steel)
  rod(V(5.27, 3.42, 3.56), V(4.71, 3.91, 3.56 + s * 0.42), 0.041, steel)
}
box(
  4.68,
  3.83,
  3.56,
  0.045,
  1,
  1.62,
  mat(0xaccce0, null, { transparent: true, opacity: 0.32 }),
)
for (let s of [-1, 1]) {
  box(4.65, 3.83, 3.56 + s * 0.81, 0.07, 1.06, 0.055, steel)
  box(4.65, 3.83 + s * 0.5, 3.56, 0.07, 0.055, 1.65, steel)
  box(4.61, 3.63, 3.56 + s * 0.31, 0.025, 0.48, 0.035, red)
  box(4.61, 3.63 + s * 0.23, 3.56, 0.025, 0.035, 0.65, red)
}
box(4.55, 3.37, 3.56, 0.23, 0.06, 0.15, red)
put(new T.TorusGeometry(0.246, 0.018, 10, 48), red, ...rim.toArray(), PI / 2)
for (let i = 0; i < 16; i++) {
  const pt = (a, h) =>
    V(
      4.24 + Math.cos(a) * (0.246 - h * 0.245),
      3.38 - h,
      3.56 + Math.sin(a) * (0.246 - h * 0.245),
    )
  for (let s of [-1, 1])
    rod(pt((i * PI) / 8, 0), pt((i * PI) / 8 + s * 1.1, 0.41), 0.0045, white)
}
function car(x, z, c) {
  const y = slope(x) + 0.044,
    a = Math.atan(x > 0 ? 0.071 : 0.042)
  contact(x, z, 6.2, 3.15)
  block(x, z, 4.46, 1.86)
  function body(dx, h, dz, w, b, d, m, r = 0.07) {
    box(x + dx, y + h + dx * Math.tan(a), z + dz, w, b, d, m, 0, 0, a, r)
  }
  body(0, 0.68, 0, 4.51, 0.79, 1.87, c, 0.2)
  body(-0.24, 1.14, 0, 3.12, 0.9, 1.71, pane, 0.34)
  body(-0.24, 1.54, 0, 2.57, 0.12, 1.56, c)
  body(0, 0.39, 0, 4.45, 0.18, 1.87, steel)
  body(2.24, 0.67, 0, 0.05, 0.43, 1.22, black)
  for (let s of [-1, 1]) {
    body(2.233, 0.86, s * 0.657, 0.077, 0.137, 0.465, cream)
    body(-2.22, 0.87, s * 0.67, 0.08, 0.18, 0.435, 0xa11917)
    body(0.91, 1.15, s * 0.965, 0.24, 0.13, 0.23, c)
    body(-0.21, 1.24, s * 0.85, 0.105, 0.52, 0.038, black)
    body(-0.24, 1.02, s * 0.86, 2.94, 0.034, 0.08, 0xb1b5bc)
    for (let t of [-1, 1]) {
      let X = x + 1.44 * t,
        Y = slope(X) + 0.405
      rod(V(X, Y, z + s * 0.73), V(X, Y, z + s * 0.97), 0.364, 0x161618)
      rod(V(X, Y, z + s * 0.97), V(X, Y, z + s * 0.98), 0.244, 0xa9adb1)
      rod(V(X, Y, z + s * 0.98), V(X, Y, z + s * 0.99), 0.17, steel)
      for (let j = 0; j < 5; j++)
        rod(
          V(X, Y, z + s * 0.995),
          V(
            X + 0.22 * Math.sin(j * 1.257),
            Y + 0.22 * Math.cos(j * 1.257),
            z + s * 0.995,
          ),
          0.027,
          0xbec1c4,
        )
    }
  }
}
for (let [x, s, c] of [
  [-16, -1, 0x252932],
  [17, 1, 0xe3e1d9],
  [31, 1, 0x244775],
  [-29, 1, 0x817970],
  [-48, -1, white],
  [47, -1, 0x611716],
  [67, 1, black],
  [-70, 1, 0x3e535e],
])
  car(x, street(x) + s * 3.05, c)
for (let i of [-13, -12.2, 6.5, 7.3, 29, -27]) {
  let y = slope(i),
    z = street(i) - 4
  box(i, y + 0.55, z, 0.6, 1, 0.61, 0x393f43, 0, 0, 0, 0.052)
  box(i, y + 1.064, z, 0.65, 0.077, 0.65, i % 1 ? 0x215c43 : 0x2e3437)
  for (let s of [-1, 1])
    rod(
      V(i + s * 0.26, y + 0.15, z - 0.22),
      V(i + s * 0.34, y + 0.15, z - 0.22),
      0.126,
      black,
    )
}
contact(2.35, 0.16, 7, 2.45)
contact(-1, 1, 3, 1)
contact(-1, 6.8, 1.5, 1.3, 0.18)
contact(-3, -2.87, 5, 3)
contact(5.5, 3.56, 2, 1.8)
for (let i of [-13, -12.2, 6.5, 7.3, 29, -27])
  contact(i, street(i) - 4, 1.17, 1.15)
for (let x of [-4.8, 4.72]) {
  let z = x < 0 ? -2.92 : 0.24
  rod(V(x, 0, z), V(x, 5.36, z), 0.049, trim)
}
for (let i = 0; i < 12; i++)
  box(-3.95, 0.04, 7.53 - i * 0.88, 0.69, 0.39, 0.81, concrete, 0, 0, 0.042)
for (let i = 0; i < 14; i++)
  box(5.53, 0.54, i * 0.56, 0.15, 0.37, 0.55, concrete)
for (let i = 0; i < 13; i++)
  box(-2.15, 0.025, 1.31 + i * 0.52, 0.14, 0.26, 0.51, 0x746456)

bake(scene)
// Living room, dining area and kitchen
room.background = new T.Color(0xdfefff)
room.add(new T.HemisphereLight(0xfff2df, 0xffc38b, 1.32))
function light(x, y, z, color, power, d) {
  let l = new T.PointLight(color, power, d)
  l.position.set(x, y, z)
  room.add(l)
}
light(2, 2.2, -1, 0xffedcc, 11, 8)
light(-3, 2, 2, 0xffefd6, 14, 7)
const linen = 0xead8bc,
  gold = 0xb38845,
  walnut = 0x69452b,
  ivory = 0xf7eddf
box(0, -0.07, 0, 10, 0.14, 10, wood)
box(0, 3, 0, 10, 0.1, 10, ivory)
for (let s of [-1, 1]) {
  box(5 * s, 1.49, 0, 0.13, 3, 10, ivory)
  box(0, 1.49, 5 * s, 10, 3, 0.13, ivory)
  box(4.9 * s, 0.09, 0, 0.09, 0.18, 10, white)
  box(0, 0.09, 4.9 * s, 10, 0.18, 0.09, white)
}
for (let x of [-3, 0, 3])
  for (let z of [-3, 0, 3])
    rod(
      V(x, 2.91, z),
      V(x, 2.96, z),
      0.085,
      new T.MeshBasicMaterial({ color: white }),
    )
const glow = new T.MeshBasicMaterial({ color: 0xfff9e5 })
for (let z of [-3, -1.28, 0.44, 2.16]) {
  box(4.85, 1.65, z, 0.2, 2.16, 1.69, white)
  box(4.73, 1.65, z, 0.05, 1.93, 1.52, glow)
  for (let i = 0; i < 11; i++)
    box(4.68, 2.56 - 0.145 * i, z, 0.03, 0.097, 1.52, 0xcecbc3)
}
light(4.24, 1.5, 0, 0xfff9e9, 6, 5)
function sofa(x, z, a) {
  const piece = (u, y, v, w, h, d, m, r = 0.08) =>
    box(
      x + u * Math.cos(a) + v * Math.sin(a),
      y,
      z - u * Math.sin(a) + v * Math.cos(a),
      w,
      h,
      d,
      m,
      0,
      a,
      0,
      r,
    )
  piece(0, 0.26, 0, 2.79, 0.4, 0.99, linen)
  piece(0, 0.68, -0.38, 2.75, 0.88, 0.33, linen, 0.15)
  for (let i of [-1, 0, 1]) {
    piece(i * 0.773, 0.52, 0.126, 0.766, 0.23, 0.78, 0xf5e7d1)
    piece(i * 0.76, 0.876, -0.24, 0.78, 0.61, 0.26, linen, 0.13)
  }
  for (let s of [-1, 1]) {
    piece(s * 1.28, 0.55, 0, 0.29, 0.51, 1.09, linen, 0.134)
    piece(
      s * 0.87,
      0.87,
      0.07,
      0.51,
      0.51,
      0.22,
      s > 0 ? 0xb27251 : 0xb9a17c,
      0.11,
    )
  }
  block(
    x,
    z,
    Math.abs(Math.sin(a)) > 0.5 ? 1 : 2.78,
    Math.abs(Math.sin(a)) > 0.5 ? 2.78 : 1,
    furniture,
  )
}
sofa(4, -1.36, -PI / 2)
sofa(1.9, 1.19, PI)
box(1.77, 0.023, -1.37, 3.83, 0.034, 3.5, 0x7c382b)
for (let i = 0; i < 5; i++)
  box(
    1.77,
    0.042 + i * 0.003,
    -1.37,
    3.68 - i * 0.13,
    0.008,
    3.35 - i * 0.13,
    [gold, 0x803c34, linen, 0x333844, 0x903e2e][i],
  )
for (let i = 0; i < 9; i++)
  for (let j = 0; j < 7; j++)
    box(
      0.49 + i * 0.32,
      0.065,
      -2.51 + j * 0.38,
      0.143,
      0.008,
      0.143,
      (i + j) % 2 ? gold : linen,
      0,
      0.785,
    )
block(1.79, -1.38, 1.44, 0.89, furniture)
box(1.79, 0.49, -1.38, 1.58, 0.13, 1, walnut, 0, 0, 0, 0.055)
box(1.79, 0.56, -1.38, 1.46, 0.026, 0.91, gold)
box(1.79, 0.58, -1.38, 1.32, 0.017, 0.79, glass)
for (let s of [-1, 1])
  for (let t of [-1, 1])
    rod(
      V(1.79 + 0.69 * s, 0.055, -1.38 + 0.4 * t),
      V(1.79 + 0.6 * s, 0.48, -1.38 + 0.33 * t),
      0.04,
      gold,
      0.083,
    )
for (let j = 0; j < 3; j++)
  box(
    1.5,
    0.614 + j * 0.041,
    -1.37,
    0.32,
    0.04,
    0.23,
    [cream, walnut, 0x783f34][j],
    0,
    j * 0.14,
  )
for (let i = 0; i < 26; i++)
  for (let j = 0; j < 7; j++)
    box(
      0.26 + j * 0.42,
      0.057 + i * 0.114,
      -4.77,
      0.415,
      0.11,
      0.31 + rand() * 0.05,
      [0xbcad99, 0xdac9b4, 0xb8a991, 0xd8cbb9][Math.floor(rand() * 4)],
    )
box(1.3, 1.97, -4.5, 1.96, 1.12, 0.1, black)
box(1.3, 1.97, -4.44, 1.88, 1.04, 0.03, glass)
box(1.3, 0.66, -4.52, 1.63, 1.21, 0.36, black)
box(1.3, 0.63, -4.31, 1.4, 0.95, 0.09, glass)
box(2.59, 0.61, -4.53, 0.78, 1.18, 0.34, walnut)
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 6; j++)
    rod(
      V(2.3 + i * 0.184, 0.151 + j * 0.18, -4.42),
      V(2.3 + i * 0.184, 0.151 + j * 0.18, -4.19 + rand() * 0.1),
      0.087,
      j % 2 ? walnut : gold,
    )
block(1.5, -4.61, 3, 1, furniture)
function plant(x, z, h) {
  rod(V(x, 0, z), V(x, 0.43, z), 0.17, cream, 0.245)
  for (let i = 0; i < 27; i++) {
    let a = rand() * 6.28,
      l = h * (0.27 + rand() * 0.46),
      p = V(x + 0.38 * Math.cos(a), 0.37 + l, z + 0.38 * Math.sin(a))
    rod(V(x, 0.28, z), p, 0.009, 0x46541c)
    put(
      new T.SphereGeometry(1, 8, 6).scale(0.113, 0.027, 0.22),
      i % 2 ? 0x486529 : 0x2f491a,
      ...p.toArray(),
      0.57,
      a,
    )
  }
}
plant(4.06, -3.66, 1.6)
plant(-0.24, -3.73, 1.26)
plant(4.15, 1.35, 1.45)
for (let x of [-0.48, 3.28]) {
  rod(V(x, 0, -4), V(x, 1.26, -4), 0.027, gold)
  rod(V(x, 0.01, -4), V(x, 0.075, -4), 0.21, gold)
  rod(
    V(x, 1.14, -4),
    V(x, 1.43, -4),
    0.27,
    new T.MeshBasicMaterial({ color: 0xffba68 }),
    0.127,
  )
  light(x, 1.1, -3.84, 0xff9b45, 2.6, 2.4)
}
box(-1.88, 0.67, -4.55, 1.75, 1.34, 0.56, steel)
box(-1.88, 0.751, -4.15, 1.74, 0.115, 0.42, black)
for (let j = 0; j < 52; j++) {
  let x = -2.67 + j * 0.031
  box(x, 0.825, -4.13, 0.029, 0.041, 0.33, white)
  if (![2, 6].includes(j % 7))
    box(x + 0.015, 0.864, -4.185, 0.018, 0.04, 0.19, black)
}
box(-1.88, 1.36, -4.55, 1.85, 0.055, 0.64, black)
box(-1.88, 0.29, -3.45, 1, 0.54, 0.38, walnut)
block(-1.88, -4, 1.8, 1.6, furniture)
rod(V(-1.88, 2.07, -4.91), V(-1.88, 2.07, -4.78), 0.35, gold)
for (let i = 0; i < 10; i++) {
  let z = -1.9 + i * 0.65
  box(-4.55, 0.47, z, 0.8, 0.93, 0.64, cream)
  box(-4.55, 0.972, z, 0.93, 0.07, 0.65, white)
  box(-4.55, 2.34, z, 0.8, 1.17, 0.64, cream)
  for (let y of [0.72, 1.97]) box(-4.132, y, z - 0.2, 0.05, 0.19, 0.03, steel)
}
block(-4.56, 1, 0.9, 6.75, furniture)
rod(V(-1.15, 0.05, 2.48), V(-1.15, 0.83, 2.48), 0.35, gold)
rod(V(-1.15, 0.81, 2.48), V(-1.15, 0.88, 2.48), 1.2, glass)
block(-1.15, 2.48, 2.23, 2.23, furniture)
for (let i = 0; i < 6; i++) {
  let a = (i * PI) / 3
  const at = (d, y) => V(-1.15 + Math.sin(a) * d, y, 2.48 + Math.cos(a) * d)
  rod(at(0.85, 0.89), at(0.85, 0.916), 0.17, white)
  box(...at(1.41, 0.51).toArray(), 0.54, 0.14, 0.57, linen, 0, a, 0, 0.07)
  box(...at(1.64, 0.78).toArray(), 0.55, 0.72, 0.15, linen, 0, a, 0, 0.07)
  rod(at(1.41, 0), at(1.41, 0.48), 0.083, gold)
}
contact(1.77, -1.38, 2.6, 1.6, 0.078)
contact(1.91, 1.17, 4.7, 2, 0.032)
contact(4, -1.36, 2, 4.5, 0.023)
contact(-1.8, -4, 3.2, 2.8, 0.01)
contact(1.58, -4.4, 5, 2.5, 0.01)
contact(-1.15, 2.48, 4, 4, 0.02)
for (let [x, z] of [
  [4.06, -3.66],
  [-0.24, -3.73],
  [4.15, 1.35],
])
  contact(x, z, 1.1, 1, 0.01)
for (let i = 0; i < 12; i++) {
  let a = (i * PI) / 6
  box(
    -1.88 + Math.sin(a) * 0.276,
    2.07 + Math.cos(a) * 0.276,
    -4.76,
    0.018,
    0.055,
    0.015,
    walnut,
    0,
    0,
    -a,
  )
}
box(-1.83, 2.12, -4.742, 0.018, 0.21, 0.014, black, 0, 0, -0.8)
box(-1.97, 2.1, -4.74, 0.018, 0.19, 0.014, black, 0, 0, 1.29)
bake(room)
