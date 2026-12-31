import { existsSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { virtualJoystickVisible } from "@/lib/world2d/input/joystick-visibility"

describe("world2d virtual joystick visibility", () => {
  it("shows a usable stick on phone portrait and landscape viewports", () => {
    expect(virtualJoystickVisible({ width: 390, height: 844 })).toBe(true)
    expect(virtualJoystickVisible({ width: 844, height: 390 })).toBe(true)
    expect(virtualJoystickVisible({ width: 1280, height: 800 })).toBe(false)
  })

  it("retires the Phaser joystick host with world2d", () => {
    expect(existsSync(path.join(process.cwd(), "components/world2d/virtual-joystick.tsx"))).toBe(false)
  })
})
