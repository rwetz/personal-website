// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Personal Website                    ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { emblems, outline } from '../src/brand/emblems.js'
const ids = ['nexis', 'ateru', 'biblelm', 'halcyra', 'logscope']

for (const [width, height] of [[360, 640], [768, 1024], [1440, 900], [2048, 1152], [844, 390]]) {
  test(`all stages fit ${width}×${height}`, async ({ page }) => {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewportSize({ width, height })
    for (const id of ['', ...ids]) {
      await page.goto(`/#/${id}`)
      // Hash navigation can resolve while React still shows the previous stage.
      await expect(page.locator('.showcase-shell')).toHaveAttribute('data-project', id || 'home')
      await expect(page.locator('h1')).toBeVisible()
      if (['ateru', 'halcyra'].includes(id)) await expect(page.locator('.capture-scene')).toBeVisible()
      if (id && !['ateru', 'halcyra'].includes(id)) await expect(page.locator('video')).toHaveAttribute('preload', 'none', { timeout: 15_000 })
      const clipped = await page.evaluate(() => {
        const main = document.querySelector('main').getBoundingClientRect()
        const elements = [...document.querySelectorAll('main h1, .project-tagline, .project-tags, .project-links, .project-media, .capture-controls, .constellation-object, .intro-enter')]
        return elements.filter(element => {
          if (!element.getClientRects().length) return false
          const r = element.getBoundingClientRect()
          const scrollable = document.querySelector('main').scrollHeight > document.querySelector('main').clientHeight + 1
          return r.left < -1 || r.right > innerWidth + 1 || (!scrollable && (r.top < main.top - 1 || r.bottom > main.bottom + 1))
        }).map(element => element.className)
      })
      expect(clipped, id || 'home').toEqual([])
      if (id) expect(await page.locator('.project-media').evaluate(figure => {
        const outer = figure.getBoundingClientRect()
        const media = figure.querySelector('.capture-image, video, :scope > img')?.getBoundingClientRect()
        return !media || (media.top >= outer.top - 1 && media.bottom <= outer.bottom + 1)
      }), `${id} media must fit inside its figure`).toBeTruthy()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight)).toBeTruthy()
    }
    expect(errors).toEqual([])
  })
}

test('deep links, legacy Nexis, invalid hashes, keyboard and history', async ({ page }) => {
  await page.goto('/#nexis')
  await expect(page).toHaveURL(/#\/nexis$/)
  await expect(page.locator('h1')).toHaveText('Nexis')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('h1')).toHaveText('Ateru')
  await page.keyboard.press('2')
  await expect(page.locator('h1')).toHaveText('BibleLM')
  await page.goBack()
  await expect(page.locator('h1')).toHaveText('Ateru')
  await page.goForward()
  await expect(page.locator('h1')).toHaveText('BibleLM')
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/#\/$/)
  await page.goto('/#/missing')
  await expect(page).toHaveURL(/#\/$/)
})

test('rail roves focus and selects its labelled panel', async ({ page }) => {
  await page.goto('/#/nexis')
  await page.getByRole('tab', { name: '00 Nexis', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: '01 Ateru', exact: true })).toBeFocused()
  await expect(page.getByRole('tabpanel')).toHaveAccessibleName('01 Ateru')
  await page.keyboard.press('End')
  await expect(page.getByRole('tab', { name: '04 Logscope', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('#rail-home')).toBeFocused()
})

test('app identities replace the generic gradient and keep home in Geist Sans', async ({ page }) => {
  await page.goto('/#/')
  expect(await page.locator('footer').evaluate(element => getComputedStyle(element).fontFamily)).toContain('Geist Variable')
  expect(await page.locator('.showcase-intro').evaluate(element => getComputedStyle(element).backgroundImage)).toBe('none')
  await page.keyboard.press('1')
  await expect(page.locator('h1')).toHaveText('Ateru')
  await expect(page.locator('.capture-scene')).toBeVisible()
  expect(await page.locator('header').evaluate(element => getComputedStyle(element).backgroundColor)).toBe('rgba(0, 0, 0, 0)')
  expect(await page.locator('h1').evaluate(element => getComputedStyle(element).fontFamily)).toContain('Nunito Variable')
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.fonts.check('850 48px "Nunito Variable"'))).toBeTruthy()
  await page.keyboard.press('2')
  await expect(page.locator('h1')).toHaveText('BibleLM')
  await expect(page.locator('video')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.fonts.check('48px "UnifrakturMaguntia"'))).toBeTruthy()
  expect(await page.locator('.project-backdrop').evaluate(element => getComputedStyle(element).backgroundImage)).toBe('none')
  await expect.poll(() => page.locator('.mark-biblelm mask rect:last-child').first().evaluate(element => getComputedStyle(element).opacity)).toBe('0')
})

