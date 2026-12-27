import { Reflector } from './Reflector.js'
import * as T from './three.module.min.js'

// Local plan coordinates in metres. Increasing d points toward the backyard.
// Facing the linen closet from the stairs, the music room is on the left.
// Both bedroom thresholds line up across this short arm of the hallway.
export function buildWing({
  scene,
  b,
  orb,
  disc,
  put,
  line,
  solid,
  shade,
  wall,
  door,
  down,
  lit,
  bake,
  v,
  mat,
  rand,
  top,
  H,
  paint,
  white,
  cream,
  walnut,
  brass,
  chrome,
  ink,
  dark,
  quartz,
  rail,
  silver,
  linen,
  glass,
  carpet,
  runner,
  closet,
  quilt,
  glow,
  fabrics = [],
}) {
  const mirrors = []
  const [floral, sand, clothes, collection] = fabrics
  const pi = Math.PI,
    half = pi / 2,
    navy = 0x182943,
    pink = 0xffb9b6,
    black = 0x0c0d13
  const cotton = mat(0xfff9f3, null, { roughness: 0.86 })
  const blush = mat(0xf2a69a, sand, {
    roughness: 0.897,
    bumpMap: quilt,
    bumpScale: 0.012,
  })
  blush.color.setRGB(1.24, 1.02, 1.37)
  blush.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
     float value=dot(diffuseColor.rgb,vec3(.3,.6,.1));
     diffuseColor.rgb=vec3(.96,.46,.45)*(.36+1.16*value);`,
    )
  }
  const textile = (map, c = white) =>
    mat(c, map, { roughness: 1, bumpMap: map, bumpScale: 0.011 })
  const bloom = textile(floral),
    oat = textile(sand),
    rose = blush
  const shelfPhoto = mat(white, collection),
    rackPhoto = mat(white, clothes)
  const plastic = mat(0xf4f3ee, null, { roughness: 0.33 })
  const coolRug = mat(0xcedeef, runner)
  coolRug.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
    float luma=dot(diffuseColor.rgb,vec3(.299,.587,.114));
    diffuseColor.rgb=mix(vec3(.072,.101,.144),vec3(.96,.89,.76),sqrt(luma));`,
    )
  }
  const fabricBlue = textile(sand, 0x438496)
  // Each assembly has a local right and depth axis, including its colliders.
  function frame(x, d, a = 0) {
    const c = Math.cos(a),
      s = Math.sin(a)
    const xy = (u, f) => [x + u * c - f * s, d + u * s + f * c]
    const part = (u, f, y, w, l, t, m, r = 0, yaw = 0) =>
      b(...xy(u, f), y, w, l, t, m, a + yaw, r)
    const block = (u, f, w, l, pad = 0.14) =>
      solid(
        ...xy(u, f),
        Math.abs(w * c) + Math.abs(l * s),
        Math.abs(l * c) + Math.abs(w * s),
        pad,
      )
    return { part, block, xy }
  }
  // A texture on a single face, not wrapped down the sides of furniture.
  function print(x, d, y, w, h, m, a = 0) {
    put(new T.PlaneGeometry(w, h), m, x, top + y, -d, 0, a)
  }
  function canvasSurface(draw, bright = false) {
    if (typeof document === 'undefined') return mat(ink)
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = 432
    draw(canvas.getContext('2d'))
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return bright ? new T.MeshBasicMaterial({ map }) : mat(white, map)
  }
  function blind(x, d, width, h, sill, a) {
    const { part } = frame(x, d, a)
    const mid = sill + h / 2
    part(0, 0, mid, width + 0.159, 0.08, h + 0.152, white)
    part(0, -0.048, mid, width, 0.03, h, glass)
    part(0, -0.071, mid, 0.051, 0.035, h, white)
    part(0, -0.078, sill, width + 0.193, 0.184, 0.051, plastic)
    part(0, -0.084, sill + h, width + 0.13, 0.093, 0.082, white)
    for (let j = 0; j < 25; j++) {
      const y = sill + h - 0.045 - (j * h) / 25.5
      part(0, -0.096, y, width, 0.034, h / 30, cream)
      part(0, -0.114, y - 0.015, width, 0.007, 0.005, white)
    }
    for (let side of [-1, 1])
      part(side * width * 0.38, -0.12, mid, 0.006, 0.004, h, white)
  }
  function ceiling(x, d, power, tint = 0xffefdc) {
    // Shadows are cached by the renderer until the weather changes.
    const light = new T.SpotLight(tint, power, 4.5, 1.12, 0.68, 2)
    light.position.copy(v(x, d, H - 0.108))
    light.target.position.copy(v(x, d, 0))
    light.castShadow = true
    light.shadow.mapSize.set(768, 768)
    light.shadow.camera.near = 0.16
    light.shadow.camera.far = 4.5
    light.shadow.normalBias = 0.009
    light.shadow.bias = -0.00045
    scene.add(light, light.target)
  }
  // Hallway and shared partitions. The vacuum side is a continuous wall.
  const entry = -3.29
  for (const [start, end] of [
    [6.78, 6.89],
    [8.19, 8.31],
  ]) {
    wall(-5.32, entry - 0.52, start, end)
    wall(entry + 0.52, start === 6.78 ? -2.55 : -2.065, start, end)
  }
  door(entry, 6.84, pi, -1)
  door(entry, 8.25, 0, 1)
  wall(-2.16, -2.065, 8.19, 11.46)
  wall(-0.945, 0.45, 8.19, 8.31)
  wall(-0.945, -0.853, 8.31, 9.255)
  wall(-0.945, -0.853, 10.295, 11.52)
  door(-0.899, 9.775, -half, -1)
  wall(0.32, 0.44, 8.28, 15.99)
  wall(-5.29, -2.055, 11.42, 11.53)
  wall(-1.015, 0.34, 11.42, 11.53)
  door(-1.535, 11.475, 0, -1)
  // Dressing closet off the bedroom vestibule, ensuite beyond it.
  wall(-1.014, -0.93, 11.5, 11.674)
  wall(-1.014, -0.93, 12.714, 12.899)
  wall(-1.097, 0.33, 12.834, 12.93)
  wall(-1.097, -0.998, 12.92, 13.034)
  wall(-1.097, -0.998, 14.074, 15.99)
  door(-1.047, 13.554, -half, 1)
  // Pocket door, left open
  for (const d of [11.674, 12.714])
    b(-0.961, d, 1.061, 0.138, 0.069, 2.12, white)
  b(-0.97, 12.194, 2.326, 0.111, 1.102, 0.407, paint)
  b(-0.97, 12.194, 2.115, 0.154, 1.192, 0.082, white)
  b(-0.905, 11.753, 1.047, 0.047, 0.348, 2.09, plastic)
  solid(-0.91, 11.752, 0.054, 0.346, 0.09)
  // Pull-up bar fixed to the front room jamb and the bifold linen doors.
  line(-3.809, 6.865, 2.026, -2.771, 6.865, 2.026, 0.022, chrome)
  for (let x of [-3.526, -3.054]) {
    line(x - 0.198, 6.865, 2.026, x + 0.198, 6.865, 2.026, 0.036, ink)
    line(x - 0.102, 6.865, 2.026, x - 0.096, 6.865, 2.026, 0.037, 0xc53821)
  }
  b(-4.917, 7.544, 1.205, 0.647, 1.289, 2.41, cream)
  solid(-4.917, 7.544, 0.647, 1.289)
  for (let j = 0; j < 4; j++) {
    const { part } = frame(
      -4.517,
      7.047 + j * 0.327,
      half + (j % 2 ? 1 : -1) * 0.31,
    )
    part(0, 0, 1.078, 0.346, 0.041, 2.156, paint)
    for (let y of [0.527, 1.561]) {
      part(0, -0.023, y, 0.294, 0.025, 0.942, white)
      part(0, -0.041, y, 0.244, 0.021, 0.87, paint)
    }
    if (j === 1 || j === 2)
      part(
        j === 1 ? 0.087 : -0.087,
        -0.073,
        1,
        0.038,
        0.067,
        0.038,
        chrome,
        0.015,
      )
  }
  for (const x of [-2.04, -0.963]) {
    b(x, 9.02, 1.173, 0.029, 0.094, 0.151, white)
    b(x, 9.02, 1.173, 0.047, 0.041, 0.07, cream)
  }
  b(-2.044, 9.877, 0.177, 0.033, 0.517, 0.238, white)
  for (let j = 0; j < 20; j++)
    b(-2.023, 9.659 + j * 0.023, 0.177, 0.014, 0.009, 0.171, 0xbfb7ab)
  const lime = 0xb4b637
  b(-1.865, 10.85, 0.066, 0.296, 0.356, 0.11, dark, 0, 0.04)
  b(-1.865, 10.691, 0.072, 0.245, 0.039, 0.032, lime)
  for (const [y, r, h, m] of [
    [0.105, 0.073, 0.352, ink],
    [0.425, 0.084, 0.242, silver],
    [0.66, 0.096, 0.049, lime],
    [0.705, 0.064, 0.063, ink],
  ])
    disc(-1.871, 10.9, y, r, h, m)
  line(-1.87, 10.895, 0.7, -1.87, 10.955, 1.158, 0.031, dark)
  line(-1.87, 10.955, 1.158, -1.87, 10.795, 1.158, 0.029, lime)
  for (let j = 0; j < 4; j++)
    put(
      new T.TorusGeometry(0.133, 0.007, 5, 28).scale(0.84, 1.62, 1),
      ink,
      -1.827 + j * 0.012,
      top + 0.551,
      -10.98,
      0,
      0.98,
    )
  solid(-1.88, 10.85, 0.29, 0.367, 0.102)
  for (let x of [-3.77, -1.41]) down(x, 7.48)
  for (let d of [9.084, 10.671]) down(-1.49, d)
  lit(-1.67, 7.51, 2.23, 5.5, 3.79)
  lit(-1.505, 10.32, 2.22, 4.4, 3.49)
  ceiling(2.14, 2.98, 6.65)
  ceiling(2.37, 7.58, 5.72)
  bake(scene)
  // Soft goods. Profile a continuous duvet over the top and sides of the
  // mattress. Vary the folds, turned down edge and loft between the three beds.
  function quiltedBed(x, d, w, a, fabric, kind) {
    const primary = kind === 'primary',
      music = kind === 'music'
    const { part, block, xy } = frame(x, d, a)
    const base = primary ? cotton : ink
    const length = primary ? 2.09 : 1.944
    const head = length / 2
    part(0, 0, 0.21, w, length, 0.331, base, 0.042)
    part(0, 0, 0.397, w - 0.079, length - 0.152, 0.186, fabric, 0.068)
    part(
      0,
      head - 0.035,
      0.598,
      w,
      0.078,
      1.102,
      primary ? cotton : music ? white : ink,
      0.033,
    )
    if (primary)
      for (let i = 0; i < 12; i++)
        part(
          ((i - 5.5) * w) / 12,
          head - 0.089,
          0.836,
          w / 12 - 0.003,
          0.097,
          0.674,
          cotton,
          0.044,
        )
    for (let s of [-1, 1])
      for (let j of [-1, 1])
        part(
          s * (w / 2 - 0.068),
          j * (head - 0.065),
          0.054,
          0.057,
          0.063,
          0.105,
          walnut,
        )
    const geom = new T.PlaneGeometry(1, 1, 88, 106)
    const pos = geom.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i),
        f = pos.getY(i),
        k = f + 0.5
      const r = u * (w + 0.487),
        q = k * (length - 0.025) - head - 0.198
      const edge = Math.max(0, Math.abs(r) - w * 0.5 + 0.093)
      const foot = Math.max(0, -q - head + 0.12)
      const roll = Math.max(0, (k - 0.835) * 6.061)
      const wave =
        0.018 * Math.sin(21 * r + Math.sin(q * 6) + 4 * q) +
        0.012 * Math.cos(29 * q + 4 * Math.sin(r * 5)) +
        0.004 * Math.sin(50 * q - 21 * r)
      const loft = music
        ? 0.063 * Math.cos(7 * q + u * 3) + 0.035 * Math.sin(11 * r + 2 * q)
        : 0.018 * Math.cos(9 * q + 5 * r)
      const crease =
        0.009 *
        Math.sin(41 * r + 4 * Math.sin(6 * q) + 12 * q) *
        Math.cos(q * 4 + r)
      const h =
        0.624 +
        (primary ? 0.48 : 1) * wave +
        crease +
        loft +
        0.061 * Math.sin(roll * pi) -
        Math.hypot(edge, foot) * 0.95
      const xx = r - Math.sign(r) * (edge - 0.154 * Math.tanh(8 * edge))
      const zz =
        q +
        foot -
        0.161 * Math.tanh(10 * foot) -
        roll * roll * 0.168 +
        0.029 * Math.sin(11 * r) +
        0.018 * Math.sin(22 * r + 2 * q)
      pos.setXYZ(i, xx, h, -zz)
      if (music) geom.attributes.uv.setXY(i, 2.21 * (u + 0.5), k * 3.18)
    }
    geom.computeVertexNormals()
    const cover = fabric.clone()
    cover.onBeforeCompile = fabric.onBeforeCompile
    cover.side = T.DoubleSide
    put(geom, cover, x, top, -d, 0, a)
    const pillows = primary ? 2 : 1
    for (let j = 0; j < pillows; j++) {
      const u = (j - (pillows - 1) / 2) * w * 0.45
      part(
        u,
        head - 0.333,
        0.591,
        (w * 0.69) / pillows,
        0.323,
        0.116,
        primary ? 0xf8b7ac : white,
        0.072,
      )
      // Rounded, inclined pillows, using the same local axes as the duvet.
      const pillow = new T.SphereGeometry(1, 32, 22)
      const pt = pillow.attributes.position
      for (let k = 0; k < pt.count; k++) {
        const soft = (n) => Math.sign(n) * Math.pow(Math.abs(n), 0.52)
        const xx = soft(pt.getX(k)),
          zz = soft(pt.getZ(k)),
          yy = soft(pt.getY(k))
        pt.setXYZ(
          k,
          (xx * w * 0.386) / pillows,
          yy * (0.106 - 0.016 * Math.cos(xx * 8)),
          zz * 0.193,
        )
      }
      pillow.rotateX(music ? 0.47 : 0.72)
      pillow.computeVertexNormals()
      const [px, pd] = xy(u, head - 0.283)
      put(
        pillow,
        primary ? 0xf7b6b1 : music ? 0x0e515f : pink,
        px,
        top + 0.696,
        -pd,
        0,
        a + 0.06,
      )
    }
    block(0, 0, w, length, 0.117)
    shade(x, d, primary ? 3.34 : w * 1.72, primary ? 2.69 : 3.1)
  }
  function hanging(x, d, w, a, material = rackPhoto) {
    const { part, xy, block } = frame(x, d, a)
    part(0, 0.133, 1.128, w, 0.183, 2.222, 0x312929)
    print(...xy(0, 0.029), 1.086, w - 0.072, 2.056, material, a)
    for (const s of [-1, 1])
      part(s * (w / 2 - 0.018), 0, 1.136, 0.048, 0.458, 2.269, white)
    part(0, 0, 2.187, w, 0.472, 0.083, white)
    part(0, -0.065, 1.726, w - 0.04, 0.255, 0.033, chrome)
    part(0, -0.076, 0.094, w, 0.307, 0.08, cream)
    for (let j = 0; j < 5; j++) {
      const u = (j - 2) * w * 0.173
      part(
        u,
        -0.062,
        1.822,
        w * 0.177,
        0.21,
        0.119,
        [cream, navy, walnut, dark][j % 4],
        0.032,
      )
      part(
        u + 0.007,
        -0.06,
        1.94,
        w * 0.168,
        0.22,
        0.097,
        [dark, cream, navy][j % 3],
        0.027,
      )
    }
    block(0, 0, w, 0.4, 0.068)
  }
  function shelves(x, d, a, w, m) {
    const { part, xy, block } = frame(x, d, a)
    part(0, 0.084, 1.124, w, 0.18, 2.24, m)
    print(...xy(0, -0.011), 1.401, w - 0.03, 1.616, shelfPhoto, a)
    for (let s of [-1, 1])
      part(s * (w / 2 - 0.014), 0.014, 1.124, 0.032, 0.354, 2.246, m)
    for (let h of [0.591, 0.963, 1.254, 1.547, 1.847, 2.209])
      part(0, -0.036, h, w, 0.29, 0.032, m)
    for (let j = 0; j < 3; j++) {
      part(0, -0.045, 0.116 + 0.183 * j, w - 0.048, 0.18, 0.169, m)
      part(0, -0.146, 0.139 + 0.183 * j, 0.159, 0.044, 0.017, chrome)
    }
    for (let j = 0; j < 5; j++) {
      const u = (rand() - 0.5) * w * 0.68
      const h = [0.609, 0.981, 1.272, 1.565, 1.865][j]
      if (j % 2 === 0) {
        for (let k = 0; k < 3; k++)
          part(
            u,
            -0.093,
            h + 0.012 + 0.027 * k,
            0.142 + rand() * 0.037,
            0.126,
            0.023,
            [walnut, navy, cream][k],
            0.002,
            rand() * 0.21,
          )
      } else {
        const [px, pd] = xy(u, -0.096)
        disc(px, pd, h, 0.049, 0.017, brass)
        orb(px, pd, h + 0.074, 0.057, 0.057, 0.057, j === 1 ? glass : chrome)
        disc(px, pd, h + 0.13, 0.011, 0.014, brass)
      }
    }
    block(0, 0, w, 0.321, 0.095)
  }
  const code = canvasSurface((ctx) => {
    ctx.fillStyle = '#10151e'
    ctx.fillRect(0, 0, 768, 432)
    ctx.fillStyle = '#252d39'
    ctx.fillRect(0, 0, 172, 432)
    ctx.fillRect(0, 0, 768, 23)
    ctx.fillStyle = '#30537b'
    ctx.fillRect(0, 418, 768, 14)
    ctx.font = '10px monospace'
    for (let i = 0; i < 31; i++) {
      ctx.fillStyle = '#9ba8b3'
      ctx.fillText('  ' + (i + 1), 177, 37 + i * 12)
      ctx.fillRect(12 + (i % 4) * 6, 32 + i * 12, 20 + rand() * 89, 3)
      let u = 218 + 18 * Math.floor(2 + Math.sin(i * 0.7) * 2)
      for (let j = 0; j < 2 + rand() * 5; j++) {
        ctx.fillStyle = ['#be85dc', '#9accf5', '#9acfa3', '#d5dfec', '#f2b17c'][
          Math.floor(rand() * 5)
        ]
        const len = 6 + rand() * 72
        ctx.fillRect(u, 31 + i * 12, len, 4)
        u += len + 5
      }
    }
  }, true)
  function workstation(x, d, a, w, music) {
    const { part, block, xy } = frame(x, d, a)
    const m = music ? white : ink
    part(0, 0, 0.722, w, 0.557, 0.045, m, 0.011)
    for (let s of [-1, 1])
      part(s * (w / 2 - 0.064), 0, 0.353, 0.058, 0.478, 0.708, m)
    part(-w * 0.336, 0, 0.352, w * 0.26, 0.463, 0.696, m)
    for (let j = 0; j < 4; j++) {
      part(-w * 0.336, -0.24, 0.111 + j * 0.164, w * 0.249, 0.026, 0.156, m)
      part(-w * 0.336, -0.266, 0.132 + j * 0.164, 0.105, 0.021, 0.016, chrome)
    }
    for (const [u, ang] of music
      ? [
          [-0.286, 0.31],
          [0.273, -0.122],
        ]
      : [[0.071, 0]]) {
      const width = music ? 0.521 : 0.63
      part(u, 0.137, 0.901, 0.043, 0.043, 0.322, dark)
      part(u, 0.124, 0.762, 0.225, 0.147, 0.025, ink, 0.011)
      part(u, 0.119, 1.081, width, 0.038, 0.331, black, 0.014, ang)
      print(
        ...xy(u + 0.024 * Math.sin(ang), 0.119 - 0.024 * Math.cos(ang)),
        1.081,
        width - 0.027,
        0.298,
        ang < 0 ? code : glass,
        a + ang,
      )
    }
    part(0.063, -0.108, 0.753, 0.739, 0.284, 0.009, dark)
    part(0.036, -0.116, 0.769, 0.414, 0.137, 0.023, ink, 0.008)
    for (let i = -6; i <= 6; i++)
      for (let j = 0; j < 4; j++)
        part(
          0.034 + i * 0.03,
          -0.164 + j * 0.03,
          0.786,
          0.026,
          0.025,
          0.009,
          j === 0 ? 0x30557f : 0x414959,
        )
    orb(...xy(0.334, -0.124), 0.779, 0.04, 0.054, 0.027, ink, a)
    if (music) {
      part(-0.337, -0.09, 0.792, 0.284, 0.17, 0.017, silver)
      part(-0.337, -0.007, 0.886, 0.29, 0.013, 0.182, ink)
      print(...xy(-0.337, -0.016), 0.887, 0.267, 0.156, code, a)
      const led = new T.MeshBasicMaterial({
        color: new T.Color(5, 0.132, 0.021),
      })
      part(0, 0.253, 0.7, w, 0.015, 0.031, led)
      lit(...xy(0, 0.307), 0.894, 1.43, 1.397, 0xff340e)
    }
    block(0, 0, w, 0.52, 0.101)
    const [cx, cd] = xy(0.011, -0.521)
    const chair = frame(cx, cd, a + 0.284)
    disc(cx, cd, 0.081, 0.033, 0.387, chrome)
    chair.part(0, 0, 0.46, 0.457, 0.428, 0.101, dark, 0.048)
    chair.part(0, -0.185, 0.683, 0.055, 0.043, 0.466, ink)
    chair.part(0, -0.213, 0.846, 0.444, 0.107, 0.579, dark, 0.051)
    chair.part(0, -0.265, 0.871, 0.379, 0.029, 0.442, 0x272933, 0.014)
    for (let k = 0; k < 26; k++)
      chair.part(0, -0.283, 0.663 + k * 0.016, 0.347, 0.004, 0.003, black)
    for (let j = 0; j < 5; j++) {
      const t = (j * 2 * pi) / 5,
        u = cx + 0.219 * Math.sin(t),
        z = cd + 0.219 * Math.cos(t)
      line(cx, cd, 0.129, u, z, 0.074, 0.018, dark)
      orb(u, z, 0.043, 0.038, 0.033, 0.043, ink)
    }
    for (let s of [-1, 1]) {
      chair.part(0.231 * s, -0.039, 0.558, 0.021, 0.034, 0.241, ink)
      chair.part(0.231 * s, -0.039, 0.671, 0.047, 0.239, 0.036, dark, 0.015)
    }
    shade(cx, cd, 0.91, 0.834, 0.044)
    solid(cx, cd, 0.44, 0.405, 0.063)
  }
  function chartPrint() {
    return canvasSurface((c) => {
      const sky = c.createLinearGradient(0, 0, 0, 432)
      sky.addColorStop(0, '#729dd4')
      sky.addColorStop(0.61, '#c8e6f2')
      sky.addColorStop(1, '#3e8c98')
      c.fillStyle = sky
      c.fillRect(0, 0, 768, 432)
      for (let i = 0; i < 4; i++) {
        c.fillStyle = ['#6f8da1', '#436f83', '#235766', '#152e36'][i]
        c.beginPath()
        c.moveTo(0, 432)
        for (let x = 0; x < 780; x += 6)
          c.lineTo(
            x,
            191 + 48 * i - 68 * Math.sin(x / 107 + i * 3) + 13 * rand(),
          )
        c.lineTo(768, 432)
        c.fill()
      }
    })
  }
  // Front bedroom (0404, 22–35 seconds). Desk and bed share the window
  // wall. The piano faces the clothes rail, across the foot of the bed.
  blind(-3.74, 3.343, 1.254, 1.067, 1.082, pi)
  quiltedBed(-4.624, 4.396, 1.046, pi, bloom, 'music')
  workstation(-3.53, 3.698, pi, 1.096, true)
  shelves(-2.833, 4.55, -half, 0.765, white)
  hanging(-4.563, 6.517, 1.213, 0)
  for (let j = 0; j < 2; j++)
    print(
      -4.768 + j * 0.172,
      3.314,
      1.552,
      0.16,
      0.124,
      j ? chartPrint() : carpet,
      pi,
    )
  const poster = canvasSurface((c) => {
    c.fillStyle = '#101725'
    c.fillRect(0, 0, 768, 432)
    c.fillStyle = '#e3ebf9'
    c.beginPath()
    c.arc(375, 219, 208, 0, 2 * pi)
    c.fill()
    c.fillStyle = '#1c3459'
    c.beginPath()
    c.arc(375, 219, 196, 0, 2 * pi)
    c.fill()
    c.fillStyle = '#fff'
    c.font = 'bold 86px sans-serif'
    c.textAlign = 'center'
    c.fillText('SPACE', 375, 247)
  })
  print(-3.152, 3.505, 2.274, 0.357, 0.192, poster, pi)
  b(-4.532, 5.558, 0.739, 1.307, 0.332, 0.148, ink, 0, 0.017)
  for (let i = 0; i < 52; i++) {
    const x = -5.141 + i * 0.0239
    b(x, 5.614, 0.824, 0.0226, 0.202, 0.028, white)
    if (i % 7 !== 2 && i % 7 !== 6)
      b(x + 0.011, 5.574, 0.847, 0.015, 0.117, 0.026, black)
  }
  for (let s of [-1, 1]) {
    b(-4.532 + s * 0.588, 5.554, 0.342, 0.056, 0.277, 0.683, ink)
    b(
      -4.532 + s * 0.106,
      5.421,
      0.979,
      0.204,
      0.021,
      0.287,
      cream,
      0.079 * s,
      0.003,
    )
    for (let j = 0; j < 21; j++)
      b(
        -4.532 + s * 0.106,
        5.435,
        0.869 + j * 0.011,
        0.166,
        0.005,
        0.0016,
        dark,
      )
  }
  b(-4.532, 5.399, 0.894, 0.58, 0.012, 0.134, ink)
  solid(-4.532, 5.55, 1.295, 0.313, 0.079)
  // Sunburst acoustic guitar, strings, fret wire, tuning pegs and shoulder strap.
  const gx = -5.019,
    gd = 6.021
  for (const [h, w] of [
    [0.221, 0.174],
    [0.441, 0.131],
  ]) {
    orb(gx, gd, h, w, 0.071, w * 0.98, 0x602811)
    orb(gx + 0.013, gd - 0.03, h, w * 0.92, 0.063, w * 0.94, 0xb96924)
  }
  orb(gx + 0.03, gd - 0.097, 0.382, 0.054, 0.009, 0.053, ink)
  b(gx + 0.031, gd - 0.088, 0.735, 0.051, 0.028, 0.644, walnut)
  b(gx + 0.031, gd - 0.099, 1.095, 0.076, 0.038, 0.151, walnut, 0, 0.01)
  b(gx + 0.025, gd - 0.106, 0.203, 0.142, 0.017, 0.033, ink)
  for (let j = 0; j < 6; j++) {
    const u = gx + 0.011 + 0.008 * j
    line(u, gd - 0.118, 0.194, u, gd - 0.124, 1.082, 0.0014, chrome)
    orb(
      gx + 0.03 + (j % 2 ? -0.049 : 0.049),
      gd - 0.092,
      1.052 + Math.floor(j / 2) * 0.047,
      0.012,
      0.008,
      0.012,
      chrome,
    )
  }
  for (let j = 0; j < 14; j++)
    b(gx + 0.03, gd - 0.106, 0.552 + 0.034 * j, 0.052, 0.009, 0.003, chrome)
  for (let s of [-1, 1])
    line(-5.157, 6.038, 1.755, -5.137, 6.047 + s * 0.201, 1.611, 0.014, walnut)
  b(-5.152, 6.039, 1.396, 0.141, 0.287, 0.426, dark, 0, 0.056)
  for (let i = 0; i < 5; i++) {
    b(
      -3.873,
      6.539,
      0.128 + i * 0.15,
      0.325,
      0.324,
      0.123,
      i % 2 ? 0x557535 : 0xb48b39,
      0,
      0.019,
    )
    b(-3.873, 6.369, 0.127 + i * 0.15, 0.118, 0.021, 0.023, ink)
  }
  b(-3.873, 6.539, 0.819, 0.336, 0.332, 0.051, walnut)
  for (let i = 0; i < 7; i++)
    orb(
      -3.956 + rand() * 0.17,
      6.44 + rand() * 0.135,
      0.891,
      0.043,
      0.044,
      0.045,
      i % 3 ? cream : 0xabc72d,
    )
  solid(-3.873, 6.539, 0.317, 0.321, 0.058)
  b(-2.837, 5.473, 0.445, 0.31, 0.598, 0.871, silver, 0, 0.028)
  b(-3.002, 5.473, 0.459, 0.026, 0.549, 0.765, dark)
  for (let j = 0; j < 3; j++)
    b(
      -2.85,
      5.471,
      0.9 + j * 0.037,
      0.213,
      0.297,
      0.034,
      [navy, cream, ink][j],
      0.168,
    )
  solid(-2.837, 5.473, 0.31, 0.59, 0.089)
  // Narrow mirror beside the hinge and a framed paper on the open door.
  b(-2.681, 6.351, 1.208, 0.024, 0.639, 1.7, silver)
  b(-2.838, 6.337, 1.436, 0.019, 0.311, 0.405, 0xc77849)
  b(-2.851, 6.337, 1.436, 0.014, 0.287, 0.379, cream)
  print(-2.86, 6.337, 1.44, 0.24, 0.17, poster, -half)
  for (let d of [4.233, 5.872]) down(-3.792, d)
  lit(-3.848, 4.706, 2.182, 1.39, 3.28, 0xdde5ff)
  ceiling(-3.807, 5.174, 6.28, 0xffedcf)
  bake(scene)

  // Music stand, wall plaque, power leads, waste bin and practice papers.
  // Folded music book on the stand
  b(-4.545, 5.397, 0.965, 0.46, 0.013, 0.304, 0x19424a)
  disc(-2.898, 4.943, 0.018, 0.097, 0.309, plastic, 0.137)
  disc(-2.898, 4.943, 0.322, 0.116, 0.009, 0xa3a19f)
  for (let j = 0; j < 3; j++)
    line(
      -3.277 + j * 0.017,
      3.452,
      0.661,
      -3.479 + j * 0.025,
      3.471,
      0.021,
      0.005,
      dark,
    )
  // Bedroom opposite, 0404 at 0–21 seconds. Window on the outside wall,
  // open wardrobe on the left of the door, black bed on the right.
  blind(-5.203, 9.748, 1.207, 1.029, 1.151, half)
  b(-3.855, 9.841, 0.016, 1.98, 2.25, 0.025, carpet)
  quiltedBed(-2.748, 10.357, 1.023, 0, oat, 'study')
  workstation(-4.831, 9.796, half, 1.094, false)
  shelves(-3.848, 11.208, 0, 0.889, 0x35241c)
  b(-4.768, 11.265, 1.166, 0.91, 0.246, 2.327, white)
  const chart = canvasSurface((c) => {
    c.fillStyle = '#1e2435'
    c.fillRect(0, 0, 768, 432)
    for (let j = 0; j < 224; j++) {
      const x = (j % 16) * 46 + 16,
        y = Math.floor(j / 16) * 28 + 20
      c.fillStyle = ['#695064', '#2f617a', '#873f41', '#47597d'][
        Math.floor(rand() * 4)
      ]
      c.fillRect(x, y, 43, 25)
      c.fillStyle = '#9fabbc'
      c.fillRect(x + 5, y + 6, 15 + rand() * 19, 3)
    }
  })
  print(-4.725, 11.135, 1.643, 0.791, 0.464, chart)
  hanging(-4.531, 8.574, 1.212, pi)
  b(-3.951, 8.753, 1.065, 0.06, 0.623, 2.13, white, 0.31, 0.004)
  solid(-3.966, 8.753, 0.16, 0.615, 0.048)
  b(-4.963, 9.088, 1.623, 0.092, 0.357, 0.367, navy, 0, 0.023)
  for (let d of [8.976, 9.165])
    line(-4.967, d, 1.731, -5.174, 9.071, 2.051, 0.019, navy)
  disc(-4.391, 8.943, 0.043, 0.094, 0.759, dark)
  for (let j = 0; j < 17; j++)
    disc(-4.391, 8.943, 0.179 + j * 0.033, 0.096, 0.005, silver)
  solid(-4.39, 8.937, 0.196, 0.211, 0.073)
  const sign = canvasSurface((c) => {
    c.fillStyle = '#0c0f15'
    c.fillRect(0, 0, 768, 432)
    c.fillStyle = '#f4f4ee'
    c.font = '900 169px sans-serif'
    c.textAlign = 'center'
    c.fillText('COMMON', 384, 186, 706)
    c.fillText('SENSE', 384, 371, 691)
  })
  print(-3.661, 8.325, 1.741, 0.261, 0.173, sign, pi)
  // Desk lamp, cables, stacked paper, notebook and pen cup.
  b(-4.827, 9.375, 0.762, 0.219, 0.287, 0.034, cream, 0.067)
  b(-4.807, 9.379, 0.788, 0.145, 0.212, 0.023, navy, -0.053)
  disc(-5.021, 9.471, 0.754, 0.048, 0.117, silver)
  for (let j = 0; j < 6; j++) {
    const u = -5.048 + 0.01 * j
    line(
      u,
      9.466,
      0.825,
      u + rand() * 0.047,
      9.46 + rand() * 0.043,
      0.943 + rand() * 0.087,
      0.005,
      j % 2 ? navy : walnut,
    )
  }
  b(-4.807, 10.185, 0.79, 0.118, 0.163, 0.088, white, 0.062, 0.018)
  disc(-4.76, 10.089, 0.752, 0.039, 0.113, white)
  line(-4.782, 9.983, 1.071, -4.919, 10.102, 0.834, 0.006, black)
  // Clothes, a silver notebook computer, pink pillow and two-step stool.
  // Loose garments lie across the duvet, with corners hanging over the side.
  const checked = canvasSurface((c) => {
    c.fillStyle = '#353843'
    c.fillRect(0, 0, 768, 432)
    for (let j = 0; j < 22; j++) {
      c.fillStyle = '#afb6bb88'
      c.fillRect(36 * j, 0, 13, 432)
      c.fillRect(0, 36 * j, 768, 13)
      c.fillStyle = '#eae9ec'
      c.fillRect(36 * j, 0, 2, 432)
      c.fillRect(0, 36 * j, 768, 2)
    }
  })
  const cloth = [
    textile(sand, 0x561b19),
    checked,
    textile(sand, 0x545260),
    textile(floral),
  ]
  for (let j = 0; j < 4; j++) {
    const g = new T.PlaneGeometry(1, 1, 32, 26),
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        f = p.getY(i)
      let xx =
        0.63 * u +
        0.051 * Math.sin(10 * f + 8 * j) +
        0.04 * Math.sin(u * 13 + 3 * f)
      let zz = 0.362 * f + 0.057 * Math.sin(15 * u + j) + 0.133 * u
      const hem = Math.max(0, Math.abs(xx) - 0.22)
      const h =
        0.705 +
        0.027 * Math.sin(xx * 45 + 2 * Math.sin(11 * f)) +
        0.034 * Math.sin(18 * zz + 8 * xx) -
        hem * 0.672
      p.setXYZ(i, xx, h, zz)
    }
    g.computeVertexNormals()
    cloth[j].side = T.DoubleSide
    put(
      g,
      cloth[j],
      -2.791 + (j === 3 ? 0.13 : -0.02),
      top + 0.019 * j,
      -10.585 + 0.246 * j,
      0,
      pi * 0.08 * j,
    )
  }
  b(-2.786, 10.437, 0.788, 0.331, 0.226, 0.023, silver, -0.242, 0.009)
  disc(-2.786, 10.437, 0.801, 0.021, 0.004, dark)
  for (let i = 0; i < 2; i++) {
    b(
      -2.467,
      9.006 + i * 0.181,
      0.141 + i * 0.157,
      0.351,
      0.177,
      0.032,
      0x91a8ad,
      0,
      0.011,
    )
    for (let j of [-1, 1])
      b(
        -2.467 + j * 0.154,
        9.006 + i * 0.181,
        0.076 + i * 0.078,
        0.027,
        0.164,
        0.145 + i * 0.153,
        0x91a8ad,
      )
  }
  solid(-2.465, 9.083, 0.361, 0.367, 0.102)
  down(-3.614, 9.092)
  down(-3.72, 10.646)
  ceiling(-3.673, 9.53, 5.05)
  lit(-3.793, 10.713, 2.16, 1.318, 3.07)
  bake(scene)
  // Bedroom at the end of the hall. The headboard runs along the left
  // wall. The chair under the window and the cart are in line with the hall.
  blind(-2.336, 15.902, 1.77, 1.177, 0.953, 0)
  quiltedBed(-4.089, 14.816, 1.704, half, rose, 'primary')
  b(-2.488, 13.872, 0.018, 2.026, 2.566, 0.029, coolRug)
  for (let j = 0; j < 3; j++) {
    const x = -4.751 + j * 0.817
    b(x, 11.867, 1.22, 0.812, 0.647, 2.44, plastic, 0, 0.005)
    b(x, 12.194, 1.202, 0.802, 0.023, 2.401, plastic)
    b(x + 0.382, 12.212, 1.201, 0.012, 0.016, 2.402, 0xcac4bb)
  }
  solid(-3.944, 11.869, 2.456, 0.649, 0.135)
  b(-2.397, 11.932, 0.317, 0.479, 0.481, 0.632, 0x382720, 0, 0.011)
  b(-2.396, 11.936, 0.695, 0.406, 0.381, 0.119, dark, 0.039, 0.019)
  b(-2.534, 11.831, 1.136, 0.192, 0.166, 0.961, ink, 0, 0.079)
  solid(-2.407, 11.927, 0.473, 0.452, 0.071)
  // Garment steamer and bedside tables.
  disc(-4.951, 12.578, 0.031, 0.154, 0.174, white)
  disc(-4.951, 12.578, 0.21, 0.018, 1.109, chrome)
  b(-4.951, 12.593, 1.282, 0.127, 0.186, 0.091, navy, 0, 0.036)
  for (let j = 0; j < 18; j++) {
    const hose = (t) => [
      -4.914 + 0.12 * Math.sin(t * 4),
      12.564 + 0.133 * Math.cos(t * 4),
      0.175 + 1.116 * t,
    ]
    line(...hose(j / 18), ...hose((j + 1) / 18), 0.015, cream)
  }
  disc(-4.378, 12.729, 0, 0.126, 0.291, plastic, 0.177)
  disc(-4.378, 12.729, 0.29, 0.162, 0.005, 0x888380)
  for (let d of [13.28, 13.703]) {
    b(-4.879, d, 0.473, 0.451, 0.383, 0.058, walnut, 0, 0.017)
    shade(-4.879, d, 0.705, 0.626)
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        b(-4.879 + 0.184 * i, d + 0.147 * j, 0.23, 0.034, 0.032, 0.465, walnut)
    b(-4.833, d, 0.523, 0.187, 0.142, 0.041, cream, 0.204)
    disc(-4.963, d, 0.512, 0.045, 0.133, glass)
    disc(-4.963, d, 0.639, 0.047, 0.01, brass)
    b(-4.828, d - 0.088, 0.55, 0.121, 0.042, 0.021, silver, 0.118)
    b(-4.871, d - 0.061, 0.531, 0.184, 0.132, 0.014, navy, 0.134)
  }
  solid(-4.866, 13.233, 0.612, 1.367)
  // Slipper chair and mobile white night table.
  b(-2.029, 15.358, 0.227, 0.859, 0.832, 0.414, cotton, 0, 0.071)
  b(-2.029, 15.319, 0.438, 0.859, 0.733, 0.149, cotton, 0, 0.071)
  b(-2.029, 15.716, 0.604, 0.857, 0.18, 0.802, cotton, 0, 0.086)
  b(-2.244, 15.275, 0.525, 0.294, 0.212, 0.018, ink, -0.039, 0.008)
  solid(-2.056, 15.366, 0.847, 0.79, 0.087)
  shade(-2.029, 15.355, 1.25, 1.287, 0.036)
  b(-1.312, 14.993, 0.539, 0.386, 1.49, 1.065, white)
  for (let j = 0; j < 5; j++) {
    b(-1.511, 14.993, 0.122 + j * 0.203, 0.037, 1.466, 0.196, plastic)
    b(-1.536, 14.993, 0.181 + j * 0.203, 0.024, 0.371, 0.013, chrome)
  }
  solid(-1.314, 14.979, 0.406, 1.523, 0.123)
  function cosmetics(x, d, h, n, across) {
    for (let j = 0; j < n; j++) {
      const c = [
        0x2e5463,
        white,
        silver,
        0xc28f6e,
        pink,
        navy,
        0x758581,
        cream,
      ][j % 8]
      const offset = (j - (n - 1) * 0.5) * 0.072
      const u = x + (across ? offset : rand() * 0.124),
        f = d + (across ? rand() * 0.111 : offset)
      const height = 0.069 + rand() * 0.145
      disc(u, f, h, 0.021 + rand() * 0.012, height, c)
      disc(u, f, h + height, 0.015, 0.019, j % 3 ? white : brass)
    }
  }
  cosmetics(-1.422, 14.873, 1.072, 12, false)
  b(-1.331, 14.336, 1.183, 0.244, 0.198, 0.225, pink, 0, 0.039)
  put(
    new T.TorusGeometry(0.069, 0.007, 8, 28),
    pink,
    -1.341,
    top + 1.283,
    -14.335,
    0,
    -half,
  )
  disc(-1.355, 15.247, 1.084, 0.041, 0.227, chrome)
  disc(-1.355, 15.247, 1.072, 0.069, 0.028, chrome)
  orb(-1.355, 15.247, 1.346, 0.024, 0.106, 0.131, silver)
  for (let j = 0; j < 3; j++) {
    const x = -1.345 + j * 0.066
    disc(x, 15.536, 1.786, 0.028, 0.091, cream)
    line(x, 15.536, 1.8, x, 15.534, 1.996, 0.006, walnut)
    orb(x, 15.534, 1.992, 0.029, 0.024, 0.037, 0xb4805d)
  }
  for (let j = 0; j < 3; j++)
    b(-1.329, 15.566, 1.213 + j * 0.26, 0.371, 0.406, 0.042, white)
  b(-1.135, 15.566, 1.588, 0.036, 0.411, 1.091, white)
  for (let j = 0; j < 3; j++)
    cosmetics(-1.439, 15.539, 1.235 + j * 0.26, 4, false)
  for (let y of [0.103, 0.472])
    b(-1.972, 14.188, y, 0.538, 0.669, 0.057, plastic, 0, 0.026)
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      b(
        -1.972 + i * 0.239,
        14.188 + j * 0.302,
        0.29,
        0.046,
        0.045,
        0.381,
        white,
      )
      orb(
        -1.972 + i * 0.239,
        14.188 + j * 0.302,
        0.061,
        0.043,
        0.032,
        0.043,
        dark,
      )
    }
  for (let j = 0; j < 6; j++) {
    b(
      -2.017,
      14.071,
      0.15 + 0.036 * j,
      0.318,
      0.22,
      0.034,
      [dark, cream, navy][j % 3],
      0.12 * j,
    )
    b(
      -2.109 + rand() * 0.229,
      14.027 + rand() * 0.222,
      0.52 + j * 0.007,
      0.061,
      0.12,
      0.028,
      [brass, navy, pink][j % 3],
      rand() * 2,
      0.009,
    )
  }
  b(-1.839, 14.402, 0.512, 0.079, 0.145, 0.021, ink, 0.13, 0.009)
  b(-2.094, 14.375, 0.523, 0.163, 0.121, 0.043, 0x748ba0, -0.115, 0.013)
  solid(-1.972, 14.188, 0.528, 0.648, 0.103)
  shade(-1.972, 14.188, 0.898, 1.018, 0.036)
  // Closets to the right of the bedroom entrance.
  hanging(0.064, 12.192, 1.157, -half, mat(white, closet))
  for (let j = 0; j < 5; j++) {
    b(-0.44, 11.654, 0.228 + j * 0.361, 0.755, 0.214, 0.035, white)
    for (let k = 0; k < 3; k++)
      b(
        -0.681 + 0.21 * k,
        11.649,
        0.332 + j * 0.361,
        0.153,
        0.187,
        0.143,
        [pink, cream, navy, walnut][(k + j) % 4],
        0.01,
        0.024,
      )
  }
  for (let d of [12.762, 12.72])
    b(-0.381, d, 1.742, 0.877, 0.061, 0.041, chrome)
  print(-0.409, 12.739, 1.086, 0.995, 1.88, rackPhoto)
  solid(0.072, 12.188, 0.488, 1.192, 0.084)
  for (const x of [-4.162, -2.234]) for (const d of [12.853, 15.136]) down(x, d)
  ceiling(-3.18, 13.648, 7.72, 0xffdfc6)
  lit(-3.799, 14.896, 2.153, 3.334, 4.51, 0xffe3cd)
  lit(-1.621, 13.157, 2.186, 3.133, 3.82)
  bake(scene)

  // Hall shower is on the right upon entry. The ensuite bathtub is on
  // the window side, with twin vessel sinks on the wall opposite its door.
  function bath(x0, x1, start, end, ensuite) {
    const middle = (start + end) * 0.5,
      x = (x0 + x1) * 0.5,
      w = x1 - x0
    const edge = ensuite ? end : start,
      dir = ensuite ? -1 : 1
    const tub = edge + dir * 0.411,
      front = edge + dir * 0.849
    b(x, middle, 0.012, w, end - start, 0.024, quartz)
    b(x, edge + dir * 0.013, 1.251, w, 0.021, 2.5, quartz)
    b(x1 - 0.013, middle, 1.251, 0.024, end - start, 2.5, quartz)
    const height = ensuite ? 0.447 : 0.078
    b(x, tub, height / 2, w, 0.841, height, plastic, 0, 0.024)
    b(x, tub, height, w - 0.156, 0.672, 0.016, 0xb7c1c1, 0, 0.006)
    b(x, front, 1.152, w - 0.025, 0.022, 1.968, rail)
    for (let i of [-0.47, 0, 0.47])
      b(x + i * w, front, 1.106, 0.026, 0.043, 2.071, chrome)
    for (let y of [height, 2.166]) b(x, front, y, w, 0.057, 0.046, chrome)
    b(x, front + dir * 0.059, 1.118, w * 0.79, 0.034, 0.025, chrome)
    b(
      x - 0.1,
      front + dir * 0.081,
      0.91,
      0.342,
      0.045,
      0.477,
      ensuite ? 0x297683 : pink,
      0,
      0.022,
    )
    line(x0 + 0.078, tub, 1.931, x0 + 0.443, tub, 2.112, 0.017, chrome)
    disc(x0 + 0.443, tub, 2.074, 0.098, 0.036, chrome)
    if (ensuite) blind(x, end - 0.071, 0.978, 0.311, 1.938, 0)
    else b(x, start + 0.028, 2.064, w, 0.018, 0.072, dark)
    solid(x, tub, w, 0.804, 0.113)
    const seat = edge + dir * 1.228
    b(x1 - 0.143, seat, 0.495, 0.186, 0.386, 0.692, white, 0, 0.045)
    orb(x1 - 0.392, seat, 0.264, 0.249, 0.178, 0.259, plastic)
    orb(x1 - 0.392, seat, 0.475, 0.27, 0.201, 0.041, white)
    solid(x1 - 0.332, seat, 0.601, 0.394, 0.081)
    const d = edge + dir * 2.358
    b(x1 - 0.235, d, 0.433, 0.424, 1.186, 0.811, white)
    for (let j = 0; j < 3; j++) {
      b(x1 - 0.461, d + (j - 1) * 0.389, 0.44, 0.039, 0.372, 0.716, cream)
      b(x1 - 0.489, d + (j - 1) * 0.389, 0.688, 0.034, 0.112, 0.018, chrome)
    }
    b(x1 - 0.26, d, 0.874, 0.486, 1.219, 0.064, quartz)
    b(x1 - 0.051, d, 1.621, 0.034, 1.198, 0.973, silver)
    if (typeof document !== 'undefined') {
      const mirror = new Reflector(new T.PlaneGeometry(1.163, 0.936), {
        clipBias: 0.001,
        textureWidth: 768,
        textureHeight: 512,
        color: 0x7f8181,
        multisample: 0,
      })
      mirror.position.copy(v(x1 - 0.074, d, 1.621))
      mirror.rotation.y = -half
      mirror.visible = false
      mirrors.push(mirror)
      scene.add(mirror)
    }
    for (let j of [-0.43, 0, 0.43])
      b(x1 - 0.109, d + j, 2.118, 0.101, 0.131, 0.132, glow, 0, 0.021)
    for (const dz of ensuite ? [-0.315, 0.315] : [0.157]) {
      disc(x1 - 0.298, d + dz, 0.907, 0.116, 0.139, white, 0.173)
      disc(x1 - 0.298, d + dz, 1.045, 0.148, 0.007, 0xc7cccc)
      disc(x1 - 0.107, d + dz, 0.912, 0.019, 0.263, chrome)
      b(x1 - 0.19, d + dz, 1.178, 0.192, 0.032, 0.034, chrome)
    }
    cosmetics(x1 - 0.411, d + 0.01, 0.91, 4, false)
    solid(x1 - 0.242, d, 0.469, 1.196, 0.093)
    b(x - 0.216, middle, 0.038, 0.636, 1.059, 0.024, ensuite ? dark : linen)
    down(x, middle)
    lit(x, middle, 2.209, 4.14, 2.894, 0xf4faff)
  }
  bath(-0.852, 0.318, 8.315, 11.416, false)
  bath(-0.995, 0.318, 12.933, 15.958, true)
  return mirrors
}
