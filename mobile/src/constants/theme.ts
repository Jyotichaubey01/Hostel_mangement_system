export const PALETTE = {
  navy: "#0F172A",
  navyLight: "#1E293B",
  purple: "#7C3AED",
  purpleSoft: "#EDE9FE",
  teal: "#14B8A6",
  tealDark: "#0D9488",
  emerald: "#10B981",
  rose: "#F43F5E",
  amber: "#F59E0B",
  white: "#FFFFFF",
  slate50: "#F8FAFC",
  slate100: "#F1F5F9",
  slate200: "#E2E8F0",
  slate400: "#94A3B8",
  slate500: "#64748B",
  slate700: "#334155",
  slate800: "#1E293B",
  slate900: "#0F172A",
  slate950: "#020617",
};

export interface AppTheme {
  isDark: boolean;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  card: string;
  cardAlt: string;
  text: string;
  textMuted: string;
  border: string;
  danger: string;
  warning: string;
  success: string;
}

export const LIGHT_THEME: AppTheme = {
  isDark: false,
  primary: PALETTE.navy,
  secondary: PALETTE.purple,
  accent: PALETTE.teal,
  background: PALETTE.slate50,
  card: PALETTE.white,
  cardAlt: PALETTE.slate100,
  text: PALETTE.slate900,
  textMuted: PALETTE.slate500,
  border: PALETTE.slate200,
  danger: PALETTE.rose,
  warning: PALETTE.amber,
  success: PALETTE.emerald,
};

export const DARK_THEME: AppTheme = {
  isDark: true,
  primary: PALETTE.teal,
  secondary: PALETTE.purple,
  accent: PALETTE.teal,
  background: PALETTE.slate950,
  card: PALETTE.slate900,
  cardAlt: PALETTE.slate800,
  text: PALETTE.white,
  textMuted: PALETTE.slate400,
  border: PALETTE.slate800,
  danger: PALETTE.rose,
  warning: PALETTE.amber,
  success: PALETTE.emerald,
};
