import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { gzipSync } from 'node:zlib'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const scratch = mkdtempSync(join(tmpdir(), 'orbit-package-test-'))

try {
  // Exercise the actual npm allowlist and export map, not imports from src.
  const [packed] = JSON.parse(execFileSync('npm', [
    'pack', '--json', '--ignore-scripts', '--pack-destination', scratch,
    '--cache', join(scratch, 'npm-cache'),
  ], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }))
  const files = new Set(packed.files.map(file => file.path))
  for (const file of [
    'package.json', 'README.md', 'LICENSE',
    'dist/orbit.css', 'dist/orbit.min.css', 'dist/orbit-properties.css',
    'dist/orbit.js', 'dist/orbit.min.js', 'dist/orbit.mjs', 'dist/orbit.cjs',
    'dist/dev.d.ts', 'dist/orbit-dev.js', 'dist/orbit.d.ts', 'dist/react.d.ts', 'dist/style.d.ts',
    'dist/custom-elements.json', 'dist/vscode.html-custom-data.json',
    'skills/orbit/SKILL.md', 'skills/orbit/agents/openai.yaml', 'skills/orbit/references/reference.md',
  ]) {
    assert.ok(files.has(file), `Missing published file: ${file}`)
  }

  execFileSync('tar', ['-xzf', join(scratch, packed.filename), '-C', scratch])
  // Every entry point the manifest names is in the package: require(), import,
  // and the file a CDN serves for a URL without a path.
  const manifest = JSON.parse(readFileSync(join(scratch, 'package', 'package.json'), 'utf8'))
  for (const field of ['main', 'module', 'unpkg', 'jsdelivr', 'types']) {
    assert.ok(files.has(manifest[field]?.replace(/^\.\//, '')), `package.json "${field}" names a file that is not published: ${manifest[field]}`)
  }
  for (const field of ['unpkg', 'jsdelivr']) {
    assert.match(manifest[field], /orbit(\.min)?\.js$/, `"${field}" serves the classic script`)
  }
  for (const file of ['orbit.css', 'orbit.min.css']) {
    const css = readFileSync(join(scratch, 'package', 'dist', file), 'utf8')
    assert.ok(!css.includes('\uFEFF'), `${file} contains a misplaced UTF-8 BOM`)
  }
  const scope = join(scratch, 'node_modules', '@zumer')
  mkdirSync(scope, { recursive: true })
  symlinkSync(join(scratch, 'package'), join(scope, 'orbit'), 'dir')
  execFileSync(process.execPath, ['--input-type=module', '-e', `
    import assert from 'node:assert/strict';
    await import('@zumer/orbit/dev');
    const core = await import('@zumer/orbit');
    for (const name of ['OrbitArc', 'OrbitProgress', 'registerOrbit']) {
      assert.equal(typeof core[name], 'function', name + ' must be exported');
    }
    assert.equal(typeof core.Orbit.resize, 'function');
    assert.equal(typeof core.Orbit.refresh, 'function');
    assert.equal(typeof core.Orbit.ready, 'function');
    for (const name of ['pointer', 'angleDelta', 'lerpAngle', 'repeat', 'position', 'project', 'plane', 'camera']) {
      assert.equal(typeof core.Orbit[name], 'function', 'Orbit.' + name);
    }
    core.Orbit.repeat();
    assert.equal(core.Orbit.position(null), null);
    assert.equal(core.Orbit.plane(null), null);
    assert.ok(import.meta.resolve('@zumer/orbit').endsWith('/dist/orbit.mjs'));
    assert.ok(import.meta.resolve('@zumer/orbit/style').endsWith('/dist/orbit.css'));
    assert.ok(import.meta.resolve('@zumer/orbit/properties').endsWith('/dist/orbit-properties.css'));
    const manifest = (await import('@zumer/orbit/custom-elements.json', { with: { type: 'json' } })).default;
    assert.deepEqual(manifest.modules[0].declarations.map(d => d.tagName), ['o-arc', 'o-progress']);
    const editor = (await import('@zumer/orbit/vscode.html-custom-data.json', { with: { type: 'json' } })).default;
    const attributes = new Map(editor.globalAttributes.map(attr => [attr.name, attr]));
    assert.equal(attributes.size, editor.globalAttributes.length, 'duplicate editor attribute');
    for (const name of [
      'o-repeat', 'o-weight', 'data-depth', 'o-layout', 'o-columns', 'o-transition', 'o-fit-gap', 'o-bind', 'o-toggle', 'o-reset', 'o-position', 'o-progress',
      'o-turns', 'o-path-ratio', 'o-exponent', 'o-bezier', 'o-path', 'o-at',
      'o-gravity', 'o-repel', 'o-mass', 'o-attract', 'o-pin', 'o-center', 'o-aim', 'o-anchor', 'o-link',
      'o-period', 'o-phase', 'o-direction', 'o-speed', 'o-acceleration', 'o-paused', 'o-sync', 'o-ratio', 'o-travel',
      'o-camera', 'o-yaw', 'o-pitch', 'o-zoom', 'o-perspective',
    ]) assert.ok(attributes.get(name)?.description, 'Missing editor description for ' + name);
    const options = name => attributes.get(name).values.map(value => value.name).sort();
    assert.deepEqual(options('o-anchor'), ['mid']);
    assert.ok(manifest.modules[0].declarations[0].attributes.some(a => a.name === 'o-repeat'));
    assert.deepEqual(options('o-direction'), ['ccw', 'cw']);
    assert.deepEqual(options('o-camera'), ['none', 'pitch', 'yaw', 'zoom']);
    assert.deepEqual(options('o-layout'), [
      'bezier', 'cartesian', 'cube', 'fibonacci', 'fit', 'flex', 'force', 'grid', 'helix', 'list', 'logarithmic', 'orbit',
      'path', 'ring', 'sphere', 'spiral', 'superellipse', 'torus',
    ]);
    for (const name of ['o-paused', 'o-camera']) {
      assert.equal(attributes.get(name).valueSet, 'v', name + ' should support bare HTML syntax');
    }
    assert.equal(typeof globalThis.window, 'undefined');
    assert.equal(typeof globalThis.customElements, 'undefined');
  `], { cwd: scratch, stdio: 'pipe' })

  // require() gets the same named exports as import, also without a DOM.
  execFileSync(process.execPath, ['-e', `
    const assert = require('node:assert/strict');
    const core = require('@zumer/orbit');
    for (const name of ['OrbitArc', 'OrbitProgress', 'registerOrbit']) {
      assert.equal(typeof core[name], 'function', name + ' must reach require()');
    }
    for (const name of ['refresh', 'ready', 'resize', 'repeat', 'pointer', 'position', 'camera']) {
      assert.equal(typeof core.Orbit[name], 'function', 'Orbit.' + name);
    }
    core.Orbit.repeat();
    assert.ok(require.resolve('@zumer/orbit').endsWith('/dist/orbit.cjs'));
    assert.equal(typeof globalThis.window, 'undefined');
    assert.equal(typeof globalThis.customElements, 'undefined');
  `], { cwd: scratch, stdio: 'pipe' })

  for (const file of ['orbit.js', 'orbit.min.js', 'orbit-dev.js']) {
    // Classic script bundles also remain harmless if evaluated without a DOM.
    runInNewContext(readFileSync(join(scratch, 'package', 'dist', file), 'utf8'), {}, { filename: file })
  }

  const sizes = ['orbit.min.css', 'orbit.min.js'].map(file => {
    const bytes = readFileSync(join(scratch, 'package', 'dist', file))
    return `${file}: ${bytes.length} bytes, ${gzipSync(bytes).length} gzip`
  })
  console.log(`Package smoke passed: published files, ESM and CommonJS exports, SSR imports, classic scripts.\n${sizes.join('\n')}`)
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
