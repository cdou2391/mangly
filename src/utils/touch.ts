import type { Insets } from "react-native";

/** The smallest area worth aiming a thumb at. Material asks for 48dp; 44 keeps rows of chips from overlapping. */
export const MIN_TOUCH = 44;

const spare = (size: number) => Math.max(0, Math.ceil((MIN_TOUCH - size) / 2));

/**
 * `hitSlop` that makes a control `height` tall (and, with `width`, wide) respond over at least MIN_TOUCH, without changing how it
 * looks or lays out. Give only a height for a chip in a row: it grows up and down, never sideways into its neighbours.
 */
export function slopFor(height: number, width?: number): Insets {
  const vertical = spare(height);
  const horizontal = width === undefined ? 0 : spare(width);
  return { top: vertical, bottom: vertical, left: horizontal, right: horizontal };
}
