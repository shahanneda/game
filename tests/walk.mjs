import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from '../three.module.min.js'
import { buildHome } from '../home.js'

// Use the real layout builder without a GPU. Keep the bounding boxes that
// attach to the hinge so we can detect walls or floors accidentally moving.
const obstacles = []
const noop = () => {}
let batch = [],
  door = []
const home = buildHome({
  scene: new T.Scene(),
  obstacles,
  rand: () => 0.5,
  contact: noop,
  rod: noop,
  put: noop,
  linen: new T.MeshStandardMaterial(),
  mat: () => new T.MeshStandardMaterial(),
  box: (...args) => batch.push(args),
  bake: (target) => {
    if (target.isGroup) door = batch
    batch = []
  },
})

test('only door parts are attached to the hinge', () => {
  assert.ok(door.length > 0)
  for (const [x, y, z, w, h, l] of door) {
    assert.ok(Math.abs(x) + w / 2 < 1.24 && Math.abs(z) + l / 2 < 0.16)
    assert.ok(y - h / 2 > -0.01 && y + h / 2 < 2.2)
  }
})

test('the entrance clears in both directions even at running speed', () => {
  for (const dir of [1, -1]) {
    const dt = 0.05
    for (let d = 3.105 - 3.36 * dir, i = 0; i <= 24; i++, d += dir * 5.6 * dt) {
      home.tick(dt, -1, -d)
      if (Math.abs(3.105 - d) < 0.45)
        assert.ok(home.entrance.rotation.y < -1.48)
    }
    for (let i = 0; i < 30; i++) home.tick(dt, -1, 5)
    assert.ok(Math.abs(home.entrance.rotation.y) < 0.01)
  }
})

test('walk continuously from driveway to all upstairs rooms and back', () => {
  const path = [
    [-1, -5.15],
    [-1, 7.53],
    [1.17, 7.53],
    [1.17, 6.32],
    [2, 6.32],
    [2, 4.57],
    [2, 6.32],
    [1.17, 6.32],
    [1.17, 10.24],
    [2.71, 10.24],
    [2.91, 14.99],
    [2.71, 10.24],
    [1.17, 10.24],
    [1.17, 7.53],
    // Walk from the keyboard room across the hall to the tan bed.
    [-3.29, 7.53],
    [-3.29, 5.07],
    [-3.29, 9.06],
    [-3.69, 9.06],
    [-3.69, 10.681],
    [-3.69, 9.06],
    [-3.29, 9.06],
    [-3.29, 7.53],
    // Pass the hall shower, then turn right into the walk-in and ensuite.
    [-1.48, 7.53],
    [-1.48, 9.82],
    [-0.49, 9.82],
    [-1.48, 9.82],
    [-1.48, 12.32],
    [-0.526, 12.32],
    [-1.48, 12.32],
    [-1.48, 13.556],
    [-0.568, 13.556],
    [-0.568, 14.358],
    [-0.568, 13.556],
    [-1.48, 13.556],
    [-1.48, 13.218],
    [-3.646, 13.218],
    [-1.48, 13.218],
    [-1.48, 7.53],
    [-1, 7.53],
    [-1, -3],
  ]
  let height = 0.045,
    inside = false,
    crossings = 0
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1],
      [c, d] = path[i]
    const n = Math.ceil(Math.hypot(c - a, d - b) / 0.02)
    for (let j = 1; j <= n; j++) {
      const x = a + ((c - a) * j) / n,
        z = -(b + ((d - b) * j) / n)
      assert.ok(
        !obstacles.some(
          ([left, right, back, front]) =>
            x > left && x < right && z > back && z < front,
        ),
        'blocked at ' + [x, z],
      )
      const h = home.ground(x, z, 0.045)
      assert.ok(Math.abs(h - height) < 0.02, 'height jump at ' + [x, z])
      height = h
      if (inside !== home.contains(x, z)) {
        inside = !inside
        crossings++
        assert.ok(Math.abs(z + 3.105) < 0.025)
      }
    }
  }
  assert.equal(crossings, 2)
  assert.equal(inside, false)
})

test('the bedroom doors face each other, with a solid wall beside the vacuum', () => {
  const blocked = (x, d) =>
    obstacles.some(
      ([left, right, back, front]) =>
        x > left && x < right && -d > back && -d < front,
    )
  for (const d of [6.835, 8.25]) {
    for (const x of [-3.49, -3.29, -3.09]) assert.equal(blocked(x, d), false)
    assert.equal(blocked(-4.125, d), true)
  }
  for (let d = 8.31; d < 11.4; d += 0.1) assert.ok(blocked(-2.11, d))
  assert.ok(!blocked(-0.899, 9.81))
  assert.ok(!blocked(-0.965, 12.338))
  assert.ok(!blocked(-1.047, 13.554))
})
