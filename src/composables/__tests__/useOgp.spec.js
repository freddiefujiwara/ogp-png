import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useOgp } from '../useOgp'
import * as api from '../../services/api'

vi.mock('../../services/api')

const pngBlob = () => new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' })

describe('useOgp composable', () => {
  let created
  let revoked

  beforeEach(() => {
    vi.clearAllMocks()
    created = []
    revoked = []
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      const url = `blob:mock-${created.length + 1}`
      created.push({ url, blob })
      return url
    })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url) => {
      revoked.push(url)
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('initializes with default values', () => {
    const { inputText, isLoading, imageUrl, error } = useOgp()
    expect(inputText.value).toBe('')
    expect(isLoading.value).toBe(false)
    expect(imageUrl.value).toBe(null)
    expect(error.value).toBe(null)
  })

  it('generateImage shows the blob fetched from the export URL', async () => {
    const { inputText, imageUrl, generateImage, isLoading } = useOgp()
    inputText.value = 'hello'
    const blob = pngBlob()
    api.fetchOgpImageUrl.mockResolvedValueOnce('https://export.test/one')
    api.fetchImageBlob.mockResolvedValueOnce(blob)

    const promise = generateImage()
    expect(isLoading.value).toBe(true)
    await promise

    expect(api.fetchOgpImageUrl).toHaveBeenCalledWith('hello')
    expect(api.fetchImageBlob).toHaveBeenCalledWith('https://export.test/one')
    expect(created).toEqual([{ url: 'blob:mock-1', blob }])
    expect(imageUrl.value).toBe('blob:mock-1')
    expect(isLoading.value).toBe(false)
  })

  it('generateImage drops the previous object URL before showing a new image', async () => {
    const { inputText, imageUrl, generateImage } = useOgp()
    inputText.value = 'hello'
    api.fetchOgpImageUrl.mockResolvedValue('https://export.test/one')
    api.fetchImageBlob.mockResolvedValue(pngBlob())

    await generateImage()
    await generateImage()

    expect(revoked).toEqual(['blob:mock-1'])
    expect(imageUrl.value).toBe('blob:mock-2')
  })

  it('generateImage truncates ASCII text to 66 characters', async () => {
    const { inputText, generateImage } = useOgp()
    inputText.value = 'a'.repeat(100)
    api.fetchOgpImageUrl.mockResolvedValueOnce('https://export.test/one')
    api.fetchImageBlob.mockResolvedValueOnce(pngBlob())

    await generateImage()

    expect(api.fetchOgpImageUrl).toHaveBeenCalledWith('a'.repeat(66))
  })

  it('generateImage truncates full-width text to 40 characters', async () => {
    const { inputText, generateImage } = useOgp()
    inputText.value = 'あ'.repeat(50)
    api.fetchOgpImageUrl.mockResolvedValueOnce('https://export.test/one')
    api.fetchImageBlob.mockResolvedValueOnce(pngBlob())

    await generateImage()

    expect(api.fetchOgpImageUrl).toHaveBeenCalledWith('あ'.repeat(40))
  })

  it('generateImage does nothing if inputText is empty', async () => {
    const { inputText, generateImage } = useOgp()
    inputText.value = '  '
    await generateImage()
    expect(api.fetchOgpImageUrl).not.toHaveBeenCalled()
  })

  it('generateImage sets error on failure', async () => {
    const { inputText, imageUrl, error, generateImage } = useOgp()
    inputText.value = 'hello'
    api.fetchOgpImageUrl.mockRejectedValueOnce(new Error('API Error'))

    await generateImage()

    expect(error.value).toBe('Failed to create image. Please try again.')
    expect(imageUrl.value).toBe(null)
    expect(api.fetchOgpImageUrl).toHaveBeenCalled()
  })

  it('downloadImage creates a link to the image blob and clicks it', async () => {
    const { inputText, generateImage, downloadImage } = useOgp()
    inputText.value = 'hello'
    api.fetchOgpImageUrl.mockResolvedValueOnce('https://export.test/one')
    api.fetchImageBlob.mockResolvedValueOnce(pngBlob())
    await generateImage()

    const link = {
      href: '',
      download: '',
      click: vi.fn()
    }
    const createElementSpy = vi.spyOn(document, 'createElement').mockReturnValue(link)
    const appendChildSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(() => {})
    const removeChildSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => {})

    await downloadImage('test.png')

    expect(createElementSpy).toHaveBeenCalledWith('a')
    expect(link.href).toBe('blob:mock-2')
    expect(link.download).toBe('test.png')
    expect(appendChildSpy).toHaveBeenCalledWith(link)
    expect(link.click).toHaveBeenCalled()
    expect(removeChildSpy).toHaveBeenCalledWith(link)
    expect(revoked).toEqual(['blob:mock-2'])

    createElementSpy.mockRestore()
    appendChildSpy.mockRestore()
    removeChildSpy.mockRestore()
  })

  it('downloadImage does nothing if there is no image', async () => {
    const { downloadImage } = useOgp()
    const createElementSpy = vi.spyOn(document, 'createElement')
    await downloadImage()
    expect(createElementSpy).not.toHaveBeenCalled()
    createElementSpy.mockRestore()
  })
})
