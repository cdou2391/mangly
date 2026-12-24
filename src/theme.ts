// MangaPulse palette: black, white and red, matching the icon and splash artwork. The app is dark-only.
export const palette = {
  bg: "#0A0A0A",
  card: "#121212",
  raised: "#171717",
  border: "#262626",
  text: "#F5F5F5",
  muted: "#8E8E93",
  // Text that is quieter than `muted` but still readable: at least 4.5:1 on every surface. `faint` is below that, so it is for icons, borders and disabled parts only, never for words.
  subtle: "#82828A",
  faint: "#5C5C62",
  primary: "#FF2A2A",
  // The red behind white text (buttons, selected chips, NEW tags): 4.8:1 with white, where `primary` is 3.7:1. `primary` stays for red on a dark surface (text, icons, the tab bar).
  primaryFill: "#D92B2B",
  primaryDeep: "#B5000F",
  onPrimary: "#FFFFFF",
  danger: "#FF5A5A",
  success: "#3DDC97",
} as const;

export type Theme = typeof palette;
export const useTheme = (): Theme => palette;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
