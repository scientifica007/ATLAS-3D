import { area, onFoot, stops, packing } from './site.mjs'
import { shots, tourPose } from './tour.mjs'
import { Session, cameras, presets, round, lineSummary } from './session.mjs'
import * as T from './vendor/three.module.min.js'
import { Line, Ticker, clamp, compare } from './line.mjs'
import { build, focus } from './world.mjs'
import { icon } from './icons.mjs'
const $ = (id) => document.getElementById(id),
  canvas = $('world')
let world
try {
  world = build(canvas)
} catch (err) {
  $('loading').textContent = 'تعذر تجهيز العرض. تحقق من تفعيل WebGL 2 في متصفحك.'
  throw err
}
const { renderer, camera, scene, draw, targets, solids } = world
let line = new Line(),
  tick = new Ticker(),
  mode = 0,
  selected = null,
  track = null,
  yaw = 0,
  pitch = 0.35,
  radius = 14,
  drag,
  keys = {},
  shot = 0,
  shotTime = 0,
  frozen = false
let benchmark = null,
  result = null
let lightMode = 'day',
  gloss = true
let panel = '',
  section = false,
  showPins = true,
  quality = 1,
  scale = 1,
  notice = 0
const target = new T.Vector3(),
  forward = new T.Vector3(),
  right = new T.Vector3()
const write = (id, v) => {
  const e = $(id)
  if (e && e.textContent !== String(v)) e.textContent = v
}
const html = (id, s) => {
  const e = $(id)
  if (e && e._value !== s) {
    e.innerHTML = s
    e._value = s
  }
}
function notify(text) {
  write('message', text)
  clearTimeout(notice)
  notice = setTimeout(() => write('message', ''), 3200)
}
function resize() {
  renderer.setPixelRatio([0.68, 1, Math.min(1.6, Math.max(1.25, devicePixelRatio))][quality])
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.shadowMap.enabled = quality !== 0
}
resize()
window.onresize = resize
const modes = ['نظرة عامة', 'تجوّل', 'تحليق', 'تتبّع', 'سينمائي']
const stages = [
  'تحميل',
  'نقل إلى المكبس',
  'تجميع',
  'نقل إلى الفحص',
  'فحص بصري',
  'انتظار الفرز',
  'فرز',
  'تسليم',
]
const stamp = (t) =>
  [Math.floor(t / 3600), Math.floor(t / 60) % 60, Math.floor(t % 60)]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
const row = (a, b) => '<div class="row"><span>' + a + '</span>' + b + '</div>'
const num = (v) => '<b>' + v + '</b>'
const pct = (a, b) => (b ? (100 * a) / b : 0).toFixed(1) + '%'
const session = new Session(line, performance.now(), document.hidden)
const log = (type, data) => session.log(type, line, data)
const display = () => ({
  view: cameras[mode],
  area: mode === 1 || mode === 2 ? area(camera.position.x, camera.position.z) : 'assembly',
  quality: presets[quality],
  night: lightMode === 'night',
  lighting: lightMode,
  reflections: quality === 2 && gloss && camera.position.x < 22 && Math.abs(camera.position.z) < 16,
  cutaway: section,
  fullscreen: !!document.fullscreenElement,
  width: canvas.width,
  height: canvas.height,
  station: selected === null ? null : line.m[selected].code,
  scale,
})
const pose = () => ({
  position: camera.position.toArray().map((v) => round(v)),
  yaw: round(yaw, 3),
  pitch: round(pitch, 3),
  radius: mode === 1 || mode === 2 ? null : round(radius),
  ...(mode === 4 ? { shot: shot + 1, shotTime: round(shotTime), frozen, fov: camera.fov } : {}),
  trackedId: mode === 3 ? (track ?? null) : null,
})
function markHere() {
  const entry = session.mark(line, display(), pose())
  notify('حُفظت العلامة ' + entry.id + ' • للتعليق أو الحذف افتح «تجربتي» (J)')
  if (panel === 'experience') renderMarks()
}
function downloadSession() {
  const browser = navigator.userAgent.match(/(Firefox|Edg|Chrome|Version)\/(\d+)/)
  const family = { Firefox: 'Firefox', Edg: 'Edge', Chrome: 'Chromium', Version: 'Safari' }
  const report = session.report(
    line,
    browser ? { family: family[browser[1]], major: Number(browser[2]) } : { family: 'other' },
    display(),
    pose(),
  )
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
  )
  link.download =
    'ATLAS-Experience-v' +
    report.version +
    '-' +
    new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) +
    '-' +
    session.exportCount +
    '.json'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  notify('طُلب تنزيل ملف التجربة على جهازك')
}
function routeMap() {
  const path = session.route
  const project = ([x, , z]) => [79 + x * 2.1, 94 + z * 2.1]
  const features = [
    [-7.35, 1.35, 3.8, 4.4],
    [7.35, 1.35, 3.8, 4.4],
    [0, 0, 12, 1.4],
    [-1.35, 0, 2.2, 2.8],
    [2.25, 0, 1.5, 2.4],
    [65, 0, 19, 3],
    [65, 12, 21, 2],
    [65, -5, 21, 2],
    ...[-12, -6, 0, 7, 13].map((x) => [x, -9, 5.5, 2.2]),
    ...[-13, -7, 0, 7, 13].map((x) => [x, 9.85, 4.1, 3.4]),
  ]
  const machines = features
    .map(
      ([x, z, w, d], i) =>
        '<rect x="' +
        (79 + (x - w / 2) * 2.1) +
        '" y="' +
        (94 + (z - d / 2) * 2.1) +
        '" width="' +
        w * 2.1 +
        '" height="' +
        d * 2.1 +
        '" rx="1.8" fill="' +
        (i < 5 ? '#587e93' : '#284355') +
        '"/>',
    )
    .join('')
  const tracks = []
  for (let p of path) {
    if (p.segment !== tracks.at(-1)?.id) tracks.push({ id: p.segment, view: p.view, points: [] })
    tracks.at(-1).points.push(project(p.position))
  }
  const curves = tracks
    .map((t) => {
      const color = t.view === 'walk' ? '#61eed7' : '#ffc371'
      const [x, y] = t.points.at(-1)
      return (
        '<polyline points="' +
        t.points.map((p) => p.join(',')).join(' ') +
        '" stroke="' +
        color +
        '" stroke-width="2" fill="none"/><circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="2.7" fill="' +
        color +
        '"/>'
      )
    })
    .join('')
  const dots = session.marks
    .filter((m) => ['walk', 'flight'].includes(m.display.view))
    .map((m) => {
      const [x, y] = project(m.pose.position)
      return (
        '<circle cx="' + x + '" cy="' + y + '" fill="#091824" stroke="white" stroke-width="1.5" r="4"/>'
      )
    })
    .join('')
  return (
    '<details id="route"><summary>خريطة مساري داخل المصنع والساحة</summary><svg viewBox="0 0 288 188" role="img" aria-label="مسار التجول والتحليق من الأعلى"><rect x="116" y="47" width="69" height="99" fill="#18302d"/><rect x="41.2" y="68.8" width="75.6" height="50.4" stroke="#56879b" fill="#0b1824"/><rect x="184" y="73" width="63" height="54.6" stroke="#de9853" fill="#0b1824"/><path d="M116 106.6H184" stroke="#a1babd" stroke-width="6"/><g font-size="10" fill="white" text-anchor="middle"><text x="79" y="62">01</text><text x="215" y="65">02</text></g>' +
    machines +
    curves +
    dots +
    '</svg><div class="sessionLabel"><b class="ok">تجوّل <bdi>' +
    session.distanceM.walk.toFixed(1) +
    ' m</bdi></b><b style="color:#ffc371">تحليق <bdi>' +
    session.distanceM.flight.toFixed(1) +
    ' m</bdi></b></div><small>لقطة علوية عند فتح اللوحة. الدوائر البيضاء علاماتك في التجوّل والتحليق.</small></details>'
  )
}