test('About has a full route, school progress, personal photos and direct contact links', async ({ page }) => {
  await page.goto('/#/nexis')
  await page.getByRole('button', { name: 'About & contact' }).click()
  await expect(page).toHaveURL(/#\/about$/)
  const about = page.locator('.about-page')
  await expect(page.locator('h1')).toHaveText('Hi, I’m Ryan.')
  await expect(page.locator('h1')).toBeFocused()
  await expect(page).toHaveTitle('About | Ryan Wetzstein')
  await expect(about.getByText(/senior year at North Dakota State University/)).toBeVisible()
  await expect(about.getByText(/graduation in May 2027/)).toBeVisible()
  await expect(about.locator('#experience, #skills, form')).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(about.locator('.photo-fallback img')).toHaveCount(4)
  await expect(about.locator('canvas')).toHaveCount(0)
  await expect(about.getByRole('link', { name: 'GitHub', exact: true })).toHaveAttribute('href', 'https://github.com/rwetz')
  await expect(about.getByRole('link', { name: 'LinkedIn', exact: true })).toHaveAttribute('href', 'https://linkedin.com/in/ryan-wetzstein')
  await expect(about.getByRole('link', { name: 'Email', exact: true })).toHaveAttribute('href', 'mailto:rwetz00@gmail.com')
  await about.getByRole('link', { name: 'Back to selected work' }).click()
  await expect(page.locator('h1')).toHaveText('Nexis')
  await page.goBack()
  await expect(page.locator('h1')).toHaveText('Hi, I’m Ryan.')
  await page.reload()
  await expect(page.locator('h1')).toHaveText('Hi, I’m Ryan.')
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/#\/$/)
})

test('command palette navigates projects and opens About', async ({ page }) => {
  await page.goto('/#/')
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder('Type a command or search…').fill('Logscope')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/logscope$/)
  await expect(page.locator('h1')).toHaveText('Logscope')
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder('Type a command or search…').fill('About')
  await page.getByRole('option', { name: 'About & contact', exact: true }).click()
  await expect(page).toHaveURL(/#\/about$/)
  await expect(page.locator('h1')).toHaveText('Hi, I’m Ryan.')
})

test('swipe and wheel move once per gesture', async ({ page }) => {
  await page.goto('/#/nexis')
  await expect(page.locator('h1')).toHaveText('Nexis')
  await page.mouse.move(500, 300)
  await page.mouse.down()
  await page.mouse.move(350, 300)
  await page.mouse.up()
  await expect(page).toHaveURL(/#\/ateru$/)
  await expect(page.locator('h1')).toHaveText('Ateru')
  await page.locator('main').dispatchEvent('wheel', { deltaY: 100 })
  await expect(page).toHaveURL(/#\/biblelm$/)
  await page.locator('main').dispatchEvent('wheel', { deltaY: 100 })
  await expect(page).toHaveURL(/#\/biblelm$/)
})

test('reduced motion keeps videos paused until explicitly played', async ({ page }) => {
  await page.goto('/#/logscope')
  const video = page.locator('video')
  await expect(video).toBeVisible()
  expect(await video.evaluate(element => element.paused)).toBeTruthy()
  await page.getByRole('button', { name: 'Play Logscope demo' }).click()
  await expect.poll(() => video.evaluate(element => !element.paused)).toBeTruthy()
  await page.getByRole('button', { name: 'Pause Logscope demo' }).click()
  expect(await video.evaluate(element => element.paused)).toBeTruthy()
})

test('every real demo decodes, advances, pauses when hidden and preserves manual pause', async ({ page }) => {
  for (const id of ['nexis', 'biblelm', 'logscope']) {
    await page.goto(`/#/${id}`)
    const video = page.locator('video')
    await expect(video).toBeVisible()
    await page.locator('.media-toggle').click()
    await expect.poll(() => video.evaluate(element => element.currentTime)).toBeGreaterThan(.2)
    expect(await video.evaluate(element => element.error?.message ?? null), id).toBeNull()
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')) })
    await expect.poll(() => video.evaluate(element => element.paused)).toBeTruthy()
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: false }); document.dispatchEvent(new Event('visibilitychange')) })
    await expect.poll(() => video.evaluate(element => element.paused)).toBeFalsy()
    await page.locator('.media-toggle').click()
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    expect(await video.evaluate(element => element.paused)).toBeTruthy()
  }
})

