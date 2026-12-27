import * as T from './three.module.min.js'

// Branches follow a forked skeleton. Each leaf spray has its own normal,
// colour and wind weight. Only distant trees use whole-canopy impostors.
export function landscape(scene, slope, twig, bark, texture) {
  let seed = 83012
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const v = (...a) => new T.Vector3(...a),
    tau = Math.PI * 2
  const foliage = texture('foliage.webp')
  foliage.anisotropy = 2
  const clock = { value: 0 }
  const mat = new T.MeshStandardMaterial({
    map: foliage,
    side: T.DoubleSide,
    alphaTest: 0.38,
    vertexColors: true,
    roughness: 0.92,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.time = clock
    s.vertexShader =
      'uniform float time;attribute float wind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 transformed.x+=wind*(sin(position.z*2.+time*1.5)+.4*sin(position.x*3.+time*2.13));
 transformed.z+=wind*.5*sin(position.x*2.6+time*1.3);`,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `outgoingLight+=diffuseColor.rgb*.29;
 #include <opaque_fragment>`,
    )
  }
  let pos = [],
    normal = [],
    uv = [],
    color = [],
    wind = [],
    indices = []
  function flush() {
    if (!pos.length) return
    const g = new T.BufferGeometry()
    for (const [key, data, n] of [
      ['position', pos, 3],
      ['uv', uv, 2],
      ['normal', normal, 3],
      ['color', color, 3],
      ['wind', wind, 1],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(data, n))
    g.setIndex(indices)
    const mesh = new T.Mesh(g, mat)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
    pos = []
    normal = []
    uv = []
    color = []
    wind = []
    indices = []
  }
  function spray(p, k, w, h, az, tilt, shade, breeze = 0.025) {
    const u = v(Math.cos(az), 0, Math.sin(az)),
      up = v(
        -Math.sin(az) * Math.sin(tilt),
        Math.cos(tilt),
        Math.cos(az) * Math.sin(tilt),
      )
    const i = pos.length / 3
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      const q = p
        .clone()
        .addScaledVector(u, w * (x - 0.5))
        .addScaledVector(up, h * y)
      pos.push(q.x, q.y, q.z)
      const n = v((x - 0.5) * u.x, 0.6 + y * 0.4, (x - 0.5) * u.z).normalize()
      normal.push(n.x, n.y, n.z)
      uv.push(
        0.5 * (k % 2) + 0.006 + 0.488 * x,
        0.5 * (1 - Math.floor(k / 2)) + 0.006 + 0.488 * y,
      )
      const c = shade * (0.53 + 0.47 * y)
      color.push(
        c,
        k === 0 ? c * 0.65 : c * 0.87,
        k === 0 ? c * 0.88 : c * 0.68,
      )
      wind.push(y * breeze)
    }
    indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  }
  function maple(x, z, y, h, k, hero = false) {
    const base = v(x, y, z),
      s = h / 4.5
    const fork = base.clone().add(v(0.085 * s, 0.68 * s, 0))
    twig(base, fork, 0.16 * s, bark, 0.109 * s)
    const arms = hero ? 10 : 7
    for (let j = 0; j < arms; j++) {
      const a = (j * tau) / arms + random() * 0.45
      const elbow = fork
        .clone()
        .add(
          v(
            Math.cos(a) * 0.53,
            0.64 + random() * 0.82,
            Math.sin(a) * 0.53,
          ).multiplyScalar(s),
        )
      twig(fork, elbow, 0.087 * s, bark, 0.054 * s)
      for (let f = 0; f < (hero ? 6 : 4); f++) {
        let b = a + random() * 1.35 - 0.675,
          r = 0.13 + random() * 1.42
        const end = elbow
          .clone()
          .add(
            v(
              Math.cos(b) * r,
              (1.94 - 0.9 * r) * (0.7 + random() * 0.4),
              Math.sin(b) * r,
            ).multiplyScalar(s),
          )
        const knee = elbow
          .clone()
          .lerp(end, 0.55)
          .add(v(0, 0.21 * s, 0))
        twig(elbow, knee, 0.039 * s, bark, 0.023 * s)
        twig(knee, end, 0.023 * s, bark, 0.009 * s)
        for (let i = 0; i < (hero ? 33 : 14); i++) {
          const angle = random() * tau,
            rad = Math.sqrt(random()) * 0.58
          const btm = end
            .clone()
            .add(
              v(
                Math.cos(angle) * rad,
                random() * 0.58 - 0.27 - rad * 0.28,
                Math.sin(angle) * rad,
              ).multiplyScalar(s),
            )
          const d = (hero ? 0.46 : 0.77) * (0.69 + 0.65 * random()) * s
          spray(
            btm,
            k,
            d,
            d,
            angle + random() * 2,
            (random() - 0.5) * 3.84,
            (0.62 + random() * 0.74) * (k === 0 ? 1.16 : 0.83),
          )
        }
      }
    }
    flush()
  }
  function bush(x, z, y, w, h, quantity) {
    for (let i = 0; i < quantity; i++) {
      let a = random() * tau,
        t = Math.asin(random() * 2 - 1),
        r = Math.cos(t) * w * 0.408
      const p = v(
        x + Math.sin(a) * r,
        y + h * (0.405 + 0.4 * Math.sin(t)),
        z + Math.cos(a) * r,
      )
      const d = 0.18 + random() * 0.23
      spray(
        p,
        2,
        d,
        d,
        -a,
        -t + (random() - 0.5) * 0.94,
        0.91 + random() * 0.86,
        0.009,
      )
    }
  }
  maple(-1.06, 6.8, 0.19, 4.56, 0, true)
  maple(-14.6, 5.2, slope(-14.6), 6.5, 1)
  maple(11.3, 6.6, slope(11.3), 5.4, 0)
  maple(-7, 22, slope(-7), 6.8, 1)
  bush(-2.74, -0.09, 0.86, 1.96, 2.43, 1020)
  for (let i = 0; i < 24; i++) {
    const z = 7.66 - i * 0.56
    bush(-5.98, z, slope(-5.98), 1.13, 1.28 + random() * 0.22, 165)
    if (i % 2 === 0)
      bush(-5.04, z, slope(-5.04), 0.48, 0.53 + random() * 0.37, 44)
  }
  flush()
  for (const [left, right, lo, hi] of [
    [-5.73, -2.21, -2.9, 7.92],
    [5.7, 8.1, 0.1, 7.93],
    [-11, -7.9, 0.4, 7.8],
  ]) {
    for (let i = 0; i < (right - left) * (hi - lo) * 70; i++) {
      let x = left + random() * (right - left),
        z = lo + random() * (hi - lo)
      if (Math.abs(x + 3.95) < 0.355) continue
      const h = 0.032 + random() ** 3 * 0.069
      spray(
        v(x, slope(x) - 0.009, z),
        3,
        h * 1.3,
        h,
        random() * tau,
        0.15,
        0.59 + random() * 0.6,
        0.006,
      )
    }
    flush()
  }
  return (t) => (clock.value = t)
}
