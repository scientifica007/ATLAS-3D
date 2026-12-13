// Shared procedural artwork. The control wall is driven by the same line as the HUD.
export function controlWall(texture) {
  const map = texture(1024, 320, () => {}),
    c = map.image.getContext('2d')
  let previous = ''
  function rect(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function label(text, x, y, size, color = '#e9fcff') {
    c.font = 'bold ' + size + 'px monospace'
    c.fillStyle = color
    c.fillText(text, x, y)
  }
  function refresh(line) {
    const mint = '#43f0d4',
      amber = '#ffbf58',
      red = '#ff655b',
      blue = '#75bfff'
    const flags = line.m.map((m) =>
      m.fault || line.trip ? red : line.paused || m.off ? amber : m.active ? mint : '#65889b',
    )
    const total = line.good + line.bad,
      values = [
        line.good,
        line.bad,
        line.jobs.length,
        total ? ((line.good * 100) / total).toFixed(1) + '%' : '—',
      ]
    const status = line.trip
      ? 'E-STOP'
      : line.paused
        ? 'PAUSED'
        : line.m.some((m) => m.fault || m.off)
          ? 'CHECK'
          : 'ONLINE'
    const key = [status, ...values, ...flags].join('/')
    if (previous === key) return
    previous = key
    rect(0, 0, 1024, 320, '#071625')
    rect(0, 0, 1024, 4, mint)
    label('ATLAS   /   LINE 01', 32, 51, 31)
    label(status, 838, 51, 30, status === 'ONLINE' ? mint : amber)
    values.forEach((value, i) => {
      const x = 26 + 245 * i
      rect(x, 75, 234, 131, '#122d42')
      label(['STORED', 'REJECTED', 'IN PROCESS', 'YIELD'][i], x + 15, 112, 23, '#abc7d6')
      label(value, x + 15, 181, 54, [mint, red, blue, mint][i])
    })
    flags.forEach((color, i) => {
      const x = 26 + i * 196
      rect(x, 231, 184, 62, '#102839')
      rect(x + 13, 247, 9, 30, color)
      label(line.m[i].code, x + 45, 275, 34, color)
    })
    map.needsUpdate = true
  }
  return { map, refresh }
}
export function circuit(c, w, h) {
  c.fillStyle = '#065449'
  c.fillRect(0, 0, w, h)
  c.translate(w / 2, h / 2)
  for (let quadrant = 0; quadrant < 4; quadrant++) {
    for (let i = -8; i <= 8; i++) {
      const x = i * 10,
        y = 136 + 9 * (Math.abs(i) % 5)
      c.fillStyle = '#edca7c'
      c.fillRect(x - 3, 82, 6, 25)
      c.strokeStyle = i % 3 ? '#58b28a' : '#c9aa68'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(x, 107)
      c.lineTo(x, 113)
      c.lineTo(x * 1.31, 114 + Math.abs(i) * 3)
      c.lineTo(x * 1.31, y)
      c.stroke()
      c.beginPath()
      c.arc(x * 1.31, y, 3, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = '#161f27'
    c.fillRect(122, 119, 49, 24)
    for (let j = 0; j < 5; j++) {
      c.fillStyle = '#cfd4cc'
      c.fillRect(124 + 10 * j, 114, 5, 9)
      c.fillRect(124 + 10 * j, 141, 5, 9)
    }
    c.rotate(Math.PI / 2)
  }
}
export function die(c, w, h) {
  c.fillStyle = '#10202d'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#a0c4d0'
  c.font = 'bold 47px monospace'
  c.fillText('ATLAS', 54, 102)
  c.font = '25px monospace'
  c.fillText('AX  /  01', 55, 150)
  c.fillRect(22, 22, 11, 11)
  for (let j = 0; j < 28; j++) c.fillRect(47 + j * 6, 179, 1 + ((j * 11) % 4), 24)
}
