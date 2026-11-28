export interface SwipeGestureOptions {
  holdMs?: number
  distancePx?: number
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
}

export function attachHorizontalSwipe(
  el: HTMLElement,
  opts: SwipeGestureOptions = {}
): () => void {
  const holdMs = opts.holdMs ?? 100
  const distancePx = opts.distancePx ?? 48

  let pointerId = -1
  let startX = 0
  let startY = 0
  let startAt = 0
  let decided = false

  const reset = () => {
    pointerId = -1
    decided = false
  }

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || pointerId !== -1) return
    pointerId = e.pointerId
    startX = e.clientX
    startY = e.clientY
    startAt = e.timeStamp
    decided = false
    el.setPointerCapture?.(e.pointerId)
  }

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerId !== pointerId || decided) return
    const dx = e.clientX - startX
    const dy = e.clientY - startY
    const held = e.timeStamp - startAt >= holdMs
    if (!held) return
    const adx = Math.abs(dx)
    const ady = Math.abs(dy)
    if (adx < distancePx || adx <= ady) return
    decided = true
    if (dx > 0) opts.onSwipeRight?.()
    else opts.onSwipeLeft?.()
  }

  const onPointerUp = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return
    reset()
  }

  const onClick = (e: MouseEvent) => {
    if (!decided) return
    decided = false
    e.preventDefault()
    e.stopPropagation()
  }

  el.addEventListener('pointerdown', onPointerDown)
  el.addEventListener('pointermove', onPointerMove)
  el.addEventListener('pointerup', onPointerUp)
  el.addEventListener('pointercancel', onPointerUp)
  el.addEventListener('click', onClick, true)

  return () => {
    el.removeEventListener('pointerdown', onPointerDown)
    el.removeEventListener('pointermove', onPointerMove)
    el.removeEventListener('pointerup', onPointerUp)
    el.removeEventListener('pointercancel', onPointerUp)
    el.removeEventListener('click', onClick, true)
  }
}