test('desktop hover previews and logo morph work with motion enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#/')
  const object = page.locator('.object-0')
  await object.hover()
  await expect(page.locator('.constellation-preview')).toBeVisible()
  await object.click()
  await expect(page.locator('h1')).toHaveText('Nexis')
  await expect.poll(() => page.locator('.showcase-wordmark svg path:last-child').evaluate(element => getComputedStyle(element).opacity)).toBe('1')
  // Sample the transition, including its endpoint: home must never flash a solid star.
  const frames = await page.locator('.showcase-wordmark svg path:last-child').evaluate(async element => {
    const paths = []
    const end = performance.now() + 850
    while (performance.now() < end) {
      paths.push(element.getAttribute('d'))
      await new Promise(requestAnimationFrame)
    }
    return paths
  })
  expect(frames).not.toContain(outline)
  await expect(page.locator('.showcase-wordmark svg path:last-child')).toHaveAttribute('d', emblems.nexis)
  const emblem = await page.locator('.showcase-wordmark svg path:last-child').getAttribute('d')
  await page.keyboard.press('1')
  await expect(page.locator('h1')).toHaveText('Ateru')
  await expect.poll(() => page.locator('.showcase-wordmark svg path:last-child').getAttribute('d')).not.toBe(emblem)
  await expect(page.locator('.showcase-wordmark svg path:last-child')).toHaveAttribute('d', emblems.ateru)
  await page.keyboard.press('2')
  await expect(page.locator('h1')).toHaveText('BibleLM')
  await expect.poll(() => page.locator('.mark-biblelm mask rect:last-child').first().evaluate(element => getComputedStyle(element).opacity)).toBe('0')
  await page.keyboard.press('0')
  await expect(page.locator('h1')).toHaveText('Nexis')
  await expect.poll(() => page.locator('.mark-nexis mask rect:last-child').first().evaluate(element => getComputedStyle(element).opacity)).toBe('1')
  await page.keyboard.press('Escape')
  await expect.poll(() => page.locator('.showcase-wordmark svg path:first-child').evaluate(element => getComputedStyle(element).opacity)).toBe('1')
})

test('WCAG AA scans on every stage, About page and command palette', async ({ page }) => {
  for (const id of ['', ...ids]) {
    await page.goto(`/#/${id}`)
    if (['ateru', 'halcyra'].includes(id)) await expect(page.locator('.capture-scene')).toBeVisible()
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), id || 'home').toEqual([])
  }
  await page.getByRole('button', { name: 'About & contact' }).click()
  await expect(page.locator('.about-page')).toBeVisible()
  for (const section of ['about', 'contact']) {
    await page.locator(`#${section}`).scrollIntoViewIfNeeded()
    const about = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(about.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), section).toEqual([])
  }
  await page.keyboard.press('Escape')
  await page.keyboard.press('Control+k')
  await expect(page.getByRole('dialog')).toBeVisible()
  const palette = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(palette.violations.map(v => v.id)).toEqual([])
})

test('Ateru gallery changes real captures and its full-size dialog protects navigation', async ({ page }) => {
  await page.goto('/#/ateru')
  await page.getByRole('button', { name: 'Details', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Details', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.capture-image')).toHaveAttribute('alt', /series page for Bleach/)
  await page.getByRole('button', { name: 'Enlarge Ateru Details capture' }).click()
  await expect(page.getByRole('dialog', { name: 'Ateru / Details' })).toBeVisible()
  const captureAudit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(captureAudit.violations.map(violation => violation.id)).toEqual([])
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/#\/ateru$/)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Enlarge Ateru Details capture' })).toBeFocused()
  await page.keyboard.press('3')
  await expect(page.locator('h1')).toHaveText('Halcyra')
  await expect(page.locator('.capture-image')).toHaveAttribute('alt', /real synthesizer/)
})


