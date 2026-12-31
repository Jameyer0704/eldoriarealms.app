import * as THREE from "three"

function canvasTexture(draw: (ctx: CanvasRenderingContext2D, size: number) => void, size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("2d context unavailable")
  draw(ctx, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

export function makeCobbleTexture(): THREE.CanvasTexture {
  const texture = canvasTexture((ctx, size) => {
    ctx.fillStyle = "#5c5348"
    ctx.fillRect(0, 0, size, size)
    const cols = 8
    const rows = 8
    const cw = size / cols
    const ch = size / rows
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const ox = (y % 2) * cw * 0.5
        const shade = 78 + ((x * 17 + y * 31) % 28)
        ctx.fillStyle = `rgb(${shade + 18}, ${shade + 8}, ${shade - 4})`
        ctx.beginPath()
        ctx.roundRect(x * cw + ox + 2, y * ch + 2, cw - 4, ch - 4, 5)
        ctx.fill()
        ctx.strokeStyle = "rgba(30,24,18,0.35)"
        ctx.stroke()
      }
    }
  })
  texture.repeat.set(10, 8)
  return texture
}

export function makeWoodTexture(): THREE.CanvasTexture {
  const texture = canvasTexture((ctx, size) => {
    ctx.fillStyle = "#6a4328"
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < 14; i++) {
      const y = (i / 14) * size
      ctx.fillStyle = i % 2 === 0 ? "#7a4e2e" : "#5e3a22"
      ctx.fillRect(0, y, size, size / 14 - 1)
      ctx.strokeStyle = "rgba(40,22,12,0.45)"
      ctx.beginPath()
      ctx.moveTo(0, y + size / 14 - 1)
      ctx.lineTo(size, y + size / 14 - 1)
      ctx.stroke()
      for (let g = 0; g < 8; g++) {
        ctx.strokeStyle = `rgba(90,55,30,${0.12 + (g % 3) * 0.05})`
        ctx.beginPath()
        ctx.moveTo(0, y + 3 + g)
        ctx.bezierCurveTo(size * 0.3, y + 6, size * 0.7, y + 2, size, y + 5 + g)
        ctx.stroke()
      }
    }
  })
  texture.repeat.set(2, 6)
  return texture
}

export function makeRoofTexture(): THREE.CanvasTexture {
  const texture = canvasTexture((ctx, size) => {
    ctx.fillStyle = "#4a2a32"
    ctx.fillRect(0, 0, size, size)
    const tw = 28
    const th = 16
    for (let y = 0; y < size; y += th) {
      for (let x = 0; x < size; x += tw) {
        const ox = ((y / th) % 2) * (tw / 2)
        ctx.fillStyle = (x + y) % 3 === 0 ? "#5a343c" : "#3e242c"
        ctx.fillRect(x + ox, y, tw - 2, th - 2)
      }
    }
  })
  texture.repeat.set(4, 3)
  return texture
}

export function makePlasterTexture(): THREE.CanvasTexture {
  const texture = canvasTexture((ctx, size) => {
    ctx.fillStyle = "#c4b49a"
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < 900; i++) {
      const x = (i * 47) % size
      const y = (i * 91) % size
      ctx.fillStyle = `rgba(90,70,50,${0.04 + (i % 5) * 0.01})`
      ctx.fillRect(x, y, 2, 2)
    }
  })
  texture.repeat.set(2, 2)
  return texture
}

export function makeWaterTexture(): THREE.CanvasTexture {
  const texture = canvasTexture((ctx, size) => {
    const grd = ctx.createLinearGradient(0, 0, size, size)
    grd.addColorStop(0, "#1a3a48")
    grd.addColorStop(1, "#0e2430")
    ctx.fillStyle = grd
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = `rgba(140,190,200,${0.05 + (i % 4) * 0.02})`
      ctx.beginPath()
      const y = (i / 40) * size
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(size * 0.3, y + 8, size * 0.6, y - 6, size, y + 3)
      ctx.stroke()
    }
  }, 256)
  texture.repeat.set(6, 6)
  return texture
}
