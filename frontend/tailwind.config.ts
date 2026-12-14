import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F3EFE8",
        ink: "#00546B",
        pine: "#006B4D",
        pineink: "#054E3E",
        line: "#E4DDD2",
        rust: "#8C3A2F",
        rustsoft: "#F8EBE6",
        rail: "#00546B",
        muted: "#3D6270",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "sans-serif"],
        serif: ["var(--font-serif)", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
