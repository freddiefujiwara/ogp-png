import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// main.js runs on import: it mounts the app into #app.
describe('main', () => {
  beforeEach(() => {
    vi.resetModules()
    document.body.innerHTML = '<div id="app"></div>'
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('mounts the app', async () => {
    await import('../main.js')
    expect(document.getElementById('app').textContent).not.toBe('')
  })
})
