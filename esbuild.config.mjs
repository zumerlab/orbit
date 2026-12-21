import { build } from 'esbuild'
import * as sass from 'sass'
import { copyFileSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { customElementsManifest, vscodeHtmlData } from './src/elements.mjs'

const pkg = JSON.parse(readFileSync('./package.json', 'utf8'))
const version = pkg.version || '0.0.0'
const banner = `/*
* orbit
* v.${version}
* Author Juan Martin Muda - Zumerlab
* License MIT
*/`

/** @type {import('esbuild').BuildOptions} */
const common = {
  bundle: true,
  sourcemap: false,
  logLevel: 'info',
  banner: { js: banner },
  platform: 'browser',
}

// A browser loads the classic scripts as they are. The runtime already needs
// Array.prototype.at and Object.hasOwn, so every browser that runs it reads
// ES2020, and the files are smaller without the older syntax.
const browsers = ['es2020']
// A bundler reads the two modules before any browser does, and some that are
// still in use stop at ES2018 syntax.
const bundlers = ['es2018']

function buildCss() {
  mkdirSync('dist', { recursive: true })
  const fixCharset = (css) => {
    // Compressed Sass emits a BOM. Strip it before adding @charset so it does
    // not become a selector character in the middle of the stylesheet.
    return '@charset "UTF-8";\n' + css.replace(/^\uFEFF/, '').replace(/^@charset[^;]+;\s*/i, '')
  }
  const expanded = sass.compile('src/orbit.scss', { loadPaths: ['src'] })
  writeFileSync('dist/orbit.css', fixCharset(expanded.css))
  const compressed = sass.compile('src/orbit.scss', { loadPaths: ['src'], style: 'compressed' })
  writeFileSync('dist/orbit.min.css', fixCharset(compressed.css))
  // Only the @property rules, for the page of an app that keeps orbit.css in shadow roots.
  const properties = sass.compile('src/properties.scss', { loadPaths: ['src'] })
  writeFileSync('dist/orbit-properties.css', fixCharset(properties.css))
}

async function buildJs() {
  const runtime = { ...common, entryPoints: ['src/orbit.js'] }
  await Promise.all([
    // A side-effect import and a classic script share one SSR-safe entry.
    build({
      ...common,
      entryPoints: ['src/orbit-dev.js'],
      loader: { '.woff2': 'binary' },
      banner: { js: banner + '\n/*! Roboto subset for SVG guides\n' + readFileSync('src/fonts/Roboto-LICENSE', 'utf8') + '*/' },
      outfile: 'dist/orbit-dev.js',
      format: 'iife',
      target: browsers,
    }),
    build({ ...runtime, outfile: 'dist/orbit.js', format: 'iife', target: browsers }),
    build({ ...runtime, outfile: 'dist/orbit.min.js', format: 'iife', target: browsers, minify: true }),
    build({ ...runtime, outfile: 'dist/orbit.mjs', format: 'esm', target: bundlers }),
    // require('@zumer/orbit') gets the same named exports as the import.
    build({ ...runtime, outfile: 'dist/orbit.cjs', format: 'cjs', target: bundlers }),
  ])
}

function buildMetadata() {
  // Types and editor data for TypeScript, JSX, VS Code and other tools.
  copyFileSync('src/types/orbit.d.ts', 'dist/orbit.d.ts')
  copyFileSync('src/types/react.d.ts', 'dist/react.d.ts')
  copyFileSync('src/types/dev.d.ts', 'dist/dev.d.ts')
  copyFileSync('src/types/style.d.ts', 'dist/style.d.ts')
  writeFileSync('dist/custom-elements.json', JSON.stringify(customElementsManifest(version), null, 2) + '\n')
  writeFileSync('dist/vscode.html-custom-data.json', JSON.stringify(vscodeHtmlData(), null, 2) + '\n')
}

async function main() {
  buildCss()
  await buildJs()
  buildMetadata()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
