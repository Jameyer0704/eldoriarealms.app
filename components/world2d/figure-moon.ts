import type Phaser from "phaser"

/**
 * Figure-side night treatment. The ambient dev clock fades in multiply
 * vignettes (dusk depth 9500, night depth 9501) over the whole screen. Those
 * darken the ground around a figure faster than the figure's own dark pixels,
 * so dark figures lose mask contrast.
 *
 * Figures (player, NPCs, creatures such as Kael) get this pipeline, which
 * lifts each pixel's value while keeping its hue and most of its saturation,
 * plus a thin rim on the moon-facing edge of the figure's own pixels.
 * The lift is scaled by the vignette actually on screen, and is zero while no
 * vignette is showing, so day and the plain dusk wash are unchanged.
 * No halo, plaque or full-screen rectangle is added.
 */
export const WORLD2D_FIGURE_MOON_PIPELINE = "world2d-figure-moon"

/**
 * Hue-preserving moonlight lift. Each pixel keeps its hue; value is raised and
 * saturation is mostly kept, with only a slight cool shift. uMoonAlpha is the
 * vignette-scaled strength (0 by day).
 */
const DUSK_LIFT = 1
const NIGHT_LIFT = 1

/** Fraction of the remaining value added at full strength. */
const LIFT = 0.0
const SAT_KEEP = 1.0
/** Fraction of the hue moved toward cool blue. */
const COOL_SHIFT = 0.0
const COOL_HUE = 0.61
/** Soft rim on the moon side (upper left), on the figure's own edge pixels. */
const RIM = 0.5
/** Rim width in source pixels (2-3). */
const RIM_PX = 2
/** Interior lift for Kael, so his coat colour reads inside the rim. */
const KAEL_LIFT = 0.0
/** Kael saturation boost so the coat colour reads at that lift. */
const KAEL_SAT = 1.0
export const POOL_ALPHA = 0.55
const RIM_COLOR = { r: 0.8, g: 0.88, b: 1.0 }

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
  "uniform float uLift;",
  "uniform float uSat;",
  "uniform vec2 uTexel;",
  "uniform float uFlipX;",
  "varying vec2 outTexCoord;",
  "varying float outTexId;",
  "varying float outTintEffect;",
  "varying vec4 outTint;",
  "vec3 rgb2hsv (vec3 c)",
  "{",
  "    vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);",
  "    vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));",
  "    vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));",
  "    float d = q.x - min(q.w, q.y);",
  "    float e = 1.0e-10;",
  "    return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);",
  "}",
  "vec3 hsv2rgb (vec3 c)",
  "{",
  "    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);",
  "    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);",
  "    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);",
  "}",
  "vec4 sampleSrc (vec2 uv)",
  "{",
  "    vec4 texture = texture2D(uMainSampler[0], uv);",
  "    return texture;",
  "}",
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
  "    float strength = clamp(uMoonAlpha, 0.0, 1.0);",
  "    if (strength > 0.0 && color.a > 0.0)",
  "    {",
  "        vec3 straight = color.rgb / color.a;",
  "        vec3 hsv = rgb2hsv(straight);",
  "        float lift = strength * uLift;",
  "        hsv.z = hsv.z + (1.0 - hsv.z) * lift;",
  "        hsv.y = clamp(hsv.y * mix(1.0, " + SAT_KEEP.toFixed(3) + ", strength) * mix(1.0, uSat, strength), 0.0, 1.0);",
  "        float dh = " + COOL_HUE.toFixed(3) + " - hsv.x;",
  "        dh = dh - floor(dh + 0.5);",
  "        hsv.x = fract(hsv.x + dh * " + COOL_SHIFT.toFixed(3) + " * strength);",
  "        vec3 lifted = hsv2rgb(hsv);",
  "        vec2 px = uTexel;",
  "        float dir = uFlipX > 0.5 ? 1.0 : -1.0;",
  "        float edge = 0.0;",
  "        for (int k = 1; k <= 3; k++)",
  "        {",
  "            if (float(k) > " + RIM_PX.toFixed(1) + ") break;",
  "            float fk = float(k);",
  "            float l = texture2D(uMainSampler[0], outTexCoord + vec2(dir * px.x * fk, 0.0)).a;",
  "            float u = texture2D(uMainSampler[0], outTexCoord + vec2(0.0, -px.y * fk)).a;",
  "            float g = texture2D(uMainSampler[0], outTexCoord + vec2(dir * px.x * fk, -px.y * fk)).a;",
  "            float e = max(max(1.0 - l, 1.0 - u), 1.0 - g);",
  "            float w = 1.0 - (fk - 1.0) * 0.3;",
  "            edge = max(edge, smoothstep(0.35, 0.9, e) * w);",
  "        }",
  "        edge = edge * step(0.5, texture.a);",
  "        lifted = mix(lifted, uMoonColor, edge * " + RIM.toFixed(3) + " * strength);",
  "        color.rgb = lifted * color.a;",
  "    }",
  "    gl_FragColor = color;",
  "}",
].join("\n")

type MoonPipeline = Phaser.Renderer.WebGL.Pipelines.MultiPipeline & {
  moonAlpha: number
}

type FigureLike = {
  texture?: { key?: string; source?: Array<{ width?: number; height?: number }> }
  flipX?: boolean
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
    onBind(gameObject?: Phaser.GameObjects.GameObject) {
      super.onBind()
      const fig = gameObject as unknown as FigureLike | undefined
      const key = fig?.texture?.key ?? ""
      const isKael = /kael/i.test(key)
      const lift = isKael ? KAEL_LIFT : LIFT
      const sat = isKael ? KAEL_SAT : 1
      const src = fig?.texture?.source?.[0]
      const tw = src?.width && src.width > 0 ? src.width : 512
      const th = src?.height && src.height > 0 ? src.height : 384
      const flip = fig?.flipX ? 1 : 0
      // Uniforms apply to the whole pending batch, so flush before changing them.
      if (this.vertexCount > 0) this.flush()
      this.set1f("uMoonAlpha", this.moonAlpha)
      this.set3f("uMoonColor", RIM_COLOR.r, RIM_COLOR.g, RIM_COLOR.b)
      this.set1f("uLift", lift)
      this.set1f("uSat", sat)
      this.set2f("uTexel", 1 / tw, 1 / th)
      this.set1f("uFlipX", flip)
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
export const GROUND_FLOOR_LIFT = 0.5
export const GROUND_EDGE_VIGNETTE = 0.0
export const GROUND_FLOOR_GAIN = 1.35
