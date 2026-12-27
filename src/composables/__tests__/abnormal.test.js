import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useOgp } from '../useOgp'
import * as api from '../../services/api'

vi.mock('../../services/api')

// Abnormal-case tests for the composable boundary: the GAS /exec answer
// and the export URL it points at are input from outside, so a deformed
// answer must land in the error state instead of silently blanking the
// result or wedging the flow.

const pngBlob = () => new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' })

const stubObjectUrls = () => {
  let count = 0
  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
    count += 1
    return `blob:mock-${count}`
  })
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
}

describe('useOgp (abnormal inputs)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    stubObjectUrls()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('generateImage sets error when the generator answer is unusable', async () => {
    const { inputText, imageUrl, error, generateImage } = useOgp()
    inputText.value = 'hello'
    api.fetchOgpImageUrl.mockRejectedValueOnce(new Error('Invalid response from server'))

    await generateImage()

    expect(error.value).toBe('Failed to create image. Please try again.')
    expect(imageUrl.value).toBe(null)
  })

  it('generateImage sets error when the export URL returns no image', async () => {
    const { inputText, imageUrl, error, generateImage } = useOgp()
    inputText.value = 'hello'
    api.fetchOgpImageUrl.mockResolvedValueOnce('https://export.test/one')
    api.fetchImageBlob.mockRejectedValueOnce(new Error('OGP image was empty'))

    await generateImage()

    expect(error.value).toBe('Failed to create image. Please try again.')
    expect(imageUrl.value).toBe(null)
  })

  it('generateImage ignores a non-string inputText instead of throwing', async () => {
    const { inputText, generateImage } = useOgp()
    inputText.value = 42

    await expect(generateImage()).resolves.not.toThrow()
    expect(api.fetchOgpImageUrl).not.toHaveBeenCalled()
  })

  describe('downloadImage share fallback', () => {
    let createElementSpy
    let appendChildSpy
    let removeChildSpy
    let link

    const generate = async () => {
      const ogp = useOgp()
      ogp.inputText.value = 'hello'
      api.fetchOgpImageUrl.mockResolvedValueOnce('https://export.test/one')
      api.fetchImageBlob.mockResolvedValueOnce(pngBlob())
      await ogp.generateImage()
      return ogp
    }

    beforeEach(() => {
      // Pretend to be a mobile device with Web Share support.
      Object.defineProperty(window.navigator, 'userAgentData', {
        value: { mobile: true },
        configurable: true
      })
      Object.defineProperty(window.navigator, 'share', {
        value: vi.fn().mockResolvedValue(undefined),
        configurable: true
      })
      Object.defineProperty(window.navigator, 'canShare', {
        value: vi.fn(() => true),
        configurable: true
      })

      link = { href: '', download: '', click: vi.fn() }
      createElementSpy = vi.spyOn(document, 'createElement').mockReturnValue(link)
      appendChildSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(() => {})
      removeChildSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => {})
    })

    afterEach(() => {
      delete window.navigator.userAgentData
      delete window.navigator.share
      delete window.navigator.canShare
      createElementSpy.mockRestore()
      appendChildSpy.mockRestore()
      removeChildSpy.mockRestore()
    })

    it('does not download when sharing is cancelled', async () => {
      const { downloadImage } = await generate()
      window.navigator.share.mockRejectedValueOnce(new DOMException('Cancelled', 'AbortError'))

      await downloadImage()

      expect(window.navigator.share).toHaveBeenCalledOnce()
      expect(createElementSpy).not.toHaveBeenCalledWith('a')
      expect(link.click).not.toHaveBeenCalled()
    })

    it('still downloads after a non-abort share failure', async () => {
      const { downloadImage } = await generate()
      window.navigator.share.mockRejectedValueOnce(new DOMException('Failed', 'DataError'))

      await downloadImage('fallback.png')

      expect(window.navigator.share).toHaveBeenCalledOnce()
      expect(link.click).toHaveBeenCalledOnce()
      expect(link.download).toBe('fallback.png')
      expect(link.href).toMatch(/^blob:/)
    })

    it('downloads when the platform refuses to share the file', async () => {
      const { downloadImage } = await generate()
      window.navigator.canShare.mockReturnValue(false)

      await downloadImage()

      expect(window.navigator.share).not.toHaveBeenCalled()
      expect(link.click).toHaveBeenCalledOnce()
    })
  })
})
