/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        base: {
          950: "#08090f",
          900: "#0d0f18",
          800: "#131624",
          700: "#1b1f31",
          600: "#262b42",
        },
        accent: {
          400: "#8b7bff",
          500: "#7c6cf0",
          600: "#6a58e0",
        },
        glow: {
          pink: "#ff6bcb",
          teal: "#3ee6c1",
          amber: "#ffb23e",
        },
      },
      fontFamily: {
        display: ["'Sora'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
      },
      boxShadow: {
        glass: "0 8px 32px 0 rgba(0, 0, 0, 0.37)",
        glow: "0 0 40px -10px rgba(124, 108, 240, 0.5)",
      },
      backdropBlur: {
        xs: "2px",
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(124, 108, 240, 0.4)" },
          "50%": { boxShadow: "0 0 0 12px rgba(124, 108, 240, 0)" },
        },
      },
      animation: {
        "pulse-glow": "pulse-glow 2s infinite",
      },
    },
  },
  plugins: [],
};
