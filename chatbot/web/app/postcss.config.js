// DESIGN.md : graisses 400 et 500 seulement. Le reset de Tailwind met « bolder » sur b/strong : ramené à 500.
const capWeight = () => ({
  postcssPlugin: "dlec-cap-weight",
  Declaration: {
    "font-weight": (decl) => {
      if (decl.value === "bolder" || decl.value === "bold" || Number(decl.value) > 500) decl.value = "500";
    },
  },
});
capWeight.postcss = true;

export default { plugins: [(await import("tailwindcss")).default, (await import("autoprefixer")).default, capWeight] };
