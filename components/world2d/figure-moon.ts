import type Phaser from "phaser"

/**
 * Figure-side night treatment. The ambient dev clock fades in multiply
 * vignettes (dusk depth 9500, night depth 9501) over the whole screen. Those
 * darken the ground around a figure faster than the figure's own dark pixels,
 * so dark figures lose mask contrast.
 *
 * Figures (player, NPCs, creatures such as Kael) get this pipeline, which
 * applies a normal-blend cool moonlight lift to the figure's own pixels:
 *   rgb = rgb * (1 - a) + moon * a
 * The lift is scaled by the vignette actually on screen, and is zero while no
 * vignette is showing, so day and the plain dusk wash are unchanged.
 * No halo, plaque or full-screen rectangle is added.
 */
export const WORLD2D_FIGURE_MOON_PIPELINE = "world2d-figure-moon"

/** Cool moonlight. */
const MOON = { r: 0.86, g: 0.92, b: 1.0 }

/**
 * Lift at full vignette strength. Night needs the figure lifted past the
 * darkened ground: at night the ring sits near luminance 0.08, and a figure
 * that stays darker than its ring cannot reach 3:1.
 */
const NIGHT_LIFT = 0.82
const DUSK_LIFT = 0.82

const FRAG = [
  "#define SHADER_NAME PHASER_MULTI_FS",
  "#ifdef GL_FRAGMENT_PRECISION_HIGH",
  "precision highp float;",
  "#else",
  "precision mediump float;",
  "#endif",
  "uniform sampler2D uMainSampler[%count%];",
  "uniform float uMoonAlpha;",
  "uniform vec3 uMoonColor;",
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
  "    color.rgb = color.rgb * (1.0 - uMoonAlpha) + uMoonColor * color.a * uMoonAlpha;",
  "    gl_FragColor = color;",
  "}",
].join("\n")

type MoonPipeline = Phaser.Renderer.WebGL.Pipelines.MultiPipeline & {
  moonAlpha: number
}

type PipelineManagerLike = {
  get?: (name: string) => unknown
  add?: (name: string, pipeline: unknown) => unknown
}

const pipelinesByGame = new WeakMap<object, MoonPipeline>()

function rendererPipelines(game: Phaser.Game): PipelineManagerLike | null {
  const renderer = game.renderer as unknown as { pipelines?: PipelineManagerLike }
  return renderer?.pipelines ?? null
}

export function ensureFigureMoonPipeline(
  PhaserNS: typeof Phaser,
  game: Phaser.Game,
): MoonPipeline | null {
  const cached = pipelinesByGame.get(game)
  if (cached) return cached
  const manager = rendererPipelines(game)
  if (!manager?.add) return null
  const existing = manager.get?.(WORLD2D_FIGURE_MOON_PIPELINE)
  if (existing) {
    pipelinesByGame.set(game, existing as MoonPipeline)
    return existing as MoonPipeline
  }
  const Base = PhaserNS.Renderer.WebGL.Pipelines.MultiPipeline
  class FigureMoonPipeline extends Base {
    moonAlpha = 0
    onBind() {
      super.onBind()
      this.set1f("uMoonAlpha", this.moonAlpha)
      this.set3f("uMoonColor", MOON.r, MOON.g, MOON.b)
    }
  }
  const pipeline = new FigureMoonPipeline({ game, fragShader: FRAG }) as MoonPipeline
  manager.add(WORLD2D_FIGURE_MOON_PIPELINE, pipeline)
  pipelinesByGame.set(game, pipeline)
  return pipeline
}

type OverlayLike = {
  texture?: { key?: string }
  alpha?: number
  visible?: boolean
}

/** Lift for the vignette weights currently drawn. Zero when neither is showing. */
export function figureMoonAlpha(duskWeight: number, nightWeight: number): number {
  const dusk = Math.max(0, Math.min(1, duskWeight))
  const night = Math.max(0, Math.min(1, nightWeight))
  return Math.max(dusk * DUSK_LIFT, night * NIGHT_LIFT)
}

export function readVignetteWeights(children: OverlayLike[] | undefined): { dusk: number; night: number } {
  let dusk = 0
  let night = 0
  for (const child of children ?? []) {
    const key = child.texture?.key
    if (key !== "world2d-overlay-dusk" && key !== "world2d-overlay-night") continue
    if (child.visible === false) continue
    const alpha = typeof child.alpha === "number" ? child.alpha : 0
    if (key === "world2d-overlay-dusk") dusk = Math.max(dusk, alpha)
    else night = Math.max(night, alpha)
  }
  return { dusk, night }
}

export function syncFigureMoon(game: Phaser.Game, children: OverlayLike[] | undefined): number {
  const pipeline = pipelinesByGame.get(game)
  if (!pipeline) return 0
  const weights = readVignetteWeights(children)
  // Overlay alpha is the fade weight; full dusk is 0.55 and full night 0.72.
  const dusk = weights.dusk / 0.55
  const night = weights.night / 0.72
  pipeline.moonAlpha = figureMoonAlpha(dusk, night)
  return pipeline.moonAlpha
}

export function applyFigureMoon(target: { setPipeline?: (name: string) => unknown } | null | undefined): void {
  target?.setPipeline?.(WORLD2D_FIGURE_MOON_PIPELINE)
}
