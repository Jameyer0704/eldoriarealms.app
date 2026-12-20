#!/usr/bin/env node
/**
 * Static Phaser harness: serves /public and captures harbor + rivervale maps.
 * Output: docs/world2d/screens/harbor-desktop.png, etc.
 */
import { createServer } from "node:http"
import { readFileSync, mkdirSync, existsSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "@playwright/test"

const root = join(dirname(fileURLToPath(import.meta.url)), "../..")
const publicDir = join(root, "public")
const outDir = join(root, "docs/world2d/screens")

function startStaticServer() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const raw = req.url ?? "/"
      const url = raw.split("?")[0]
      if (url === "/harness.html") {
        res.writeHead(200, { "Content-Type": "text/html" })
        res.end(
          "<!doctype html><html><head></head><body><div id=\"game\"></div></body></html>",
        )
        return
      }
      let filePath
      if (url.startsWith("/node_modules/")) {
        filePath = join(root, url.slice(1))
      } else {
        const rel = url === "/" ? "/index.html" : url
        filePath = join(publicDir, rel)
      }
      if (
        !filePath.startsWith(publicDir) &&
        !filePath.startsWith(join(root, "node_modules"))
      ) {
        res.writeHead(404)
        res.end("not found")
        return
      }
      if (!existsSync(filePath)) {
        res.writeHead(404)
        res.end("not found")
        return
      }
      const data = readFileSync(filePath)
      const ext = filePath.split(".").pop()
      const type =
        ext === "png"
          ? "image/png"
          : ext === "json" || ext === "tmj" || ext === "tsj"
            ? "application/json"
            : "application/octet-stream"
      res.writeHead(200, { "Content-Type": type })
      res.end(data)
    })
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address()
      resolve({ server, port, baseUrl: `http://127.0.0.1:${port}` })
    })
  })
}

async function capture(page, baseUrl, regionId, outPath, viewport) {
  await page.setViewportSize(viewport)
  const logs = []
  page.on("pageerror", (e) => logs.push(e.message))
  page.on("console", (msg) => {
    if (msg.type() === "error") logs.push(msg.text())
  })
  await page.goto(`${baseUrl}/harness.html`, { waitUntil: "domcontentloaded" })
  await page.addStyleTag({
    content:
      "html,body,#game{margin:0;padding:0;width:100%;height:100%;background:#1a1f28}",
  })
  await page.addScriptTag({
    url: `${baseUrl}/node_modules/phaser/dist/phaser.min.js`,
  })
  await page.waitForFunction(() => typeof window.Phaser !== "undefined", undefined, {
    timeout: 20000,
  })
  await page.evaluate(
    ({ base, region }) => {
      const scale = 0.5
      class S extends Phaser.Scene {
        preload() {
          const mapName = region.replace(/-fit$/, "")
          this.load.tilemapTiledJSON("map", `${base}/world/maps/${mapName}.tmj`)
        }
        create() {
          const map = this.make.tilemap({ key: "map" })
          const pending = map.tilesets.filter((ts) => !this.textures.exists(ts.name))
          const draw = () => {
            const tss = map.tilesets
              .map((ts) => map.addTilesetImage(ts.name, ts.name))
              .filter(Boolean)
            for (const name of ["ground", "decor", "above"]) {
              if (!map.getLayer(name)) continue
              const created = map.createLayer(name, tss, 0, 0)
              created?.setScale(scale)
              if (name === "above") created?.setDepth(4)
              else if (name === "decor") created?.setDepth(2)
              else created?.setDepth(0)
            }
            const collision = map.getLayer("collision")
            if (collision) collision.visible = false
            const mapW = map.widthInPixels * scale
            const mapH = map.heightInPixels * scale
            this.cameras.main.setBounds(0, 0, mapW, mapH)
            const fit = Math.min(window.innerWidth / mapW, window.innerHeight / mapH)
            this.cameras.main.setZoom(region.endsWith("-fit") ? fit : 1)
            this.cameras.main.centerOn(mapW / 2, mapH / 2)
            window.__phaserReady = true
            window.__layerCount = tss.length
            window.__groundFilled = (map.getLayer("ground")?.data ?? [])
              .flat()
              .every((tile) => tile && tile.index > 0)
          }
          if (pending.length === 0) {
            draw()
            return
          }
          for (const ts of pending) {
            // Load by tileset name. Phaser resolves embedded image paths against the map URL.
            const pack = ts.name.startsWith("shore-v1.5-") ? "v1.5" : "v1.4"
            this.load.image(
              ts.name,
              `${base}/world/tilesets/${pack}/rivervale-harbor/${ts.name}.png`,
            )
          }
          this.load.once("complete", draw)
          this.load.start()
        }
      }
      new Phaser.Game({
        type: Phaser.AUTO,
        parent: "game",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#1a1f28",
        scene: S,
      })
    },
    { base: baseUrl, region: regionId },
  )
  await page.waitForFunction(() => window.__phaserReady === true, undefined, {
    timeout: 30000,
  })
  await page.waitForTimeout(800)
  const layerCount = await page.evaluate(() => window.__layerCount)
  const groundFilled = await page.evaluate(() => window.__groundFilled)
  if (!layerCount) {
    throw new Error(`no tilesets bound for ${regionId}: ${logs.join(" | ")}`)
  }
  if (!groundFilled) {
    console.warn("ground layer has empty cells for", regionId)
  }
  await page.screenshot({ path: outPath, type: "png" })
}

async function main() {
  mkdirSync(outDir, { recursive: true })
  const { server, baseUrl } = await startStaticServer()

  const browser = await chromium.launch()
  const shots = [
    { region: "harbor_estuary", name: "harbor-desktop", w: 1440, h: 900 },
    { region: "harbor_estuary", name: "harbor-mobile", w: 390, h: 844 },
    { region: "harbor_estuary", name: "harbor-1280", w: 1280, h: 800 },
    { region: "rivervale", name: "rivervale-desktop", w: 1440, h: 900 },
    { region: "rivervale", name: "rivervale-mobile", w: 390, h: 844 },
    { region: "rivervale", name: "rivervale-1280", w: 1280, h: 800 },
    { region: "lantern_lark", name: "lantern-lark", w: 1024, h: 576 },
    { region: "tarnished_flagon", name: "tarnished-flagon", w: 1024, h: 576 },
    { region: "harbor_estuary-fit", name: "harbor-full", w: 1536, h: 864 },
    { region: "rivervale-fit", name: "rivervale-full", w: 1536, h: 864 },
  ]
  try {
    for (const shot of shots) {
      const page = await browser.newPage()
      const outPath = join(outDir, `${shot.name}.png`)
      await capture(page, baseUrl, shot.region, outPath, {
        width: shot.w,
        height: shot.h,
      })
      await page.close()
      console.log("wrote", outPath)
    }
  } finally {
    await browser.close()
    server.close()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
