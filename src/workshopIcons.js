const stamps = {
  up: 'M5 15l7-7 7 7',
  turn: 'M5 7C0 9 1 16 9 17h9m-3-3 3 3-3 3M19 16c5-3 3-8-4-9H7m3-3L7 7l3 3',
  close: 'M6 6l12 12M6 18 18 6',
  wrench: 'M21 6a6 6 0 0 1-8 7l-7 7a2 2 0 0 1-3-3l7-7a6 6 0 0 1 7-8l-4 4 4 4Z',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
  records: 'M4 3h16v18l-4-2-4 2-4-2-4 2zM8 8h8M8 12h8M8 16h4',
  check: 'M4 12l5 5L20 6',
}
export const icon = (key) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + stamps[key] + '"/></svg>'
