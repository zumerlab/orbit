import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import * as playwright from 'playwright'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const skill = read('skills/orbit/SKILL.md')
assert.match(skill, /^---\r?\nname: orbit\r?\ndescription: .+/)
for (const dir of ['.agents', '.claude']) {
  assert.equal(read(dir + '/skills/orbit/SKILL.md'), skill)
}
assert.match(read('skills/orbit/agents/openai.yaml'), /default_prompt: .*\$orbit\b/)
assert.ok(read('docs/agents.html').includes('href="orbit-skill.txt" download'))

const blocks = lang => [...skill.matchAll(/^```(\w+)\r?\n([\s\S]*?)^```/gm)]
  .filter(match => match[1] === lang).map(match => match[2])
const [example, ...recipes] = blocks('html')

// Run the published examples offline, serving only the expected CDN assets from dist.
const { version } = JSON.parse(read('package.json'))
const cdn = `https://unpkg.com/@zumer/orbit@${version}/dist/`
for (const engine of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[engine].launch()
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 680 }, reducedMotion: 'reduce' })
    const errors = []
    page.setDefaultTimeout(5000)
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => {
      const file = ['orbit.min.css', 'orbit.min.js'].find(name => route.request().url() === cdn + name)
      if (!file) return route.abort()
      return route.fulfill({ path: fileURLToPath(new URL('../dist/' + file, import.meta.url)) })
    })
    await page.setContent(example)
    await page.evaluate(() => Orbit.ready())
    const days = page.locator('#days')
    const radial = () => page.waitForSelector('#days[data-orbit-flow]')
    await radial()
    const input = page.locator('#days input').first()
    await input.check()
    for (const layout of ['grid', 'flex', 'orbit']) {
      await page.locator(`button[value="${layout}"]`).click()
      assert.equal(await days.getAttribute('o-layout'), layout)
      if (layout !== 'orbit') assert.equal(await days.evaluate(el => getComputedStyle(el).display), layout)
      assert.ok(await input.isChecked())
    }
    await radial()
    await input.focus()
    await days.evaluate(el => { el.style.width = '125px' })
    await page.waitForSelector('#days:not([data-orbit-flow])')
    await days.evaluate(el => { el.style.width = '' })
    await radial()
    assert.ok(await input.evaluate(el => el.checked && document.activeElement === el))

    await page.addStyleTag({ content: blocks('css').join('\n') })
    await page.evaluate(html => document.body.insertAdjacentHTML('beforeend', html), recipes.join('\n'))
    await page.evaluate(() => Orbit.ready())
    const links = page.locator('.menu a')
    assert.equal(await links.count(), 4)
    assert.ok(await links.evaluateAll(nodes => nodes.every(el =>
      parseFloat(getComputedStyle(el).fontSize) >= 13 && el.scrollWidth <= el.clientWidth)))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.equal(await page.locator('.gauge .orbit-11 .vector').count(), 11)
    assert.equal(await page.locator('#fleet i[data-orbit-point]').count(), 216)
    assert.ok(await page.locator('#fleet i').first().evaluate(el => getComputedStyle(el).transform !== 'none'))
    assert.equal(await page.locator('#coil .satellite').count(), 48)
    const camera = page.locator('#coil')
    const yaw = () => camera.evaluate(el => el.style.getPropertyValue('--o-yaw'))
    assert.equal(await yaw(), '20deg')
    await camera.press('ArrowRight')
    assert.notEqual(await yaw(), '20deg')
    await camera.press('Home')
    assert.equal(await yaw(), '20deg')
    assert.deepEqual(errors, [])
    console.log(engine + ': orbit skill examples passed')
  } finally {
    await browser.close()
  }
}
