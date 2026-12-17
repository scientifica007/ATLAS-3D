import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Line } from './line.mjs'
import { Session } from './session.mjs'
import { area, onFoot, stops, packing } from './site.mjs'
import { verify } from './check-session.mjs'
test('mapped route joins both halls with solid walls around the portals', () => {
  for (let x = 12; x <= 56; x += 0.05) assert.ok(onFoot(x, 6))
  for (let x of [18, 50]) for (let z of [0, 3.9, 8, 13, -5]) assert.ok(!onFoot(x, z))
  assert.equal(area(33, 6), 'yard')
  assert.equal(area(67, 6), 'packing')
  assert.equal(area(8, 6), 'assembly')
  assert.ok(!onFoot(33, 6, [[33, 6, 1, 1]]))
  for (const p of stops) if (!p.flight) assert.ok(onFoot(p.pos[0], p.pos[2]))
})
test('only accepted output forms packs and the 12 second transfer freezes on trip', () => {
  const l = new Line(false)
  assert.equal(packing(l).count, 0)
  while (l.good < 4 && l.clock < 100) l.step()
  assert.deepEqual(packing(l), { loose: 0, count: 1, stored: 0, moving: true, age: 0 })
  l.emergency()
  for (let i = 0; i < 900; i++) l.step()
  assert.equal(packing(l).age, 0)
  l.emergency()
  l.toggle()
  for (let i = 0; i < 721; i++) l.step()
  assert.equal(packing(l).stored, 1)
})
test('packing conservation through one hour, archive eviction and threshold changes', () => {
  const l = new Line(false)
  for (let i = 0; i < 216000; i++) {
    if (i === 94000) l.limit = 0.04
    if (i === 156000) l.limit = 0.21
    l.step()
    if (i % 73 === 0) {
      const b = packing(l)
      assert.equal(4 * (b.stored + Number(b.moving)) + b.loose, l.good)
      assert.ok(b.stored >= 0)
    }
  }
  assert.equal(l.archive.length, 200)
  assert.ok(packing(l).stored > 32)
})
test('current reports validate packing, legacy C03 reports remain readable', () => {
  const l = new Line(),
    s = new Session(l, 0),
    r = s.report(l, null, {}, {}, 100)
  assert.equal(verify(r).status, 'PASS')
  r.final.packing.stored++
  assert.throws(() => verify(r))
  r.version = '0.5.0'
  delete r.final.packing
  assert.equal(verify(r).status, 'PASS')
})
