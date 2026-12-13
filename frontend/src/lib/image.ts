/** Límite del backend para cada imagen (data URL). */
const MAX_LENGTH = 90_000

/** Reduce la imagen hasta que quepa y la devuelve como PNG en data URL (conserva la transparencia). */
export async function resizeImage(file: File): Promise<string> {
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  let scale = Math.min(1, 600 / image.width, 200 / image.height)
  for (;;) {
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    const url = canvas.toDataURL('image/png')
    if (url.length <= MAX_LENGTH || canvas.width === 1) return url
    scale *= 0.8
  }
}
