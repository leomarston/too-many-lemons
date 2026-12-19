import fs from 'node:fs'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
const product=resolve('build')
fs.mkdirSync(product,{recursive:true})

const {pageTemplate}=await import('./build-mascot.mjs')
const {build}=await import('esbuild')
const r=await build({entryPoints:['src/main.js'],bundle:true,loader:{'.mp3':'binary','.flac':'binary','.css':'text'},minify:true,write:false,format:'iife',target:'es2022',legalComments:'inline'})
const bytes=file=>fs.readFileSync(file).toString('base64')
const html=pageTemplate('src/shell.html')
 .replace('LEMON_WORDMARK',bytes('src/Too-Many-Lemons.png'))
 .replace('FREDOKA',bytes('node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2'))
 .replace('BALOO_2',bytes('node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2'))
 .replace('</head>',()=>'<script type="text/plain" id="licenses">'+fs.readFileSync('THIRD_PARTY.txt','utf8')+'</script></head>')
 .replace('/*JS*/',()=>r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
for(const marker of ['/*JS*/','LEMON_WORDMARK','window.game=','rooms.mana.gs','/Users/','127.0.0.1','?test','mana-rooms'])assert.ok(!html.includes(marker),marker)
for(const marker of ['WebGPU','id="friends"','crewLobby','<title>Too Many Lemons</title>','<script type="text/plain" id="licenses">']) assert.ok(html.includes(marker),marker)
fs.writeFileSync(resolve(product,'index.html'),html)
console.log(Buffer.byteLength(html),createHash('sha256').update(html).digest('hex'))
