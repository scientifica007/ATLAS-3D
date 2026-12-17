const shapes = {
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  sunset: 'M2 17h20M5 21h14M6 14a6 6 0 0 1 12 0M12 2v3M4 6l2 2M20 6l-2 2M2 13h1m18 0h1',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  lab: 'M8 3h8M10 3v6l-7 11h18L14 9V3M7 14h10',
  moon: 'M21 13a9 9 0 1 1-10-10A8 8 0 0 0 21 13Z',
  orbit: 'M12 2 2 7.5v9L12 22l10-5.5v-9L12 2Zm0 20V12L2 7.5M12 12l10-4.5',
  walk: 'M14 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM7 21l4-7 1-6-5 3-1 3m6-6 4 5h4m-9 1 5 3 1 5',
  fly: 'M21.8 2.2 2 10l8 3 3.5 8.5 8.3-19.3ZM10 13 21.8 2.2',
  track: 'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5m14-4a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
  film: 'M3 5h12v14H3ZM15 10l6-4v12l-6-4',
  pause: 'M8 5v14m8-14v14',
  play: 'M6 4l13 8-13 8Z',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  stop: 'M8 2h8l6 6v8l-6 6H8l-6-6V8ZM9 9h6v6H9Z',
  factory: 'M3 21V4h4l1 9 7-5v5l7-5v13ZM7 17h1m4 0h1m4 0h1',
  list: 'M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3',
  chart: 'M3 3v18h18M8 16v-4m5 4V5m5 11V9',
  settings: 'M3 6h9m4 0h5M12 4h4v4h-4zM3 12h4m4 0h10M7 10h4v4H7zM3 18h11m4 0h3m-7-2h4v4h-4z',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 3l-1 1v1m0 3v.1',
  close: 'M5 5l14 14M5 19 19 5',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  pin: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  layers: 'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
}
export const icon = (id, w = 20) =>
  '<svg aria-hidden="true" width="' +
  w +
  '" height="' +
  w +
  '" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="' +
  (id === 'pause' ? 3.6 : 1.7) +
  '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  shapes[id] +
  '"/></svg>'
