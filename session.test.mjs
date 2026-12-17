import test from 'node:test'
import assert from 'node:assert/strict'
import { Session, lineSummary } from './session.mjs'
import { verify } from './check-session.mjs'
import { Line, compare } from './line.mjs'

const pose = () => ({ position: [1, 2, 3] })
const display = { view: 'walk', quality: 'balanced', night: false }
const simulate = (l, n) => {
  for (let i = 0; i < n; i++) l.step()
}

test('visible wall time independent of simulated shifts and hidden tab', () => {
  const l = new Line(),
    s = new Session(l, 0)
  s.changeView('walk', l, 100)
  s.visibility(false, l, 700)
  s.visibility(true, l, 3000)
  s.changeView('flight', l, 3100)
  const t = s.summary(3500)
  assert.equal(t.visibleMs, 1200)
  assert.deepEqual(t.viewMs, { orbit: 100, walk: 700, flight: 400, track: 0, cinematic: 0 })
  assert.equal(t.elapsedMs, 3500)
})
test('performance excludes hidden time and configuration boundaries', () => {
  const l = new Line(false),
    s = new Session(l, 0)
  const a = JSON.stringify(display),
    b = JSON.stringify({ ...display, night: true })
  for (const t of [0, 20, 40]) s.frame(t, a, pose)
  s.visibility(false, l, 41)
  s.frame(650, a, pose)
  s.visibility(true, l, 700)
  for (const t of [710, 730]) s.frame(t, a, pose)
  for (const t of [770, 810]) s.frame(t, b, pose)
  const r = s.report(l, null, display, pose(), 820)
  assert.deepEqual(
    r.performance.groups.map((g) => [g.meanFPS, g.intervals]),
    [
      [50, 3],
      [25, 1],
    ],
  )
  assert.equal(r.performance.samples.length, 3)
})
test('replay precise ticks, lab baseline, shift reset, emergency and snapshots', () => {
  const l = new Line(),
    s = new Session(l, 0)
  simulate(l, 120)
  l.emergency()
  s.log('emergency', l, {}, 100)
  simulate(l, 10)
  l.emergency()
  s.log('unlock', l, {}, 110)
  l.toggle()
  s.log('resume', l, {}, 120)
  l.switch(3, 'fault')
  s.log('fault', l, { station: 'Q01', enabled: true }, 130)
  s.log('lab-snapshot', l, { base: lineSummary(l) }, 140)
  const proposal = { speed: 1.4, limit: 0.14, repair: true }
  const { before, after } = compare(l, proposal)
  simulate(l, 55)
  s.log('lab-trial', l, { proposal, before, after }, 150)
  s.mark(l, display, pose(), 160)
  const next = new Line(false)
  s.reset(l, next, 170)
  next.speed = 0.5
  s.log('speed', next, { value: 0.5 }, 180)
  simulate(next, 1200)
  const r = JSON.parse(JSON.stringify(s.report(next, null, display, pose(), 190)))
  assert.equal(verify(r).labTrials, 1)
  r.events.find((e) => e.type === 'lab-trial').after.good++
  assert.throws(() => verify(r))
})
test('route decimation and segment boundaries avoid teleportation', () => {
  const l = new Line(),
    s = new Session(l, 0)
  const p = { toArray: () => [0, 1, 2] }
  s.changeView('walk', l, 0)
  s.travel(0, p, 0)
  s.travel(0.2, p, 50)
  s.travel(0, p, 60)
  s.changeView('flight', l, 70)
  s.travel(0, p, 80)
  s.travel(0.6, p, 90)
  assert.deepEqual(
    s.route.map((r) => r.segment),
    [1, 1, 2, 2],
  )
  assert.deepEqual(s.summary(100).distanceM, { walk: 0.2, flight: 0.6 })
})
test('export is non-destructive and user feedback is isolated', () => {
  const l = new Line(),
    s = new Session(l, 0),
    base = JSON.stringify(l)
  const m = s.mark(l, display, pose(), 10)
  m.note = 'الممر'
  s.note = 'تجربة'
  s.rating = 4
  const first = s.report(l, null, display, pose(), 20)
  m.note = 'جديد'
  const second = s.report(l, null, display, pose(), 30)
  assert.equal(first.marks[0].note, 'الممر')
  assert.equal(second.marks[0].note, 'جديد')
  assert.equal(first.feedback.ratingOutOf5, 4)
  assert.equal(JSON.stringify(l), base)
  assert.equal(verify(second).status, 'PASS')
})
test('bounded retention reports truncated histories and declines incomplete replay', () => {
  const l = new Line(false),
    s = new Session(l, 0)
  for (let i = 0; i < 6020; i++) s.log('labels', l, { enabled: !!(i % 2) }, i)
  const r = s.report(l, null, display, pose(), 6050)
  assert.equal(r.events.length, 6000)
  assert.equal(r.retention.dropped.events, 22)
  assert.throws(() => verify(r), /Partial session/)
})

