/** @type {import('tailwindcss').Config} */
export default {
  // Clases usadas en el HTML y en las plantillas de texto de main.ts
  content: ["./index.html", "./src/**/*.ts"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        desktop: {
          titlebar: "#0f172a",
          menubar: "#1e293b",
          sidebar: "#111827",
          surface: "#1e293b",
          canvas: "#0b0f19",
          border: "#334155",
          hover: "#2d3748",
          active: "#3b82f6",
          accent: "#f97316",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};
