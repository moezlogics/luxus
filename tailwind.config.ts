import type { Config } from "tailwindcss";

const hsl = (v: string) => `hsl(var(${v}) / <alpha-value>)`;

const config: Config = {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", sm: "1.25rem", lg: "2rem" },
      screens: { "2xl": "1280px" },
    },
    extend: {
      colors: {
        brand: { DEFAULT: hsl("--brand"), foreground: hsl("--brand-foreground") },
        asphalt: hsl("--asphalt"),
        ink: hsl("--ink"),
        steel: hsl("--steel"),
        mist: hsl("--mist"),
        line: hsl("--line"),
        tint: hsl("--tint"),
        highlight: hsl("--highlight"),
        surface: hsl("--surface"),
        whatsapp: "#1DA851",

        background: hsl("--background"),
        foreground: hsl("--foreground"),
        card: { DEFAULT: hsl("--card"), foreground: hsl("--card-foreground") },
        popover: { DEFAULT: hsl("--popover"), foreground: hsl("--popover-foreground") },
        primary: { DEFAULT: hsl("--primary"), foreground: hsl("--primary-foreground") },
        secondary: { DEFAULT: hsl("--secondary"), foreground: hsl("--secondary-foreground") },
        muted: { DEFAULT: hsl("--muted"), foreground: hsl("--muted-foreground") },
        accent: { DEFAULT: hsl("--accent"), foreground: hsl("--accent-foreground") },
        destructive: { DEFAULT: hsl("--destructive"), foreground: hsl("--destructive-foreground") },
        border: hsl("--border"),
        input: hsl("--input"),
        ring: hsl("--ring"),
        chart: {
          "1": hsl("--chart-1"),
          "2": hsl("--chart-2"),
          "3": hsl("--chart-3"),
          "4": hsl("--chart-4"),
          "5": hsl("--chart-5"),
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        photo: "16px",
        sheet: "24px",
        card: "22px",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "ui-sans-serif", "sans-serif"],
        arabic: ["var(--font-arabic)", "ui-sans-serif", "sans-serif"],
        inter: ["var(--font-sans)", "sans-serif"],
        cairo: ["var(--font-arabic)", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgb(23 25 28 / 0.04)",
        lift: "0 22px 40px -26px rgb(23 25 28 / 0.45)",
        float: "0 18px 40px -16px rgb(0 0 0 / 0.55)",
      },
      spacing: {
        header: "var(--header-h)",
        tabbar: "var(--tabbar-h)",
      },
      keyframes: {
        "sheet-up": { from: { transform: "translateY(100%)" }, to: { transform: "translateY(0)" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
      },
      animation: {
        "sheet-up": "sheet-up 260ms cubic-bezier(0.32, 0.72, 0, 1)",
        "fade-in": "fade-in 200ms ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