test('Halcyra keeps a stable capture frame without decorative background SVGs', async ({ page }) => {
  let releaseCapture
  const captureReady = new Promise(resolve => { releaseCapture = resolve })
  await page.route(/\/assets\/halcyra-(?!thumb-)[^/]+\.webp$/, async route => {
    await captureReady
    await route.continue()
  })
  await page.goto('/#/halcyra', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.scene-halcyra')).toBeVisible()
  await expect(page.locator('.project-backdrop svg')).toHaveCount(0)
  const before = await page.locator('.capture-image').boundingBox()
  expect(before.width).toBeGreaterThan(100)
  expect(before.height).toBeGreaterThan(100)
  releaseCapture()
  await expect.poll(() => page.locator('.capture-image').evaluate(image => image.complete && image.naturalWidth === 1742)).toBeTruthy()
  const after = await page.locator('.capture-image').boundingBox()
  expect(after).toEqual(before)
  expect(await page.locator('.capture-image').evaluate(image => image.complete && image.naturalWidth === 1742)).toBeTruthy()
})


test('Halcyra demo plays on hover, stops on leave and downloads nothing before that', async ({ page }) => {
  const tracks = []
  page.on('request', request => { if (/\.mp3(\?|$)/.test(request.url())) tracks.push(request.url()) })
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () { window.demoAudio = this; return play.call(this) }
  })
  await page.goto('/#/halcyra')
  const demo = page.getByRole('button', { name: /produced using Halcyra/ })
  await expect(demo).toBeVisible()
  expect(tracks).toEqual([])
  await page.locator('h1').click() // Browsers allow sound after the first click on a page.
  await demo.hover()
  await expect(demo).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => page.evaluate(() => window.demoAudio.currentTime)).toBeGreaterThan(0)
  expect(tracks.length).toBeGreaterThan(0)
  await page.locator('h1').hover()
  await expect(demo).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(() => page.evaluate(() => window.demoAudio.paused)).toBe(true)
  await demo.focus()
  await page.keyboard.press('Enter')
  await expect(demo).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Enter')
  await expect(demo).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Enter')
  await page.getByRole('tab', { name: /Logscope/ }).click()
  await expect(page.locator('h1')).toHaveText('Logscope')
  await expect.poll(() => page.evaluate(() => window.demoAudio.paused)).toBe(true)
})

test('Halcyra demo says how to listen when the browser blocks sound', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('blocked', 'NotAllowedError'))
  })
  await page.goto('/#/halcyra')
  const demo = page.getByRole('button', { name: /produced using Halcyra/ })
  await demo.hover()
  await expect(demo).toContainText('Click once to listen')
  await expect(demo).toHaveAttribute('aria-pressed', 'false')
})

test('the dock selects on press and drifting off a tab cannot lose it', async ({ page }) => {
  await page.goto('/#/nexis')
  const box = await page.locator('#tab-halcyra').boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await expect(page.locator('#tab-halcyra')).toHaveAttribute('aria-selected', 'true')
  await page.mouse.move(box.x + box.width / 2 + 60, box.y - 30)
  await page.mouse.up()
  await expect(page.locator('h1')).toHaveText('Halcyra')
  await expect(page.locator('#tab-halcyra')).toHaveAttribute('aria-selected', 'true')
})

test('the thumb covers exactly the selected tab in every dock layout', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height })
    await page.goto('/#/biblelm')
    await expect(page.locator('h1')).toHaveText('BibleLM')
    await page.locator('#tab-logscope').click()
    await expect(page.locator('h1')).toHaveText('Logscope')
    await expect.poll(() => page.evaluate(() => {
      const thumb = document.querySelector('.showcase-rail .rubber-segment__thumb')
      const box = thumb.getBoundingClientRect()
      const [top, right, bottom, left] = thumb.style.clipPath.match(/inset\(([^)]*?) round/)[1].split(' ').map(parseFloat)
      const tab = document.querySelector('#tab-logscope').getBoundingClientRect()
      const stacked = top > 0 || bottom > 0
      return stacked
        ? Math.max(Math.abs(box.top + top - tab.top), Math.abs(box.bottom - bottom - tab.bottom))
        : Math.max(Math.abs(box.left + left - tab.left), Math.abs(box.right - right - tab.right))
    }), `${width}x${height}`).toBeLessThan(1.5)
  }
})

