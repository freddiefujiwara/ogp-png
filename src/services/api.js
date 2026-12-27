const BASE_URL = 'https://script.google.com/macros/s/AKfycbzbMAKxkzHlwN8SY7ygJA34xYESMNNdkGNt8vv1XMcZSksgHsUwOxCCdP-wgg6fv7M/exec'

// The generator answers with the export URL of the finished PNG
// (format=url) instead of the base64 body, and the browser reads the
// bytes from that URL, so the image never travels through the JSON
// response.
export const fetchOgpImageUrl = async (text) => {
  const encodedText = encodeURIComponent(text.trim())
  const response = await fetch(`${BASE_URL}?t=${encodedText}&format=url`)
  if (!response.ok) {
    throw new Error('Network response was not ok')
  }
  const data = await response.json()
  // The response is input from outside: anything other than a non-empty
  // URL string is a failed generation, not a result.
  if (!data || typeof data.url !== 'string' || !data.url) {
    throw new Error('Invalid response from server')
  }
  return data.url
}

export const fetchImageBlob = async (url) => {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error('Network response was not ok')
  }
  const blob = await response.blob()
  if (!blob || blob.size === 0) {
    throw new Error('OGP image was empty')
  }
  return blob
}
