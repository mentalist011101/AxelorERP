import type { ReactNode } from 'react'
import { resolveFamilyKey, type FamilyKey } from '../../data/family-key'
import { IllustrationFrame, Placed, type Corner } from './IllustrationFrame'
import {
  BicycleObject,
  BottleObject,
  ChairObject,
  FridgeObject,
  ParcelObject,
  PlantObject,
  PlatesObject,
  PotObject,
  SpeakerObject,
  StoveObject,
  StrollerObject,
  TireObject,
  TvObject,
  WasherObject,
} from './objects'

// Illustration d'une famille : plusieurs petits objets réunis, comme un rayon.
// Elle sert uniquement aux tuiles de familles de l'accueil (et au colis de la page 404).
// Un article sans dessin précis ne la reçoit jamais : il a le motif de sa famille
// (FamilyPattern), car une composition montrerait des objets qu'il n'est pas (critique 2, M8).

type Composition = {
  objects: ReactNode
  corner: Corner
}

const COMPOSITIONS: Record<FamilyKey, Composition> = {
  VEL: {
    corner: 'top-right',
    objects: (
      <>
        <Placed centerX={44} scale={0.64}>
          <BicycleObject />
        </Placed>
        <Placed centerX={100} scale={0.4}>
          <TireObject />
        </Placed>
      </>
    ),
  },
  GEM: {
    corner: 'bottom-left',
    objects: (
      <>
        <Placed centerX={32} scale={0.72}>
          <FridgeObject />
        </Placed>
        <Placed centerX={63} scale={0.5}>
          <StoveObject />
        </Placed>
        <Placed centerX={92} scale={0.46}>
          <WasherObject />
        </Placed>
      </>
    ),
  },
  ELE: {
    corner: 'top-left',
    objects: (
      <>
        <Placed centerX={50} scale={0.7}>
          <TvObject />
        </Placed>
        <Placed centerX={94} scale={0.52}>
          <SpeakerObject />
        </Placed>
      </>
    ),
  },
  VAI: {
    corner: 'bottom-right',
    objects: (
      <>
        <Placed centerX={44} scale={0.66}>
          <PotObject />
        </Placed>
        <Placed centerX={88} scale={0.5}>
          <PlatesObject />
        </Placed>
      </>
    ),
  },
  MEU: {
    corner: 'top-right',
    objects: (
      <>
        <Placed centerX={50} scale={0.8}>
          <ChairObject />
        </Placed>
        <Placed centerX={90} scale={0.52}>
          <PlantObject />
        </Placed>
      </>
    ),
  },
  BEB: {
    corner: 'bottom-left',
    objects: (
      <>
        <Placed centerX={50} scale={0.74}>
          <StrollerObject />
        </Placed>
        <Placed centerX={94} scale={0.42}>
          <BottleObject />
        </Placed>
      </>
    ),
  },
}

type Props = {
  familyCode: string
  /** Nom de la famille, pour reconnaître un code inconnu (catalogue réel). */
  familyName?: string
  /** Sans disque décoratif (tuile déjà colorée). */
  showDisc?: boolean
  /** Cadrage 5:3 resserré (tuiles de familles). */
  wide?: boolean
  className?: string
}

export function FamilyIllustration({ familyCode, familyName = '', showDisc = true, wide = false, className }: Props) {
  const key = resolveFamilyKey(familyCode, familyName)
  if (key === null) {
    return (
      <IllustrationFrame corner="top-left" showDisc={showDisc} wide={wide} className={className}>
        <ParcelObject />
      </IllustrationFrame>
    )
  }
  const composition = COMPOSITIONS[key]
  return (
    <IllustrationFrame corner={composition.corner} showDisc={showDisc} wide={wide} className={className}>
      {composition.objects}
    </IllustrationFrame>
  )
}
