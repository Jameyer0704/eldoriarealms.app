export type InputVector = { x: number; y: number }

export type World2dInputSnapshot = {
  vector: InputVector
  interactPressed: boolean
  tapTarget: { x: number; y: number } | null
}

export type KeyboardLike = {
  left?: boolean
  right?: boolean
  up?: boolean
  down?: boolean
  interact?: boolean
}

export function vectorFromKeyboard(keys: KeyboardLike): InputVector {
  let x = 0
  let y = 0
  if (keys.left) x -= 1
  if (keys.right) x += 1
  if (keys.up) y -= 1
  if (keys.down) y += 1
  const len = Math.hypot(x, y)
  if (len > 1) return { x: x / len, y: y / len }
  return { x, y }
}

export function combineMoveVectors(keyboard: InputVector, joystick: InputVector): InputVector {
  if (keyboard.x !== 0 || keyboard.y !== 0) {
    const len = Math.hypot(keyboard.x, keyboard.y)
    return len > 1 ? { x: keyboard.x / len, y: keyboard.y / len } : keyboard
  }
  const len = Math.hypot(joystick.x, joystick.y)
  if (len > 1) return { x: joystick.x / len, y: joystick.y / len }
  return { x: joystick.x, y: joystick.y }
}

export function createInputState(): World2dInputSnapshot {
  return {
    vector: { x: 0, y: 0 },
    interactPressed: false,
    tapTarget: null,
  }
}

export type World2dInputController = {
  snapshot: () => World2dInputSnapshot
  setKeyboard: (keys: KeyboardLike) => void
  setJoystick: (vector: InputVector) => void
  setTapTarget: (target: { x: number; y: number } | null) => void
  pressInteract: () => void
  consumeInteract: () => boolean
  consumeTapTarget: () => { x: number; y: number } | null
}

export function createWorld2dInput(): World2dInputController {
  let keyboard: InputVector = { x: 0, y: 0 }
  let joystick: InputVector = { x: 0, y: 0 }
  let interactPressed = false
  let tapTarget: { x: number; y: number } | null = null

  return {
    snapshot() {
      return {
        vector: combineMoveVectors(keyboard, joystick),
        interactPressed,
        tapTarget,
      }
    },
    setKeyboard(keys) {
      keyboard = vectorFromKeyboard(keys)
      if (keys.interact) interactPressed = true
    },
    setJoystick(vector) {
      joystick = { x: vector.x, y: vector.y }
    },
    setTapTarget(target) {
      tapTarget = target
    },
    pressInteract() {
      interactPressed = true
    },
    consumeInteract() {
      const pressed = interactPressed
      interactPressed = false
      return pressed
    },
    consumeTapTarget() {
      const target = tapTarget
      tapTarget = null
      return target
    },
  }
}

/** Contract entry: keyboard + joystick + tap-to-move snapshot. */
export function readWorld2dInput(controller: World2dInputController): World2dInputSnapshot {
  return controller.snapshot()
}