function showExperience() {
  // Keep the inspection camera when opening the journal over a selected machine.
  const prior = selected
  openPanel(
    'experience',
    'تجربتي',
    '<button class="saveSession" id="saveSession">' +
      icon('download') +
      ' تصدير تجربتي <bdi>JSON</bdi></button>' +
      '<div class="sessionCounts" id="sessionCounts"></div>' +
      routeMap() +
      '<label class="sessionLabel">تقييمي للتجربة <small>اختياري</small><select dir="ltr" id="rating">' +
      options(['دون تقييم', '1 / 5', '2 / 5', '3 / 5', '4 / 5', '5 / 5'], session.rating ?? 0) +
      '</select></label>' +
      '<textarea id="notes" maxlength="1500" aria-label="ملاحظات التجربة" placeholder="ما الذي أعجبك؟ وما الذي يحتاج إلى تحسين؟"></textarea>' +
      '<div class="sessionLabel"><strong>علامات التجربة <bdi id="markCount"></bdi></strong><button id="markNow">إضافة علامة <kbd>M</kbd></button></div>' +
      '<div id="undoRow" hidden><span id="undoText" role="status"></span><button id="undoMark">تراجع عن الحذف</button></div><div id="markList"></div>' +
      '<p class="privacy">يحفظ الملف محليًا مسارك وتفاعلاتك داخل المصنع، ونتائج المختبر، والأداء، واسم المتصفح وإصداره الرئيسي، وما تكتبه هنا. تجنّب المعلومات الشخصية. صدّر قبل تحديث الصفحة أو إغلاقها.</p><small id="limited"></small>',
  )
  if (prior !== null) {
    selected = prior
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      Math.min(185, innerWidth * 0.155),
      0,
      innerWidth,
      innerHeight,
    )
  }
  $('notes').value = session.note
  $('notes').oninput = (e) => (session.note = e.target.value)
  $('rating').onchange = (e) => (session.rating = e.target.selectedIndex || null)
  $('markNow').onclick = markHere
  $('saveSession').onclick = downloadSession
  $('undoMark').onclick = () => {
    const mark = session.restoreMark()
    if (!mark) return
    renderMarks()
    $('markNote' + mark.id).focus()
    notify('استُعيدت العلامة ' + mark.id)
  }
  renderMarks(false)
}

function renderMarks(updateMap = true) {
  // Updating just the list keeps the rating, general note and map state intact.
  if (updateMap) {
    const route = $('route'),
      expanded = route.open
    route.outerHTML = routeMap()
    $('route').open = expanded
  }
  const list = $('markList')
  list.replaceChildren()
  write('markCount', '(' + session.marks.length + ')')
  const last = session.removedMarks.at(-1)
  $('undoRow').hidden = !last
  write('undoText', last ? 'حُذفت العلامة ' + last.id : '')
  if (!session.marks.length)
    list.innerHTML = '<p>لا توجد علامات. اضغط <kbd>M</kbd> لحفظ لحظة من تجربتك.</p>'
  for (const mark of session.marks.slice().reverse()) {
    const block = document.createElement('div')
    block.className = 'markerNote'
    const header = document.createElement('div')
    header.className = 'markHeader'
    const title = document.createElement('label')
    const time = document.createElement('bdi')
    time.dir = 'ltr'
    time.textContent =
      '#' +
      mark.id +
      ' · ' +
      stamp(mark.elapsedMs / 1000) +
      '.' +
      String(mark.elapsedMs % 1000).padStart(3, '0')
    title.append(
      time,
      ' · ' +
        modes[cameras.indexOf(mark.display.view)] +
        (mark.display.station ? ' · ' + mark.display.station : ''),
    )
    const remove = document.createElement('button')
    remove.type = 'button'
    remove.className = 'deleteMark'
    remove.dataset.id = mark.id
    remove.setAttribute('aria-label', 'حذف العلامة ' + mark.id)
    remove.innerHTML = icon('trash', 15) + ' حذف'
    remove.onclick = () => {
      if (!session.removeMark(mark.id)) return
      clearTimeout(notice)
      write('message', '')
      renderMarks()
      $('undoMark').focus()
    }
    const input = document.createElement('textarea')
    input.id = 'markNote' + mark.id
    title.htmlFor = input.id
    input.rows = 2
    input.maxLength = 500
    input.placeholder = 'ملاحظة حول هذه اللحظة…'
    input.value = mark.note
    input.oninput = () => (mark.note = input.value)
    header.append(title, remove)
    block.append(header, input)
    list.append(block)
  }
  refresh()
}
function experience() {
  if (panel === 'experience') {
    if (selected !== null) view(0)
    else closePanel()
    return
  }
  showExperience()
}
$('experience').onclick = experience
window.addEventListener('error', () => log('runtime-error'))
window.addEventListener('unhandledrejection', () => log('async-error'))
canvas.addEventListener('webglcontextlost', () => log('webgl-lost'))
canvas.addEventListener('webglcontextrestored', () => log('webgl-restored'))
document.addEventListener('fullscreenchange', () =>
  log('fullscreen', { enabled: !!document.fullscreenElement }),
)

