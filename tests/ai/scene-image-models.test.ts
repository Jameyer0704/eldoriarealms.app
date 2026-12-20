import { describe, expect, it } from "vitest"
import {
  resolveSceneImageModel,
  SCENE_IMAGE_MODEL_PG13,
  SCENE_IMAGE_MODEL_STEAMY,
} from "@/lib/ai/scene-image-models"

describe("scene image model config", () => {
  it("maps tiers to Lyra provisional model ids", () => {
    expect(SCENE_IMAGE_MODEL_PG13).toBe("nano-banana-2.1")
    expect(SCENE_IMAGE_MODEL_STEAMY).toBe("flux.2-pro")
    expect(resolveSceneImageModel("pg13")).toBe(SCENE_IMAGE_MODEL_PG13)
    expect(resolveSceneImageModel("steamy")).toBe(SCENE_IMAGE_MODEL_STEAMY)
  })
})