test('every pixel of the dock belongs to a tab', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height })
    await page.goto('/#/nexis')
    await expect(page.locator('h1')).toHaveText('Nexis')
    const dead = await page.locator('.showcase-rail [role=tablist]').evaluate(track => {
      const rect = track.getBoundingClientRect()
      const misses = []
      for (let y = rect.top + 1; y < rect.bottom - 1; y += 3) for (let x = rect.left + 1; x < rect.right - 1; x += 3) {
        if (!document.elementFromPoint(x, y)?.closest('[role=tab]')) misses.push([Math.round(x), Math.round(y)])
      }
      return misses
    })
    expect(dead, `${width}x${height}`).toEqual([])
  }
})

test('flicking across the dock only builds the field it lands on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    window.builtFields = []
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.dataset?.effect) window.builtFields.push(node.dataset.effect)
      }
    }).observe(document, { childList: true, subtree: true })
  })
  await page.goto('/#/nexis')
  await expect(page.locator('.effect-nexis')).toBeAttached()
  await page.evaluate(() => { window.builtFields.length = 0 })
  // Hold the page's clock still while flicking, so no stop outlasts settleMs
  // however slow the machine is, then let the dock settle on the last one.
  await page.clock.install()
  await page.clock.pauseAt(Date.now() + 1000)
  for (const id of ['ateru', 'biblelm', 'halcyra', 'logscope', 'halcyra', 'biblelm']) {
    await page.locator(`#tab-${id}`).hover()
    await page.mouse.down()
    await page.mouse.up()
  }
  await page.clock.resume()
  await expect(page.locator('h1')).toHaveText('BibleLM')
  await expect(page.locator('.effect-biblelm')).toBeAttached()
  expect(await page.evaluate(() => window.builtFields)).toEqual(['biblelm'])
  await expect(page.locator('#tab-biblelm')).toHaveAttribute('aria-selected', 'true')
})

test('two quick arrow presses on the dock both count', async ({ page }) => {
  await page.goto('/#/nexis')
  await page.locator('#tab-nexis').focus()
  await page.evaluate(() => {
    for (let press = 0; press < 2; press++) document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  })
  await expect(page.locator('h1')).toHaveText('BibleLM')
  await expect(page.locator('#tab-biblelm')).toBeFocused()
})

test('warming other pages downloads no video and leaves no canvas behind', async ({ page }) => {
  const videos = []
  page.on('request', request => { if (/\.(mp4|webm)(\?|$)/.test(request.url())) videos.push(request.url()) })
  await page.goto('/#/nexis')
  await expect.poll(() => page.evaluate(() => performance.getEntriesByType('resource').filter(entry => /FaultyTerminal|Dither|Threads|GhostFibers|LetterGlitch/.test(entry.name)).length), { timeout: 15000 }).toBeGreaterThanOrEqual(3)
  expect(videos.filter(url => !url.includes('nexis'))).toEqual([])
  await expect(page.locator('.showcase-shell > .stage-effect')).toHaveCount(1)
})

test('a page whose code fails to download costs that piece, not the site or the dock', async ({ page }) => {
  await page.route(/\/assets\/(Threads|AteruScene|Dither|BibleLmScene|AboutPage)[^/]*\.js$/, route => route.abort())
  await page.goto('/#/nexis')
  await expect(page.locator('h1')).toHaveText('Nexis')
  await page.locator('#tab-ateru').click()
  await expect(page.locator('h1')).toHaveText('Ateru')
  await expect(page.getByRole('img', { name: /Ateru’s library/ })).toBeVisible()
  await page.locator('#tab-biblelm').click()
  await expect(page.locator('h1')).toHaveText('BibleLM')
  await page.getByRole('button', { name: 'About & contact' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'About couldn’t load' })).toBeVisible()
  await page.locator('#tab-halcyra').click()
  await expect(page.locator('h1')).toHaveText('Halcyra')
  await expect(page.locator('#tab-halcyra')).toHaveAttribute('aria-selected', 'true')
})

test('the Resume link downloads the PDF', async ({ page }) => {
  await page.goto('/#/')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: /Resume/ }).click()])
  expect(download.suggestedFilename()).toBe('Ryan_Wetzstein_Comprehensive_Master_Resume.pdf')
})

