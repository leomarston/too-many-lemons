import { readFileSync } from 'node:fs'

// Embed the artwork and CSS before the game bundle so the loader also
// works offline while the renderer and physics engine are starting.
const lemon = 'data:image/svg+xml;base64,' + readFileSync('src/smiling-lemon.svg').toString('base64')
const css = readFileSync('src/loading.css', 'utf8')
export function pageTemplate(file) {
  return readFileSync(file, 'utf8')
    .replace('LEMON_HILL', () => readFileSync('src/lemon-hill.jpg').toString('base64'))
    .replace('</head>', '<link rel="icon" type="image/svg+xml" href="SMILING_LEMON">\n<style>' + css + '</style>\n</head>')
    .replace('<!--MASCOT-->', '<div class="stand-mascot" aria-hidden="true"><img src="SMILING_LEMON" alt=""></div>')
    .replaceAll('SMILING_LEMON', lemon)
}
