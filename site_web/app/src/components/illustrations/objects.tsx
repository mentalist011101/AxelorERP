import { lineWidth } from './line-art'

// Objets dessinés pour le site (créations originales, voir docs/credits.md).
// Règles communes (inspiration.md, 2.3) : repère 120 × 120, objet posé sur le sol (y = 100),
// vue de face ou de profil, un trait dans la couleur du texte (fixé par le cadre parent)
// et un seul petit détail plein dans l'accent.
// L'épaisseur du trait est fixée en pixels d'écran par le cadre (line-art.ts) ; un trait
// plus fin ou plus épais s'écrit avec lineWidth(rapport).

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

/**
 * Chaîne de vélo : trois maillons extérieurs reliés par deux maillons intérieurs, en diagonale,
 * avec leurs axes ; accent sur un seul axe (critique 2, m29).
 */
export function ChainObject() {
  return (
    <g transform="rotate(-24 60 74)">
      <rect x="9" y="68" width="30" height="12" rx="6" />
      <rect x="45" y="68" width="30" height="12" rx="6" />
      <rect x="81" y="68" width="30" height="12" rx="6" />
      <path d="M39 70.5h6M39 77.5h6M75 70.5h6M75 77.5h6" />
      <circle cx="15" cy="74" r="2.4" fill="var(--color-ink)" stroke="none" />
      <circle cx="33" cy="74" r="2.4" fill="var(--color-ink)" stroke="none" />
      <circle cx="51" cy="74" r="2.4" fill="var(--color-ink)" stroke="none" />
      <circle cx="69" cy="74" r="2.4" fill={ACCENT} stroke="none" />
      <circle cx="87" cy="74" r="2.4" fill="var(--color-ink)" stroke="none" />
      <circle cx="105" cy="74" r="2.4" fill="var(--color-ink)" stroke="none" />
    </g>
  )
}

/** Pneu ou roue : bande de roulement en tirets, jante, rayons ; accent sur le moyeu. */
export function TireObject() {
  return (
    <>
      <circle cx="60" cy="64" r="34" />
      <circle cx="60" cy="64" r="30" strokeDasharray="3 4" />
      <circle cx="60" cy="64" r="22" />
      <path d="M60 42v44M38 64h44M44.5 48.5l31 31M75.5 48.5l-31 31" style={lineWidth(0.6)} />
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

/** Téléviseur sur pied, un peu bas dans le cadre pour laisser la place à l'étiquette ; accent sur le socle. */
export function TvObject() {
  return (
    <>
      <rect x="20" y="32" width="80" height="50" rx="4" />
      <path d="M30 43l10-5M60 82v10" />
      <rect x="45" y="92" width="30" height="6" rx="3" fill={ACCENT} stroke="none" />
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

/**
 * Chaise vue de face : dossier en cadre (deux montants, deux traverses), assise, quatre pieds ;
 * accent sur une fine galette d'assise (critique 2, m29 et m30).
 */
export function ChairObject() {
  return (
    <>
      <path d="M42 64V30M78 64V30M40 30q20-6 40 0M42 46h36" />
      <rect x="36" y="64" width="48" height="8" rx="2.5" />
      <path d="M39 72v28M81 72v28M47 72v22M73 72v22" />
      <rect x="44" y="66.5" width="32" height="3" rx="1.5" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Table vue de face, deux pieds ; accent sur un petit vase posé dessus (critique 2, m30). */
export function TableObject() {
  return (
    <>
      <rect x="14" y="50" width="92" height="8" rx="3" />
      <path d="M24 58v42M96 58v42M24 66h72" />
      <path d="M55 50c-2-4-1-8 2-10h6c3 2 4 6 2 10z" fill={ACCENT} stroke="none" />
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

/** Poussette de profil ; accent sur le liseré de la capote (critique 2, m30). */
export function StrollerObject() {
  return (
    <>
      <path d="M28 58h62c0 13-9 22-24 22H46c-11 0-18-9-18-22zM46 80l-6 12M70 80l10 12M90 58l12-24M98 32l8 4" />
      <path d="M30 58a28 28 0 0 1 28-28v28" />
      <circle cx="40" cy="92" r="8" />
      <circle cx="80" cy="92" r="8" />
      <path d="M37 51a21 21 0 0 1 14-14" stroke={ACCENT} style={lineWidth(1.4)} />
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

/** Congélateur coffre : caisse basse, couvercle, poignée ; accent sur le voyant. */
export function ChestFreezerObject() {
  return (
    <>
      <rect x="16" y="48" width="88" height="10" rx="3" />
      <rect x="18" y="58" width="84" height="38" rx="3" />
      <path d="M50 64h20M24 96v4M96 96v4M24 84h10M24 89h10" />
      <circle cx="92" cy="66" r="2.6" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Climatiseur mural (unité intérieure) et son souffle d'air ; accent sur le voyant. */
export function AirConditionerObject() {
  return (
    <>
      <rect x="14" y="30" width="92" height="28" rx="9" />
      <path d="M22 50h76" />
      <path d="M38 66q-4 8 0 16M60 66q-4 8 0 16M82 66q-4 8 0 16" style={lineWidth(0.8)} />
      <circle cx="94" cy="40" r="2.6" fill={ACCENT} stroke="none" />
    </>
  )
}

/** Fer à repasser de profil : semelle à pointe, poignée, cordon ; accent sur le thermostat. */
export function IronObject() {
  return (
    <>
      <path d="M18 100q8-32 46-34h34v34z" />
      <path d="M24 92h74M52 66c2-16 10-20 40-20v20M98 78q10 4 10 22" />
      <circle cx="78" cy="80" r="4" fill={ACCENT} stroke="none" />
    </>
  )
}

/**
 * Matelas de profil, posé au sol (critique 3, m43) : un bloc épais aux coins arrondis,
 * surmonté de son plateau de confort plus fin, avec deux coutures de capiton ;
 * accent sur le liseré du plateau.
 */
export function MattressObject() {
  return (
    <>
      <rect x="10" y="68" width="100" height="32" rx="9" />
      <rect x="14" y="55" width="92" height="13" rx="6.5" />
      <path d="M20 79h80M20 89h80" style={lineWidth(0.6)} />
      <path d="M24 61.5h72" stroke={ACCENT} style={lineWidth(1.2)} />
    </>
  )
}

/** Lit de profil : tête de lit, matelas, cadre, pied ; accent sur l'oreiller. */
export function BedObject() {
  return (
    <>
      <path d="M16 100V44q0-4 4-4h4q4 0 4 4v22M104 100V62" />
      <rect x="28" y="66" width="76" height="14" rx="3" />
      <path d="M16 86h88M60 66v14" />
      <rect x="32" y="56" width="22" height="9" rx="4.5" fill={ACCENT} stroke="none" />
    </>
  )
}

/**
 * Un verre à pied et un gobelet droit (critique 3, m43 : sans paille, qui ne convenait pas à
 * des verres à vin) ; accent sur le liseré du niveau, dans le verre à pied.
 */
export function GlassesObject() {
  return (
    <>
      <path d="M24 60h26l-3 40H27z" />
      <path d="M26 74h22" style={lineWidth(0.6)} />
      <path d="M62 34h32c0 24-6 36-16 36s-16-12-16-36zM78 70v26M66 100q12-6 24 0" />
      <path d="M63.5 48h29" stroke={ACCENT} style={lineWidth(1.2)} />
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
