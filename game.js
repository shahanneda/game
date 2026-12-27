import { lens } from './optics.js?v=4'

import * as T from './three.module.min.js'
import {
  weather,
  rain,
  animateGarden,
  flicker,
  reflections,
  scene,
  home,
  visibility,
  obstacles,
  slope,
  V,
  rim,
  PI,
} from './world.js?v=4'
const $ = (s) => document.querySelector(s),
  view = $('#view'),
  action = $('#action'),
  meter = $('#meter')
const renderer = new T.WebGLRenderer({
  canvas: view,
  antialias: true,
  powerPreference: 'high-performance',
})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.needsUpdate = true
renderer.toneMapping = T.ACESFilmicToneMapping
const camera = new T.PerspectiveCamera(60, 1, 0.035, 410),
  p = camera.position
const compact = matchMedia('(pointer: coarse)').matches
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.fov = camera.aspect < 1 ? 78 : 56
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      1.6,
      Math.sqrt((compact ? 1100000 : 2300000) / (innerWidth * innerHeight)),
    ),
  )
  renderer.setSize(innerWidth, innerHeight)
}
onresize = resize
resize()
const render = lens(renderer, scene, camera)
let sky = 2,
  dirty = true,
  loaded = false
const options = $('#weather')
function showOptions(open) {
  options.hidden = !open
  $('#sky').setAttribute('aria-expanded', String(open))
}
$('#sky').onclick = () => showOptions(options.hidden)
for (const btn of options.children) {
  btn.onclick = () => {
    sky = Number(btn.dataset.weather)
    weather(sky)
    $('#sky span').textContent = btn.textContent
    for (const item of options.children)
      item.setAttribute('aria-pressed', String(item === btn))
    showOptions(false)
    dirty = true
  }
}
document.addEventListener('pointerdown', (event) => {
  if (!event.target.closest('.options') || event.target.closest('#help'))
    showOptions(false)
})
let savePhoto = false
function downloadPhoto() {
  view.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'Tory-Ave-' + mode + '-' + Date.now() + '.png'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  })
}
const keys = {},
  joy = { x: 0, y: 0 }
let followSteps = false,
  mode,
  yaw,
  pitch,
  playing = false,
  attempts = 0,
  made = 0,
  streak = 0,
  best = Number(localStorage.toryBest) || 0,
  charging = false,
  flight = false,
  start,
  progress,
  target,
  until = 0
function say(label, sec = 2) {
  $('#toast').textContent = label
  until = performance.now() + sec * 1000
}
function label(str, k = 'E') {
  action.innerHTML = str + ' <b>' + k + '</b>'
}
function face(v) {
  const dir = v.clone().sub(p).normalize()
  yaw = Math.atan2(-dir.x, -dir.z)
  pitch = Math.asin(dir.y)
}
function setMode(m) {
  mode = m === 'street' ? 'walk' : m === 'rooms' ? 'inside' : m
  showOptions(false)
  charging = flight = playing = false
  ball.visible = false
  meter.style.display = 'none'
  for (let k of ['street', 'walk', 'fly', 'inside', 'rooms'])
    $('#' + k).classList.toggle('on', m === k)
  $('#height').style.display = m === 'fly' ? 'flex' : 'none'
  $('#score').style.display = 'none'
  $('#sky').hidden = mode === 'inside'
  action.hidden = false
  label(
    mode === 'inside' ? 'Play piano' : mode === 'fly' ? 'Land' : 'Play hoops',
  )
  say('')
}
function choose(m) {
  setMode(m)
  followSteps = m === 'walk'
  if (m === 'street') {
    p.set(-9.15, 1.47, 12.25)
    face(V(0.04, 2.26, 1))
  }
  if (m === 'walk') {
    p.set(-1, 1.62, 5.15)
    face(V(-1, 2.8, -3.1))
  }
  if (m === 'fly') {
    p.set(-13, 15, 26)
    face(V(0, 1, 1))
    say('Space ↑   ·   C ↓')
  }
  if (m === 'rooms') {
    p.set(-3.29, 4.3, -7.446)
    face(V(-3.915, 3.631, -4.481))
  }
  if (m === 'inside') {
    p.set(1.18, 4.3, -6.92)
    face(V(2.66, 3.74, -2.85))
    say('Living room  ·  1–8 to play')
  }
}
for (let k of ['street', 'walk', 'fly', 'inside', 'rooms'])
  $('#' + k).onclick = () => choose(k)
