import { ref } from 'vue'
import { fetchOgpImage } from '../services/api'
import { truncateToWeightedLength } from '../services/textUtils'
import { createImageDelivery } from '../services/imageDelivery'

export function useOgp() {
  const inputText = ref('')
  const isLoading = ref(false)
  const imageData = ref(null)
  const error = ref(null)

  const generateImage = async () => {
    if (typeof inputText.value !== 'string' || !inputText.value.trim()) return

    // Limit text to weighted 66 units (66 half-width or 40 full-width)
    const text = truncateToWeightedLength(inputText.value, 66)

    isLoading.value = true
    imageData.value = null
    error.value = null

    try {
      const data = await fetchOgpImage(text)
      // The response is input from outside: anything other than a
      // non-empty base64 string is a failed generation, not a result.
      if (!data || typeof data.png !== 'string' || !data.png) {
        throw new Error('Invalid response from server')
      }
      imageData.value = data.png
    } catch (err) {
      console.error('Error fetching image:', err)
      error.value = 'Failed to create image. Please try again.'
    } finally {
      isLoading.value = false
    }
  }

  const { downloadImage, isShareSupported } = createImageDelivery(() => imageData.value)

  return {
    inputText,
    isLoading,
    imageData,
    error,
    generateImage,
    downloadImage,
    isShareSupported
  }
}
