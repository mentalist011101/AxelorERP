// Objets dessinés pour chaque famille (créations originales, voir docs/credits.md).
// Règles communes (inspiration.md, 2.3) : repère 120 × 120, un seul trait de 2,5
// dans la couleur du texte, vue de profil ou de face, posé sur le sol (y = 100),
// et un seul petit détail plein dans l'accent.

const ACCENT = 'var(--color-accent)'

/** Vélos et pièces : vélo de ville de profil ; accent sur le plateau du pédalier. */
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

/** Gros électroménager : réfrigérateur deux portes ; accent sur les poignées. */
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

/** Électronique : téléviseur sur pied et enceinte ; accent sur la membrane. */
export function ElectronicsObject() {
  return (
    <>
      <rect x="12" y="30" width="72" height="46" rx="4" />
      <path d="M20 40l8-4M48 76v16" />
      <rect x="36" y="92" width="24" height="8" rx="3" />
      <rect x="88" y="62" width="20" height="38" rx="8" />
      <circle cx="98" cy="72" r="2.5" />
      <circle cx="98" cy="87" r="6" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Vaisselle : marmite et pile d'assiettes ; accent sur le bouton du couvercle et un liseré. */
export function KitchenwareObject() {
  return (
    <>
      <rect x="18" y="58" width="44" height="42" rx="6" />
      <path d="M14 58q26-16 52 0zM18 66h-8v8h8M62 66h8v8h-8" />
      <ellipse cx="91" cy="96" rx="16" ry="4" />
      <ellipse cx="91" cy="89" rx="16" ry="4" />
      <circle cx="40" cy="47" r="4" fill={ACCENT} stroke="none" />
      <ellipse cx="91" cy="89" rx="8" ry="1.6" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Meubles et décoration : chaise de profil et plante en pot ; accent sur le coussin. */
export function FurnitureObject() {
  return (
    <>
      <path d="M30 26l4 40v34M34 70h32M64 70v30M33 38h3" />
      <rect x="35" y="62" width="30" height="7" rx="3.5" fill={ACCENT} stroke="none" />
      <path d="M78 100l-3-20h22l-3 20zM86 80q-11-13-4-26 8 12 4 26M86 80q6-15 17-19-2 14-17 19" />
    </>
  )
}

/** Bébé et enfants : poussette de profil ; accent sur la capote. */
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

/** Famille inconnue : colis ; accent sur l'adhésif. */
export function ParcelObject() {
  return (
    <>
      <rect x="30" y="46" width="60" height="54" rx="4" />
      <path d="M30 60h60" />
      <rect x="55" y="46" width="10" height="14" fill={ACCENT} stroke="none" />
    </>
  )
}
