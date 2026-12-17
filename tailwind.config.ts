import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { 950: "#070d1a", 900: "#0b1220", 800: "#111b30", 700: "#1b2a47" },
        brand: "#34d399",
      },
    },
  },
  plugins: [],
};
export default config;
