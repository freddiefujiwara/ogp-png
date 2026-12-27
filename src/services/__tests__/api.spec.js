import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchOgpImageUrl, fetchImageBlob } from '../api'

const mockFetch = vi.fn()
global.fetch = mockFetch

describe('api service', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  describe('fetchOgpImageUrl', () => {
    it('asks for format=url and returns the export URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ url: 'https://export.test/one' })
      })

      const url = await fetchOgpImageUrl('test')

      expect(url).toBe('https://export.test/one')
      const requested = mockFetch.mock.calls[0][0]
      expect(requested).toContain('t=test')
      expect(requested).toContain('format=url')
    })

    it('throws error on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false
      })

      await expect(fetchOgpImageUrl('test')).rejects.toThrow('Network response was not ok')
    })

    it.each([[null], [{}], [{ url: 42 }], [{ url: '' }]])(
      'throws when the body carries no usable url (%j)',
      async (body) => {
        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(body)
        })

        await expect(fetchOgpImageUrl('test')).rejects.toThrow('Invalid response from server')
      }
    )
  })

  describe('fetchImageBlob', () => {
    it('returns the PNG blob read from the export URL', async () => {
      const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' })
      mockFetch.mockResolvedValueOnce({
        ok: true,
        blob: () => Promise.resolve(blob)
      })

      await expect(fetchImageBlob('https://export.test/one')).resolves.toBe(blob)
      expect(mockFetch).toHaveBeenCalledWith('https://export.test/one')
    })

    it('throws error on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false
      })

      await expect(fetchImageBlob('https://export.test/one')).rejects.toThrow(
        'Network response was not ok'
      )
    })

    it('throws when the image body is empty', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        blob: () => Promise.resolve(new Blob([]))
      })

      await expect(fetchImageBlob('https://export.test/one')).rejects.toThrow(
        'OGP image was empty'
      )
    })

    it('throws when the image body is missing', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        blob: () => Promise.resolve(undefined)
      })

      await expect(fetchImageBlob('https://export.test/one')).rejects.toThrow(
        'OGP image was empty'
      )
    })
  })
})
