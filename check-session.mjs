import { packing } from './site.mjs'
import { isDeepStrictEqual } from 'node:util'
// Replay the production-affecting decisions in a v1 session. No rendering or network access.
import { Line, compare } from './line.mjs'
import { lineSummary, SCHEMA, ticks, VERSION } from './session.mjs'
import { deepStrictEqual as equal, ok } from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// Exclude localized strings and UI notifications. Compare the operational state
// at the earlier download, even when the session has continued or restarted.
function state(line) {
  const { log, m, ...rest } = line
  return JSON.parse(
    JSON.stringify({
      ...rest,
      m: m.map(({ code, busy, off, fault, active }) => ({ code, busy, off, fault, active })),
    }),
  )
}
export function verify(report, companion) {
  let match = null
  if (companion !== undefined) equal(companion.version, 1)
  equal(report.schema, SCHEMA)
  ok(['0.4.0', '0.5.0', '0.6.0', VERSION].includes(report.version), 'Unsupported session version')
  ok(report.retention.completeEventHistory, 'Older actions missing. Partial session only.')
  ok(!report.retention.dropped.shifts, 'Earlier shift summaries missing. Partial session only.')
  let line = new Line(),
    shift = 1,
    seq = 0,
    lab,
    comparisons = 0,
    work = 0,
    last = -1
  equal(report.initial, lineSummary(line))
  const advance = (t) => {
    ok(Number.isSafeInteger(t) && t >= ticks(line), 'Invalid simulation tick')
    let delta = t - ticks(line)
    work += delta
    ok(work <= 20_000_000, 'Replay budget exceeded')
    while (delta-- > 0) line.step()
  }
  for (const e of report.events) {
    equal(e.sequence, ++seq)
    ok(e.elapsedMs >= last)
    last = e.elapsedMs
    if (e.type === 'new-shift') {
      const end = report.completedShifts.find((s) => s.shift === shift)
      ok(end, 'Missing shift summary')
      advance(end.tick)
      equal(lineSummary(line), end.end)
      line = new Line(false)
      shift++
      lab = null
    }
    equal(e.shift, shift)
    advance(e.tick)
    switch (e.type) {
      case 'emergency':
      case 'unlock':
        line.emergency()
        equal(line.trip, e.type === 'emergency')
        break
      case 'pause':
      case 'resume':
        line.toggle()
        equal(line.paused, e.type === 'pause')
        break
      case 'fault':
      case 'isolation': {
        const i = line.m.findIndex((u) => u.code === e.station),
          k = e.type === 'fault' ? 'fault' : 'off'
        ok(i >= 0)
        line.switch(i, k)
        equal(line.m[i][k], e.enabled)
        break
      }
      case 'speed':
        line.speed = e.value
        break
      case 'limit':
        line.limit = e.value
        break
      case 'lab-snapshot':
        lab = structuredClone(line)
        equal(e.base, lineSummary(line))
        break
      case 'lab-trial': {
        ok(lab && ++comparisons <= 1000, 'Missing snapshot or excessive trials')
        const r = compare(lab, e.proposal)
        equal(r.before, e.before)
        equal(r.after, e.after)
        break
      }
      case 'shift-export':
        if (companion && ticks(companion.line) === e.tick && !match) {
          if (isDeepStrictEqual(state(line), state(companion.line))) match = { shift, tick: e.tick }
        }
        break
      case 'marker': {
        const m = report.marks.find((m) => m.id === e.id)
        if (m) equal(m.production, lineSummary(line))
        break
      }
    }
  }
  equal(seq, report.summary.actions)
  equal(shift, report.summary.shiftCount)
  advance(report.final.production.tick)
  equal(lineSummary(line), report.final.production)
  if (['0.6.0', VERSION].includes(report.version)) equal(packing(line), report.final.packing)
  if (report.version === VERSION) {
    equal(report.summary.markerCount, report.marks.length)
    const ids = report.marks.map((m) => m.id)
    equal(new Set(ids).size, ids.length)
    const context = ({ id, shift, tick, elapsedMs }) => ({ id, shift, tick, elapsedMs })
    equal(report.events.filter((e) => e.type === 'marker').map(context), report.marks.map(context))
  }
  if (companion) ok(match, 'No matching operational snapshot at a shift-export event')
  return {
    ...(match ? { matchedExport: match } : {}),
    status: 'PASS',
    actions: seq,
    shifts: shift,
    labTrials: comparisons,
    simulatedTicks: work,
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw new Error('node check-session.mjs <session.json> [shift.json]')
  console.log(verify(...process.argv.slice(2, 4).map((file) => JSON.parse(readFileSync(file, 'utf8')))))
}
