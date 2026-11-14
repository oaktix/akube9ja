import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", "SF Pro Text", "SF Pro Display", "var(--font-inter)", "system-ui", "sans-serif"],
        brand: ["Exatron", "var(--font-brand)", "-apple-system", "BlinkMacSystemFont", "SF Pro Display", "sans-serif"],
        display: ["-apple-system", "BlinkMacSystemFont", "SF Pro Display", "var(--font-brand)", "sans-serif"],
      },
      colors: {
        parchment: "#f5f5f7",
        ink: "#1d1d1f",
        "surface-pearl": "#fafafc",
        "tile-dark": "#1d1d1f",
        "tile-dark-2": "#272729",
        brand: {
          50: "#fff7ed",
          100: "#ffedd5",
          200: "#fed7aa",
          300: "#fdba74",
          400: "#fb923c",
          500: "#fa6d10", // Primary Signature Akube9ja Orange (Extracted from Logo RGB 250, 109, 16)
          600: "#ea580c",
          700: "#c2410c",
          800: "#9a3412",
          900: "#7c2d12",
          DEFAULT: "#fa6d10",
        },
        terracotta: {
          50: "#fff4ed",
          100: "#ffe6d5",
          200: "#fecbaa",
          300: "#fca774",
          400: "#fa783b",
          500: "#e8590c",
          600: "#c94a00",
          700: "#9f3800",
          800: "#7e2c02",
          900: "#672505",
          DEFAULT: "#e8590c",
        },
        surface: {
          DEFAULT: "#fbfbfc",
          subtle: "#f4f4f6",
          card: "#ffffff",
          border: "#eaecef",
        },
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
        popIn: {
          "0%": { transform: "scale(0.8)", opacity: "0" },
          "70%": { transform: "scale(1.08)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        pulseSlow: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.6" },
        },
      },
      animation: {
        marquee: "marquee 32s linear infinite",
        shimmer: "shimmer 2.5s infinite",
        float: "float 3s ease-in-out infinite",
        "pop-in": "popIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "pulse-slow": "pulseSlow 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [],
};
export default config;
