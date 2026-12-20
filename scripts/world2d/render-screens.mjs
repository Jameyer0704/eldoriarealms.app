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
          : ext === "json"
            ? "application/json"
            : ext === "tmj"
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
          for (const n of [
            "terrain",
            "water",
            "buildings",
            "props",
            "interiors",
            "decals",
            "terrain-rivervale-append",
            "buildings-rivervale-append-1",
            "buildings-rivervale-append-2",
          ]) {
            this.load.image(
              n,
              `${base}/world/tilesets/v1.3/rivervale-harbor/${n}.png`,
            )
          }
          this.load.tilemapTiledJSON(
            "map",
            `${base}/world/maps/${region.replace(/-fit$/, "")}.tmj`,
          )
        }
        create() {
          const map = this.make.tilemap({ key: "map" })
          const tss = map.tilesets
            .map((ts) => map.addTilesetImage(ts.name, ts.name))
            .filter(Boolean)
          const layerOrder = ["ground", "decor", "above"]
          for (const name of layerOrder) {
            const layer = map.getLayer(name)
            if (!layer) continue
            const created = map.createLayer(name, tss, 0, 0)
            created?.setScale(scale)
            if (name === "above") created?.setDepth(4)
            else if (name === "decor") created?.setDepth(2)
            else created?.setDepth(0)
          }
          const collision = map.getLayer("collision")
          if (collision) collision.visible = false
          const fit = Math.min(
            window.innerWidth / (map.widthInPixels * scale),
            window.innerHeight / (map.heightInPixels * scale),
          )
          this.cameras.main.setZoom(region.endsWith("-fit") ? fit : 1)
          this.cameras.main.centerOn(
            (map.widthInPixels * scale) / 2,
            (map.heightInPixels * scale) / 2,
          )
          window.__phaserReady = true
          window.__layerCount = tss.length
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
  if (!layerCount) {
    console.warn("no tilesets bound for", regionId, logs)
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
    { region: "rivervale", name: "rivervale-desktop", w: 1440, h: 900 },
    { region: "rivervale", name: "rivervale-mobile", w: 390, h: 844 },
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