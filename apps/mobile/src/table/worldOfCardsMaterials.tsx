import React from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { ImageSourcePropType, ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

// World of Cards "Modern Heritage Cardroom" material layer — the approved raster set plus the
// code-drawn primitives (vignette, smoked glass). Consumed by Batak only so far; Pişti and Pis
// Yedili keep their own table looks until this is adopted there on purpose.

// The same green felt the Batak frame interior uses (packages/ui NEW-TABLE-DEFAULT-GREEN-FELT.png),
// copied so the color and texture stay identical now that the frame is gone.
export const WOC_FELT_IMAGE: ImageSourcePropType = require('../../assets/world-of-cards/felt-green-fullbleed.png');
export const WOC_DOCK_IMAGE: ImageSourcePropType = require('../../assets/world-of-cards/mahogany-dock.png');
export const WOC_CARD_BACK_IMAGE: ImageSourcePropType = require('../../assets/world-of-cards/card-back-burgundy.png');
export const WOC_AVATAR_MEDALLION_IMAGE: ImageSourcePropType = require('../../assets/world-of-cards/avatar-medallion.png');
// Side-seat badge: one tall plate with the avatar well at the top and dark glass below for the text.
export const WOC_SIDE_BADGE_IMAGE: ImageSourcePropType = require('../../assets/world-of-cards/side-badge-ornate.png');

// Measured from the approved PNGs' own alpha channels, not eyeballed:
// - dock: 782 / 2011 native height/width ratio (its arch peaks ~39% down at the centre).
// - medallion: the transparent opening spans 864 of 1254 px, so a photo sized to this fraction of
//   the medallion box sits exactly inside the opening with no overlap onto the brass/mahogany ring.
export const WOC_DOCK_ASPECT_RATIO = 782 / 2011;
// Arch peak position as a fraction of the image height (303 / 782 at the centre column).
export const WOC_DOCK_PEAK_FRACTION = 303 / 782;
export const WOC_MEDALLION_WELL_FRACTION = 864 / 1254;
// Side-seat badge (887 x 1774 px), measured from its alpha: the transparent avatar well is centred
// at x 442.5 / 887 and y 485.5 / 1774, with a diameter of about 395 px (0.445 of the width).
export const WOC_SIDE_BADGE_ASPECT_RATIO = 1774 / 887;
export const WOC_SIDE_BADGE_WELL_CENTER_Y_FRACTION = 485.5 / 1774;
export const WOC_SIDE_BADGE_WELL_DIAMETER_FRACTION = 395 / 887;

// Design tokens — the only place these magic values should live.
export const WOC_TOKENS = {
  felt: { base: '#0E392D', deep: '#08271F' },
  mahogany: { base: '#4A2118', deep: '#2A110C', highlight: '#6B3224' },
  brass: '#C9A462',
  glass: {
    tint: 'rgba(7, 27, 22, 0.5)',
    edge: 'rgba(232, 214, 170, 0.22)',
  },
  text: { primary: '#f5f0e6', secondary: '#d8ccb0' },
} as const;

// Smoked emerald glass for information-layer surfaces (player pills, trump/contract chip). Real
// backdrop blur is not available on this stack (no expo-blur in apps/mobile), so this is the
// documented fallback: a dark translucent tint with a faint warm edge. Keep it off the trick cards
// and off large areas of the felt.
export const WOC_SMOKED_GLASS: ViewStyle = {
  backgroundColor: WOC_TOKENS.glass.tint,
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: WOC_TOKENS.glass.edge,
};

// Full-bleed green felt, stretched to the screen exactly as the old frame's interior was (so the
// colour and texture match what the table already showed). The wrapper View is pointer-transparent
// so the table's deselect-on-tap surface still receives taps.
function WocFeltComponent() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Explicit 100% sizing: react-native-web otherwise falls back to the image's natural pixel size. */}
      <Image source={WOC_FELT_IMAGE} resizeMode="stretch" style={styles.fill} />
    </View>
  );
}

export const WocFelt = React.memo(WocFeltComponent);

// Edge-only darkening: fully transparent through 55% of the radius, ramping to 22% black at the
// corners. Painted once per window size, so it adds no per-frame work.
function WocVignetteComponent() {
  const { width, height } = useWindowDimensions();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id="wocVignette" cx="50%" cy="50%" rx="72%" ry="72%" fx="50%" fy="50%">
            <Stop offset="0.55" stopColor="#000000" stopOpacity="0" />
            <Stop offset="1" stopColor="#000000" stopOpacity="0.22" />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#wocVignette)" />
      </Svg>
    </View>
  );
}

export const WocVignette = React.memo(WocVignetteComponent);

// The mahogany dock, sized uniformly (never stretched) so its arch peak lands under the top hand row.
// `peakDistanceFromBottom` is the screen-bottom-to-arch-peak distance the hand layout needs; the
// height follows from it and the asset's measured peak fraction, and width follows from the native
// aspect ratio. Width can exceed the screen: the sides then fall off-screen, but the arch itself is
// never squashed. `bottomOffset` is the off-screen overshoot that hides the image's bottom edge.
function WocMahoganyDockComponent({
  peakDistanceFromBottom,
  bottomOffset,
}: {
  peakDistanceFromBottom: number;
  bottomOffset: number;
}) {
  const { width: windowWidth } = useWindowDimensions();
  const overshoot = -bottomOffset;
  const height = (peakDistanceFromBottom + overshoot) / (1 - WOC_DOCK_PEAK_FRACTION);
  const width = height / WOC_DOCK_ASPECT_RATIO;
  return (
    <View
      pointerEvents="none"
      style={[
        styles.dock,
        { width, height, bottom: bottomOffset, left: (windowWidth - width) / 2 },
      ]}>
      <Image source={WOC_DOCK_IMAGE} resizeMode="stretch" style={styles.fill} />
    </View>
  );
}

export const WocMahoganyDock = React.memo(WocMahoganyDockComponent);

const styles = StyleSheet.create({
  dock: { position: 'absolute', left: 0 },
  fill: { width: '100%', height: '100%' },
});