function closePanel() {
  camera.clearViewOffset()
  selected = null
  panel = ''
  $('panel').replaceChildren()
  $('campus').classList.remove('active')
  document.querySelectorAll('#tools button').forEach((b) => b.classList.remove('active'))
}
function setFov(angle) {
  if (camera.fov !== angle) {
    camera.fov = angle
    camera.updateProjectionMatrix()
  }
}
function selectShot(i) {
  shot = (i + shots.length) % shots.length
  shotTime = 0
  write('shotTitle', shots[shot][0])
  write('shotCount', String(shot + 1).padStart(2, '0') + ' / ' + String(shots.length).padStart(2, '0'))
  log('cinematic-shot', { shot: shot + 1, frozen })
}
function syncCameraButton() {
  const btn = $('holdShot')
  btn.innerHTML = icon(frozen ? 'play' : 'pause')
  btn.title = frozen ? 'متابعة حركة الكاميرا' : 'تثبيت الكاميرا'
  btn.setAttribute('aria-label', btn.title)
  btn.classList.toggle('active', frozen)
}
$('holdShot').onclick = () => {
  frozen = !frozen
  syncCameraButton()
  log('cinematic-hold', { frozen, shot: shot + 1 })
}
$('nextShot').onclick = () => selectShot(shot + 1)
$('prevShot').onclick = () => selectShot(shot - 1)
function jump(n) {
  const spot = stops.find((p) => p.id === n)
  view(spot.flight ? 2 : 1)
  if (spot.flight) setFov(74)
  camera.position.set(...spot.pos)
  yaw = spot.yaw
  pitch = spot.pitch
  clearTimeout(notice)
  write('message', '')
  log('site-stop', { id: n })
  session.travel(0, camera.position, performance.now())
}
let motionTime = performance.now()
const motionKeys = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyE',
  'KeyQ',
  'ShiftLeft',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
])
// Consume a held interval before changing its keys. Substeps keep collision
// checks within 0.48 m even when a press fits between two slow frames.
function integrateMotion(now) {
  if (mode !== 1 && mode !== 2) return
  let seconds = Math.min(1, Math.max(0, (now - motionTime) / 1000))
  motionTime = Math.max(motionTime, now)
  const steps = Math.max(1, Math.ceil(seconds / 0.08))
  for (let k = 0; k < steps; k++) move(seconds / steps)
}
function view(i) {
  motionTime = performance.now()
  const keepPosition =
    (mode === 1 && i === 2) ||
    (mode === 2 && i === 1 && onFoot(camera.position.x, camera.position.z, solids))
  const previousYaw = yaw,
    previousPitch = pitch
  clearTimeout(notice)
  write('message', '')
  session.changeView(cameras[i], line)
  mode = i
  $('director').hidden = i !== 4
  setFov(48)
  if (i === 4) {
    frozen = false
    selectShot(0)
    syncCameraButton()
  }
  closePanel()
  target.set(-0.5, 1.24, 0.32)
  yaw = -0.65
  pitch = 0.268
  radius = 15 * Math.max(1, 1.64 / camera.aspect)
  if (i === 1 || i === 2) {
    if (!keepPosition) camera.position.set(-2, i === 1 ? 1.68 : 4, 5.7)
    else if (i === 1) camera.position.y = 1.68
    setFov(65)
    yaw = keepPosition ? previousYaw : -0.3
    pitch = keepPosition ? previousPitch : i === 1 ? 0.06 : 0.4
    notify(
      i === 1
        ? 'تحرّك بمفاتيح WASD واسحب لتغيير اتجاه النظر'
        : 'تحرّك بمفاتيح WASD، وارتفع بـ E وانخفض بـ Q',
    )
  }
  if (i === 3) {
    track = line.jobs.at(-1)?.id
    radius = 3.65
    pitch = 0.38
    yaw = -0.07
  }
  ;[...$('bar').children].forEach((b, k) => b.classList.toggle('active', i === k))
}
modes.forEach((name, i) => {
  let b = document.createElement('button')
  b.innerHTML = icon(['orbit', 'walk', 'fly', 'track', 'film'][i]) + name
  b.title = name + ' • ' + (i + 1)
  b.onclick = () => view(i)
  $('bar').append(b)
})
function head(title) {
  return (
    '<h2>' + title + '<button class="close" id="close" title="إغلاق">' + icon('close') + '</button></h2>'
  )
}
function openPanel(name, title, content) {
  closePanel()
  panel = name
  log('panel', { name })
  document.querySelector('#tools [data-panel="' + name + '"]')?.classList.add('active')
  $('panel').innerHTML = head(title) + content
  $('panel').scrollTop = 0
  $('close').onclick = () => (selected != null ? view(0) : closePanel())
}
const range = (id, name, v, min, max, step) =>
  '<label>' +
  row(name, '<output id="' + id + 'Out"></output>') +
  '<input id="' +
  id +
  '" type="range" min="' +
  min +
  '" max="' +
  max +
  '" step="' +
  step +
  '" value="' +
  v +
  '"></label>'
