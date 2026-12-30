import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const android = process.argv.includes('--android')
const test = process.argv.includes('--playtest')
const perf = process.argv.includes('--perf')
if (android && test) throw new Error('安装包禁止启用测试接口')
if (perf && !test) throw new Error('--perf 仅用于 --playtest 构建')

const output = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  target: 'es2021',
  minify: true,
  write: false,
  legalComments: 'inline',
  define: { __PLAYTEST__: test ? 'true' : 'false' },
})
const content = await readFile('index.html', 'utf8')
const license = await readFile('node_modules/three/LICENSE', 'utf8')
const css = (
  await Promise.all(
    ['style', 'career', 'leisure', 'classic', 'mobile', 'panels', 'lessons', 'letters'].map((name) => readFile('src/' + name + '.css', 'utf8')),
  )
).join('\n')
const page = content
  .replace('<html lang="zh-CN">', android ? '<html lang="zh-CN" data-handheld>' : '<html lang="zh-CN">')
  .replace('/*STYLE*/', () => css)
  .replace('/*BUNDLE*/', () => output.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
  .replace('<!--LIBRARY-->', '<!-- three.js\n' + license + '-->')
const dir = perf ? '../../out/bellford/perf' : test ? '../../out/bellford' : android ? 'assets' : 'dist'
await mkdir(dir, { recursive: true })
const file = dir + (perf ? '/view.html' : test ? '/test.html' : android ? '/index.html' : '/Bellford.html')
await writeFile(file, page)
console.log(file, Math.round(Buffer.byteLength(page) / 1024) + ' KiB')
