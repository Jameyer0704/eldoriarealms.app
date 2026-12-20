declare module "*.tmj" {
  const value: {
    width: number
    height: number
    tilewidth?: number
    layers: Array<{
      name: string
      data?: number[]
      objects?: Array<{
        name: string
        type?: string
        class?: string
        x: number
        y: number
        properties?: Array<{ name: string; value: string | number | boolean }>
      }>
    }>
  }
  export default value
}
