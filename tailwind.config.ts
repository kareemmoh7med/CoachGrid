import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { 900: "#0A101C", 800: "#141E33", 700: "#1A2540" }, line: "#2A3A5C",
        brand: "#34d399",
      },
    },
  },
  plugins: [],
};
export default config;
