/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#0B0E14",
          900: "#11151D",
          800: "#171C26",
          700: "#222837",
          600: "#323A4D",
          400: "#6B7385",
          300: "#9AA1B0",
          100: "#E7E9EE",
        },
        signal: {
          DEFAULT: "#3DDC97",
          dim: "#1F8F65",
          glow: "#A6F4D6",
        },
        amber: {
          DEFAULT: "#E8A33D",
        },
        crimson: {
          DEFAULT: "#E25C5C",
        },
        paper: "#F7F6F2",
      },
      fontFamily: {
        display: [
          '"Space Grotesk"',
          '"Avenir Next"',
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        body: [
          "Inter",
          '"Segoe UI"',
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          '"JetBrains Mono"',
          '"SF Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "monospace",
        ],
      },
      boxShadow: {
        console: "0 0 0 1px rgba(61,220,151,0.08), 0 20px 60px -20px rgba(0,0,0,0.6)",
      },
      backgroundImage: {
        scan: "repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 3px)",
      },
    },
  },
  plugins: [],
};
