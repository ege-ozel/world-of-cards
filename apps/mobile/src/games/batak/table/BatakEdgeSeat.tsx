import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { BODY_REGULAR, BODY_SEMIBOLD, PLAYER_AVATAR_PHOTO_IMAGE } from '@world-of-cards/ui';
import {
  WOC_SIDE_BADGE_ASPECT_RATIO,
  WOC_SIDE_BADGE_IMAGE,
  WOC_SIDE_BADGE_WELL_CENTER_Y_FRACTION,
  WOC_SIDE_BADGE_WELL_DIAMETER_FRACTION,
  WOC_TOKENS,
} from '../../../table/worldOfCardsMaterials';

// Batak's left/right seat: one ornate badge with the avatar set into its transparent well and the
// name and state written on its dark glass panel. Everything is sized from the badge's own width,
// so the artwork is never stretched. Text is clipped by ellipsis rather than spilling off screen.
export const EDGE_SEAT_WIDTH = 76;
const EDGE_SEAT_HEIGHT = EDGE_SEAT_WIDTH * WOC_SIDE_BADGE_ASPECT_RATIO;
const WELL_DIAMETER = EDGE_SEAT_WIDTH * WOC_SIDE_BADGE_WELL_DIAMETER_FRACTION;
const WELL_CENTER_Y = EDGE_SEAT_HEIGHT * WOC_SIDE_BADGE_WELL_CENTER_Y_FRACTION;

export interface BatakEdgeSeatProps {
  // Short identity, e.g. "AI 3". Ellipsized if a longer name ever reaches this seat.
  name: string;
  // The small state line on the glass: trick count during play, bid/pass during bidding.
  stateText: string;
}

export function BatakEdgeSeat({ name, stateText }: BatakEdgeSeatProps) {
  return (
    <View style={styles.column} testID="batak-edge-seat">
      <View style={styles.badge}>
        {/* Photo sits behind the badge, so the badge's own brass/mahogany ring covers its edge. */}
        <View
          style={[
            styles.well,
            {
              width: WELL_DIAMETER,
              height: WELL_DIAMETER,
              borderRadius: WELL_DIAMETER / 2,
              left: (EDGE_SEAT_WIDTH - WELL_DIAMETER) / 2,
              top: WELL_CENTER_Y - WELL_DIAMETER / 2,
            },
          ]}>
          <Image source={PLAYER_AVATAR_PHOTO_IMAGE} resizeMode="cover" style={styles.fill} />
        </View>
        {/* Explicit 100% sizing: react-native-web otherwise falls back to the image's natural pixel size. */}
        <Image source={WOC_SIDE_BADGE_IMAGE} resizeMode="stretch" style={styles.fill} />
        <View style={styles.labels}>
          <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">
            {name}
          </Text>
          <Text style={styles.stateText} numberOfLines={1} ellipsizeMode="tail">
            {stateText}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    width: EDGE_SEAT_WIDTH,
    alignItems: 'center',
    paddingVertical: 4,
  },
  badge: {
    width: EDGE_SEAT_WIDTH,
    height: EDGE_SEAT_HEIGHT,
  },
  well: { position: 'absolute', overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  // Sits on the dark glass below the well: starts at ~58% of the badge height, inset from the gold rim.
  labels: {
    position: 'absolute',
    left: EDGE_SEAT_WIDTH * 0.16,
    width: EDGE_SEAT_WIDTH * 0.68,
    top: EDGE_SEAT_HEIGHT * 0.58,
    alignItems: 'center',
    gap: 3,
  },
  name: {
    fontFamily: BODY_SEMIBOLD,
    fontSize: 12,
    color: WOC_TOKENS.text.primary,
    textAlign: 'center',
  },
  stateText: {
    fontFamily: BODY_REGULAR,
    fontSize: 11,
    color: WOC_TOKENS.text.secondary,
    textAlign: 'center',
  },
});
