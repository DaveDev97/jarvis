/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        jarvis: {
          bg: "#04090c",
          panel: "#0a141a",
          cyan: "#22d3ee",
          dim: "#0e7490",
        },
      },
      boxShadow: {
        glow: "0 0 20px rgba(34,211,238,0.4)",
      },
    },
  },
  plugins: [],
};
