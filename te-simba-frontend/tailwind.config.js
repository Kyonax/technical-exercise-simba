/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "hsl(48 95% 78%)",
          100: "hsl(47 95% 56%)",
          200: "hsl(49 100% 39%)",
          300: "hsl(48 100% 29%)",
          400: "hsl(45 100% 20%)",
          500: "hsl(35 100% 13%)",
        },
        secondary: {
          50: "hsl(224 95% 78%)",
          100: "hsl(224 95% 56%)",
          200: "hsl(224 74% 45%)",
          300: "hsl(224 74% 39%)",
          400: "hsl(224 74% 34%)",
          500: "hsl(224 74% 22%)",
        },
        neutral: {
          50: "hsl(0 0% 95%)",
          100: "hsl(0 0% 85%)",
          200: "hsl(0 0% 65%)",
          300: "hsl(0 0% 45%)",
          400: "hsl(0 0% 25%)",
          500: "hsl(0 0% 0%)",
        },
        border: {
          50: "hsla(0 0% 95.29% / 0.2)",
          100: "hsla(0 0% 100% / 0.2)",
          200: "hsla(0 0% 90.59% / 0.2)",
          300: "hsla(0 0% 85.88% / 0.2)",
          400: "hsla(0 0% 61.18% / 0.2)",
          500: "hsla(0 0% 46.47% / 0.2)",
          600: "hsla(0 0% 26.47% / 0.2)",
        },
        success: {
          50: "hsl(91 48% 72%)",
          100: "hsl(91 62% 44%)",
          200: "hsl(91 100% 28%)",
          300: "hsl(105 100% 21%)",
          400: "hsl(120 100% 15%)",
          500: "hsl(120 100% 9%)",
        },
        warning: {
          50: "hsl(29 95% 78%)",
          100: "hsl(29 95% 56%)",
          200: "hsl(30 100% 40%)",
          300: "hsl(25 100% 32%)",
          400: "hsl(17 100% 24%)",
          500: "hsl(0 100% 17%)",
        },
        error: {
          50: "hsl(352 65% 74%)",
          100: "hsl(352 69% 48%)",
          200: "hsl(352 70% 39%)",
          300: "hsl(352 70% 34%)",
          400: "hsl(352 70% 29%)",
          500: "hsl(352 69% 19%)",
        },
      },
      boxShadow: {
        "neon-sm": "0 0 6px rgba(100,108,255,0.22)",
        "neon-md": "0 0 18px rgba(100,108,255,0.16)",
        "deep-card": "0 8px 40px rgba(2,6,23,0.18)",
      },
      keyframes: {
        "cyberpunk-pulse": {
          "0%": { "box-shadow": "0 0 6px 2px rgba(100,108,255,0.12)" },
          "50%": { "box-shadow": "0 0 18px 6px rgba(100,108,255,0.18)" },
          "100%": { "box-shadow": "0 0 6px 2px rgba(100,108,255,0.12)" },
        },
        "flare-breathe": {
          "0%": { "background-position": "100% 0" },
          "25%": { "background-position": "0 100%" },
          "50%": { "background-position": "100% 100%" },
          "75%": { "background-position": "0 0" },
          "100%": { "background-position": "100% 0" },
        },
        "flare-opacity": {
          "0%": { opacity: "0" },
          "50%": { opacity: "0.5" },
          "100%": { opacity: "0" },
        },
      },
      animation: {
        "cyberpunk-pulse":
          "cyberpunk-pulse 1.6s ease-in-out infinite alternate",
        "flare-breathe": "flare-breathe 3s linear infinite",
        "flare-opacity": "flare-opacity 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
