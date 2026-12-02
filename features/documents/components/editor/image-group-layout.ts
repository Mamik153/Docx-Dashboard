export type GroupEffectiveLayout = "stack" | "duo" | "trio" | "quad"

export const MIN_MULTI_COLUMN_CONTAINER_WIDTH = 460
export const IMAGE_GROUP_GAP_PX = 12

export function computeGroupEffectiveLayout(params: {
  count: number
  storedLayout: string
  containerWidth: number
  childWidths: Array<number | null>
}): GroupEffectiveLayout {
  const { count, storedLayout, containerWidth, childWidths } = params

  if (
    storedLayout === "stack" ||
    containerWidth < MIN_MULTI_COLUMN_CONTAINER_WIDTH
  ) {
    return "stack"
  }

  if (count === 2) {
    const hasExplicitSize = childWidths.some((w) => w !== null)
    if (hasExplicitSize) {
      const halfFallback = (containerWidth - IMAGE_GROUP_GAP_PX) / 2
      const w0 = childWidths[0] ?? halfFallback
      const w1 = childWidths[1] ?? halfFallback
      if (w0 + w1 + IMAGE_GROUP_GAP_PX > containerWidth) {
        return "stack"
      }
    }
    return "duo"
  }

  if (count === 3) {
    return "trio"
  }

  return "quad"
}
