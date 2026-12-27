import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import App from '../App.vue'
import * as api from '../services/api'

vi.mock('../services/api')

describe('App.vue on a share-capable mobile device', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:shared-image')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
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
  })

  afterEach(() => {
    vi.restoreAllMocks()
    delete window.navigator.userAgentData
    delete window.navigator.share
    delete window.navigator.canShare
  })

  it('labels the action as Share PNG and shares without downloading', async () => {
    api.fetchOgpImageUrl.mockResolvedValueOnce('https://export.test/one')
    api.fetchImageBlob.mockResolvedValueOnce(
      new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' })
    )
    const wrapper = mount(App)

    await wrapper.find('textarea').setValue('my ogp text')
    await wrapper.find('button').trigger('click')
    await vi.waitFor(() => {
      if (!wrapper.find('img').exists()) throw new Error('Image not found')
    })

    const downloadButton = wrapper.find('.download-btn')
    expect(downloadButton.text()).toBe('Share PNG')

    const createElementSpy = vi.spyOn(document, 'createElement')
    await downloadButton.trigger('click')
    await vi.waitFor(() => {
      if (!window.navigator.share.mock.calls.length) {
        throw new Error('Share not called')
      }
    })
    expect(window.navigator.share).toHaveBeenCalledOnce()
    expect(createElementSpy).not.toHaveBeenCalledWith('a')
    createElementSpy.mockRestore()
  })
})
