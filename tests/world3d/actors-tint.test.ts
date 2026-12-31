import { describe, expect, it } from "vitest"
import { Group, Mesh, MeshStandardMaterial, BoxGeometry } from "three"
import { applyLook } from "@/lib/world3d/actors/tint"

describe("outfit and tint", () => {
  it("hides outfit meshes and recolors clothing and hair without painting the face", () => {
    const root = new Group()
    const body = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ color: "#ffffff" }))
    body.name = "Female_Peasant_Body"
    const hood = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ color: "#ffffff" }))
    hood.name = "Female_Ranger_Head_Hood"
    const hair = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ color: "#ffffff" }))
    hair.name = "Hair_Long"
    const eyes = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ color: "#ffffff" }))
    eyes.name = "Eyes"
    root.add(body, hood, hair, eyes)

    applyLook(
      root,
      { hide: ["Female_Ranger_Head_Hood"], tint: { outfit: "#1f6f78", hair: "#c43b2c" } },
      undefined,
    )

    expect(hood.visible).toBe(false)
    const bodyHex = (body.material as MeshStandardMaterial).color.getHexString()
    const hairHex = (hair.material as MeshStandardMaterial).color.getHexString()
    const eyeHex = (eyes.material as MeshStandardMaterial).color.getHexString()
    expect(bodyHex).not.toBe("ffffff")
    expect(hairHex).not.toBe("ffffff")
    expect(hairHex).not.toBe(bodyHex)
    expect(eyeHex).toBe("ffffff")
  })
})
