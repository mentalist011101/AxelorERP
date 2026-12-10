/** L'orbe de l'assistant, seul élément coloré. Les yeux n'apparaissent qu'à partir de 40 px.
 *  `thinking` = l'assistant travaille (pulsation douce, coupée si l'utilisateur réduit les animations). */
export function Orb({ size = 16, thinking = false, label }: { size?: number; thinking?: boolean; label?: string }) {
  const eyes = size >= 40;
  const eyeW = Math.max(3, Math.round(size * 0.1));
  const eyeH = Math.max(4, Math.round(size * 0.16));
  return (
    <div
      className={`orb ${thinking ? "orb-thinking" : ""}`}
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {eyes && (
        <div className="flex" style={{ gap: Math.round(size * 0.13) }}>
          <span className="orb-eye" style={{ width: eyeW, height: eyeH, transform: "rotate(-8deg)" }} />
          <span className="orb-eye" style={{ width: eyeW, height: eyeH, transform: "rotate(8deg)" }} />
        </div>
      )}
    </div>
  );
}
