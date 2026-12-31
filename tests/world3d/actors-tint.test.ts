import { describe, expect, it } from "vitest"
import { Group, Mesh, MeshStandardMaterial, BoxGeometry } from "three"
import { applyLook } from "@/lib/world3d/actors/tint"

describe("outfit and tint", () => {
  it("hides outfit meshes and recolors cloned materials", () => {
    const root = new Group()
    const body = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ color: "#ffffff" }))
    body.name = "Mage_Body"
    const hat = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ color: "#ffffff" }))
    hat.name = "Mage_Hat"
    const head = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ color: "#ffffff" }))
    head.name = "Mage_Head"
    root.add(body, hat, head)

    applyLook(
      root,
      { hide: ["Mage_Hat"], tint: { outfit: "#1f6f78", hair: "#c43b2c" } },
      undefined,
    )

    expect(hat.visible).toBe(false)
    const bodyHex = (body.material as MeshStandardMaterial).color.getHexString()
    const headHex = (head.material as MeshStandardMaterial).color.getHexString()
    expect(bodyHex).not.toBe("ffffff")
    expect(headHex).not.toBe("ffffff")
    expect(headHex).not.toBe(bodyHex)
  })
})
