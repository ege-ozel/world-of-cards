import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { CARD_DIMS } from '@world-of-cards/ui';

// Batak-only card geometry. CARD_DIMS.normal (94×132) is shared with Pişti and the playground and
// is deliberately NOT changed — every Batak value here is layered on top of it as a scale.
//
// Coordinate convention (unchanged from before this layer existed): a hand card's layout box stays
// CARD_DIMS.normal sized and its centre is what the rail math positions. The visual card is scaled
// around that same centre, so every existing centre-based calculation (TravelCard origins, the
// measured hand origin in BatakTable) keeps its meaning.

const BASE_W = CARD_DIMS.normal.width;
const BASE_H = CARD_DIMS.normal.height;

// Hand cards are scaled up from CARD_DIMS.normal (1.3x). Spacing, overlap, lift and offsets are all
// px values at the reference size, so they scale with this too (see HumanHandFan's configForRow).

// Base (unscaled) vertical overlap between the two hand rows, and the selection lift. Both scale
// with the hand card so the fan keeps the same proportions at every width.
export const HAND_ROW_OVERLAP_BASE_PX = 40;
export const SELECTED_LIFT_BASE_PX = 40;

// Trick-cluster slot offsets in px at the reference width (360). Widened a little on wider screens,
// capped, and never tied to height — extra height is meant to become negative space.
export const TRICK_SLOT_BASE_X_PX = 40;
export const TRICK_SLOT_BASE_Y_PX = 44;
const TRICK_REFERENCE_WIDTH = 360;
const TRICK_WIDTH_FACTOR_MAX = 1.15;

export interface BatakHandGeometry {
  // Visual hand-card scale relative to CARD_DIMS.normal.
  cardScale: number;
  // Visual hand-card size (for reference and tests; layout boxes stay CARD_DIMS.normal).
  cardWidth: number;
  cardHeight: number;
  // Vertical centre-to-centre distance between the top and bottom hand rows.
  rowYOffset: number;
  // Visual vertical overlap between the two rows.
  rowOverlapPx: number;
  // Radial lift applied to a selected hand card.
  selectedLiftPx: number;
  // Distance a played card moves during its local-departure leg (one full visual card height).
  departureDistance: number;
  // Layout height of the whole two-row fan container.
  fanHeight: number;
}

// Kept as a function (not a constant) so the scale can come back as a width-driven value later
// without touching every caller. Currently always 1.
export function batakHandCardScale(_windowWidth: number): number {
  return HAND_CARD_SCALE;
}

const HAND_CARD_SCALE = 1.3;

export function batakHandGeometry(windowWidth: number): BatakHandGeometry {
  const cardScale = batakHandCardScale(windowWidth);
  const cardHeight = BASE_H * cardScale;
  const rowOverlapPx = HAND_ROW_OVERLAP_BASE_PX * cardScale;
  // Centre-to-centre distance: a visual card height minus the visual overlap.
  const rowYOffset = cardHeight - rowOverlapPx;
  return {
    cardScale,
    cardWidth: BASE_W * cardScale,
    cardHeight,
    rowYOffset,
    rowOverlapPx,
    selectedLiftPx: SELECTED_LIFT_BASE_PX * cardScale,
    departureDistance: cardHeight,
    fanHeight: BASE_H + rowYOffset,
  };
}

export interface BatakTrickSlotOffsets {
  top: { x: number; y: number };
  bottom: { x: number; y: number };
  left: { x: number; y: number };
  right: { x: number; y: number };
}

export function batakTrickSlotOffsets(windowWidth: number): BatakTrickSlotOffsets {
  const factor = Math.min(TRICK_WIDTH_FACTOR_MAX, Math.max(1, windowWidth / TRICK_REFERENCE_WIDTH));
  const x = TRICK_SLOT_BASE_X_PX * factor;
  const y = TRICK_SLOT_BASE_Y_PX * factor;
  return {
    top: { x: 0, y: -y },
    bottom: { x: 0, y },
    left: { x: -x, y: 0 },
    right: { x, y: 0 },
  };
}

export function useBatakHandGeometry(): BatakHandGeometry {
  const { width } = useWindowDimensions();
  return useMemo(() => batakHandGeometry(width), [width]);
}

export function useBatakTrickSlotOffsets(): BatakTrickSlotOffsets {
  const { width } = useWindowDimensions();
  return useMemo(() => batakTrickSlotOffsets(width), [width]);
}
