import type Phaser from "phaser"
import { tintForTimeOfDay } from "@/lib/world2d/render/lighting"

/**
 * Mood wash for scenery only. The day/night tint rectangle sits at depth 2.5,
 * so it colours the ground but not y-sorted buildings/props, the roof layer,
 * doors, quest pins or fog. Those objects use this pipeline instead, which
 * applies the same normal-blend wash to the object's own pixels:
 *   rgb = rgb * (1 - a) + tint * a
 * Character figures (player, NPCs, creatures) stay on the default pipeline.
 * A second full-screen rectangle cannot do this: at a y-sorted depth it would
 * cover figures standing behind the buildings.
 */
export const WORLD2D_MOOD_WASH_PIPELINE = "world2d-mood-wash"

const FRAG = [
  "#define SHADER_NAME PHASER_MULTI_FS",
  "#ifdef GL_FRAGMENT_PRECISION_HIGH",
  "precision highp float;",
  "#else",
  "precision mediump float;",
  "#endif",
  "uniform sampler2D uMainSampler[%count%];",
  "uniform float uWashAlpha;",
  "uniform vec3 uWashColor;",
  "varying vec2 outTexCoord;",
  "varying float outTexId;",
  "varying float outTintEffect;",
  "varying vec4 outTint;",
  "void main ()",
  "{",
  "    vec4 texture;",
  "    %forloop%",
  "    vec4 texel = vec4(outTint.bgr * outTint.a, outTint.a);",
  "    vec4 color = texture * texel;",
  "    if (outTintEffect == 1.0)",
  "    {",
  "        color.rgb = mix(texture.rgb, outTint.bgr * outTint.a, texture.a);",
  "    }",
  "    else if (outTintEffect == 2.0)",
  "    {",
  "        color = texel;",
  "    }",
  "    color.rgb = color.rgb * (1.0 - uWashAlpha) + uWashColor * color.a * uWashAlpha;",
  "    gl_FragColor = color;",
  "}",
].join("\n")

type WashPipeline = Phaser.Renderer.WebGL.Pipelines.MultiPipeline & {
  washAlpha: number
  washR: number
  washG: number
  washB: number
}

type PipelineManagerLike = {
  get?: (name: string) => unknown
  add?: (name: string, pipeline: unknown) => unknown
}

const pipelinesByGame = new WeakMap<object, WashPipeline>()

function rendererPipelines(game: Phaser.Game): PipelineManagerLike | null {
  const renderer = game.renderer as unknown as { pipelines?: PipelineManagerLike }
  return renderer?.pipelines ?? null
}

export function ensureMoodWashPipeline(
  PhaserNS: typeof Phaser,
  game: Phaser.Game,
): WashPipeline | null {
  const cached = pipelinesByGame.get(game)
  if (cached) return cached
  const manager = rendererPipelines(game)
  if (!manager?.add) return null
  const existing = manager.get?.(WORLD2D_MOOD_WASH_PIPELINE)
  if (existing) {
    pipelinesByGame.set(game, existing as WashPipeline)
    return existing as WashPipeline
  }
  const Base = PhaserNS.Renderer.WebGL.Pipelines.MultiPipeline
  class MoodWashPipeline extends Base {
    washAlpha = 0
    washR = 0
    washG = 0
    washB = 0
    onBind() {
      super.onBind()
      this.set1f("uWashAlpha", this.washAlpha)
      this.set3f("uWashColor", this.washR, this.washG, this.washB)
    }
  }
  const pipeline = new MoodWashPipeline({ game, fragShader: FRAG }) as WashPipeline
  manager.add(WORLD2D_MOOD_WASH_PIPELINE, pipeline)
  pipelinesByGame.set(game, pipeline)
  return pipeline
}

export function syncMoodWash(game: Phaser.Game, time: unknown): void {
  const pipeline = pipelinesByGame.get(game)
  if (!pipeline) return
  const tint = tintForTimeOfDay(time)
  pipeline.washAlpha = tint.alpha
  pipeline.washR = ((tint.color >> 16) & 255) / 255
  pipeline.washG = ((tint.color >> 8) & 255) / 255
  pipeline.washB = (tint.color & 255) / 255
}

export function applyMoodWash(target: { setPipeline?: (name: string) => unknown } | null | undefined): void {
  target?.setPipeline?.(WORLD2D_MOOD_WASH_PIPELINE)
}