test('BibleLM dither respects motion preferences, hidden tabs and route cleanup', async ({ page }) => {
  await page.addInitScript(() => {
    window.ditherDraws = 0
    const draw = WebGL2RenderingContext.prototype.drawArrays
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      if (this.canvas.classList.contains('dither-canvas')) window.ditherDraws++
      return draw.apply(this, args)
    }
  })
  await page.goto('/#/biblelm')
  await expect(page.locator('.dither-canvas')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.ditherDraws)).toBeGreaterThan(0)
  await page.waitForTimeout(150)
  const still = await page.evaluate(() => window.ditherDraws)
  await page.waitForTimeout(150)
  expect(await page.evaluate(() => window.ditherDraws)).toBe(still)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(() => page.evaluate(() => window.ditherDraws)).toBeGreaterThan(still + 4)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForTimeout(100)
  const hidden = await page.evaluate(() => window.ditherDraws)
  await page.waitForTimeout(150)
  expect(await page.evaluate(() => window.ditherDraws)).toBe(hidden)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(() => page.evaluate(() => window.ditherDraws)).toBeGreaterThan(hidden + 4)
  await page.getByRole('tab', { name: '00 Nexis', exact: true }).click()
  await expect(page.locator('.dither-canvas')).toHaveCount(0)
  const departed = await page.evaluate(() => window.ditherDraws)
  await page.waitForTimeout(150)
  expect(await page.evaluate(() => window.ditherDraws)).toBe(departed)
})

test('BibleLM remains usable without WebGL', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...args)
    }
  })
  await page.goto('/#/biblelm')
  await expect(page.locator('h1')).toHaveText('BibleLM')
  await expect(page.locator('video')).toBeVisible()
  await expect(page.locator('.scriptorium-cross')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Play BibleLM demo' })).toBeVisible()
  expect(errors).toEqual([])
})


test('first-visit warmup stays nonblocking and remembers successful preparation', async ({ page }) => {
  let release
  const blocked = new Promise(resolve => { release = resolve })
  const videos = []
  page.on('request', request => { if (/\.(mp4|webm)(\?|$)/.test(request.url())) videos.push(request.url()) })
  await page.route(/\/assets\/halcyra-(?!thumb-)[^/]+\.webp$/, async route => {
    await blocked
    await route.continue()
  })
  await page.goto('/#/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('[data-warmup=running]')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(videos).toEqual([])
  await page.getByRole('tab', { name: '00 Nexis', exact: true }).click()
  await expect(page.locator('h1')).toHaveText('Nexis')
  release()
  await expect(page.locator('[data-warmup=done]')).toBeVisible()
  await expect(page.locator('.asset-warmup')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('h1')).toHaveText('Nexis')
  await expect(page.locator('.asset-warmup')).toHaveCount(0)
})

test('each page renders only its assigned effect and stops it under reduced motion', async ({ page }) => {
  await page.addInitScript(() => {
    window.effectDraws = {}
    const draw = WebGL2RenderingContext.prototype.drawArrays
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      const name = this.canvas.className
      window.effectDraws[name] = (window.effectDraws[name] || 0) + 1
      return draw.apply(this, args)
    }
  })
  const effects = { home: 'letter-glitch', nexis: 'grainient', ateru: 'threads', biblelm: 'dither', halcyra: 'ghost-fibers', logscope: 'faulty-terminal' }
  await page.goto('/#/')
  for (const [id, effect] of Object.entries(effects)) {
    await page.evaluate(id => { location.hash = id === 'home' ? '#/' : `#/${id}` }, id)
    const canvas = page.locator('.stage-effect canvas')
    await expect(canvas).toHaveCount(1)
    await expect(canvas).toHaveClass(`${effect}-canvas`)
    await expect.poll(() => page.evaluate(name => window.effectDraws[`${name}-canvas`] || 0, effect)).toBeGreaterThan(0)
    // Font/resize redraws can finish later on software-rendered CI browsers.
    // Require a quiet interval instead of assuming initialization takes 200ms.
    await expect.poll(async () => {
      const before = await page.evaluate(name => window.effectDraws[`${name}-canvas`], effect)
      await page.waitForTimeout(400)
      return await page.evaluate(name => window.effectDraws[`${name}-canvas`], effect) === before
    }, { message: `${id} stops drawing under reduced motion`, timeout: 10000 }).toBe(true)
    const still = await page.evaluate(name => window.effectDraws[`${name}-canvas`], effect)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect.poll(() => page.evaluate(name => window.effectDraws[`${name}-canvas`], effect)).toBeGreaterThan(still + 4)
    await page.emulateMedia({ reducedMotion: 'reduce' })
  }
})

