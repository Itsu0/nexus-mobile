const { createCanvas } = require('canvas')
const fs = require('fs')
const path = require('path')

const sizes = [192, 512]
const outDir = path.join(__dirname, '../public/icons')

if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true })

for (const size of sizes) {
  const canvas = createCanvas(size, size)
  const ctx = canvas.getContext('2d')

  const r = size * 0.2
  const grd = ctx.createLinearGradient(0, 0, size, size)
  grd.addColorStop(0, '#dc2626')
  grd.addColorStop(1, '#f59e0b')
  ctx.fillStyle = '#0f0008'
  ctx.fillRect(0, 0, size, size)

  ctx.fillStyle = grd
  ctx.beginPath()
  ctx.roundRect(size * 0.1, size * 0.1, size * 0.8, size * 0.8, [r])
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.font = `bold ${size * 0.45}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('N', size / 2, size / 2 + size * 0.02)

  const buf = canvas.toBuffer('image/png')
  fs.writeFileSync(path.join(outDir, `icon-${size}.png`), buf)
  console.log(`Generated icon-${size}.png`)
}
