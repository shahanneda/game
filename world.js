import { buildHome } from './home.js?v=4'
import { GLTFLoader } from './loader.min.js'
import { rainSystem } from './rain.js?v=4'
import { landscape } from './garden.js?v=3'
import * as T from './three.module.min.js'
import { mergeGeometries } from './BufferGeometryUtils.js'
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js'
import { HDRLoader } from './HDRLoader.js'
import lots from './lots.js'
export const scene = new T.Scene(),
  room = new T.Group(),
  obstacles = []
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
  const m = mat(
    color,
    texture(
      name +
        (['leather_white', 'stacked_stone_wall'].includes(name)
          ? '.webp'
          : '.jpg'),
    ),
  )
  if (!['gravel_stones', 'bark_brown_01'].includes(name)) {
    m.normalMap = texture(name + '_n.webp')
    m.normalMap.colorSpace = T.NoColorSpace
    m.normalScale.setScalar(name.includes('asphalt') ? 0.69 : 0.46)
  }
  m.size = size
  return m
}
const cream = 0xeee9dc,
  trim = 0xb39d8b,
  black = 0x242329,
  white = 0xf7f7f3

function sheet(url, boundary = 0.5) {
  const tiles = Array.from({ length: 4 }, () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 768
    const t = new T.CanvasTexture(canvas)
    t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 8
    return t
  })
  new T.ImageLoader().load(url, (image) => {
    tiles.forEach((t, i) => {
      const w = image.width / 2,
        h = image.height / 2
      t.image
        .getContext('2d')
        .drawImage(
          image,
          (i % 2) * w + 4,
          (i >= 2 ? image.height * boundary : 0) + 5,
          w - 8,
          image.height * (i >= 2 ? 1 - boundary : boundary) - 10,
          0,
          0,
          768,
          768,
        )
      t.needsUpdate = true
    })
  })
  return tiles
}
const tiles = sheet('assets/facade.webp')
const [rug, hearth, carving, panel] = sheet('assets/details.webp', 0.481)
const garageSurface = mat(0xfdf4eb, panel, { bumpMap: panel, bumpScale: 0.04 })
const wallMaterials = new Map()
function clapboard(color) {
  if (!wallMaterials.has(color)) {
    const m = mat(color, tiles[3])
    m.size = 2.45
    m.bumpMap = tiles[3]
    m.bumpScale = 0.039
    wallMaterials.set(color, m)
  }
  return wallMaterials.get(color)
}
const road = tex('asphalt_04', 0xd7d9da, 5),
  drive = tex('asphalt_02', 0xd6d2c9, 4),
  concrete = tex('brushed_concrete', 0xf3eee4),
  grass = tex('grass_ground', 0xc5ea98),
  stone = tex('gravel_stones'),
  roof = mat(0xb9b5ad, tiles[2], { bumpMap: tiles[2], bumpScale: 0.12 }),
  bark = tex('bark_brown_01')
const glass = mat(0x222322, null, { metalness: 0.28, roughness: 0.29 })
roof.size = 2.85
const pane = mat(0xe2e3ea, tiles[0], {
  metalness: 0.24,
  roughness: 0.12,
  envMapIntensity: 0.62,
})
const litPane = mat(0xe3d5bf, tiles[1], {
  metalness: 0.16,
  roughness: 0.16,
  emissive: 0xffbb79,
  emissiveMap: tiles[1],
  emissiveIntensity: 0.7,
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
  litPane.envMap = probe.texture
  litPane.needsUpdate = true
  // Local room reflections for glass, metal fittings and the television.
  for (const [x, d, surfaces] of [
    [2.5, 4.6, [screen, home.chrome]],
    [2.83, 12.91, [home.slider, home.steel]],
  ]) {
    const target = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType })
    const eye = new T.CubeCamera(0.09, 26, target)
    eye.position.set(x, 4.16, -d)
    eye.update(renderer, scene)
    for (const m of surfaces) {
      m.envMap = target.texture
      m.envMapIntensity = 0.65
      m.needsUpdate = true
    }
  }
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
let skies = [],
  golden = true