test('a truncated shift archive is not treated as verifiable', () => {
  let l = new Line(false),
    s = new Session(l, 0)
  for (let i = 1; i <= 101; i++) {
    const next = new Line(false)
    s.reset(l, next, i)
    l = next
  }
  const r = s.report(l, null, display, pose(), 102)
  assert.equal(r.retention.dropped.shifts, 1)
  assert.throws(() => verify(r), /Partial session/)
})
test('earlier companion export verified against its exact tick, including prior version', () => {
  const l = new Line(),
    s = new Session(l, 0)
  s.log('shift-export', l, {}, 100)
  const companion = JSON.parse(JSON.stringify({ version: 1, line: l }))
  simulate(l, 500)
  const report = s.report(l, null, display, pose(), 200)
  report.version = '0.4.0'
  assert.deepEqual(verify(report, companion).matchedExport, { shift: 1, tick: 4740 })
  companion.line.jobs[0].id++
  assert.throws(() => verify(report, companion))
})
test('lighting and reflection performance are measured separately', () => {
  const line = new Line(),
    s = new Session(line, 0)
  let time = 0
  for (const [lighting, reflections] of [
    ['day', false],
    ['sunset', false],
    ['sunset', true],
  ]) {
    const state = JSON.stringify({ ...display, quality: 'high', lighting, reflections })
    for (let i = 0; i < 4; i++) s.frame((time += 20), state, pose)
  }
  assert.equal(s.report(line, null, display, pose(), time).performance.groups.length, 3)
})

test('two unwanted markers disappear from every export without changing other content', () => {
  const l = new Line(),
    s = new Session(l, 0)
  s.rating = 3
  s.note = 'retain feedback'
  const a = s.mark(l, display, pose(), 100)
  a.note = 'private first note'
  simulate(l, 130)
  const b = s.mark(l, display, pose(), 2334)
  b.note = 'private second note'
  const first = s.report(l, null, display, pose(), 3000)
  assert.ok(s.removeMark(a.id))
  assert.equal(s.removeMark(a.id), false)
  const partial = s.report(l, null, display, pose(), 3100)
  assert.deepEqual(partial.marks, [b])
  assert.equal(verify(partial).status, 'PASS')
  assert.ok(s.removeMark(b.id))
  for (const t of [3200, 3300]) {
    const report = s.report(l, null, display, pose(), t)
    assert.equal(report.summary.markerCount, 0)
    assert.deepEqual(report.marks, [])
    assert.equal(
      report.events.some((e) => e.type === 'marker'),
      false,
    )
    assert.equal(JSON.stringify(report).includes('private'), false)
    assert.equal(report.summary.actions, report.events.length)
    assert.deepEqual(report.feedback, first.feedback)
    assert.deepEqual(report.final, first.final)
    assert.equal(verify(report).status, 'PASS')
  }
  assert.equal(first.marks.length, 2)
  assert.equal(s.restoreMark().id, b.id)
  assert.equal(s.restoreMark().id, a.id)
  assert.equal(s.restoreMark(), null)
  const restored = s.report(l, null, display, pose(), 3400)
  assert.deepEqual(restored.marks, first.marks)
  assert.equal(verify(restored).status, 'PASS')
})
test('marker identity and timeline survive deletes, new marks, shifts and undo', () => {
  const l = new Line(),
    s = new Session(l, 0)
  s.mark(l, display, pose(), 1)
  s.mark(l, display, pose(), 2)
  s.removeMark(1)
  const next = new Line(false)
  s.reset(l, next, 3)
  assert.equal(s.mark(next, display, pose(), 4).id, 3)
  s.restoreMark()
  const r = s.report(next, null, display, pose(), 5)
  assert.deepEqual(
    r.marks.map((m) => [m.id, m.shift]),
    [
      [1, 1],
      [2, 1],
      [3, 2],
    ],
  )
  assert.equal(verify(r).status, 'PASS')
  r.summary.markerCount--
  assert.throws(() => verify(r))
  r.summary.markerCount++
  r.marks.pop()
  r.summary.markerCount--
  assert.throws(() => verify(r))
})
test('bounded undo never replaces an active marker and evicted markers do not leak into JSON', () => {
  const l = new Line(),
    s = new Session(l, 0)
  for (let i = 1; i <= 100; i++) s.mark(l, display, pose(), i)
  s.removeMark(75)
  s.mark(l, display, pose(), 101)
  assert.equal(s.restoreMark(), null)
  assert.equal(s.marks[0].id, 1)
  s.mark(l, display, pose(), 102)
  const r = s.report(l, null, display, pose(), 103)
  assert.equal(r.retention.dropped.marks, 1)
  assert.equal(r.summary.markerCount, 100)
  assert.equal(r.events.filter((e) => e.type === 'marker').length, 100)
  assert.equal(verify(r).status, 'PASS')
})
