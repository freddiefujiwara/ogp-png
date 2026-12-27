import { ref } from 'vue'
import { fetchOgpImageUrl, fetchImageBlob } from '../services/api'
import { truncateToWeightedLength } from '../services/textUtils'
import { createImageDelivery } from '../services/imageDelivery'

export function useOgp() {
  const inputText = ref('')
  const isLoading = ref(false)
  const imageUrl = ref(null)
  const error = ref(null)

  let imageBlob = null
  let objectUrl = null

  // The displayed image is an object URL over the fetched PNG blob.
  // Dropping the previous one keeps repeated generations from leaking.
  const clearImage = () => {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl)
      objectUrl = null
    }
    imageBlob = null
    imageUrl.value = null
  }

  const generateImage = async () => {
    if (typeof inputText.value !== 'string' || !inputText.value.trim()) return

    // Limit text to weighted 66 units (66 half-width or 40 full-width)
    const text = truncateToWeightedLength(inputText.value, 66)

    isLoading.value = true
    clearImage()
    error.value = null

    try {
      const url = await fetchOgpImageUrl(text)
      imageBlob = await fetchImageBlob(url)
      objectUrl = URL.createObjectURL(imageBlob)
      imageUrl.value = objectUrl
    } catch (err) {
      console.error('Error fetching image:', err)
      error.value = 'Failed to create image. Please try again.'
    } finally {
      isLoading.value = false
    }
  }

  const { downloadImage, isShareSupported } = createImageDelivery(() => imageBlob)

  return {
    inputText,
    isLoading,
    imageUrl,
    error,
    generateImage,
    downloadImage,
    isShareSupported
  }
}
