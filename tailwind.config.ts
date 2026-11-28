import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: [
    "./src/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ["Public Sans", "sans-serif"],
      },
      colors: {
        sage: {
          50: "#f8fcfc",
          100: "#e2f6f6",
          200: "#c5f1f1",
          300: "#a7ecec",
          400: "#89e7e7",
          500: "#6cd2d2",
          600: "#4fabad",
          700: "#3498d8",
          800: "#2c5aa0",
          900: "#1e3a5f",
          950: "#0d1b2a",
        },
        clay: {
          50: "#fdf2f2",
          100: "#fccfcf",
          200: "#fab0b0",
          300: "#f89191",
          400: "#f67272",
          500: "#f45353",
          600: "#e63946",
          700: "#d90429",
          800: "#a8001f",
          900: "#7a0018",
          950: "#4a0010",
        },
      },
    },
  },
} satisfies Config;