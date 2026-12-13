import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shots, tourPose } from './tour.mjs'
test('each tour path stays finite above floor and outside its focus point', () => {
  assert.equal(new Set(shots.map((x) => x[0])).size, 9)
  for (const [index, [, duration]] of shots.entries()) {
    for (let t = 0; t <= duration; t += 0.05) {
      const { eye, target, u, fov } = tourPose(index, t)
      assert.ok([...eye, ...target, u, fov].every(Number.isFinite))
      assert.ok(eye[1] > 1 && Math.hypot(...eye.map((v, i) => v - target[i])) > 1)
    }
    assert.deepEqual(tourPose(index, duration + 1), tourPose(index, duration))
    assert.deepEqual(tourPose(index, -1), tourPose(index, 0))
  }
})