function setSky() {
  const t = skies[+golden] || skies[0] || skies[1]
  if (!t) return
  scene.environment = scene.background = t

  scene.backgroundIntensity = golden ? 0.84 : 0.88
  scene.environmentIntensity = golden ? 0.34 : 0.39

  scene.backgroundRotation.y = scene.environmentRotation.y = golden ? 1.9 : 0.7
}
;['kloofendal_48d_partly_cloudy_puresky', 'evening_road_01_puresky'].forEach(
  (name, i) =>
    new HDRLoader().load('assets/' + name + '.hdr', (t) => {
      t.mapping = T.EquirectangularReflectionMapping
      skies[i] = t
      setSky()
    }),
)
const skyLight = new T.HemisphereLight()
let sun = new T.DirectionalLight()
export function daylight(isGolden) {
  golden = isGolden
  setSky()
  sun.color.set(golden ? 0xffbf83 : 0xfff0d8)
  sun.intensity = golden ? 3.65 : 3.8
  sun.position.set(...(golden ? [-33, 19, 21] : [-22, 41, 28]))
  skyLight.color.set(golden ? 0xb3cfff : 0xcbdfff)
  skyLight.groundColor.set(golden ? 0xd8b199 : 0xbdb19b)
  skyLight.intensity = golden ? 0.68 : 0.83
  scene.fog.color.set(golden ? 0xffdcaf : 0xcadbea)
  scene.fog.density = golden ? 0.0083 : 0.006
  litPane.emissiveIntensity = golden ? 1.5 : 0.1
}
daylight(true)
sun.castShadow = true
const shadowSize = innerWidth < 800 ? 2048 : 4096
sun.shadow.mapSize.set(shadowSize, shadowSize)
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
sun.shadow.radius = 3
scene.add(sun, sun.target, skyLight)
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
  if (m.size && !round) {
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
function block(x, z, w, d) {
  obstacles.push([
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
const atlas = texture('trees.webp'),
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
function gable(x, y, z, w, d, h, m, side = false, meetsGarage = false) {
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
    if (meetsGarage && s === 1) {
      // Stop the overhang where the front gable meets the main roof.
      const width = d / 2 + 0.53 - x
      box(
        -d / 4 - 0.145 + x / 2,
        y + h - (len * Math.sin(a)) / 2,
        z + offset,
        width,
        0.16,
        len,
        roof,
        a * s,
      )
      box(
        d / 4 + x / 2,
        y + h - ((len - 0.61) * Math.sin(a)) / 2,
        z + offset - 0.305 * Math.cos(a),
        d / 2 + x,
        0.16,
        len - 0.61,
        roof,
        a * s,
      )
    } else if (side)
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
  box(
    x,
    y,
    z + 0.09 * sign,
    w,
    h,
    0.04,
    blinds || Math.sin(x * 12 + y) > 0.55 ? litPane : pane,
  )
  box(x, y, z + 0.12 * sign, 0.052, h, 0.04, white)
  box(x, y - h / 2 - 0.08, z + 0.06 * sign, w + 0.27, 0.09, 0.25, cream)
  if (blinds)
    for (let j = 0; j < 6; j++)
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
  box(x, y + 1.14, z + 0.12 * sign, w - 0.05, 2.26, 0.07, garageSurface)
  for (const signX of [-1, 1])
    box(
      x + (w / 2 + 0.06) * signX,
      y + 1.2,
      z + sign * 0.165,
      0.15,
      2.42,
      0.11,
      m,
    )
  box(x, y + 2.37, z + sign * 0.15, w + 0.24, 0.19, 0.13, m)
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
  box(x, y + h / 2 - 0.45, z, w, h + 0.9, d, clapboard(m))
  gable(x, y + h, z, d, w, 1.85, m, true)
  if (Math.abs(z - 14) > 34 || Math.abs(x) > 85) continue
  for (let i of [-1, 1]) {
    const edge = x + i * (w / 2 - 0.075)
    box(edge, y + h / 2, f + s * 0.033, 0.12, h, 0.093, cream)
    box(edge, y + h - 0.185, f + s * 0.086, 0.143, 0.122, 0.135, trim)
    rod(V(edge, y, f + s * 0.14), V(edge, y + h, f + s * 0.14), 0.045, trim)
  }
  for (let j = 0; j < 2; j++) {
    const Y = y + 1.5 + j * 2.47
    for (let i of [-1, 1])
      for (let k of [-1, 1]) {
        box(x + i * (w * 0.5 + 0.03), Y, z + k * 2.42, 0.12, 1.39, 1.43, cream)
        box(
          x + i * (w * 0.5 + 0.102),
          Y,
          z + k * 2.42,
          1.25,
          1.24,
          0.034,
          pane,
          0,
          Math.PI / 2,
        )
      }
  }
  box(x, y + 2.51, f + 0.48 * s, 1.98, 0.13, 1.37, roof, 0.18 * s)
  box(x, y + 0.135, f + 0.55 * s, 1.68, 0.32, 1.24, concrete)
  box(x, y + 1.49, f + 0.15 * s, 0.64, 0.81, 0.035, pane)
  if (Math.abs(x) < 42) {
    for (const side of [-1, 1]) {
      const line = x + side * w * 0.53
      for (let l = 0; l < 22; l++) {
        box(
          line,
          slope(line) + 0.79,
          z + s * (d / 2 - l * 0.186),
          0.068,
          1.69 + Math.cos(l * 0.8) * 0.027,
          0.177,
          0x6d5741,
        )
      }
    }
  }
  const a = (rand() < 0.5 ? 1 : -1) * w * 0.266
  let c = rand() < 0.5 ? 0x55483f : cream
  box(x + a, y + h / 2, f, w * 0.44, h, 1.35, clapboard(m))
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
    if (Math.abs(x) > 16) tree(x - a, end - 1.7 * s, height, type, 5.8)
  }
}
// Split-level home
const outer = clapboard(0xfffaf4)
box(-0.28, 2.34, -16.13, 10.36, 5.9, 0.14, outer)
for (const side of [-1, 1])
  box(side === 1 ? 4.84 : -5.4, 2.34, -9.65, 0.12, 5.9, 13.1, outer)
box(-3.65, 2.34, -3.16, 3.62, 5.9, 0.12, outer)
box(-0.045, 2.34, -3.16, 0.31, 5.9, 0.12, outer)
box(-1.02, 0.415, -3.16, 1.65, 1.88, 0.12, outer)
box(-1.02, 4.445, -3.16, 1.65, 1.69, 0.12, outer)
gable(-0.28, 5.29, -9.65, 13.1, 10.36, 2.38, cream, true, true)
box(2.45, 1.32, -1.6, 4.7, 2.64, 3.2, outer)
box(2.45, 3.97, -0.055, 4.7, 2.64, 0.11, outer)
for (const x of [0.16, 4.74]) box(x, 3.97, -1.6, 0.12, 2.64, 3.2, outer)
gable(2.45, 5.29, -2.05, 4.7, 4.76, 1.31, cream)
const siding = 0xd1c8b9
for (let j = 0; j < 35; j++) {
  let y = 0.13 + j * 0.148
  if (y < 1.34 || y > 3.61) box(-2.68, y, -3.09, 5.56, 0.023, 0.048, siding)
  box(2.45, y, 0.016, 4.7, 0.022, 0.045, siding)
  box(-5.48, y, -9.65, 0.055, 0.024, 13.1, siding)
  box(4.92, y, -8.1, 0.055, 0.024, 16.2, siding)
  if (y > 2.6) box(0.084, y, -1.54, 0.05, 0.025, 3.1, siding)
  if (j < 8)
    box(2.45, 5.33 + j * 0.14, 0.35, 4.55 - j * 0.49, 0.03, 0.05, siding)
}
for (let x of [-5.44, 0.12, 4.79])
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
windowAt(-3.73, 4.09, -2.98, 1.76, 1.42)
windowAt(-3.32, 1.25, -2.98, 1.72, 0.98)
for (let x of [-5.5, 4.94])
  for (let z of [-6, x < 0 ? -9.8 : -11]) {
    box(x, 4, z, 0.15, 1.38, 1.17, white)
    box(x * 1.018, 4, z, 0.04, 1.22, 1.02, glass)
  }
for (let x of [-1.97, -0.09]) {
  box(x, 3.19, -2.89, 0.22, 0.34, 0.21, black)
  box(
    x,
    3.19,
    -2.824,
    0.173,
    0.255,
    0.17,
    new T.MeshBasicMaterial({ color: new T.Color(3.1, 1.72, 0.64) }),
  )
}
for (let i = 0; i < 14; i++)
  box(-1.935, 1.81, -2.89 + i * 0.106, 0.04, 0.89, 0.037, trim)
box(-1.935, 2.28, -2.15, 0.12, 0.101, 1.61, trim)
box(-1.93, 2.31, -1.82, 0.169, 0.227, 0.416, black)
box(-1.94, 2.45, -1.82, 0.21, 0.05, 0.44, black)

box(-1, 3.78, -2.1, 2.77, 0.23, 2.08, trim)
put(
  new T.ConeGeometry(2.08, 0.85, 4).rotateY(PI / 4).scale(1, 1, 0.753),
  roof,
  -1,
  4.26,
  -2.06,
)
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
block(-1.06, 6.8, 0.5, 0.5)
block(-5.98, 1.2, 1, 13)
block(-2.74, -0.09, 0.42, 0.42)
rod(V(-2.74, -0.15, -0.09), V(-2.74, 2, -0.09), 0.12, bark)
export const animateGarden = landscape(scene, slope, rod, bark, texture)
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
  const canopy = new T.BoxGeometry(3.15, 0.64, 1.76)
  const pts = canopy.attributes.position
  for (let i = 0; i < pts.count; i++)
    if (pts.getY(i) > 0) {
      pts.setX(i, pts.getX(i) + (pts.getX(i) > 0 ? -0.63 : 0.29))
      pts.setZ(i, pts.getZ(i) * 0.83)
    }
  canopy.computeVertexNormals()
  put(canopy, glass, x - 0.19, y + 1.227, z, 0, 0, a)
  for (let j = 0; j < 5; j++)
    body(2.28, 0.51 + j * 0.072, 0, 0.035, 0.018, 1.1, 0x949491)
  for (let t of [-1, 1]) {
    body(-0.31, 1.6, t * 0.58, 2.13, 0.06, 0.056, steel)
    body(-0.17, 1.245, t * 0.813, 0.12, 0.6, 0.068, steel)
    body(-1.11, 1.245, t * 0.813, 0.084, 0.6, 0.068, steel)
    body(-0.53, 0.975, t * 0.891, 2.62, 0.031, 0.047, 0xacb1bc)
    body(-0.034, 0.86, t * 0.938, 0.194, 0.042, 0.03, 0x8f9191)
    body(-0.92, 0.86, t * 0.938, 0.19, 0.042, 0.03, 0x8f9191)
  }
  body(-0.36, 1.54, 0, 2.34, 0.12, 1.56, c)
  body(0, 0.39, 0, 4.45, 0.18, 1.87, steel)
  body(2.24, 0.67, 0, 0.05, 0.43, 1.22, black)
  for (let s of [-1, 1]) {
    body(2.233, 0.86, s * 0.657, 0.077, 0.137, 0.465, cream)
    body(-2.22, 0.87, s * 0.67, 0.08, 0.18, 0.435, 0xa11917)
    body(0.91, 1.15, s * 0.965, 0.24, 0.13, 0.23, c)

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
for (let x of [-5.36, 4.72]) {
  let z = x < 0 ? -2.92 : 0.24
  rod(V(x, 0, z), V(x, 5.36, z), 0.049, trim)
}
for (let i = 0; i < 12; i++)
  box(-3.95, -0.335, 7.53 - i * 0.88, 0.69, 0.39, 0.81, concrete, 0, 0, 0.042)
for (let i = 0; i < 14; i++)
  box(5.53, 0.54, i * 0.56, 0.15, 0.37, 0.55, concrete)
for (let i = 0; i < 13; i++)
  box(-2.15, 0.025, 1.31 + i * 0.52, 0.14, 0.26, 0.51, 0x746456)

// Road hardware, thresholds, roof flashing and cedar edging
for (let x of [-1.5, 17.6, -22.6]) {
  const y = slope(x) + 0.05,
    z = street(x) - 4
  rod(V(x, y - 0.023, z), V(x, y + 0.009, z), 0.243, 0x373631)
  for (let j = -4; j <= 4; j++)
    box(
      x + j * 0.048,
      y + 0.019,
      z,
      0.022,
      0.024,
      0.445 - Math.abs(j) * 0.036,
      0x706b60,
      0,
      0,
      0.06,
    )
}
for (let i = 0; i < 350; i++) {
  let x = -2.13 + rand() * 2.14,
    z = 5.73 + rand() * 2.14
  put(
    new T.IcosahedronGeometry(0.033 + rand() * 0.037),
    i % 3 ? cream : 0xd3c4ae,
    x,
    0.16 + rand() * 0.023,
    z,
    rand(),
    rand(),
  )
}
for (let s of [-1, 1]) {
  box(2.45 + s * 1.26, 5.914, 0.794, 2.89, 0.17, 0.116, trim, 0, 0, -s * 0.509)
  box(
    2.45 + s * 1.26,
    6.032,
    0.833,
    2.94,
    0.073,
    0.125,
    0x413c35,
    0,
    0,
    -s * 0.509,
  )
  box(2.45 + s * 1.12, 2.93, 0.34, 0.14, 0.22, 0.58, trim, 0.24)
}
box(-2.6, 5.155, -2.68, 5.4, 0.139, 0.176, 0x63594e)
for (let x of [-5.36, -1.96, 4.73])
  for (let y of [1.1, 2.45, 4.13])
    box(x, y, x < 0 ? -2.91 : 0.23, 0.14, 0.055, 0.13, trim)
bake(scene)
const neighborhood = scene.children.filter((o) => o.isMesh)
export const rain = rainSystem(scene, road, drive, street, slope)
export function weather(setting) {
  daylight(setting !== 1)
  rain.toggle(setting === 2)
  if (setting === 2) {
    scene.fog.color.set(0x9babb5)
    scene.fog.density = 0.015
    scene.backgroundIntensity = 0.26
    scene.environmentIntensity = 0.21
    skyLight.color.set(0xc2d2e2)
    skyLight.intensity = 0.62
    sun.color.set(0xd1e4ff)
    sun.intensity = 0.43
    litPane.emissiveIntensity = 2.55
  }
}
// The lounge is a local coordinate frame in the same world as the street.
room.rotation.y = -Math.PI / 2
room.position.set(-0.12, 2.72, -4.55)
const insideStart = scene.children.length
scene.add(room)
function light(x, y, z, color, power, d) {
  const l = new T.PointLight(color, power, d)
  l.position.set(x, y, z)
  room.add(l)
}
const linen = tex('leather_white', 0xffe6ca, 1.2),
  gold = 0xb38845,
  walnut = 0x69452b,
  ivory = 0xf7eddf
const sprays = texture('foliage.webp')
sprays.repeat.set(0.482, 0.482)
sprays.offset.set(0.009, 0.009)
const [fridge, oven, boards, brocade] = sheet('assets/kitchen.webp')
const [runner, quilt, marble, closet] = sheet('assets/textiles.webp')
export const home = buildHome({
  scene,
  sprays,
  fabrics: sheet('assets/bedrooms.webp'),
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
})
// Fit textured furnishings by their measured bounding boxes, with their feet on the floor.
const models = new GLTFLoader()
function furnish(name, placements) {
  models.load('assets/models/' + name + '.gltf', ({ scene: model }) => {
    const bounds = new T.Box3().setFromObject(model)
    const size = bounds.getSize(V()),
      center = bounds.getCenter(V())
    model.traverse((o) => {
      if (!o.isMesh) return
      o.castShadow = o.receiveShadow = true
      if (name === 'sofa_03') {
        o.material.color.multiplyScalar(2.2)
        o.material.onBeforeCompile = (shader) => {
          shader.uniforms.silk = { value: brocade }
          shader.fragmentShader =
            'uniform sampler2D silk;\n' +
            shader.fragmentShader.replace(
              '#include <map_fragment>',
              `#include <map_fragment>
          float b=dot(diffuseColor.rgb,vec3(.299,.587,.114));
          diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.7,1.5,1.15),texture2D(silk,vMapUv*4.).rgb*clamp(1.23*b+.682,.0,1.45),smoothstep(.003,.13,b));`,
            )
        }
      }
    })
    for (const [
      x,
      y,
      z,
      angle,
      height,
      width = (height * size.x) / size.y,
      depth = (height * size.z) / size.y,
    ] of placements) {
      const item = model.clone()
      item.position.set(-center.x, -bounds.min.y, -center.z)
      const holder = new T.Group()
      holder.add(item)
      holder.position.set(x, y, z)
      holder.rotation.y = angle
      holder.scale.set(width / size.x, height / size.y, depth / size.z)
      room.add(holder)
    }
  })
}
furnish('sofa_03', [
  [3.78, 0, -2.48, -PI / 2, 1.12, 2.37, 1.05],
  [1.42, 0, -0.93, PI, 1.12, 3.1, 1.09],
])
furnish('potted_plant_02', [
  [3.82, 0, -4.12, 0.23, 1.49],
  [-0.3, 0, -3.56, 1.4, 1.15],
  [3.82, 0, -0.83, 3.13, 1.26],
])
furnish('potted_plant_04', [
  [3.36, 0, -3.68, 0, 0.66],
  [-0.95, 0, -3.86, 1, 0.58],
  [-9.86, 0.934, -1.36, 0, 0.48],
  [-10.76, 1.104, -0.938, 1.6, 0.46],
  [-6.83, 0.937, -1.192, 0, 0.354],
  [-3.78, 0.826, -2.93, 1.5, 0.32],
  [2.61, 1.21, -4.45, 0, 0.45],
])
const loungeRug = mat(0xfff4ee, rug, { bumpMap: rug, bumpScale: 0.007 })
loungeRug.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    `#include <map_fragment>
   vec3 wool=diffuseColor.rgb;
   float dye=smoothstep(.04,.38,(wool.r-wool.b)/max(.05,wool.r));
   diffuseColor.rgb=mix(wool,vec3(.2,.52,.7)*wool.r+vec3(.62,.52,.33)*wool.g,dye*.91);
 `,
  )
}
box(1.68, 0.016, -2.5, 3.46, 0.027, 2.89, loungeRug)
const scroll = mat(0xffebd1, carving, { bumpMap: carving, bumpScale: 0.13 })
for (let k = 0; k < 6; k++) {
  for (let s of [-1, 1])
    box(
      1.79 + (k - 2.5) * 0.25,
      0.48,
      -2.5 + 0.501 * s,
      0.25,
      0.14,
      0.017,
      scroll,
    )
}
box(1.79, 0.49, -2.5, 1.58, 0.13, 1, walnut, 0, 0, 0, 0.055)
box(1.79, 0.56, -2.5, 1.46, 0.026, 0.91, gold)
box(
  1.79,
  0.58,
  -2.5,
  1.32,
  0.017,
  0.79,
  mat(0x859499, runner, { roughness: 0.15 }),
)
for (let end of [-1, 1]) {
  for (let j = 0; j < 4; j++)
    box(
      1.79 + end * 0.79,
      0.48,
      -2.5 + (j - 1.5) * 0.24,
      0.018,
      0.14,
      0.238,
      scroll,
      0,
      PI / 2,
    )
  box(1.79 + end * 0.731, 0.582, -2.5, 0.115, 0.02, 0.96, scroll)
  box(1.79, 0.582, -2.5 + end * 0.454, 1.362, 0.02, 0.109, scroll)
}
for (let s of [-1, 1])
  for (let t of [-1, 1])
    rod(
      V(1.79 + 0.69 * s, 0.055, -2.5 + 0.4 * t),
      V(1.79 + 0.6 * s, 0.48, -2.5 + 0.33 * t),
      0.04,
      gold,
      0.083,
    )
for (let j = 0; j < 3; j++)
  box(
    1.5,
    0.614 + j * 0.041,
    -2.5,
    0.32,
    0.04,
    0.23,
    [cream, walnut, 0x783f34][j],
    0,
    j * 0.14,
  )
const masonry = tex('stacked_stone_wall', 0xffffff, 2)
masonry.color.multiplyScalar(2.25)
masonry.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    `#include <map_fragment>
 float gray=dot(diffuseColor.rgb,vec3(.299,.587,.114));
 diffuseColor.rgb=mix(vec3(gray),diffuseColor.rgb,.18)*1.4+.15;`,
  )
}
box(1.52, 1.265, -4.76, 2.97, 2.53, 0.36, masonry)
const screen = mat(0x191918, null, { metalness: 0.25, roughness: 0.105 })
box(1.3, 1.91, -4.5, 1.96, 1.12, 0.1, black)
box(1.3, 1.91, -4.44, 1.88, 1.04, 0.03, screen)
box(1.3, 0.66, -4.52, 1.63, 1.21, 0.36, black)
const flames = new T.MeshBasicMaterial({
  map: hearth,
  color: new T.Color(3, 2.4, 1.8),
})
const timer = { value: 0 }
flames.onBeforeCompile = (s) => {
  s.uniforms.elapsed = timer
  s.fragmentShader =
    'uniform float elapsed;\n' +
    s.fragmentShader.replace(
      '#include <map_fragment>',
      `
 vec2 f=vMapUv;
 f.x+=.012*sin(elapsed*3.+f.y*16.+sin(f.x*19.+elapsed*2.1))*smoothstep(.1,.4,f.y);
 f.y+=.018*sin(elapsed*5.+f.x*32.)*smoothstep(.16,.5,f.y);
 diffuseColor*=texture2D(map,f);`,
    )
}
box(1.3, 0.63, -4.31, 1.4, 0.95, 0.09, flames)
const fireLight = new T.PointLight(0xff782b, 1.9, 3.5)
fireLight.position.set(1.3, 0.48, -3.98)
room.add(fireLight)
export function flicker(t) {
  timer.value = t
  fireLight.intensity =
    2.5 + 0.4 * Math.sin(t * 11.4) + 0.21 * Math.sin(t * 18.6)
}
for (let i = 0; i < 6; i++)
  box(1.3, 1.128 + i * 0.019, -4.32, 1.61, 0.009, 0.053, 0x484342)
