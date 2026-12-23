import { afterEach, describe, expect, it, vi } from 'vitest'
import { createImageDelivery } from '../imageDelivery'

describe('createImageDelivery', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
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
    const { downloadImage } = createImageDelivery(() => btoa('test image'))
    await downloadImage()
    expect(window.navigator.share).toHaveBeenCalledOnce()
  })
})
