import React from "react";
import { StyleSheet, View } from "react-native";
import type { Card, Suit } from "@world-of-cards/engine";
import { compareRanks } from "@world-of-cards/engine/games/batak";
import { BatakHandCard } from "./BatakHandCard";
import type { useCardMotion } from "../../../table/useCardMotion";
import {
  STANDARD_RAIL_CONFIG,
  COMPACT_RAIL_CONFIG,
  STANDARD_TOP_OVERLAP,
  STANDARD_BOTTOM_OVERLAP,
  COMPACT_TOP_OVERLAP,
  COMPACT_BOTTOM_OVERLAP,
  STANDARD_TOP_SPACING,
  STANDARD_BOTTOM_SPACING,
  COMPACT_TOP_SPACING,
  COMPACT_BOTTOM_SPACING,
  STANDARD_TOP_OFFSET_Y,
  STANDARD_BOTTOM_OFFSET_Y,
  COMPACT_TOP_OFFSET_Y,
  COMPACT_BOTTOM_OFFSET_Y,
} from "./batakRailFan";
import { railAngleStepDeg, railAngles, railPosition } from "../../../table/railFan";
import type { RailAngleConfig } from "../../../table/railFan";
import { useDevTuningStore } from "../../../state/devTuningStore";
import { HAND_ROW_OVERLAP_BASE_PX, useBatakHandGeometry } from "./batakGeometry";

// The bottom hand row overlaps the top row instead of sitting below it with a gap, so the two
// rows read as one imbricated fan rather than two stacked blocks. Tuned live against real
// PlayingCards and Batak's real two-row hand — see Task 1 of
// docs/superpowers/plans/2026-07-30-batak-hand-fan-demo08-migration.md (Demo09BatakHandTuning).
// Same value for both Standard and compact/gömmeli modes (batakRailFan.ts's radius/spacing/arc
// tuning differs per mode instead). Exported: BatakTable's own HandFrame-positioning math needs to
// know how far the two rows overlap to compute where the fan's top-row peak sits.
// Base (unscaled) overlap. The rendered overlap is this times batakGeometry's cardScale — see
// batakGeometry.ts's HAND_ROW_OVERLAP_BASE_PX.
export const HAND_ROW_OVERLAP_PX = HAND_ROW_OVERLAP_BASE_PX;

// The played card's brief "lift-off" leg before it hands off to the elevated trick-center travel
// animation (BatakScreen.tsx/TrickCenter.tsx) — see
// docs/superpowers/specs/2026-07-22-batak-play-travel-local-departure-design.md. The distance is
// one full visual card height (batakGeometry's departureDistance), so the card fully clears its
// own row's stacking band before TrickCenter's TravelCard takes over.
export const LOCAL_DEPARTURE_DURATION_MS = 200;

// The selection lift itself lives in batakGeometry (selectedLiftPx), scaled with the hand card.
// Originally 2.5x SelectableCard's own pre-migration default (16px) — see
// docs/superpowers/specs/2026-07-17-batak-deal-selection-and-trick-motion-polish-design.md section C.

const HAND_SUIT_ORDER = ["hearts", "spades", "diamonds", "clubs"] as const;

// Exported so BatakTable can compute a card's real fan angle at the moment it's tapped (for the
// played-card travel animation's origin rotation) without duplicating batakRailFan.ts's formula.
// Always the Standard config, matching pre-rewrite behavior — BatakTable's existing call site
// doesn't pass `compact` (see docs/superpowers/plans/2026-07-30-batak-hand-fan-demo08-migration.md
// Task 5 Step 1).
// cardScale must match the scale the hand is actually rendered at (useBatakHandGeometry().cardScale),
// since the rail's spacing is scaled with the card.
export function handCardRotationDeg(indexInRow: number, rowCount: number, cardScale = 1): number {
  const config = { ...STANDARD_RAIL_CONFIG, spacingPx: STANDARD_RAIL_CONFIG.spacingPx * cardScale };
  const angleStepDeg = railAngleStepDeg(config, rowCount);
  const angles = railAngles(rowCount, angleStepDeg, config.maxRotationDeg);
  return angles[indexInRow] ?? 0;
}

export function sortHandForDisplay(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => {
    const suitDiff =
      HAND_SUIT_ORDER.indexOf(a.suit as Suit) -
      HAND_SUIT_ORDER.indexOf(b.suit as Suit);
    if (suitDiff !== 0) return suitDiff;
    return compareRanks(b.rank, a.rank); // descending within suit: A high ... 2 low
  });
}

// One human-hand card's slot: which row it's in, its index within that row, and how many cards
// currently share that row (rowCount, not the initial deal size — the fan recenters as the row
// shrinks).
export interface HandSlot {
  card: Card;
  row: "top" | "bottom";
  indexInRow: number;
  rowCount: number;
  // Non-null only for a card returning to the hand from a Batak gömmeli bury slot — makes its
  // very first render (in this component instance's lifetime) animate in from this offset using
  // the same reposition timing/easing every other hand reflow already uses.
  enterFromOffset?: { x: number; y: number } | null;
}

