export const SPRING_SCREEN = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 38,
  mass: 0.72,
  restDelta: 0.8,
  restSpeed: 12,
};

export const SPRING_SHEET = {
  type: 'spring' as const,
  stiffness: 480,
  damping: 36,
  mass: 0.72,
  restDelta: 0.8,
  restSpeed: 12,
};

export const SPRING_DRAWER = {
  type: 'spring' as const,
  stiffness: 500,
  damping: 36,
  mass: 0.68,
  restDelta: 0.8,
  restSpeed: 12,
};

export function shouldDismissHorizontalSwipe(offsetX: number, velocityX: number): boolean {
  return offsetX > 72 || velocityX > 360;
}

export function shouldDismissSheetDrag(offsetY: number, velocityY: number): boolean {
  return offsetY > 76 || velocityY > 380;
}
