/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          DEFAULT: "#1E3A5F",
          50: "#E8EDF4",
          100: "#C5D1E3",
          200: "#8FA3C7",
          300: "#5975AB",
          400: "#2E4F7B",
          500: "#1E3A5F",
          600: "#182E4C",
          700: "#122339",
          800: "#0C1726",
          900: "#060C13",
        },
        accent: {
          DEFAULT: "#FF6B35",
          50: "#FFF0E8",
          100: "#FFDCC8",
          200: "#FFB891",
          300: "#FF945A",
          400: "#FF6B35",
          500: "#E55A22",
          600: "#B34518",
          700: "#803110",
          800: "#4D1D09",
          900: "#1A0A03",
        },
        industrial: {
          bg: "#F5F5F0",
          text: "#2D2D2D",
          border: "#D1D5DB",
          card: "#FFFFFF",
          muted: "#6B7280",
        },
        warning: {
          DEFAULT: "#E53E3E",
          50: "#FED7D7",
          100: "#FEB2B2",
          500: "#E53E3E",
          600: "#C53030",
          700: "#9B2C2C",
        },
      },
      fontFamily: {
        sans: ['"Noto Sans SC"', "sans-serif"],
      },
      animation: {
        "pulse-red": "pulse-red 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "slide-in": "slide-in 0.3s ease-out",
        "count-up": "count-up 0.6s ease-out",
        "float": "float 3s ease-in-out infinite",
        "fly-in": "fly-in 0.5s ease-out",
      },
      keyframes: {
        "pulse-red": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(229, 62, 62, 0.4)" },
          "50%": { boxShadow: "0 0 0 8px rgba(229, 62, 62, 0)" },
        },
        "slide-in": {
          "0%": { transform: "translateX(-20px)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        "count-up": {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "fly-in": {
          "0%": { transform: "translateX(-100px) rotate(-30deg)", opacity: "0" },
          "100%": { transform: "translateX(0) rotate(0deg)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};