box(1.3, 0.092, -4.21, 1.94, 0.13, 0.74, masonry)
box(1.3, 1.277, -4.33, 1.83, 0.062, 0.43, 0x3d332c)

box(2.59, 0.61, -4.53, 0.78, 1.18, 0.34, walnut)
const endGrain = mat(0xa9794b)
endGrain.onBeforeCompile = (s) => {
  s.vertexShader =
    'varying vec3 vWood;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 vWood=position;`,
    )
  s.fragmentShader =
    'varying vec3 vWood;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
 vec2 d=(fract((vWood.xy-vec2(2.3,.151))/vec2(.184,.18)+.5)-.5);
 float angle=atan(d.y,d.x);
 float dist=length(d)*(1.+.041*sin(6.*angle)+.05*sin(angle*3.+vWood.x));
 float rings=sin(129.*dist+sin(45.*dist));
 float grain=fract(sin(dot(floor(vWood.xy*650.),vec2(41.3,69.5)))*1326.);
 diffuseColor.rgb*=(.94+.14*rings+.27*grain)*(1.-.71*smoothstep(.356,.478,dist));`,
    )
}
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 6; j++) {
    const x = 2.3 + i * 0.184,
      y = 0.151 + j * 0.18,
      z = -4.23 + rand() * 0.09,
      r = 0.08 + rand() * 0.012
    rod(V(x, y, -4.46), V(x, y, z), r, bark)
    rod(V(x, y, z), V(x, y, z + 0.012), r * 0.94, endGrain)
  }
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
  light(x, 1.1, -3.84, 0xffad61, 1.7, 2.4)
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
box(-1.88, 0.5, -3.45, 1, 0.13, 0.42, glass, 0, 0, 0, 0.052)
for (let i of [-1, 1])
  for (let j of [-1, 1])
    box(-1.88 + i * 0.416, 0.23, -3.45 + j * 0.144, 0.072, 0.46, 0.072, steel)
for (let i of [-1, 1]) {
  box(-1.88 + i * 0.821, 0.4, -4.004, 0.088, 0.805, 0.093, black)
  box(-1.88 + i * 0.833, 0.795, -4.146, 0.084, 0.146, 0.442, black)
}
box(-1.88, 1.017, -4.225, 0.78, 0.285, 0.054, black, -0.16)
box(-1.88, 0.873, -4.179, 0.87, 0.024, 0.122, walnut)
for (let j of [-1, 0, 1])
  box(-1.88 + j * 0.087, 0.09, -4.187, 0.044, 0.028, 0.234, gold, 0.12)
for (let i of [-1, 1]) {
  box(
    -1.88 + i * 0.188,
    1.034,
    -4.177,
    0.353,
    0.259,
    0.012,
    ivory,
    -0.16,
    i * 0.061,
  )
  for (let j = 0; j < 17; j++)
    box(
      -1.88 + i * 0.188,
      0.93 + 0.012 * j,
      -4.14 - 0.002 * j,
      0.31,
      0.0016,
      0.006,
      black,
    )
}

rod(V(-1.88, 2.07, -4.91), V(-1.88, 2.07, -4.78), 0.35, gold)
contact(1.77, -2.5, 2.52, 1.7, 0.036)
contact(1.42, -0.93, 4.1, 2, 0.042)
contact(3.78, -2.48, 2, 4, 0.042)
contact(-1.8, -4, 3.2, 2.8, 0.012)
contact(1.58, -4.4, 5, 2.5, 0.01)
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
// Fruit bowl, cup, picture rail, sofa trim and accessories
rod(V(2.08, 0.59, -2.59), V(2.08, 0.676, -2.59), 0.087, cream, 0.191)
for (let j = 0; j < 6; j++) {
  let x = 2.08 + 0.105 * Math.cos(j * 1.26),
    z = -2.59 + 0.104 * Math.sin(j * 1.26)
  put(
    new T.SphereGeometry(0.063, 16, 10),
    [0xb32916, 0xea9122, 0x8b9c36][j % 3],
    x,
    j === 5 ? 0.779 : 0.699,
    z,
  )
}
rod(V(1.83, 0.595, -2.239), V(1.83, 0.731, -2.239), 0.047, white, 0.056)
rod(V(1.83, 0.729, -2.239), V(1.83, 0.733, -2.239), 0.049, walnut)
put(new T.TorusGeometry(0.04, 0.009, 8, 16), cream, 1.888, 0.672, -2.239)
bake(room)

// Opaque windows and the stair enclosure hide the neighbourhood upstairs.
// Keep the light set fixed so the threshold never triggers shader compilation.
for (const child of [...room.children]) if (child.isLight) scene.attach(child)
const interiors = scene.children
  .slice(insideStart)
  .filter((o) => o !== home.entrance && !o.isLight)
export function visibility(p, mode, refreshShadows) {
  const enclosed =
    mode === 'inside' && (p.z < -6.93 || p.x > 0.08 || p.x < -2.64)
  const showInterior =
    refreshShadows ||
    mode === 'inside' ||
    mode === 'fly' ||
    Math.hypot(p.x + 1, p.z + 3.1) < 6
  for (const obj of neighborhood) obj.visible = refreshShadows || !enclosed
  for (const obj of interiors) obj.visible = showInterior
  // Allow one reflection pass only in the immediate vicinity of a vanity.
  for (const mirror of home.mirrors)
    mirror.visible =
      mode === 'inside' &&
      p.x < 0.1 &&
      p.x > -2.49 &&
      Math.abs(p.z - mirror.position.z) < 1.75
  rain.shelter(enclosed)
}