test('rubber dock animates the thumb while preserving keyboard and assistive selection', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#/nexis')
  const thumb = page.locator('.rubber-segment__thumb')
  const start = await thumb.evaluate(element => getComputedStyle(element).clipPath)
  await page.getByRole('tab', { name: '04 Logscope', exact: true }).click()
  await expect(page.getByRole('tab', { name: '04 Logscope', exact: true })).toHaveAttribute('aria-selected', 'true')
  // Software WebGL on CI can hold the first frames for a few seconds.
  await expect.poll(() => thumb.evaluate(element => getComputedStyle(element).clipPath), { timeout: 15_000 }).not.toBe(start)
  await page.keyboard.press('0')
  await expect(page.getByRole('tab', { name: '00 Nexis', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('link', { name: 'Home', exact: true })).toBeFocused()
  await expect(page.locator('.rubber-segment')).toHaveAttribute('data-empty', '')
})


test('About Flex Carousel keeps keyboard navigation local and adapts to reduced motion', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#/about')
  const gallery = page.getByRole('region', { name: 'Image carousel' })
  await expect(gallery.locator('canvas')).toBeVisible()
  await expect(gallery.locator('.flex-carousel__live')).toHaveText(/Game day, 1 of 4/)
  await gallery.focus()
  await page.keyboard.press('ArrowRight')
  await expect(gallery.locator('.flex-carousel__live')).toHaveText(/London, 2 of 4/)
  await expect(page).toHaveURL(/#\/about$/)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(audit.violations.map(v => v.id)).toEqual([])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.about-photos canvas')).toHaveCount(0)
  await expect(page.locator('.photo-fallback')).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(page.locator('.about-photos canvas')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('About retains its photo strip when WebGL is unavailable', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' || type === 'webgl' ? null : getContext.call(this, type, ...args)
    }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#/about')
  await expect(page.locator('.about-page')).toBeVisible()
  await expect(page.locator('.photo-fallback')).toBeVisible()
  await expect(page.locator('.photo-fallback img')).toHaveCount(4)
  expect(errors).toEqual([])
})

test('immersion fills the screen with the field alone and Escape returns to the full page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#/halcyra')
  await expect(page.locator('.capture-scene')).toBeVisible()
  await page.getByRole('button', { name: 'Immerse' }).click()
  await expect(page.locator('.showcase-shell')).toHaveAttribute('data-immersed', '')
  for (const selector of ['.showcase-header', '.showcase-footer', 'main', 'h1', '.capture-scene', '.showcase-rail']) await expect(page.locator(selector)).toBeHidden()
  const field = await page.locator('.showcase-shell > .stage-effect').boundingBox()
  expect(field).toEqual({ x: 0, y: 0, width: 1440, height: 900 })
  expect(await page.evaluate(() => document.body.innerText.replace(/\s/g, ''))).not.toMatch(/Halcyra[A-Z]|Immerse|Resume/)
  // A click reaches the field and does not leave.
  await page.mouse.click(700, 450)
  await expect(page.locator('.showcase-shell')).toHaveAttribute('data-immersed', '')
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/#\/logscope$/)
  await expect(page.locator('.showcase-shell')).toHaveAttribute('data-immersed', '')
  await page.keyboard.press('Escape')
  await expect(page.locator('.showcase-shell')).not.toHaveAttribute('data-immersed', '')
  await expect(page).toHaveURL(/#\/logscope$/)
  await expect(page.locator('h1')).toHaveText('Logscope')
  await expect(page.getByRole('button', { name: 'Immerse' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/#\/$/)
})

test('nothing on the site tells people to play with the background, and the dock has no bar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (const id of ids) {
    await page.goto(`/#/${id}`)
    await expect(page.locator('h1')).toBeVisible()
    await page.waitForTimeout(1600)
    expect(await page.locator('body').innerText()).not.toMatch(/to play with|Move to|Move through|Click to (swirl|send|pulse|glitch)/)
    const bar = await page.locator('[role=tab][aria-selected=true]').evaluate(tab => getComputedStyle(tab, '::after').content)
    expect(bar).toBe('none')
  }
})

test('each world keeps its own composition on wide screens and Immerse reaches phones', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const box = selector => page.locator(selector).evaluate(element => element.getBoundingClientRect().toJSON())
  await page.goto('/#/ateru')
  await expect(page.locator('.capture-scene')).toBeVisible()
  expect((await box('.project-media')).right).toBeLessThan((await box('.project-copy')).left)
  await page.goto('/#/halcyra')
  await expect(page.locator('.capture-scene')).toBeVisible()
  expect((await box('.project-copy')).bottom).toBeLessThanOrEqual((await box('.project-media')).top)
  await page.goto('/#/logscope')
  await expect(page.locator('h1')).toHaveText('Logscope')
  expect((await box('.project-media')).bottom).toBeLessThanOrEqual((await box('.project-copy')).top)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/ateru')
  const toggle = page.getByRole('button', { name: 'Immerse' })
  await expect(toggle).toBeVisible()
  await toggle.click()
  await expect(page.locator('.showcase-shell')).toHaveAttribute('data-immersed', '')
  await expect(page.locator('.showcase-footer')).toBeHidden()
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(audit.violations.map(v => v.id)).toEqual([])
})

test('About shows the portrait and a live degree meter', async ({ page }) => {
  await page.goto('/#/about')
  await expect(page.getByRole('img', { name: 'Portrait of Ryan Wetzstein' })).toBeVisible()
  const meter = page.getByRole('meter', { name: 'Progress through my degree' })
  await expect(meter).toBeVisible()
  const value = Number(await meter.getAttribute('aria-valuenow'))
  expect(value).toBeGreaterThanOrEqual(0)
  expect(value).toBeLessThanOrEqual(100)
  await expect(page.getByRole('heading', { name: 'What I’m building' })).toHaveCount(0)
})

test('the 404 page is its own entry, stays useful and plays the constellation game', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const scripts = []
  page.on('request', request => { if (request.resourceType() === 'script') scripts.push(request.url()) })
  await page.goto('/404.html?seed=7')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lost in the constellation.')
  await expect(page.getByRole('link', { name: 'Back to work' }).first()).toHaveAttribute('href', '/#/')
  expect(scripts.some(url => /game-/.test(url))).toBeFalsy()
  const idle = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(idle.violations.map(v => v.id)).toEqual([])
  await page.getByRole('button', { name: 'Play: find your way home' }).click()
  await expect(page.locator('.lost')).toHaveAttribute('data-state', 'playing')
  await expect(page.locator('#lost-stage')).toBeFocused()
  // Autopilot: let go only when the game's own flight preview ends in a ring.
  const reached = await page.evaluate(() => new Promise(resolve => {
    const game = window.lostGame
    const tick = () => {
      const s = game.snapshot()
      if (s.state !== 'playing' || (s.score >= 9 && s.mode === 'orbit')) return resolve(s)
      if (s.mode === 'orbit' && s.aim.hit === 'star') game.release()
      requestAnimationFrame(tick)
    }
    tick()
  }))
  expect(reached.state).toBe('playing')
  expect(reached.sector).toBe('ateru')
  await expect(page.locator('#lost-sector')).toHaveText('Ateru')
  await page.keyboard.press('p')
  await expect(page.locator('.lost')).toHaveAttribute('data-state', 'paused')
  const paused = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(paused.violations.map(v => v.id)).toEqual([])
  await page.getByRole('button', { name: 'Resume' }).first().click()
  await expect(page.locator('.lost')).toHaveAttribute('data-state', 'playing')
  await page.evaluate(() => new Promise(resolve => {
    const game = window.lostGame
    const tick = () => {
      const s = game.snapshot()
      if (s.state !== 'playing') return resolve()
      if (s.mode === 'orbit' && Math.cos(s.angle) * s.dir < -.9) game.release()
      requestAnimationFrame(tick)
    }
    tick()
  }))
  await expect(page.locator('.lost')).toHaveAttribute('data-state', 'over')
  await expect(page.getByRole('heading', { name: 'Signal lost.' })).toBeFocused()
  await expect(page.locator('#lost-best')).toHaveText(/^(9|1\d)$/)
  const over = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(over.violations.map(v => v.id)).toEqual([])
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('.lost')).toHaveAttribute('data-state', 'playing')
  expect(errors).toEqual([])
})
