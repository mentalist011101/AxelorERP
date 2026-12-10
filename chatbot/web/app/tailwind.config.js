/** Jetons de DESIGN.md : couleurs = variables CSS (src/index.css), redéfinies par thème via [data-theme].
 *  Graisses limitées à 400 et 500 : font-semibold et font-bold n'existent pas dans ce build. */
const v = (name) => `var(--${name})`;
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    fontWeight: { normal: "400", medium: "500" },
    extend: {
      colors: {
        bg: v("bg"), side: v("side"), surface: v("surface"), raised: v("raised"), field: v("field"),
        seg: v("seg"), "seg-on": v("seg-on"), chip: v("chip"), avatar: v("avatar"),
        line: v("line"), "line-2": v("line-2"), "line-soft": v("line-soft"), "line-btn": v("line-btn"),
        ink: v("ink"), "ink-2": v("ink-2"), "ink-3": v("ink-3"), muted: v("muted"), faint: v("faint"), sep: v("sep"),
        btn: v("btn"), "btn-ink": v("btn-ink"), warn: v("warn"), "warn-bar": v("warn-bar"), "warn-line": v("warn-line"),
        ok: v("ok"), err: v("err"), gauge: v("gauge"), "gauge-on": v("gauge-on"), scrim: v("scrim"),
      },
      fontFamily: {
        sans: ["Geist", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["Geist Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: { soft: "var(--shadow)", focus: "var(--focus)" },
      transitionTimingFunction: { out: "cubic-bezier(.2,.7,.3,1)" },
    },
  },
  plugins: [],
};
