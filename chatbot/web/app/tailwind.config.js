/** Jetons de DESIGN.md (révision du 11/12) : couleurs = variables CSS (src/index.css), redéfinies par thème.
 *  Polices : Google Sans pour le texte, Space Grotesk (font-display) pour les gros chiffres et les rangs. */
const v = (name) => `var(--${name})`;
const tone = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"), app: v("app"), side: v("side"), surface: v("surface"), raised: v("raised"), field: v("field"),
        card: v("card"), pill: v("pill"), seg: v("seg"), "seg-on": v("seg-on"), chip: v("chip"), avatar: v("avatar"),
        line: v("line"), "line-2": v("line-2"), "line-soft": v("line-soft"), "line-btn": v("line-btn"),
        ink: v("ink"), "ink-2": v("ink-2"), "ink-3": v("ink-3"), muted: v("muted"), faint: v("faint"), sep: v("sep"),
        btn: v("btn"), "btn-ink": v("btn-ink"), warn: v("warn"), "warn-bar": v("warn-bar"), "warn-line": v("warn-line"),
        ok: v("ok"), err: v("err"), gauge: v("gauge"), "gauge-on": v("gauge-on"), scrim: v("scrim"),
        violet: tone("c-violet"), green: tone("c-green"), orange: tone("c-orange"), blue: tone("c-blue"),
        pink: tone("c-pink"), red: tone("c-red"), tone: tone("tone"),
      },
      fontFamily: {
        sans: ['"Google Sans"', '"Google Sans Flex"', "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        display: ['"Space Grotesk"', '"Google Sans"', "system-ui", "sans-serif"],
        mono: ["Geist Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: { soft: "var(--shadow)", focus: "var(--focus)", card: "var(--card-shadow)", float: "var(--float)" },
      transitionTimingFunction: { out: "cubic-bezier(.2,.7,.3,1)" },
    },
  },
  plugins: [],
};
