/** @type {import('tailwindcss').Config} */
export default {
  content: ["./public/index.html", "./public/*.mjs"],
  theme: {
    extend: {
      colors: {
        void: "#07070A",
        panel: "#0B0B0F",
        ink: {
          50: "#F7F5F0",
          100: "#F2EFE9",
          200: "#DAD6CE",
          300: "#B4B0A8",
          400: "#8E8A83",
          500: "#6E6A64",
          600: "#4C4A46",
          700: "#2A2926",
          800: "#17171A",
          900: "#0B0B0F",
        },
        gold: {
          100: "#FBF0DA",
          200: "#F3D9A8",
          300: "#EAC078",
          400: "#E7B45E",
          500: "#C9974A",
          600: "#8C6730",
        },
        mint: {
          300: "#8FD6C4",
          400: "#79C7B4",
          600: "#2F7A69",
        },
        rose: {
          300: "#E2A091",
          400: "#D98B7A",
          600: "#8E4B3D",
        },
      },
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", "SF Pro Display", "SF Pro Text", "Segoe UI Variable", "Segoe UI", "PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", "system-ui", "sans-serif"],
        mono: ["SF Mono", "ui-monospace", "JetBrains Mono", "Consolas", "monospace"],
      },
      borderRadius: {
        xs: "6px",
        sm: "10px",
        md: "14px",
        lg: "18px",
        xl: "24px",
        "2xl": "32px",
      },
      transitionTimingFunction: {
        cine: "cubic-bezier(.2,.7,.2,1)",
        swift: "cubic-bezier(.4,0,.1,1)",
      },
      keyframes: {
        rise: {
          "0%": {opacity: "0", transform: "translateY(14px)", filter: "blur(6px)"},
          "100%": {opacity: "1", transform: "translateY(0)", filter: "blur(0)"},
        },
        sheet: {
          "0%": {opacity: "0", transform: "translateX(28px) scale(.995)"},
          "100%": {opacity: "1", transform: "translateX(0) scale(1)"},
        },
        halo: {
          "0%,100%": {opacity: ".35"},
          "50%": {opacity: ".75"},
        },
        drift: {
          "0%": {transform: "translate3d(0,0,0)"},
          "100%": {transform: "translate3d(0,-8px,0)"},
        },
        sweep: {
          "0%": {transform: "translateX(-100%)"},
          "100%": {transform: "translateX(220%)"},
        },
      },
      animation: {
        rise: "rise .55s cubic-bezier(.2,.7,.2,1) both",
        sheet: "sheet .42s cubic-bezier(.2,.7,.2,1) both",
        halo: "halo 4.5s ease-in-out infinite",
        drift: "drift 6s ease-in-out infinite alternate",
      },
    },
  },
  plugins: [],
};
