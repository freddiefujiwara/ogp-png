// Browser delivery is separate from image generation. The image is the
// PNG blob fetched from the generator's export URL, so both sharing and
// the link download work straight from those bytes.
export function createImageDelivery(readImageBlob) {
  const isShareSupported = () => {
    if (typeof navigator === 'undefined') return false

    const isMobileDevice =
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '') ||
      navigator.userAgentData?.mobile === true

    return isMobileDevice && typeof navigator.share === 'function'
  }

  const downloadImage = async (filename = 'ogp-image.png') => {
    const blob = readImageBlob()
    if (!blob) return

    if (isShareSupported()) {
      try {
        const shareFiles = [new File([blob], filename, { type: 'image/png' })]

        const canShareFiles =
          typeof navigator.canShare === 'function'
            ? navigator.canShare({ files: shareFiles })
            : true

        if (canShareFiles) {
          await navigator.share({
            files: shareFiles,
            title: 'OGP'
          })
          return
        }
      } catch (error) {
        // Respect a cancelled share. Other failures still fall back to download.
        if (error?.name === 'AbortError') return
      }
    }

    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(objectUrl)
  }

  return { downloadImage, isShareSupported }
}
