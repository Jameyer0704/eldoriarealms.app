export interface PerfSample {
  fps: number
  frameMs: number
  drawCalls: number
  triangles: number
  quality: string
}

export class FpsMeter {
  private frames = 0
  private elapsed = 0
  fps = 60
  frameMs = 16.7

  tick(dt: number): number {
    this.frames += 1
    this.elapsed += dt
    this.frameMs = Math.max(0, dt) * 1000
    if (this.elapsed >= 0.4) {
      this.fps = this.frames / this.elapsed
      this.frames = 0
      this.elapsed = 0
    }
    return this.fps
  }
}

export function formatPerf(sample: PerfSample): string {
  return `${sample.fps.toFixed(0)} fps  ${sample.drawCalls} draws  ${sample.triangles} tris  ${sample.quality}`
}
