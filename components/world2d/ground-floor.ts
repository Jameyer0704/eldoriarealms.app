import type Phaser from "phaser"

/** Ground-only brightening used by the dusk/night ground floor redraw. */
export const WORLD2D_GROUND_FLOOR_PIPELINE = "world2d-ground-floor"

const FRAG = [
  "#define SHADER_NAME PHASER_MULTI_FS",
  "#ifdef GL_FRAGMENT_PRECISION_HIGH",
  "precision highp float;",
  "#else",
  "precision mediump float;",
  "#endif",
  "uniform sampler2D uMainSampler[%count%];",
  "uniform float uGain;",
  "uniform vec3 uWarm;",
  "varying vec2 outTexCoord;",
  "varying float outTexId;",
  "varying float outTintEffect;",
  "varying vec4 outTint;",
  "void main ()",
  "{",
  "    vec4 texture;",
  "    %forloop%",
  "    vec4 color = texture;",
  "    color.rgb = min(color.rgb * uGain * uWarm, vec3(color.a));",
  "    gl_FragColor = color;",
  "}",
].join("\n")

type GainPipeline = Phaser.Renderer.WebGL.Pipelines.MultiPipeline & {
  gain: number
  warm: [number, number, number]
}

const cache = new WeakMap<object, GainPipeline>()

export function ensureGroundFloorPipeline(PhaserNS: typeof Phaser, game: Phaser.Game): GainPipeline | null {
  const cached = cache.get(game)
  if (cached) return cached
  const manager = (game.renderer as unknown as { pipelines?: { get?: (n: string) => unknown; add?: (n: string, p: unknown) => unknown } }).pipelines
  if (!manager?.add) return null
  const Base = PhaserNS.Renderer.WebGL.Pipelines.MultiPipeline
  class GroundFloorPipeline extends Base {
    gain = 1
    warm: [number, number, number] = [1, 1, 1]
    onBind() {
      super.onBind()
      this.set1f("uGain", this.gain)
      this.set3f("uWarm", this.warm[0], this.warm[1], this.warm[2])
    }
  }
  const pipeline = new GroundFloorPipeline({ game, fragShader: FRAG }) as GainPipeline
  manager.add(WORLD2D_GROUND_FLOOR_PIPELINE, pipeline)
  cache.set(game, pipeline)
  return pipeline
}