function bindRange(id, prop, unit) {
  const el = $(id)
  el.oninput = () => {
    if (line[prop] !== +el.value) {
      line[prop] = +el.value
      log(prop, { value: line[prop] })
    }
    write(id + 'Out', el.value + ' ' + unit)
  }
  el.onchange = () =>
    line.event((id === 'speed' ? 'سرعة النقل' : 'حد المطابقة') + ' • ' + el.value + ' ' + unit)
  el.oninput()
}
function inspect(i) {
  view(0)
  const u = line.m[i]
  openPanel(
    'inspect',
    u.name,
    '<p>' +
      u.description +
      '</p>' +
      row('المحطة', num(u.code)) +
      row('الحالة', '<span id="current"></span>') +
      row('استغلال زمن التشغيل', '<b id="util"></b>') +
      '<div id="diagnosis"></div>' +
      (i === 1
        ? range('speed', 'سرعة النقل', line.speed, 0.4, 1.6, 0.1)
        : i === 3
          ? range('limit', 'حدّ الانحراف المقبول', line.limit, 0.04, 0.21, 0.01)
          : '') +
      '<div class="pair"><button id="off"></button><button class="warn" id="fail"></button></div><div class="pair"><button id="all">كل المحطات</button></div>',
  )
  selected = i
  log('inspect', { station: u.code })
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    Math.min(185, innerWidth * 0.155),
    0,
    innerWidth,
    innerHeight,
  )
  target.set(...focus[i])
  radius = i === 1 ? 10 : 6.85
  yaw = i === 4 ? 0.5 : -0.52
  pitch = 0.31
  if (i === 1) bindRange('speed', 'speed', 'm/s')
  if (i === 3) bindRange('limit', 'limit', 'mm')
  $('fail').onclick = () => {
    line.switch(i, 'fault')
    log('fault', { station: u.code, enabled: u.fault })
    refresh()
  }
  $('off').onclick = () => {
    line.switch(i, 'off')
    log('isolation', { station: u.code, enabled: u.off })
    refresh()
  }
  $('all').onclick = () => {
    view(0)
    open('machines')
  }
  refresh()
}
function options(labels, index) {
  return labels
    .map((v, i) => '<option ' + (i === index ? 'selected' : '') + '>' + v + '</option>')
    .join('')
}
function open(name) {
  if (panel === name) {
    closePanel()
    return
  }
  if (selected != null) view(0)
  if (name === 'machines') {
    openPanel(
      name,
      'محطات الخط',
      '<p>اختر محطة لمعاينتها وتجربة عطل أو عزلها عن الخط.</p>' +
        line.m
          .map(
            (u, i) =>
              '<button class="machine" id="unit' +
              i +
              '"><span class="num">' +
              u.code +
              '</span><strong>' +
              u.name +
              '</strong><small id="u' +
              i +
              '"></small></button>',
          )
          .join('') +
        '<div class="pair"><button id="follow">تتبّع أحدث لوحة</button></div>',
    )
    line.m.forEach((u, i) => ($('unit' + i).onclick = () => inspect(i)))
    $('follow').onclick = () => view(3)
  }
  if (name === 'lab') {
    const snapshot = Object.assign(Object.create(Line.prototype), structuredClone(line))
    openPanel(
      name,
      'مختبر القرار',
      '<p>مقارنة 120 ثانية افتراضية من لحظة ' +
        stamp(snapshot.clock) +
        ' دون تعديل الخط. تبقى حالات العزل والتعليق والطوارئ سارية.</p>' +
        range('trialSpeed', 'سرعة بديلة', line.speed, 0.4, 1.6, 0.1) +
        range('trialLimit', 'حدّ قبول بديل', line.limit, 0.04, 0.21, 0.01) +
        '<label class="row">إصلاح الأعطال في البديل<input type="checkbox" id="repair" checked></label><div id="comparison"></div><div class="pair"><button id="retake">التقاط حالة جديدة</button></div>',
    )
    log('lab-snapshot', { base: lineSummary(snapshot) })
    function simulate() {
      let p = {
        speed: +$('trialSpeed').value,
        limit: +$('trialLimit').value,
        repair: $('repair').checked,
      }
      write('trialSpeedOut', p.speed + ' m/s')
      write('trialLimitOut', p.limit + ' mm')
      let { before: a, after: b } = compare(snapshot, p)
      log('lab-trial', { proposal: p, before: a, after: b })
      let limit = Math.max(1, a.good, b.good)
      let curve = (series, col) =>
        '<polyline fill="none" stroke-width="2.5" stroke="' +
        col +
        '" points="2,67 ' +
        series.map((v, i) => (i + 1) * 23 + ',' + (67 - (62 * v) / limit)).join(' ') +
        '"/>'
      let metric = (name, k) =>
        '<div class="compare"><span>' +
        name +
        '</span><b>' +
        a[k].toFixed(k === 'queued' ? 1 : 0) +
        '</b><b>' +
        b[k].toFixed(k === 'queued' ? 1 : 0) +
        '</b></div>'
      html(
        'comparison',
        '<div class="compare"><span>نتائج المحاكاة</span><span>الحالي</span><span>البديل</span></div>' +
          metric('المخزّن الجديد', 'good') +
          metric('المرفوض الجديد', 'bad') +
          metric('قيد الإنتاج بالنهاية', 'wip') +
          metric('ثواني التراكم', 'queued') +
          '<svg aria-label="تراكم الوحدات المقبولة كل عشر ثوان" viewBox="0 0 280 72"><path d="M2 5V67H278" stroke="#526472" fill="none"/>' +
          curve(a.series, '#ffb75e') +
          curve(b.series, '#61eed7') +
          '</svg><small>المخزّن التراكمي بفاصل 10 ثوانٍ. قد يتطابق المنحنيان.</small>' +
          (p.limit >= 0.21
            ? '<p id="limitNote">عند 0.21 مم يقبل الفحص كل الانحرافات التي تولّدها المحاكاة. ارتفاع القبول هنا لا يثبت تحسّن دقّة التصنيع.</p>'
            : ''),
      )
    }
    for (let id of ['trialSpeed', 'trialLimit', 'repair']) $(id).oninput = simulate
    $('retake').onclick = () => {
      closePanel()
      open('lab')
    }
    simulate()
  }
  if (name === 'events') {
    openPanel(
      name,
      'سجل الأحداث',
      '<button id="toSession" class="saveSession">تصدير تجربتي JSON</button><div class="pair"><button id="export">تصدير بيانات الدورية</button></div><p>آخر 100 حدث بالتوقيت الافتراضي</p><div id="log"></div>',
    )
    $('toSession').onclick = experience
    $('export').onclick = () => {
      log('shift-export')
      const a = document.createElement('a')
      a.download = 'ATLAS-01-' + Math.floor(line.clock) + '.json'
      a.href = URL.createObjectURL(
        new Blob(
          [
            JSON.stringify(
              { version: 1, units: 'm, s, mm for deviation', stages, line, benchmark: result },
              null,
              2,
            ),
          ],
          { type: 'application/json' },
        ),
      )
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    }
  }
  if (name === 'campus') {
    openPanel(
      name,
      'وحدات المصنع',
      '<p>اختر نقطة انطلاق أو اعبر الممر المخطّط سيرًا بين البوابتين.</p><div class="siteDiagram" dir="ltr"><b>01</b><i></i><b>02</b></div>' +
        stops
          .map(
            (t) =>
              '<button class="way" data-stop="' +
              t.id +
              '">' +
              t.title +
              '<kbd>' +
              t.id +
              '</kbd></button>',
          )
          .join('') +
        '<p>من البوابة اضغط W للسير إلى الوحدة المقابلة. اسحب لتوجيه النظر أو استعمل الأسهم. اضغط Shift لتسريع المشي.</p><div id="packStats"></div><small>تُجمع كل أربع قطع مقبولة في طرد واحد. تعرض الرفوف أول 32 طردًا، ويستمر العدّ بعد ذلك.</small>',
    )
    $('campus').classList.add('active')
    document.querySelectorAll('.way').forEach((el) => (el.onclick = () => jump(+el.dataset.stop)))
  }
  if (name === 'stats') openPanel(name, 'الأداء والتدفق', '<div id="stats"></div>')
  if (name === 'settings') {
    openPanel(
      name,
      'إعدادات التجربة',
      row(
        'دقّة العرض',
        '<select id="quality">' + options(['اقتصادية', 'متوازنة', 'عالية'], quality) + '</select>',
      ) +
        row(
          'إضاءة القاعة',
          '<select id="lightMode">' +
            options(['نهار', 'غروب', 'ليل'], ['day', 'sunset', 'night'].indexOf(lightMode)) +
            '</select>',
        ) +
        '<label class="row">انعكاس أرضية الوحدة 01 بالدقّة العالية<input type="checkbox" id="gloss" ' +
        (gloss ? 'checked' : '') +
        '></label>' +
        row(
          'سرعة الزمن',
          '<select dir="ltr" id="scale">' +
            options(['× 0.5', '× 1', '× 2', '× 4'], [0.5, 1, 2, 4].indexOf(scale)) +
            '</select>',
        ) +
        range('speed', 'سرعة النقل', line.speed, 0.4, 1.6, 0.1) +
        range('limit', 'حدّ الانحراف المقبول', line.limit, 0.04, 0.21, 0.01) +
        '<p>تُطبَّق عتبة المطابقة عند اكتمال فحص كل وحدة. وضع العرض الاقتصادي يخفّض الدقة ويلغي ظلال الشمس.</p><div class="pair"><button id="bench">قياس الأداء لمدة 10 ثوانٍ</button></div><div id="result"></div>',
    )
    $('lightMode').onchange = (e) => setLight(['day', 'sunset', 'night'][e.target.selectedIndex])
    $('gloss').onchange = (e) => {
      gloss = e.target.checked
      log('reflections', { enabled: gloss })
    }
    $('bench').onclick = () => {
      log('benchmark-start', { display: display() })
      benchmark = {
        start: performance.now(),
        optics: lightMode + gloss,
        frames: 0,
        ms: [],
        quality,
        width: canvas.width,
        height: canvas.height,
        mode: modes[mode],
      }
      result = null
      notify('بدأ القياس. أبقِ نافذة المصنع ظاهرة لمدة 10 ثوانٍ.')
    }
    $('quality').onchange = (e) => {
      quality = e.target.selectedIndex
      log('quality', { quality: presets[quality] })
      resize()
    }
    $('scale').onchange = (e) => {
      scale = [0.5, 1, 2, 4][e.target.selectedIndex]
      log('time-scale', { scale })
    }
    bindRange('speed', 'speed', 'm/s')
    bindRange('limit', 'limit', 'mm')
  }
  if (name === 'help')
    openPanel(
      name,
      'دليل الاستكشاف',
      '<p>انقر آلة لفحصها أو لوحة لتتبّعها. اسحب بالفأرة لتغيير الزاوية واستخدم العجلة للتقريب.</p>' +
        [
          ['تجربتي وتصدير JSON', 'J'],
          ['تسجيل علامة', 'M'],
          ['الكاميرات', '1 – 5'],
          ['خريطة الوحدات', 'G'],
          ['البوابة والساحة والتعبئة والعودة', '6 – 9'],
          ['تحليق فوق الوحدتين', '0'],
          ['تثبيت الكاميرا السينمائية', 'P'],
          ['تغيير اللقطة السينمائية', '[  ]'],
          ['الحركة', 'W A S D'],
          ['تسريع الحركة', 'Shift'],
          ['ارتفاع / انخفاض', 'E / Q'],
          ['توجيه الكاميرا', '← ↑ ↓ →'],
          ['تعليق / تشغيل', 'Space'],
          ['كشف السقف والمكبس', 'X'],
          ['إخفاء الواجهة', 'H'],
          ['العودة إلى النظرة العامة', 'Esc'],
        ]
          .map(([a, b]) => row(a, '<kbd>' + b + '</kbd>'))
          .join('') +
        '<p>جرّب تعطيل الفحص Q01، ثم راقب تراكم اللوحات أمامه. أصلح العطل وتابع زوال الاختناق.</p>',
    )
  if (name === 'reset') {
    openPanel(
      name,
      'دورية جديدة',
      '<p>سيبدأ الخط فارغًا وتُصفّر العدادات والأعطال والإعدادات التشغيلية. يمكنك تصدير البيانات من سجل الأحداث قبل البدء.</p><div class="pair"><button id="confirm" class="positive">بدء دورية</button><button id="cancel">إلغاء</button></div>',
    )
    $('confirm').onclick = () => {
      const previous = line
      line = new Line(false)
      session.reset(previous, line)
      tick = new Ticker()
      scale = 1
      view(0)
      refresh()
    }
    $('cancel').onclick = closePanel
  }
  refresh()
}
const pins = line.m.map((u, i) => {
  const b = document.createElement('button')
  b.className = 'pin'
  b.title = u.name
  b.dir = 'ltr'
  b.innerHTML = '<i></i>' + u.code
  b.onclick = () => inspect(i)
  $('pins').append(b)
  return b
})
const anchors = [
  [-7.35, 4.15, 1.35],
  [-4, 1.95, 0],
  [-1.35, 3.99, 0],
  [2.25, 3.48, 0],
  [7.35, 4.15, 1.35],
].map((p) => new T.Vector3(...p))
function updatePins() {
  const visible = showPins && mode === 0 && selected === null
  $('pins').hidden = !visible
  if (!visible) return
  const placed = []
  pins.forEach((b, i) => {
    let p = anchors[i].clone().project(camera)
    let x = (innerWidth * (p.x + 1)) / 2,
      y = (innerHeight * (1 - p.y)) / 2
    b.hidden =
      p.z > 1 ||
      p.z < 0 ||
      y < 117 ||
      y > innerHeight - 100 ||
      x < 32 ||
      x > innerWidth - 102 ||
      placed.some(([a, c]) => Math.abs(a - x) < 65 && Math.abs(c - y) < 37)
    if (!b.hidden) {
      placed.push([x, y])
      b.style.left = x + 'px'
      b.style.top = y + 'px'
    }
    b.classList.toggle('warn', line.m[i].fault || line.m[i].off || line.trip)
  })
}
document.querySelectorAll('[data-icon]').forEach((b) => {
  b.innerHTML = icon(b.dataset.icon)
  b.setAttribute('aria-label', b.title)
})
document.querySelectorAll('[data-panel]').forEach((b) => (b.onclick = () => open(b.dataset.panel)))
$('pause').onclick = () => {
  line.toggle()
  log(line.paused ? 'pause' : 'resume')
  refresh()
}
$('trip').onclick = () => {
  line.emergency()
  log(line.trip ? 'emergency' : 'unlock')
  refresh()
}
$('reset').onclick = () => open('reset')
$('labels').onclick = () => {
  $('labels').classList.toggle('active', (showPins = !showPins))
  log('labels', { enabled: showPins })
}
$('cut').onclick = () => {
  $('cut').classList.toggle('active', (section = !section))
  log('cutaway', { enabled: section })
  notify(section ? 'كشف السقف وواجهة المكبس' : 'استعادة الأغطية')
}
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    log('fullscreen-denied')
    notify('استخدم F11 لملء الشاشة')
  }
}
$('statusNote').onclick = () => {
  const i = line.m.findIndex((u) => u.fault || u.off)
  if (i >= 0) inspect(i)
  else open('machines')
}
function refresh() {
  const here = area(camera.position.x, camera.position.z)
  write(
    'campusTitle',
    mode !== 1 && mode !== 2
      ? 'وحدات المصنع'
      : { assembly: '01 · التجميع', yard: 'ساحة المصنع', packing: '02 · التعبئة' }[here],
  )
  if (panel === 'campus') {
    const b = packing(line)
    html(
      'packStats',
      row('طرود مخزّنة', num(b.stored)) +
        row('طرود على الخط', num(+b.moving)) +
        row('قطع بانتظار التعبئة', num(b.loose + ' / 4')),
    )
  }

  const l = line,
    problem = l.m.find((u) => u.fault || u.off)
  write('clock', stamp(l.clock))
  write('good', l.good)
  write('bad', l.bad)
  write('wip', l.jobs.length)
  write('yield', l.quality)
  html(
    'state',
    '<i></i>' +
      (l.trip
        ? 'طوارئ'
        : l.paused
          ? 'معلّق'
          : problem
            ? 'تدخّل مطلوب'
            : l.hold > 2
              ? 'تراكم'
              : 'قيد التشغيل'),
  )
  $('state').classList.toggle('warn', !!problem || l.trip)
  html('pause', icon(l.stopped ? 'play' : 'pause', 18) + (l.stopped ? 'تشغيل' : 'تعليق'))
  $('pause').disabled = l.trip
  html('trip', icon('stop', 18) + (l.trip ? 'رفع القفل' : 'طوارئ'))
  write(
    'statusNote',
    l.trip
      ? 'إيقاف طارئ • ارفع القفل ثم اضغط تشغيل'
      : problem
        ? problem.code +
          ' • ' +
          problem.name +
          ' • ' +
          (problem.fault ? 'عطل' : 'معزولة') +
          (l.hold > 2 ? ' • تراكم' : '')
        : '',
  )
  if (mode === 3) {
    const j = l.jobs.find((j) => j.id === track) ?? l.archive.find((j) => j.id === track)
    html(
      'tracking',
      j
        ? row('الوحدة', num('AX-' + String(j.id).padStart(4, '0'))) +
            row(
              j.stage === 7 ? (j.pass ? 'أودعت في المخزن' : 'أودعت في العزل') : stages[j.stage],
              num(((j.exit ?? l.clock) - j.entry).toFixed(1) + ' s'),
            ) +
            (j.pass === undefined
              ? ''
              : row(
                  j.pass ? 'مطابقة' : 'مرفوضة',
                  num(j.error.toFixed(3) + ' / ' + j.limit.toFixed(2) + ' mm'),
                ))
        : 'انتظار أول وحدة',
    )
  } else html('tracking', '')
  if (panel === 'inspect') {
    let u = l.m[selected]
    write('current', l.status(selected))
    write('util', pct(u.busy, l.running))
    write('off', u.off ? 'إعادة التوصيل' : 'عزل المحطة')
    write('fail', u.fault ? 'إصلاح العطل' : 'إحداث عطل')
    html('diagnosis', u.fault || u.off ? '<p class="bad">' + u.impact + '</p>' : '')
  }
  if (panel === 'machines')
    l.m.forEach((u, i) => {
      write('u' + i, l.status(i))
      $('u' + i).className = u.fault || u.off ? 'bad' : u.active ? 'ok' : ''
    })
  if (panel === 'settings') {
    $('bench').disabled = !!benchmark
    html(
      'result',
      benchmark
        ? row('زمن القياس', num(Math.floor((performance.now() - benchmark.start) / 1000) + ' s'))
        : result
          ? row('متوسط آخر اختبار', num(result.meanFPS + ' FPS')) +
            row('زمن الإطار عند المئين 95', num(result.p95ms + ' ms')) +
            row('أبعاد الرسم', num(result.width + ' × ' + result.height)) +
            '<small>تُضمَّن النتيجة في ملف تصدير الدورية.</small>'
          : '',
    )
  }
  if (panel === 'experience') {
    const s = session.summary()
    html(
      'sessionCounts',
      '<div>' +
        num(stamp(s.visibleMs / 1000)) +
        '<small>زمن العرض</small></div><div>' +
        num(s.actions) +
        '<small>أحداث</small></div><div>' +
        num(s.shiftCount) +
        '<small>دوريات</small></div>',
    )
    if (Object.values(session.dropped).some(Boolean))
      write('limited', 'بلغ أحد السجلات الحد الأقصى. يتضمن الملف عدد العناصر القديمة المستبعدة.')
  }
  if (panel === 'events')
    html(
      'log',
      l.log
        .map(
          (e) =>
            '<div class="row"><div class="' +
            e.type +
            '">' +
            e.msg +
            '</div><time>' +
            stamp(e.time) +
            '</time></div>',
        )
        .join(''),
    )
  if (panel === 'stats')
    html(
      'stats',
      row('إجمالي الوارد', num(l.created)) +
        row('المفروز في آخر 60 ثانية', num(l.rate)) +
        row('زمن التشغيل', num(stamp(l.running))) +
        row('التعليق والطوارئ', num(stamp(l.down))) +
        row('الأعطال المسجّلة', num(l.failures)) +
        row('مدة التراكم الحالي', num(l.hold.toFixed(1) + ' s')) +
        '<h3>استغلال المحطات</h3>' +
        l.m
          .map(
            (u) =>
              row(u.name, num(pct(u.busy, l.running))) +
              '<div class="meter"><div style="width:' +
              pct(u.busy, l.running) +
              '"></div></div>',
          )
          .join('') +
        '<p>نسبة زمن النشاط إلى زمن تشغيل الخط. يستمر احتساب زمن التشغيل أثناء العطل الموضعي.</p>',
    )
}
function setLight(next) {
  const previous = lightMode
  lightMode = next
  const night = next === 'night',
    sunset = next === 'sunset'
  $('night').classList.toggle('active', night)
  $('sunset').classList.toggle('active', sunset)
  if ($('lightMode')) $('lightMode').selectedIndex = ['day', 'sunset', 'night'].indexOf(next)
  world.lighting(night, sunset)
  if (night || previous === 'night') log('night', { enabled: night })
  log('lighting', { preset: next })
}
$('night').onclick = () => setLight(lightMode === 'night' ? 'day' : 'night')
$('sunset').onclick = () => setLight(lightMode === 'sunset' ? 'day' : 'sunset')
view(0)
refresh()
window.onkeydown = (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return
  if (e.target.matches?.('input,select,textarea') && e.code !== 'Escape') return
  if (!e.repeat && motionKeys.has(e.code)) integrateMotion(performance.now())
  keys[e.code] = 1
  if (e.code === 'Space') e.preventDefault()
  if (e.repeat) return
  if (e.code === 'Escape') {
    document.body.classList.remove('clean')
    view(0)
  }
  if (mode === 4) {
    if (e.code === 'BracketRight') $('nextShot').click()
    if (e.code === 'BracketLeft') $('prevShot').click()
    if (e.code === 'KeyP') $('holdShot').click()
  }
  if (e.code === 'KeyM') markHere()
  if (e.code === 'KeyJ') {
    document.body.classList.remove('clean')
    experience()
  }
  if (e.code === 'Space') $('pause').click()
  if (e.code === 'KeyX') $('cut').click()
  if (e.code === 'KeyH') log('hide-ui', { enabled: document.body.classList.toggle('clean') })
  if (/^Digit[06-9]$/.test(e.code)) jump(+e.code.slice(-1))
  if (e.code === 'KeyG') $('campus').click()
  if (/^Digit[1-5]$/.test(e.code)) view(+e.code.slice(-1) - 1)
}
window.onkeyup = (e) => {
  if (keys[e.code] && motionKeys.has(e.code)) integrateMotion(performance.now())
  keys[e.code] = 0
}
window.onblur = () => {
  keys = {}
  drag = null
}
canvas.onpointercancel = () => (drag = null)
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  drag = [e.clientX, e.clientY, 0]
}
canvas.onpointermove = (e) => {
  if (!drag) return
  let dx = e.clientX - drag[0],
    dy = e.clientY - drag[1]
  drag = [e.clientX, e.clientY, drag[2] + Math.abs(dx) + Math.abs(dy)]
  yaw -= dx * 0.006
  pitch += dy * 0.006 * (mode === 1 || mode === 2 ? 1 : -1)
}
canvas.onpointerup = (e) => {
  if (drag && drag[2] >= 5)
    log('camera-adjust', { view: cameras[mode], yaw: round(yaw, 3), pitch: round(pitch, 3) })
  if (
    drag &&
    drag[2] < 5 &&
    ((mode !== 1 && mode !== 2) || area(camera.position.x, camera.position.z) === 'assembly')
  ) {
    const ray = new T.Raycaster()
    ray.setFromCamera(
      { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 },
      camera,
    )
    for (let { object: o } of ray.intersectObjects(targets, true)) {
      let root = o,
        ok = true
      while (root) {
        if (!root.visible) ok = false
        root = root.parent
      }
      if (!ok) continue
      while (o && o.userData.unit == null && !o.userData.job) o = o.parent
      if (o?.userData.job) {
        view(3)
        track = o.userData.job
        log('track-product', { id: track })
        break
      }
      if (o) {
        inspect(o.userData.unit)
        break
      }
    }
  }
  drag = null
}
canvas.onwheel = (e) => (radius = clamp(radius * Math.exp(e.deltaY * 0.001), 2, 26))
function move(dt) {
  const key = (c) => keys[c] || 0
  const walk = mode === 1,
    free = walk || mode === 2
  yaw += (key('ArrowLeft') - key('ArrowRight')) * dt * 1.45
  pitch = clamp(
    pitch + (key('ArrowUp') - key('ArrowDown')) * dt * (free ? -1 : 1.0),
    free ? -1.45 : 0.04,
    1.49,
  )
  if (mode === 4) {
    if (!frozen) shotTime += dt
    if (shotTime >= shots[shot][1]) selectShot(shot + 1)
    const frame = tourPose(shot, shotTime)
    $('shotProgress').style.transform = 'scaleX(' + frame.u + ')'
    camera.position.set(...frame.eye)
    target.set(...frame.target)
    setFov(frame.fov)
    camera.lookAt(target)
    const delta = forward.subVectors(camera.position, target)
    radius = delta.length()
    yaw = Math.atan2(delta.x, delta.z)
    pitch = Math.asin(delta.y / radius)
    return
  }
  if (mode === 3) {
    let j = line.jobs.find((j) => j.id === track)
    if (!j) {
      const last = line.archive.find((j) => j.id === track)
      if (last && line.running - last.arrival < 1.8) j = last
      else j = line.jobs.at(-1)
    }
    if (j) {
      track = j.id
      target.set(j.x, j.y + 0.23, j.z)
    }
  }
  forward.set(-Math.sin(yaw), 0, -Math.cos(yaw))
  right.set(Math.cos(yaw), 0, -Math.sin(yaw))
  if (free) {
    let speed = dt * (key('ShiftLeft') ? 6 : 3)
    let v = forward
      .multiplyScalar(key('KeyW') - key('KeyS'))
      .addScaledVector(right, key('KeyD') - key('KeyA'))
      .normalize()
      .multiplyScalar(speed)
    const p = camera.position
    const { x: oldX, y: oldY, z: oldZ } = p
    for (let axis of ['x', 'z']) {
      const last = p[axis]
      p[axis] = clamp(last + v[axis], axis === 'x' ? -30 : -37, axis === 'x' ? 92 : 40)
      if (walk && !onFoot(p.x, p.z, solids)) p[axis] = last
    }
    if (!walk) p.y = clamp(p.y + (key('KeyE') - key('KeyQ')) * speed, 0.35, 36)
    if (area(oldX, oldZ) !== area(p.x, p.z))
      log('site-crossing', { from: area(oldX, oldZ), to: area(p.x, p.z) })
    session.travel(Math.hypot(p.x - oldX, p.y - oldY, p.z - oldZ), p, performance.now())
    camera.rotation.set(-pitch, yaw, 0, 'YXZ')
  } else {
    camera.position.setFromSphericalCoords(radius, Math.PI / 2 - pitch, yaw).add(target)
    camera.lookAt(target)
  }
}
let last = performance.now(),
  lastUI = 0,
  fpsTime = last,
  frames = 0
