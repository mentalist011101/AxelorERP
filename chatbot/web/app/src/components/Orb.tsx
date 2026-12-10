/** L'orbe de l'assistant : dégradé rose, violet et orange, deux yeux blancs. `thinking` = l'assistant travaille. */
export function Orb({ size = 28, thinking = false, label }: { size?: number; thinking?: boolean; label?: string }) {
  const eyeW = Math.max(3, Math.round(size * 0.11));
  const eyeH = Math.max(4, Math.round(size * 0.17));
  return (
    <div
      className={`orb ${thinking ? "orb-thinking" : ""}`}
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <div className="orb-eyes flex" style={{ gap: Math.round(size * 0.13) }}>
        <span className="orb-eye" style={{ width: eyeW, height: eyeH, transform: "rotate(-8deg)" }} />
        <span className="orb-eye" style={{ width: eyeW, height: eyeH, transform: "rotate(8deg)" }} />
      </div>
    </div>
  );
}
