import type { practicePost } from './practiceShare.ts'

// The renderer receives only the public projection. A hidden score cannot be drawn.
export async function practiceCard(post: ReturnType<typeof practicePost>, date: string, origin: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 675
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  const logo = new Image()
  logo.src = '/images/logo.svg'
  await logo.decode()
  const green = '#205747'
  const ink = '#153e35'
  const text = (str: string, x: number, y: number, size: number, color = ink, weight = 700) => {
    ctx.fillStyle = color
    ctx.font = `${weight} ${size}px "Hiragino Sans", "Yu Gothic", sans-serif`
    ctx.fillText(str, x, y)
  }
  ctx.fillStyle = '#f9f7ee'
  ctx.fillRect(0, 0, 1200, 675)
  ctx.drawImage(logo, 66, 55, 66, 66)
  text('世界遺産ラボ', 151, 103, 37)
  ctx.textAlign = 'right'
  text(date, 1130, 99, 29, green, 500)
  ctx.textAlign = 'left'
  text(`世界遺産検定 ${post.label}　${post.progress}`, 70, 230, 43)
  text(String(post.answered), 60, 412, 156)
  text('問解答', 80 + ctx.measureText(String(post.answered)).width, 410, 48)
  if (post.score) {
    text(`${post.answered}問中 ${post.score.correct}問正解`, 73, 503, 38, green)
    const start = -Math.PI / 2
    for (const [ratio, color] of [[1, '#dee7d8'], [post.score.correct / post.answered, green]] as const) {
      ctx.beginPath()
      ctx.arc(930, 342, 157, start, start + Math.PI * 2 * ratio)
      ctx.lineWidth = 29
      ctx.strokeStyle = color
      ctx.stroke()
    }
    ctx.textAlign = 'center'
    text('正答率', 930, 315, 31, green)
    text(`${post.score.percent}%`, 930, 399, 78)
    ctx.textAlign = 'left'
  } else {
    ctx.globalAlpha = 0.12
    ctx.drawImage(logo, 765, 179, 327, 327)
    ctx.globalAlpha = 1
  }
  ctx.fillStyle = green
  ctx.fillRect(0, 570, 1200, 105)
  text('#世界遺産ラボ', 70, 635, 33, '#fff')
  ctx.textAlign = 'right'
  text(origin, 1130, 635, 30, '#fff', 500)
  return canvas.toDataURL('image/png')
}