let ctx
function tone(f, d = 0.35, g = 0.085) {
  ctx ??= new AudioContext()
  const o = ctx.createOscillator(),
    v = ctx.createGain(),
    t = ctx.currentTime
  o.type = 'triangle'
  o.frequency.value = f
  o.connect(v)
  v.connect(ctx.destination)
  v.gain.setValueAtTime(g, t)
  v.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.start()
  o.stop(t + d)
}
const notes = [262, 294, 330, 349, 392, 440, 494, 523]
const ball = new T.Group()
ball.add(
  new T.Mesh(
    new T.SphereGeometry(0.12, 30, 22),
    new T.MeshStandardMaterial({ color: 0xd45316 }),
  ),
)
for (let i = 0; i < 4; i++) {
  let line = new T.Mesh(
    new T.TorusGeometry(0.12, 0.0025, 6, 50),
    new T.MeshBasicMaterial({ color: 0x231608 }),
  )
  line.rotation.set(i === 3 ? PI / 2 : 0, (i * PI) / 3, 0)
  ball.add(line)
}
scene.add(ball)
function stats() {
  $('#score strong').innerHTML = made + ' <span>/ 5</span>'
  $('#stats').textContent = playing
    ? 'Shot ' + Math.min(5, attempts + 1) + ' of 5'
    : 'Best streak ' + best
}
choose('walk')
stats()
let time = 0,
  from,
  duration,
  goal,
  scored