function frame(now) {
  let dt = clamp((now - last) / 1000, 0, 1)
  last = now
  tick.advance(dt * scale, () => line.step())
  if (mode === 1 || mode === 2) integrateMotion(performance.now())
  else move(mode === 4 ? dt : Math.min(dt, 0.08))
  draw(line, selected, section, mode !== 1 && mode !== 2, quality === 2 && gloss)
  session.frame(now, JSON.stringify(display()), pose)
  updatePins()
  frames++
  if (benchmark) {
    const b = benchmark
    if (
      canvas.width !== b.width ||
      canvas.height !== b.height ||
      quality !== b.quality ||
      lightMode + gloss !== b.optics ||
      b.mode !== modes[mode] ||
      document.hidden
    ) {
      benchmark = null
      log('benchmark-cancel')
      notify('أُلغي القياس لتغيّر شروط العرض')
    } else if (now > b.start) {
      if (b.last) b.ms.push(now - b.last)
      else b.start = now
      b.frames++
      b.last = now
      if (now - b.start >= 10000) {
        const { ms, ...info } = b
        result = {
          ...info,
          seconds: (now - b.start) / 1000,
          meanFPS: +((1000 * ms.length) / (now - b.start)).toFixed(1),
          p95ms: +ms.sort((a, b) => a - b)[Math.ceil(ms.length * 0.95) - 1].toFixed(1),
        }
        session.add('benchmarks', {
          ...session.at(performance.now(), line),
          seconds: round(result.seconds),
          frames: result.frames,
          meanFPS: result.meanFPS,
          p95ms: result.p95ms,
          display: display(),
        })
        log('benchmark-end', { meanFPS: result.meanFPS })
        benchmark = null
        notify('انتهى قياس الأداء • ' + result.meanFPS + ' FPS')
      }
    }
  }
  if (now - lastUI > 110) {
    refresh()
    lastUI = now
  }
  if (now - fpsTime > 1100) {
    write('fps', Math.round((frames * 1000) / (now - fpsTime)) + ' FPS  •  ×' + scale)
    fpsTime = now
    frames = 0
  }
  if ($('loading')) $('loading').remove()
  requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange', () => {
  last = motionTime = performance.now()
  if (document.hidden) keys = {}
  session.visibility(!document.hidden, line)
  if (document.hidden && benchmark) {
    log('benchmark-cancel')
    benchmark = null
  }
})
requestAnimationFrame(frame)
