// Browser delivery is separate from image generation. Read the current image
// again if an attempted native share falls back to a link download.
export function createImageDelivery(readImageData) {
  const isShareSupported = () => {
    if (typeof navigator === 'undefined') return false

    const isMobileDevice =
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '') ||
      navigator.userAgentData?.mobile === true

    return isMobileDevice && typeof navigator.share === 'function'
  }

  const base64ToBlob = (base64, type) => {
    const byteCharacters = atob(base64)
    const byteNumbers = new Array(byteCharacters.length)

    for (let i = 0; i < byteCharacters.length; i += 1) {
      byteNumbers[i] = byteCharacters.charCodeAt(i)
    }

    return new Blob([new Uint8Array(byteNumbers)], { type })
  }

  const downloadImage = async (filename = 'ogp-image.png') => {
    if (!readImageData()) return

    if (isShareSupported()) {
      try {
        const blob = base64ToBlob(readImageData(), 'image/png')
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

    const link = document.createElement('a')
    link.href = `data:image/png;base64,${readImageData()}`
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return { downloadImage, isShareSupported }
}
