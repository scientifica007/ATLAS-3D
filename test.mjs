import { Line, DT, Ticker, pose } from './line.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
const run = (l, t) => {
  for (let i = 0; i < Math.round(t / DT); i++) l.step()
}
function check(l) {
  assert.equal(l.created, l.good + l.bad + l.jobs.length)
  assert.equal(new Set(l.jobs.map((j) => j.id)).size, l.jobs.length)
  assert.ok(l.jobs.length <= 13)
  for (let [k, j] of l.jobs.entries()) {
    assert.equal(j.id, l.good + l.bad + k + 1)
    if (k && j.stage >= 1) assert.ok(Math.min(6, l.jobs[k - 1].x) - j.x > 1.179999, 'pitch')
    if (j.stage >= 5) assert.equal(j.pass, j.error <= j.limit)
    if (j.stage >= 1 && j.stage <= 5) {
      assert.equal(j.z, 0)
      assert.equal(j.y, 1.04)
    }
  }
  for (let j of l.archive.slice(0, 2)) {
    assert.equal(j.trace.length, 8)
    assert.deepEqual(
      j.trace,
      [...j.trace].sort((a, b) => a - b),
    )
  }
}
test('cold start / end of belt / accounting', () => {
  const l = new Line(false)
  assert.equal(l.created, 0)
  run(l, 23)
  assert.equal(l.good, 1)
  assert.equal(l.bad, 0)
  run(l, 70)
  check(l)
  assert.ok(l.bad > 0)
  assert.equal(l.rate, l.archive.filter((j) => j.exit > l.clock - 60).length)
  assert.equal(l.good, l.archive.filter((j) => j.pass).length)
})
test('no spontaneous restart after emergency', () => {
  const l = new Line(),
    snapshot = JSON.stringify(l.jobs)
  l.emergency()
  l.toggle()
  run(l, 11)
  l.emergency()
  run(l, 7)
  assert.equal(JSON.stringify(l.jobs), snapshot)
  assert.ok(Math.abs(l.down - 18) < 1e-7)
  l.toggle()
  run(l, 1)
  assert.notEqual(JSON.stringify(l.jobs), snapshot)
})
for (let i = 0; i < 5; i++)
  test('fault ' + i + ' blocks production and recovers', () => {
    let l = new Line()
    l.switch(i, 'fault')
    run(l, 55)
    let n = l.good + l.bad
    run(l, 15)
    check(l)
    assert.equal(l.good + l.bad, n)
    l.switch(i, 'fault')
    run(l, 40)
    check(l)
    assert.ok(l.good + l.bad > n)
  })
test('strict and loose optical threshold', () => {
  const a = new Line(false),
    b = new Line(false)
  a.limit = 0.04
  b.limit = 0.21
  run(a, 150)
  run(b, 150)
  assert.equal(b.bad, 0)
  assert.ok(a.bad > 20)
  assert.equal(a.good + a.bad, b.good)
})
test('time accumulator / frame partitions', () => {
  let states = [15, 30, 60, 144].map((fps) => {
    let l = new Line(false),
      tick = new Ticker()
    for (let i = 0; i < fps * 180; i++) tick.advance(1 / fps, () => l.step())
    return JSON.stringify(l)
  })
  assert.equal(new Set(states).size, 1)
})
test('sampled wrist reach and base clearance', () => {
  for (let end of [0, 1])
    for (let reject of [false, true])
      for (let i = 0; i <= 500; i++) {
        let [x, y, z] = pose(end, i / 500, reject),
          r = Math.hypot(x - (end ? 7.35 : -7.35), z - 1.35)
        assert.ok(r > 1.12 && Math.hypot(r, y + (end ? 0.88 : 0.747) - 1.46) < 3.37)
      }
})
test('two virtual hours with deterministic disturbances', () => {
  let l = new Line(false),
    seed = 71
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 7200 * 60; i++) {
    if (i % 371 === 0) l.switch(Math.floor(next() * 5), next() < 0.5 ? 'fault' : 'off')
    if (i % 131 === 0) l.speed = 0.4 + next() * 1.2
    l.step()
    if (i % 13 === 0) check(l)
  }
  for (let u of l.m) u.fault = u.off = false
  let n = l.good + l.bad
  run(l, 90)
  check(l)
  assert.ok(l.good + l.bad > n)
})
test('counterfactual branches reproduce the live future without mutation', async () => {
  const { compare } = await import('./line.mjs')
  const l = new Line()
  l.switch(3, 'fault')
  const snap = JSON.stringify(l),
    p = { speed: 1, limit: 0.18, repair: true }
  const { before, after } = compare(l, p)
  assert.equal(JSON.stringify(l), snap)
  assert.ok(after.good > before.good)
  const initial = l.good
  l.switch(3, 'fault')
  run(l, 120)
  assert.equal(after.good, l.good - initial)
  const same = compare(l, p)
  assert.deepEqual(same.before, same.after)
  l.emergency()
  assert.equal(compare(l, p).after.good, 0)
})
test('measured deviations and disposition remain attached to the same ID', () => {
  let l = new Line(false)
  run(l, 16)
  const j = l.jobs[0]
  assert.equal(j.id, 1)
  assert.ok(j.pass)
  l.limit = 0.04
  run(l, 7)
  assert.equal(l.archive[0].id, 1)
  assert.equal(l.archive[0].limit, 0.18)
  assert.equal(l.good, 1)
  assert.equal(l.archive[0].x, 6)
  run(l, 5)
  assert.equal(l.archive[0].id, 2)
  assert.ok(!l.archive[0].pass)
  assert.equal(l.archive[0].x, 8.65)
})
test('an isolated and failed station requires both actions to recover', () => {
  const l = new Line()
  l.switch(4, 'off')
  l.switch(4, 'fault')
  run(l, 18)
  const n = l.good + l.bad
  l.switch(4, 'fault')
  run(l, 9)
  assert.equal(l.good + l.bad, n)
  l.switch(4, 'off')
  run(l, 8)
  assert.ok(l.good + l.bad > n)
})
