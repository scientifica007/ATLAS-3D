// SI coordinates. Discrete carriers travel on individually stoppable belt zones.
export const DT = 1 / 60,
  span = 3.6,
  level = 1.04,
  press = -1.35,
  gate = 2.25
export const units = [
  [
    'R01',
    'ذراع التغذية',
    'تنقل اللوحة من منصة التوريد إلى أول منطقة شاغرة.',
    'توقّف إدخال لوحات جديدة. ستُفرغ المحطات اللاحقة تدريجيًا.',
  ],
  [
    'C01',
    'النقل المرحلي',
    'تتوقف كل منطقة عند امتلاء المنطقة التالية. مسافة الفصل الدنيا 1.18 م.',
    'توقفت حركة النقل بين المحطات. قد تكمل الآلات دورتها الحالية.',
  ],
  [
    'M01',
    'مكبس التجميع',
    'يركّب الغلاف على اللوحة خلال 2.7 ثانية.',
    'ستتراكم اللوحات قبل المكبس حتى يتعذر التحميل.',
  ],
  [
    'Q01',
    'الفحص البصري',
    'يمسح الوحدة ويقارن انحرافها بحد القبول.',
    'لن تعبر أي وحدة جديدة دون نتيجة فحص.',
  ],
  [
    'R02',
    'ذراع الفرز',
    'توجّه الوحدات المطابقة إلى المخزن، وتعزل المرفوضة.',
    'سيزدحم مخرج الخط ثم تتوقف المحطات بالتتابع.',
  ],
]
export const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n))
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x))
export function pose(end, t, reject = false) {
  const a = end ? [6, 0] : [-6, 2.7],
    b = end ? [reject ? 8.65 : 6, 2.7] : [-6, 0]
  const f = smooth((t - 0.18) / 0.32) - smooth((t - 0.68) / 0.32)
  const lift =
    smooth(t / 0.18) - smooth((t - 0.5) / 0.18) + smooth((t - 0.68) / 0.15) - smooth((t - 0.86) / 0.14)
  const arc = end && reject ? 1.34 * Math.sin(Math.PI * f) : 0
  return [a[0] + (b[0] - a[0]) * f + arc, level + lift * 1.12, a[1] + (b[1] - a[1]) * f - arc]
}
export class Line {
  constructor(warm = true) {
    this.clock =
      this.down =
      this.running =
      this.created =
      this.good =
      this.bad =
      this.failures =
      this.hold =
      this.dist =
        0
    this.log = []
    this.archive = []
    this.jobs = []
    this.paused = this.trip = false
    this.speed = 1
    this.limit = 0.18
    this.m = units.map(([code, name, description, impact]) => ({
      code,
      name,
      description,
      impact,
      busy: 0,
      off: false,
      fault: false,
      active: false,
    }))
    this.zones = Array(12).fill(0)
    this.robot = [0, 0]
    this.reject = false
    if (warm) for (let i = 0; i < 60 * 79; i++) this.step()
    this.event(warm ? 'استلام الدورية الجارية' : 'بدء دورية جديدة')
  }
  event(msg, type = 'info') {
    this.log.unshift({ time: this.clock, msg, type })
    this.log.length = Math.min(100, this.log.length)
  }
  get stopped() {
    return this.paused || this.trip
  }
  emergency() {
    this.trip = !this.trip
    this.paused = true
    this.event(this.trip ? 'إيقاف طارئ' : 'رُفع القفل • التشغيل يدوي', this.trip ? 'bad' : 'info')
  }
  toggle() {
    if (this.trip) return
    this.paused = !this.paused
    this.event(this.paused ? 'تعليق الخط' : 'استئناف التشغيل')
  }
  switch(i, what) {
    const u = this.m[i]
    u[what] = !u[what]
    if (what === 'fault' && u.fault) this.failures++
    this.event(
      u.name +
        ' • ' +
        (what === 'fault' ? (u.fault ? 'عطل' : 'تم الإصلاح') : u.off ? 'عزل' : 'إعادة توصيل'),
      u[what] ? 'bad' : 'ok',
    )
  }
  status(i) {
    const u = this.m[i]
    return u.fault
      ? 'عطل'
      : u.off
        ? 'معزولة'
        : this.trip
          ? 'طوارئ'
          : this.paused
            ? 'تعليق'
            : u.active
              ? 'تعمل'
              : 'انتظار'
  }
  get quality() {
    return this.good + this.bad ? ((100 * this.good) / (this.good + this.bad)).toFixed(1) + '%' : '—'
  }
  get rate() {
    return this.archive.filter((j) => j.exit > this.clock - 60).length
  }
  step() {
    this.clock += DT
    for (let u of this.m) u.active = false
    if (this.stopped) {
      this.down += DT
      return
    }
    this.running += DT
    const available = (i) => !this.m[i].off && !this.m[i].fault,
      use = (i) => (this.m[i].active = true)
    let first = this.jobs[0],
      last = this.jobs.at(-1)
    if (!this.robot[0] && available(0) && (!last || last.x >= -4.82)) {
      const id = ++this.created
      this.jobs.push({
        id,
        x: -6,
        y: level,
        z: 2.7,
        stage: 0,
        entry: this.clock,
        t: 0,
        trace: [this.clock],
      })
    }
    if (first?.stage === 5 && first.x >= 6 - 1e-8 && available(4) && !this.robot[1]) {
      first.stage = 6
      first.trace.push(this.clock)
      this.reject = !first.pass
    }
    for (let n = 0; n < 2; n++) {
      const j = n ? this.jobs[0] : this.jobs.at(-1),
        i = n ? 4 : 0
      if (!available(i)) continue
      if (j?.stage === (n ? 6 : 0) || this.robot[n]) {
        use(i)
        const p = (this.robot[n] = Math.min(1, this.robot[n] + DT / span))
        if (j?.stage === (n ? 6 : 0)) {
          ;[j.x, j.y, j.z] = pose(n, Math.min(0.68, p), this.reject)
          if (p >= 0.68) {
            j.trace.push(this.clock)
            if (!n) {
              j.stage = 1
              j.x = -6
              j.z = 0
            } else {
              j.exit = this.clock
              j.arrival = this.running
              j.stage = 7
              this.jobs.shift()
              this[j.pass ? 'good' : 'bad']++
              this.archive.unshift(j)
              if (this.archive.length > 200) this.archive.pop()
              this.event('#' + j.id + (j.pass ? ' • إلى المخزن' : ' • إلى العزل'), j.pass ? 'ok' : 'bad')
            }
          }
        }
        if (p >= 1 - 1e-9) this.robot[n] = 0
      }
    }
    let bound = 6,
      blocked = false
    for (let j of this.jobs) {
      j.waiting = false
      const s = j.stage
      if (s === 1 || s === 3 || s === 5) {
        const target = s === 1 ? press : s === 3 ? gate : 6
        if (available(1)) {
          const x = Math.min(target, bound, j.x + DT * this.speed)
          if (x > j.x + 1e-8) {
            use(1)
            j.x = x
          } else if (j.x < target - 1e-8) {
            blocked = true
            j.waiting = true
          }
          if (j.x >= target - 1e-8 && s !== 5) {
            j.stage++
            j.trace.push(this.clock)
            j.t = 0
          }
        }
      } else if (s === 2 || s === 4) {
        const i = s === 2 ? 2 : 3
        if (available(i)) {
          use(i)
          j.t = Math.min(1, j.t + DT / (s === 2 ? 2.7 : 1.8))
          if (j.t > 1 - 1e-8) {
            if (i === 3) {
              // Reproducible synthetic offsets, millimetres.
              j.error = ((j.id * 73 + 29) % 211) / 1000
              j.pass = j.error <= this.limit
              j.limit = this.limit
              this.event('#' + j.id + ' • ' + j.error.toFixed(3) + ' mm', j.pass ? 'info' : 'bad')
            }
            j.stage++
            j.t = 0
            j.trace.push(this.clock)
          }
        }
      }
      if (s !== 0) bound = Math.min(bound, Math.min(6, j.x) - 1.18)
    }
    if (this.m[1].active) {
      this.dist += DT * this.speed
      for (let i = 0; i < 12; i++) {
        const held = this.jobs.some(
          (j) =>
            ([2, 4, 6].includes(j.stage) && Math.abs(j.x - (i - 5.5)) < 0.92) ||
            (j.waiting && Math.abs(j.x - (i - 5.5)) < 0.55),
        )
        if (!held) this.zones[i] += DT * this.speed
      }
    }
    this.hold = blocked ? this.hold + DT : 0
    for (let u of this.m) if (u.active) u.busy += DT
  }
}
export class Ticker {
  left = 0
  advance(seconds, fn) {
    this.left += seconds
    while (this.left >= DT - 1e-10) {
      fn()
      this.left -= DT
    }
  }
}

// Run both alternatives from the exact same state, with no side effects.
export function compare(line, proposal, seconds = 120) {
  function trial(apply) {
    const copy = Object.assign(Object.create(Line.prototype), structuredClone(line))
    if (apply) {
      copy.speed = proposal.speed
      copy.limit = proposal.limit
      if (proposal.repair) for (const m of copy.m) m.fault = false
    }
    let queued = 0
    const series = []
    for (let t = 0; t < seconds; t++) {
      for (let k = 0; k < 60; k++) {
        copy.step()
        if (!copy.stopped && copy.hold > 0) queued += DT
      }
      if ((t + 1) % 10 === 0) series.push(copy.good - line.good)
    }
    return {
      good: copy.good - line.good,
      bad: copy.bad - line.bad,
      wip: copy.jobs.length,
      queued,
      series,
    }
  }
  return { clock: line.clock, before: trial(false), after: trial(true) }
}
