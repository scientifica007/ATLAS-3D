import { packing } from './site.mjs'
// One in-memory session per page. Timestamps are relative to page use, not calendar time.
import { DT } from './line.mjs'
export const VERSION = '0.6.1'
export const SCHEMA = 'atlas3d.experience/1'
export const cameras = ['orbit', 'walk', 'flight', 'track', 'cinematic']
export const presets = ['economy', 'balanced', 'high']
export const round = (x, d = 2) => Number(x.toFixed(d))
export const ticks = (l) => Math.round(l.clock / DT)

export function lineSummary(l) {
  return {
    tick: ticks(l),
    created: l.created,
    accepted: l.good,
    rejected: l.bad,
    inProcess: l.jobs.length,
    balanced: l.created === l.good + l.bad + l.jobs.length,
    speedMps: l.speed,
    limitMm: l.limit,
    paused: l.paused,
    emergency: l.trip,
    faults: l.m.filter((u) => u.fault).map((u) => u.code),
    isolated: l.m.filter((u) => u.off).map((u) => u.code),
    runningS: round(l.running),
    stopS: round(l.down),
    currentQueueS: round(l.hold),
  }
}
function stats(ms) {
  if (!ms.length) return { intervals: 0, meanFPS: null, p95ms: null }
  const sorted = ms.slice().sort((a, b) => a - b)
  return {
    intervals: ms.length,
    meanFPS: round((1000 * ms.length) / ms.reduce((a, b) => a + b, 0), 1),
    p95ms: round(sorted[Math.ceil(0.95 * ms.length) - 1], 1),
  }
}
const caps = { route: 5000, events: 6000, samples: 1800, marks: 100, benchmarks: 100, shifts: 100 }
export class Session {
  constructor(line, now = performance.now(), hidden = false) {
    this.origin = this.since = now
    this.visible = !hidden
    this.shift = 1
    this.seq = 0
    this.markId = 0
    this.removedMarks = []
    this.segment = 0
    this.nextPoint = 0
    this.view = 'orbit'
    this.timeByView = Object.fromEntries(cameras.map((m) => [m, 0]))
    this.distanceM = { walk: 0, flight: 0 }
    this.dropped = {}
    for (const k in caps) {
      this[k] = []
      this.dropped[k] = 0
    }
    this.initial = lineSummary(line)
    this.lastFrame = null
    this.ms = []
    this.lastConfig = null
    this.groups = new Map()
    this.note = ''
    this.rating = null
    this.exportCount = 0
    this.log('start', line, { initial: this.initial }, now)
  }
  add(k, entry) {
    if (this[k].length === caps[k]) {
      this[k].shift()
      this.dropped[k]++
    }
    this[k].push(entry)
  }
  at(now, line) {
    return { elapsedMs: Math.round(now - this.origin), shift: this.shift, tick: ticks(line) }
  }
  log(type, line, data = {}, now = performance.now()) {
    this.add('events', { sequence: ++this.seq, ...this.at(now, line), type, ...data })
  }
  account(now) {
    if (this.visible) this.timeByView[this.view] += now - this.since
    this.since = now
  }
  changeView(name, line, now = performance.now()) {
    this.account(now)
    this.view = name
    this.segment++
    this.nextPoint = 0
    this.log('camera', line, { view: name }, now)
  }
  visibility(visible, line, now = performance.now()) {
    this.account(now)
    this.visible = visible
    this.flush()
    this.log(visible ? 'visible' : 'hidden', line, {}, now)
  }
  reset(previous, next, now = performance.now()) {
    this.flush()
    this.add('shifts', { ...this.at(now, previous), end: lineSummary(previous) })
    this.shift++
    this.log('new-shift', next, {}, now)
  }
  travel(distance, position, now) {
    if (!(this.view in this.distanceM)) return
    this.distanceM[this.view] += distance
    this.nextPoint -= distance
    const last = this.route.at(-1)
    const end = distance === 0 && last && last.segment === this.segment && this.nextPoint < 0.4
    if (this.nextPoint <= 0 || end) {
      this.add('route', {
        segment: this.segment,
        view: this.view,
        shift: this.shift,
        elapsedMs: Math.round(now - this.origin),
        position: position.toArray().map((v) => round(v)),
      })
      this.nextPoint = 0.4
    }
  }
  // Aggregate short windows. Never include hidden-tab time or intervals spanning two configurations.
  frame(now, config, pose) {
    if (!this.visible) return
    if (config !== this.lastConfig) {
      this.flush()
      this.lastConfig = config
    }
    if (this.lastFrame === null) this.windowStart = now
    else if (now > this.lastFrame) this.ms.push(now - this.lastFrame)
    this.lastFrame = now
    if (now - this.windowStart >= 2000 || this.ms.length >= 1200) {
      this.flush(pose())
      this.lastFrame = now
      this.windowStart = now
      this.lastConfig = config
    }
  }
  flush(pose) {
    if (this.ms.length) {
      const state = JSON.parse(this.lastConfig),
        m = stats(this.ms),
        endMs = Math.round(this.lastFrame - this.origin)
      this.add('samples', {
        shift: this.shift,
        endMs,
        spanMs: round(this.lastFrame - this.windowStart),
        ...state,
        ...m,
        pose,
      })
      const group =
        state.view +
        '-' +
        state.quality +
        '-' +
        state.night +
        '-' +
        state.lighting +
        '-' +
        state.reflections +
        '-' +
        state.area
      const g = this.groups.get(group) ?? {
        view: state.view,
        quality: state.quality,
        night: state.night,
        lighting: state.lighting,
        reflections: state.reflections,
        area: state.area,
        intervals: 0,
        ms: 0,
        over100ms: 0,
      }
      g.intervals += m.intervals
      g.ms += this.lastFrame - this.windowStart
      g.over100ms += this.ms.filter((v) => v > 100).length
      this.groups.set(group, g)
    }
    this.ms = []
    this.lastFrame = null
    this.lastConfig = null
  }
  mark(line, display, pose, now = performance.now()) {
    const id = ++this.markId
    const recent = this.ms.length ? stats(this.ms) : null
    const entry = {
      id,
      ...this.at(now, line),
      display,
      pose,
      production: lineSummary(line),
      recent,
      note: '',
    }
    // Share the bounded marker budget. Release old undo entries before live markers.
    if (this.marks.length + this.removedMarks.length >= caps.marks) this.removedMarks.shift()
    this.add('marks', entry)
    this.log('marker', line, { id }, now)
    return entry
  }
  removeMark(id) {
    const i = this.marks.findIndex((m) => m.id === id)
    if (i < 0) return false
    this.removedMarks.push(this.marks.splice(i, 1)[0])
    return true
  }
  restoreMark() {
    const mark = this.removedMarks.pop()
    if (!mark) return null
    this.marks.push(mark)
    this.marks.sort((a, b) => a.id - b.id)
    return mark
  }
  // Keep original timestamps and relative ordering for undo. Only the public
  // projection is renumbered. A truncated history stays explicitly truncated.
  visibleEvents() {
    const active = new Set(this.marks.map((mark) => mark.id))
    return this.events.filter((e) => e.type !== 'marker' || active.has(e.id))
  }
  summary(now = performance.now()) {
    const t = { ...this.timeByView }
    if (this.visible) t[this.view] += now - this.since
    return {
      elapsedMs: Math.round(now - this.origin),
      visibleMs: Math.round(Object.values(t).reduce((a, b) => a + b, 0)),
      viewMs: Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v)])),
      distanceM: { walk: round(this.distanceM.walk), flight: round(this.distanceM.flight) },
      shiftCount: this.shift,
      actions: this.dropped.events + this.visibleEvents().length,
      markerCount: this.marks.length,
    }
  }
  report(line, browser, display, pose, now = performance.now()) {
    this.flush(pose)
    this.log('export', line, { number: ++this.exportCount }, now)
    const performanceGroups = Array.from(this.groups.values(), (g) => ({
      ...g,
      ms: round(g.ms),
      meanFPS: round((1000 * g.intervals) / g.ms, 1),
    }))
    return structuredClone({
      schema: SCHEMA,
      app: 'ATLAS-3D',
      version: VERSION,
      cycle: 'AWE-001-C05',
      browser,
      timebase: {
        ticksPerSimulatedSecond: 60,
        wallTime: 'relative milliseconds',
        duration: 'visible includes idle',
      },
      summary: this.summary(now),
      feedback: { ratingOutOf5: this.rating, note: this.note },
      initial: this.initial,
      completedShifts: this.shifts,
      final: {
        display,
        pose,
        production: lineSummary(line),
        packing: packing(line),
        stations: line.m.map((u, i) => ({ code: u.code, status: line.status(i), busyS: round(u.busy) })),
        jobs: line.jobs.map((j) => ({ id: j.id, stage: j.stage, x: round(j.x), pass: j.pass })),
        recentProductionEvents: line.log.slice(0, 30),
      },
      marks: this.marks,
      events: this.visibleEvents().map((e, i) => ({ ...e, sequence: this.dropped.events + i + 1 })),
      route: this.route,
      performance: { groups: performanceGroups, samples: this.samples, benchmarks: this.benchmarks },
      retention: { caps, dropped: this.dropped, completeEventHistory: this.dropped.events === 0 },
    })
  }
}