function interact() {
  if (action.hidden) return
  followSteps = false
  if (mode === 'fly') return choose('walk')
  if (mode === 'inside')
    return [0, 2, 4, 7, 6, 4, 2, 0].forEach((n, i) =>
      setTimeout(() => tone(notes[n], 1), i * 190),
    )
  if (!playing) {
    playing = true
    $('#score').style.display = 'block'
    made = attempts = streak = 0
    stats()
    p.set(-0.41, 1.7, 4.15)
    face(rim.clone().add(V(0, -0.55, 0)))
    label('Hold to shoot', 'Space')
    say('Release in the green zone', 3)
    meter.style.display = 'block'
    target = 0.6
    progress = 0
  } else if (!flight && !charging) {
    charging = true
    start = performance.now()
    face(rim.clone().add(V(0, -0.55, 0)))
  }
}
function power(t) {
  return 1 - Math.abs(1 - ((Math.max(0, t - start) / 1020) % 2))
}
function release() {
  if (!charging) return
  progress = power(performance.now())
  charging = false
  flight = true
  time = performance.now()
  attempts++
  scored = false
  from = p.clone().add(V(0, -0.22, 0))
  const direction = rim.clone().sub(from)
  direction.y = 0
  duration = 0.92 + direction.length() * 0.059
  const err = progress - target
  goal = rim
    .clone()
    .addScaledVector(
      direction.normalize(),
      Math.abs(err) <= 0.065 ? err : err * 3.8,
    )
  tone(110, 0.16)
}
function shoot(dt, t) {
  if (!playing) return
  ball.visible = true
  if (!flight) {
    if (charging) progress = power(t)
    $('#meter i').style.left = progress * 100 + '%'
    $('#meter div').style.left = (target - 0.065) * 100 + '%'
    ball.position
      .set(Math.min(0.27, 0.31 * camera.aspect), -0.21, -0.76)
      .applyQuaternion(camera.quaternion)
      .add(p)
    return
  }
  let elapsed = Math.max(0, (t - time) * 0.001)
  let u = elapsed / duration
  ball.position.lerpVectors(from, goal, u)
  ball.position.y += 4.905 * elapsed * (duration - elapsed)
  ball.rotation.z += dt * 7
  if (u >= 1 && !scored) {
    scored = true
    if (goal.distanceTo(rim) < 0.125) {
      made++
      streak++
      best = Math.max(best, streak)
      localStorage.toryBest = best
      say('Swish!')
      tone(660)
      setTimeout(() => tone(990), 110)
    } else {
      streak = 0
      say(progress < target ? 'Short' : 'Too far')
      tone(90)
    }
    stats()
  }
  if (u > 1 && ball.position.y < 0.45) {
    flight = false
    progress = 0
    target = 0.32 + Math.random() * 0.52
    if (attempts === 5) {
      playing = false
      ball.visible = false
      meter.style.display = 'none'
      label('Play again')
      stats()
      say(made + ' of 5 baskets', 4)
    }
  }
}
action.onpointerdown = (e) => {
  action.setPointerCapture(e.pointerId)
  interact()
}
action.onpointerup = action.onpointercancel = release
const help = $('dialog')
$('#help').onclick = () => {
  keys.Space = false
  release()
  help.showModal()
}
$('#close').onclick = () => help.close()
onkeydown = (e) => {
  if (help.open || e.repeat) return
  keys[e.code] = true
  if (e.code === 'Space') e.preventDefault()
  if (e.code === 'KeyE' || (e.code === 'Space' && playing)) interact()
  if (e.code === 'Escape') showOptions(false)
  if (e.code === 'KeyP') savePhoto = true
  if (e.code === 'KeyB') choose('rooms')
  if (e.code === 'KeyR') choose('street')
  if (e.code === 'KeyH') document.body.classList.toggle('hidden')
  if (e.key === '?') help.showModal()
  if (mode === 'inside' && notes[+e.key - 1]) tone(notes[+e.key - 1], 1)
}
onkeyup = (e) => {
  keys[e.code] = false
  if (['Space', 'KeyE'].includes(e.code)) release()
}
onblur = () => {
  for (let k in keys) keys[k] = false
  release()
  joy.x = joy.y = 0
}
let lastX, lastY
view.onpointerdown = (e) => {
  view.setPointerCapture(e.pointerId)
  lastX = e.clientX
  lastY = e.clientY
}
view.onpointermove = (e) => {
  if (!view.hasPointerCapture(e.pointerId)) return
  yaw -= (e.clientX - lastX) * 0.004
  if (Math.abs(e.clientY - lastY) > 1) followSteps = false
  pitch -= (e.clientY - lastY) * 0.004
  lastX = e.clientX
  lastY = e.clientY
}
const stick = $('#stick')
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  stick.onpointermove(e)
}
stick.onpointermove = (e) => {
  if (!stick.hasPointerCapture(e.pointerId)) return
  let r = stick.getBoundingClientRect(),
    x = e.clientX - r.x - 52,
    y = e.clientY - r.y - 52,
    d = Math.max(35, Math.hypot(x, y))
  joy.x = x / d
  joy.y = y / d
  stick.firstChild.style.transform =
    'translate(' + joy.x * 34 + 'px,' + joy.y * 34 + 'px)'
}
stick.onlostpointercapture = () => {
  joy.x = joy.y = 0
  stick.firstChild.style.transform = ''
}
for (let [id, key] of [
  ['up', 'Space'],
  ['down', 'KeyC'],
]) {
  const btn = $('#' + id)
  btn.onpointerdown = (e) => {
    btn.setPointerCapture(e.pointerId)
    keys[key] = true
  }
  btn.onlostpointercapture = () => (keys[key] = false)
}
const axis = (a, b) => Number(!!keys[a]) - Number(!!keys[b])
function move(dt) {
  let inside = mode === 'inside',
    fly = mode === 'fly'
  yaw += axis('ArrowLeft', 'ArrowRight') * dt * 1.8
  if (keys.ArrowUp || keys.ArrowDown) followSteps = false
  if (followSteps) {
    const stepPitch = 0.142 - 0.25 * T.MathUtils.smoothstep(-p.z, 4.4, 7)
    pitch = T.MathUtils.damp(pitch, stepPitch, 9, dt)
  }
  pitch = T.MathUtils.clamp(
    pitch + axis('ArrowUp', 'ArrowDown') * dt * 1.5,
    -1.51,
    1.51,
  )
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
  let speed =
    (keys.ShiftLeft ? 5.6 : inside ? 1.75 : 2.58) * (fly ? 3.5 : 1) * dt
  const v = V(axis('KeyD', 'KeyA') + joy.x, 0, axis('KeyS', 'KeyW') + joy.y)
    .clampLength(0, 1)
    .applyAxisAngle(V(0, 1, 0), yaw)
    .multiplyScalar(speed)
  function allowed(x, z) {
    if (Math.abs(x) > (fly ? 111 : 79) || Math.abs(z - 13) > (fly ? 107 : 40))
      return false
    if (fly) return true
    if (playing && (Math.hypot(x - rim.x, z - rim.z) > 8 || x > 2.55))
      return false
    return !obstacles.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)
  }
  const steps = Math.ceil(v.length() / 0.055)
  for (let i = 0; i < steps; i++) {
    let dx = v.x / steps,
      dz = v.z / steps
    // Steer gently towards the middle of the door when moving along the steps.
    if (
      !fly &&
      Math.abs(p.x + 1) < 0.85 &&
      p.z < 1.06 &&
      p.z > -4.42 &&
      Math.abs(dx) < 0.24 * Math.abs(dz)
    )
      dx -= (p.x + 1) * Math.abs(dz) * 1.8
    if (allowed(p.x + dx, p.z)) p.x += dx
    if (allowed(p.x, p.z + dz)) p.z += dz
  }
  if (fly)
    p.y = T.MathUtils.clamp(
      p.y + axis('Space', 'KeyC') * speed,
      slope(p.x) + 1,
      66,
    )
  else {
    const floor = home.ground(p.x, p.z, slope(p.x) + 0.087)
    p.y = floor + 1.58
    const indoors = home.contains(p.x, p.z)
    const porch = p.x > -2 && p.x < 0 && p.z < 1.06 && p.z > -3.11
    if (indoors !== inside || (porch && playing))
      setMode(indoors ? 'inside' : 'walk')
    if (followSteps && p.z < -7.36) followSteps = false
    const inWing = indoors && (p.x < -2.635 || (p.x < 0.325 && p.z < -8.185))
    if (indoors) {
      $('#rooms').classList.toggle('on', inWing)
      $('#inside').classList.toggle('on', !inWing)
    }
    action.hidden = indoors ? p.x < 0.04 || p.z < -9.9 : porch
  }
  // Adjust the lens over the length of the stairs, independently of door state.
  const blend = fly
    ? 0
    : T.MathUtils.smoothstep(p.y, 1.9, 4.3) *
      T.MathUtils.smoothstep(-p.z, 0.7, 4.7)
  const fov = camera.aspect < 1 ? 78 + 5 * blend : 56 + 10 * blend
  if (Math.abs(camera.fov - fov) > 0.001) {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
}
let last = performance.now()
function frame(t) {
  let dt = Math.min(0.05, (t - last) * 0.001)
  last = t
  if (!help.open) {
    move(dt)
    home.tick(dt, p.x, p.z)
    shoot(dt, t)
  }
  if (t > until) $('#toast').textContent = ''
  if (loaded) {
    if (dirty) renderer.shadowMap.needsUpdate = true
    dirty = false
    rain.tick(t * 0.001)
    animateGarden(t * 0.001)
    flicker(t * 0.001)
    visibility(p, mode, renderer.shadowMap.needsUpdate)
    render(scene, mode === 'inside')
    if (savePhoto) {
      downloadPhoto()
      savePhoto = false
    }
  }
  requestAnimationFrame(frame)
}
let progressMax = 0
T.DefaultLoadingManager.onProgress = (url, done, total) => {
  const bar = $('#bar')
  progressMax = Math.max(progressMax, done / total)
  if (bar) bar.style.transform = 'scaleX(' + progressMax + ')'
}
T.DefaultLoadingManager.onLoad = () => {
  renderer.shadowMap.needsUpdate = true
  if (!compact && renderer.extensions.has('EXT_color_buffer_float'))
    reflections(renderer)
  weather(sky)
  dirty = true
  loaded = true
  requestAnimationFrame(() =>
    requestAnimationFrame(() => $('#loading')?.remove()),
  )
}
requestAnimationFrame(frame)
