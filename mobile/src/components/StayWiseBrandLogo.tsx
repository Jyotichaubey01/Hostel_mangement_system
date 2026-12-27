import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { PALETTE } from "../constants/theme";

interface Props {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
  lightText?: boolean;
}

export const StayWiseBrandLogo: React.FC<Props> = ({
  size = 44,
  showWordmark = true,
  showTagline = false,
  lightText = false,
}) => {
  return (
    <View style={styles.row}>
      <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
        <Defs>
          <LinearGradient id="swNavy" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={PALETTE.navy} />
            <Stop offset="1" stopColor={PALETTE.navyLight} />
          </LinearGradient>
          <LinearGradient id="swTeal" x1="12" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={PALETTE.teal} />
            <Stop offset="1" stopColor={PALETTE.purple} />
          </LinearGradient>
        </Defs>
        <Rect width="48" height="48" rx="14" fill="url(#swNavy)" />
        <Path
          d="M11 23L24 12L37 23V35C37 36.6569 35.6569 38 34 38H14C12.3431 38 11 36.6569 11 35V23Z"
          stroke="url(#swTeal)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M19 38V27C19 25.8954 19.8954 25 21 25H27C28.1046 25 29 25.8954 29 27V38"
          stroke="#E2E8F0"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <Circle cx="24" cy="19.5" r="2.4" fill={PALETTE.teal} />
      </Svg>

      {showWordmark && (
        <View style={styles.textWrap}>
          <Text style={[styles.wordmark, { color: lightText ? PALETTE.white : PALETTE.navy }]}>
            Stay<Text style={{ color: PALETTE.teal }}>Wise</Text>
          </Text>
          {showTagline && (
            <Text style={[styles.tagline, { color: lightText ? "#CBD5E1" : PALETTE.slate500 }]}>
              Smart Living. Smarter Hostel Management.
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  textWrap: { justifyContent: "center" },
  wordmark: { fontSize: 20, fontWeight: "900", letterSpacing: -0.5 },
  tagline: { fontSize: 10, fontWeight: "600", marginTop: 1 },
});
