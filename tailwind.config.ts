import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";

// Codelix dark theme. Pages use ordinary Tailwind classes (bg-white, text-gray-900,
// bg-green-50...); the maps below give those names dark values: light tints become
// translucent washes, and dark text shades become light ones.

const primary = {
  50: "#eef4ff", 100: "#dbe7ff", 200: "#bcd3ff", 300: "#a3c1ff", 400: "#7ba6ff",
  500: "#3e7dfc", // Codelix logo blue
  600: "#2c69ec", 700: "#2457c9", 800: "#1f479f", 900: "#1c3c80",
};

const hues = {
  primary,
  red: colors.red, orange: colors.orange, amber: colors.amber, yellow: colors.yellow,
  green: colors.emerald, teal: colors.teal, cyan: colors.cyan, blue: colors.sky,
  indigo: colors.indigo, purple: colors.violet,
};

const alpha = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

type Shades = Record<string, string>;
const mapHues = (fn: (c: Shades) => Shades) =>
  Object.fromEntries(Object.entries(hues).map(([name, c]) => [name, { ...c, ...fn(c as Shades) }]));

const surface = "#111a2e";

const config: Config = {
  content: ["./src/components/**/*.{ts,tsx}", "./src/app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { primary },
      backgroundColor: {
        ...mapHues((c) => ({ 50: alpha(c[500], 0.1), 100: alpha(c[500], 0.17), 200: alpha(c[500], 0.26) })),
        white: surface,
        gray: { 50: "rgba(148, 178, 255, 0.05)", 100: "rgba(148, 178, 255, 0.09)", 200: "rgba(148, 178, 255, 0.15)" },
      },
      textColor: {
        ...mapHues((c) => ({ 500: c[400], 600: c[400], 700: c[300], 800: c[200], 900: c[100] })),
        gray: {
          300: "#5d6a84", 400: "#8290ab", 500: "#98a5be", 600: "#b0bbd0",
          700: "#c8d1e2", 800: "#dde4f2", 900: "#f2f5fc",
        },
      },
      borderColor: {
        ...mapHues((c) => ({ 100: alpha(c[500], 0.2), 200: alpha(c[500], 0.3), 300: alpha(c[500], 0.4), 400: alpha(c[500], 0.6) })),
        white: surface,
        gray: { 100: "rgba(148, 178, 255, 0.09)", 200: "rgba(148, 178, 255, 0.14)", 300: "rgba(148, 178, 255, 0.24)" },
      },
      divideColor: { gray: { 100: "rgba(148, 178, 255, 0.09)" } },
      ringOffsetColor: { DEFAULT: "#0a1120" },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