// Each row is its own independent rail (batakRailFan.ts's STANDARD_RAIL_CONFIG/
// COMPACT_RAIL_CONFIG), with the bottom row's pivot offset down by the imbrication amount above.
// extraRadius (0 for resting, selectedLiftPx for the selection lift) pushes the card
// straight out along its own angle — see railPosition's own doc comment.
function slotPosition(
  slot: HandSlot,
  config: RailAngleConfig,
  extraRadius: number,
  rowYOffset: number,
): { x: number; y: number; angleDeg: number } {
  const angleStepDeg = railAngleStepDeg(config, slot.rowCount);
  const angles = railAngles(slot.rowCount, angleStepDeg, config.maxRotationDeg);
  const angleDeg = angles[slot.indexInRow] ?? 0;
  const pos = railPosition(angleDeg, config.radius, extraRadius);
  return { x: pos.x, y: pos.y + (slot.row === "top" ? 0 : rowYOffset), angleDeg };
}

// Renders every human-hand card (both rows) under one shared parent — a lifted bottom-row card
// still paints over the top row purely by render order (top row's slots render first), no zIndex
// needed. Layout/orchestration only: each BatakHandCard owns its own motion (position/rotation/
// scale/opacity) and gesture entirely — this component computes targets, it doesn't animate
// anything itself.
export function HumanHandFan({
  slots,
  legalCardIds,
  isHumanInteractive,
  selectedCardId,
  selectCard,
  playEntrance,
  compact = false,
  departingCard = null,
  onDepartureComplete,
  registerHandMotion,
  handFanRef,
  onHandFanLayout,
}: {
  slots: HandSlot[];
  legalCardIds: Set<string>;
  isHumanInteractive: boolean;
  selectedCardId: string | null;
  selectCard: (cardId: string) => void;
  playEntrance: boolean;
  // Tighter horizontal card spacing for Batak gömmeli's larger hand — see batakRailFan.ts's
  // COMPACT_RAIL_CONFIG. Defaults to false (Standard Batak's spacing).
  compact?: boolean;
  // The card currently running its local-departure leg (BatakScreen.tsx) and the horizontal
  // component of that leg's motion, or null the rest of the time.
  departingCard?: { cardId: string; deltaX: number } | null;
  // Fires when the departing card's local-departure animation actually completes — see
  // BatakHandCard's own doc comment and
  // docs/animation/audits/BatakPlayTravelHandoff-Audit.md. Passed uniformly to every card;
  // only the one currently departing ever invokes it.
  onDepartureComplete?: () => void;
  // Hands the caller (BatakTable) each card's live motion controller as it mounts/unmounts —
  // replaces the old handCardRefs-based measureInWindow approach entirely.
  registerHandMotion: (cardId: string, motion: ReturnType<typeof useCardMotion> | null) => void;
  // Exposes this component's own root View so BatakTable can measure its real absolute window
  // position — every card's motion (translateX/translateY, read via getValues() at tap time) is
  // relative to THIS container's own top/center, not the screen, so playWithMeasuredOrigin needs
  // this exact anchor (not an ancestor's) to convert a card's position into absolute/dest-relative
  // space correctly. See BatakTable.tsx's playWithMeasuredOrigin doc comment for the bug this
  // fixes.
  handFanRef: React.RefObject<View | null>;
  onHandFanLayout: () => void;
}) {
  // Read as four separate scalars (never an object literal) — zustand 5's useStore has no
  // shallow-equality shim, so a selector returning a fresh object every call never structurally
  // equals its previous snapshot and re-renders forever ("Maximum update depth exceeded"). Every
  // other zustand call site in this codebase already reads one scalar per selector; this matches.
  const devTopOverlap = useDevTuningStore((s) => s.topOverlap);
  const devTopSpacingPx = useDevTuningStore((s) => s.topSpacingPx);
  const devBottomOverlap = useDevTuningStore((s) => s.bottomOverlap);
  const devBottomSpacingPx = useDevTuningStore((s) => s.bottomSpacingPx);
  const devArcDegrees = useDevTuningStore((s) => s.arcDegrees);
  const devTopOffsetX = useDevTuningStore((s) => s.topOffsetX);
  const devTopOffsetY = useDevTuningStore((s) => s.topOffsetY);
  const devBottomOffsetX = useDevTuningStore((s) => s.bottomOffsetX);
  const devBottomOffsetY = useDevTuningStore((s) => s.bottomOffsetY);
  const geometry = useBatakHandGeometry();
  const scale = geometry.cardScale;

  // Resolves each row's real rail config. The per-row overlap/spacing baseline (STANDARD_TOP_
  // OVERLAP/STANDARD_TOP_SPACING and siblings, batakRailFan.ts) always applies first, in every
  // build — it's a real production default, not a dev-only value — then the dev panel's overlap/
  // spacing (per-row) and arcDegrees (shared) overrides layer on top only in __DEV__ (dead-code-
  // eliminated from a release build, per this file's own production-safety requirement).
  // maxRotationDeg/radius always stay shared across both rows and are never overridable from the
  // panel.
  // Each dev override is applied only when non-null (i.e. once the panel's control has actually
  // been touched) — otherwise the per-row production baseline passes through untouched.
  function configForRow(row: "top" | "bottom"): RailAngleConfig {
    const baseConfig = compact ? COMPACT_RAIL_CONFIG : STANDARD_RAIL_CONFIG;
    const baseOverlap = compact
      ? (row === "top" ? COMPACT_TOP_OVERLAP : COMPACT_BOTTOM_OVERLAP)
      : (row === "top" ? STANDARD_TOP_OVERLAP : STANDARD_BOTTOM_OVERLAP);
    const baseSpacing = compact
      ? (row === "top" ? COMPACT_TOP_SPACING : COMPACT_BOTTOM_SPACING)
      : (row === "top" ? STANDARD_TOP_SPACING : STANDARD_BOTTOM_SPACING);
    // Spacing is a px value at the reference card size, so it scales with the hand card.
    if (!__DEV__) return { ...baseConfig, overlap: baseOverlap, spacingPx: baseSpacing * scale };
    const overlap = row === "top" ? devTopOverlap : devBottomOverlap;
    const spacingPx = row === "top" ? devTopSpacingPx : devBottomSpacingPx;
    return {
      ...baseConfig,
      overlap: overlap ?? baseOverlap,
      spacingPx: (spacingPx ?? baseSpacing) * scale,
      ...(devArcDegrees != null ? { arcDegrees: devArcDegrees } : {}),
    };
  }

  // Per-row position nudge, layered on *after* slotPosition's fan geometry rather than folded into
  // RailAngleConfig/slotPosition themselves — those stay row-agnostic and shared with Pişti's
  // identical rail math (railFan.ts), so a Batak-only concept has no business inside them. The
  // per-row Y baseline (STANDARD_TOP_OFFSET_Y and siblings, batakRailFan.ts) always applies, same
  // "production default first, dev override layers on top only in __DEV__" convention as
  // configForRow above; X has no production baseline (stays 0) since only Y was ever retuned.
  function applyDevOffset(
    target: { x: number; y: number; angleDeg: number },
    row: "top" | "bottom",
  ): { x: number; y: number; angleDeg: number } {
    const baseOffsetY = compact
      ? (row === "top" ? COMPACT_TOP_OFFSET_Y : COMPACT_BOTTOM_OFFSET_Y)
      : (row === "top" ? STANDARD_TOP_OFFSET_Y : STANDARD_BOTTOM_OFFSET_Y);
    // Offsets are px at the reference card size, so they scale with the hand card.
    if (!__DEV__) return { ...target, y: target.y + baseOffsetY * scale };
    const offsetX = (row === "top" ? devTopOffsetX : devBottomOffsetX) ?? 0;
    const offsetY = (row === "top" ? devTopOffsetY : devBottomOffsetY) ?? baseOffsetY;
    if (offsetX === 0 && offsetY === 0) return target;
    return { ...target, x: target.x + offsetX * scale, y: target.y + offsetY * scale };
  }

  return (
    <View
      style={[styles.handFan, { height: geometry.fanHeight }]}
      ref={handFanRef}
      onLayout={onHandFanLayout}
      testID="human-hand">
      {slots.map((slot) => {
        const rowConfig = configForRow(slot.row);
        const restTarget = applyDevOffset(
          slotPosition(slot, rowConfig, 0, geometry.rowYOffset),
          slot.row,
        );
        const liftedTarget = applyDevOffset(
          slotPosition(slot, rowConfig, geometry.selectedLiftPx, geometry.rowYOffset),
          slot.row,
        );
        const isDeparting = departingCard?.cardId === slot.card.id;
        return (
          <BatakHandCard
            key={slot.card.id}
            cardId={slot.card.id}
            card={slot.card}
            restTarget={restTarget}
            liftedTarget={liftedTarget}
            enterFromOffset={slot.enterFromOffset}
            interactive={isHumanInteractive && legalCardIds.has(slot.card.id)}
            selected={selectedCardId === slot.card.id}
            playEntrance={playEntrance}
            entranceIndex={slot.indexInRow}
            isDeparting={isDeparting}
            departureDeltaX={isDeparting && departingCard ? departingCard.deltaX : 0}
            localDepartureDistance={geometry.departureDistance}
            localDepartureDurationMs={LOCAL_DEPARTURE_DURATION_MS}
            onDepartureComplete={onDepartureComplete}
            onPress={() => selectCard(slot.card.id)}
            registerMotion={registerHandMotion}
            cardScale={scale}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // Height is supplied inline from batakGeometry's fanHeight: every card inside is absolutely
  // positioned (see BatakHandCard) and can't contribute to an auto-computed height.
  handFan: {},
});
