import { afterEach, describe, expect, it, vi } from 'vitest'
import { createImageDelivery } from '../imageDelivery'

const pngBlob = () => new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' })

describe('createImageDelivery', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    delete window.navigator.userAgentData
    delete window.navigator.share
    delete window.navigator.canShare
  })

  it('reports share as unsupported when there is no navigator', () => {
    vi.stubGlobal('navigator', undefined)
    const { isShareSupported } = createImageDelivery(() => null)
    expect(isShareSupported()).toBe(false)
  })

  it('falls back to userAgentData when the user agent string is empty', () => {
    Object.defineProperty(window.navigator, 'userAgent', {
      value: '',
      configurable: true
    })
    Object.defineProperty(window.navigator, 'userAgentData', {
      value: { mobile: true },
      configurable: true
    })
    Object.defineProperty(window.navigator, 'share', {
      value: vi.fn().mockResolvedValue(undefined),
      configurable: true
    })
    const { isShareSupported } = createImageDelivery(() => null)
    expect(isShareSupported()).toBe(true)
    delete window.navigator.userAgent
  })

  it('shares directly when canShare is not available', async () => {
    Object.defineProperty(window.navigator, 'userAgentData', {
      value: { mobile: true },
      configurable: true
    })
    Object.defineProperty(window.navigator, 'share', {
      value: vi.fn().mockResolvedValue(undefined),
      configurable: true
    })
    delete window.navigator.canShare
    const { downloadImage } = createImageDelivery(() => pngBlob())
    await downloadImage()
    expect(window.navigator.share).toHaveBeenCalledOnce()
  })

  it('downloads the blob through an object URL and releases it', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-image')
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const link = { href: '', download: '', click: vi.fn() }
    vi.spyOn(document, 'createElement').mockReturnValue(link)
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => {})
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => {})

    const { downloadImage } = createImageDelivery(() => pngBlob())
    await downloadImage('saved.png')

    expect(link.href).toBe('blob:mock-image')
    expect(link.download).toBe('saved.png')
    expect(link.click).toHaveBeenCalledOnce()
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-image')
  })

  it('does nothing when there is no image', async () => {
    const createElementSpy = vi.spyOn(document, 'createElement')
    const { downloadImage } = createImageDelivery(() => null)
    await downloadImage()
    expect(createElementSpy).not.toHaveBeenCalled()
  })
})
