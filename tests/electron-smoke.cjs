// Run after `npx vite build`: electron tests/electron-smoke.cjs
// Uses an isolated profile and a local fullscreen Chromium fixture; no API calls.
const { app, BrowserWindow, globalShortcut } = require('electron')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pill-smoke-'))
app.setPath('userData', profile)
app.setAppPath(root)
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
const deadline = setTimeout(() => { console.error('SMOKE timeout'); app.exit(1) }, 30000)

app.whenReady().then(async () => {
  try {
    const browser = new BrowserWindow({ fullscreen: true, backgroundColor: '#16324f' })
    await browser.loadURL('data:text/html,<h1>Fullscreen capture fixture</h1>')
    browser.show()
    browser.focus()
    await delay(300)
    assert.equal(browser.isFocused(), true, 'fixture must have foreground focus before testing')
    require(path.join(root, 'dist-electron/main.js'))
    let overlay
    for (let i = 0; i < 100; i++) {
      overlay = BrowserWindow.getAllWindows().find(win => win !== browser)
      if (overlay && !overlay.webContents.isLoading() && await overlay.webContents.executeJavaScript(
        'Boolean(window.electronAPI && document.querySelector(".app-pill"))'
      )) break
      await delay(100)
    }
    assert.ok(overlay, 'overlay was created')
    assert.equal(await overlay.webContents.executeJavaScript('Boolean(document.querySelector(".app-pill"))'), true)
    assert.equal(overlay.isVisible(), true)
    assert.equal(overlay.isAlwaysOnTop(), true)
    assert.equal(overlay.isFocusable(), false)
    assert.equal(browser.isFocused(), true, 'startup preserves browser focus')
    await overlay.webContents.executeJavaScript('document.querySelector("button[aria-label=Settings]").click()')
    await delay(200)
    assert.equal(await overlay.webContents.executeJavaScript('Boolean(document.querySelector("#toolbar-settings"))'), true)
    assert.equal(overlay.isFocusable(), false, 'opening settings must stay passive')
    assert.equal(browser.isFocused(), true, 'opening settings preserves fullscreen browser focus')
    await overlay.webContents.executeJavaScript('document.querySelector("#toolbar-settings button[aria-label=\"Close panel\"]").click()')
    await delay(100)
    for (let i = 0; i < 20; i++) {
      await overlay.webContents.executeJavaScript('window.electronAPI.toggleMainWindow()')
      assert.equal(browser.isFocused(), true, `toggle ${i} preserves browser focus`)
    }
    for (let i = 0; i < 5; i++) {
      const capture = await overlay.webContents.executeJavaScript('window.electronAPI.triggerScreenshot()')
      assert.equal(capture.success, true, JSON.stringify(capture))
      assert.equal(browser.isFocused(), true, `capture ${i} preserves browser focus`)
    }
    assert.equal(browser.isFullScreen(), true)
    assert.equal(overlay.isVisible(), true)
    assert.equal(overlay.isFocusable(), false)
    assert.equal(overlay.getOpacity(), 1)

    const theory = 'Props are read-only values a component receives from its parent, while state is data the component manages and updates itself.'
    overlay.webContents.send('initial-start')
    overlay.webContents.send('problem-extracted', { problem_statement: 'What is the difference between state and props?' })
    overlay.webContents.send('solution-success', { short_answer: theory, code: '', thoughts: [theory, 'Extra explanation that must not be duplicated.'], time_complexity: 'N/A', space_complexity: 'N/A' })
    await delay(250)
    const theoryText = await overlay.webContents.executeJavaScript('document.querySelector("main").innerText')
    assert.equal(theoryText.split(theory).length - 1, 1, 'theory answer appears once')
    assert.equal(theoryText.includes('Extra explanation'), false)
    assert.equal(theoryText.includes('Problem Statement'), false)
    overlay.webContents.send('solution-success', { short_answer: 'Unnecessary introduction', code: 'function add(a, b) { return a + b; }', thoughts: ['Unnecessary explanation'], time_complexity: 'O(1)', space_complexity: 'O(1)' })
    await delay(250)
    const codeText = await overlay.webContents.executeJavaScript('document.querySelector("main").innerText')
    assert.equal(codeText.includes('function add'), true, 'coding response renders code')
    assert.equal(codeText.includes('Unnecessary'), false, 'code has no prose introduction or explanation')
    overlay.webContents.send('solution-success', { short_answer: null, code: 'function multiply(a, b) { return a * b; }', thoughts: [], time_complexity: 'N/A', space_complexity: 'N/A' })
    await delay(200)
    const codeOnlyText = await overlay.webContents.executeJavaScript('document.querySelector("main").innerText')
    assert.equal(codeOnlyText.includes('function multiply'), true, 'code-only payload is a complete response')
    assert.equal(codeOnlyText.includes('Generating answer'), false)
    if (!globalShortcut.isRegistered('Control+B') || !globalShortcut.isRegistered('Control+H')) {
      console.warn('SMOKE: shortcut registration blocked by another running app; exercised the shared IPC handlers')
    }
    console.log('SMOKE PASS: settings stayed passive; 20 toggles and 5 captures preserved fullscreen focus; theory rendered once and coding response showed code directly')
    clearTimeout(deadline)
    app.exit(0)
  } catch (error) {
    console.error('SMOKE FAIL:', error)
    clearTimeout(deadline)
    app.exit(1)
  }
})
