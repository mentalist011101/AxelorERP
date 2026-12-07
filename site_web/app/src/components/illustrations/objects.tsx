// Objets dessinés pour le site (créations originales, voir docs/credits.md).
// Règles communes (inspiration.md, 2.3) : repère 120 × 120, objet posé sur le sol (y = 100),
// vue de face ou de profil, un trait dans la couleur du texte (fixé par le cadre parent)
// et un seul petit détail plein dans l'accent.

const ACCENT = 'var(--color-accent)'

/** Vélo de ville de profil ; accent sur le plateau du pédalier. */
export function BicycleObject() {
  return (
    <>
      <circle cx="34" cy="79" r="21" />
      <circle cx="88" cy="79" r="21" />
      <path d="M34 79h22l-6-27zM50 52h29M56 79l23-25M79 47l9 32M50 52l-2-8M42 43.5h13M79 47l-2-8 9-2" />
      <circle cx="56" cy="79" r="5" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Chaîne de vélo en boucle : deux bords, les axes en pointillé ; accent sur l'attache rapide. */
export function ChainObject() {
  return (
    <>
      <rect x="16" y="52" width="88" height="44" rx="22" />
      <rect x="26" y="62" width="68" height="24" rx="12" />
      <rect x="21" y="57" width="78" height="34" rx="17" strokeDasharray="0.1 7" strokeWidth="4" />
      <rect x="54" y="50" width="12" height="14" rx="3" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Pneu ou roue : bande de roulement en tirets, jante, rayons ; accent sur le moyeu. */
export function TireObject() {
  return (
    <>
      <circle cx="60" cy="64" r="34" />
      <circle cx="60" cy="64" r="30" strokeDasharray="3 4" />
      <circle cx="60" cy="64" r="22" />
      <path d="M60 42v44M38 64h44M44.5 48.5l31 31M75.5 48.5l-31 31" strokeWidth="1.5" />
      <circle cx="60" cy="64" r="5" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Réfrigérateur deux portes ; accent sur les poignées. */
export function FridgeObject() {
  return (
    <>
      <rect x="38" y="22" width="44" height="74" rx="6" />
      <path d="M38 46h44M45 96v4M75 96v4" />
      <rect x="72" y="30" width="4" height="10" rx="2" fill={ACCENT} stroke="none" />
      <rect x="72" y="53" width="4" height="18" rx="2" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Cuisinière : plaques sur le dessus, boutons, porte du four vitrée ; accent sur une flamme. */
export function StoveObject() {
  return (
    <>
      <rect x="32" y="40" width="56" height="56" rx="4" />
      <path d="M32 52h56M38 96v4M82 96v4M36 38h18M66 38h18" />
      <circle cx="42" cy="46" r="1.6" />
      <circle cx="52" cy="46" r="1.6" />
      <circle cx="68" cy="46" r="1.6" />
      <circle cx="78" cy="46" r="1.6" />
      <rect x="40" y="60" width="40" height="30" rx="3" />
      <rect x="47" y="67" width="26" height="14" rx="2" />
      <path d="M75 34c-3.5-2.5-3.5-6.5 0-10 3.5 3.5 3.5 7.5 0 10z" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Machine à laver : hublot et tableau de commande ; accent sur le bouton de programme. */
export function WasherObject() {
  return (
    <>
      <rect x="34" y="26" width="52" height="70" rx="5" />
      <path d="M34 40h52M39 96v4M81 96v4M42 33h14" />
      <circle cx="60" cy="68" r="17" />
      <circle cx="60" cy="68" r="11" />
      <circle cx="76" cy="33" r="3.5" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Ventilateur sur pied : grille, trois pales, pied ; accent sur le moyeu. */
export function FanObject() {
  return (
    <>
      <circle cx="60" cy="42" r="24" />
      <path d="M60 42c-2-9 2-16 8-17 3 8-1 14-8 17zM60 42c9 1 14 7 13 13-8 1-13-5-13-13zM60 42c-6 7-14 8-18 4 3-7 11-8 18-4z" />
      <path d="M60 66v30M46 100c0-4 6-6 14-6s14 2 14 6" />
      <circle cx="60" cy="42" r="4" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Téléviseur sur pied ; accent sur le socle. */
export function TvObject() {
  return (
    <>
      <rect x="16" y="26" width="88" height="54" rx="4" />
      <path d="M26 37l10-5M60 80v12" />
      <rect x="42" y="92" width="36" height="6" rx="3" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Enceinte : colonne arrondie, petit et grand haut-parleur ; accent sur la membrane. */
export function SpeakerObject() {
  return (
    <>
      <rect x="40" y="28" width="40" height="70" rx="14" />
      <circle cx="60" cy="46" r="5" />
      <circle cx="60" cy="74" r="13" />
      <circle cx="60" cy="74" r="6.5" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Marmite avec couvercle et anses ; accent sur le bouton du couvercle. */
export function PotObject() {
  return (
    <>
      <rect x="28" y="56" width="64" height="44" rx="8" />
      <path d="M24 56q36-22 72 0zM28 66h-8v10h8M92 66h8v10h-8" />
      <circle cx="60" cy="42" r="4.5" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Assiettes : une debout derrière, une pile devant ; accent sur le liseré du dessus. */
export function PlatesObject() {
  return (
    <>
      <circle cx="60" cy="48" r="28" />
      <circle cx="60" cy="48" r="18" />
      <ellipse cx="60" cy="95" rx="36" ry="5" />
      <ellipse cx="60" cy="87" rx="36" ry="5" />
      <ellipse cx="60" cy="79" rx="36" ry="5" />
      <ellipse cx="60" cy="79" rx="20" ry="2" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Chaise de profil à dossier droit ; accent sur le coussin. */
export function ChairObject() {
  return (
    <>
      <path d="M42 24l4 42v34M46 70h32M76 70v30M43 36h4" />
      <rect x="47" y="62" width="30" height="7" rx="3.5" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Table vue de face, deux pieds ; accent sur le plateau. */
export function TableObject() {
  return (
    <>
      <path d="M24 59v41M96 59v41M24 66h72" />
      <rect x="14" y="50" width="92" height="8" rx="4" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Plante en pot ; accent sur le bord du pot. */
export function PlantObject() {
  return (
    <>
      <path d="M46 100l-4-26h36l-4 26z" />
      <path d="M60 74q-18-20-8-44 14 20 8 44M60 74q8-24 30-30-2 22-30 30M60 74q-14-12-30-12 4 14 30 12" />
      <rect x="40" y="70" width="40" height="6" rx="3" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Poussette de profil ; accent sur la capote. */
export function StrollerObject() {
  return (
    <>
      <path d="M28 58h62c0 13-9 22-24 22H46c-11 0-18-9-18-22zM46 80l-6 12M70 80l10 12M90 58l12-24M98 32l8 4" />
      <circle cx="40" cy="92" r="8" />
      <circle cx="80" cy="92" r="8" />
      <path d="M30 58a28 28 0 0 1 28-28v28z" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Biberon gradué ; accent sur la bague. */
export function BottleObject() {
  return (
    <>
      <rect x="47" y="44" width="26" height="56" rx="8" />
      <path d="M54 38c0-10 12-10 12 0M47 62h7M47 72h7M47 82h7" />
      <rect x="44" y="37" width="32" height="7" rx="3" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Article dont on ne connaît ni le type ni la famille : colis neutre ; accent sur l'adhésif. */
export function ParcelObject() {
  return (
    <>
      <rect x="30" y="46" width="60" height="54" rx="4" />
      <path d="M30 60h60" />
      <rect x="55" y="46" width="10" height="14" fill={ACCENT} stroke="none" />
    </>
  )
}
