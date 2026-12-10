/** Couleurs = variables CSS (src/index.css), redéfinies par thème via [data-theme]. */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"), panel: v("panel"), field: v("field"), bubble: v("bubble"), line: v("line"),
        "line-strong": v("line-strong"), ink: v("ink"), "ink-2": v("ink-2"), muted: v("muted"),
        accent: v("accent"), "accent-btn": v("accent-btn"), done: v("done"), "done-bar": v("done-bar"),
        wait: v("wait"), "wait-bar": v("wait-bar"), danger: v("danger"), track: v("track"),
      },
      fontFamily: { sans: ["General Sans", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"] },
      boxShadow: { soft: "var(--shadow)" },
    },
  },
  plugins: [],
};
