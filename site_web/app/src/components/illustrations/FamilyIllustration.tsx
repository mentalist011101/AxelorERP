import type { ReactNode } from 'react'
import { resolveFamilyKey, type FamilyKey } from './family-art'
import { IllustrationFrame, Placed, type Corner } from './IllustrationFrame'
import {
  BicycleObject,
  BottleObject,
  ChainObject,
  ChairObject,
  FridgeObject,
  ParcelObject,
  PlantObject,
  PlatesObject,
  PotObject,
  SpeakerObject,
  StoveObject,
  StrollerObject,
  TvObject,
  WasherObject,
} from './objects'

// Illustration d'une famille : plusieurs petits objets réunis, comme un rayon.
// Elle sert aux cartes de familles et aux articles dont le type n'est pas reconnu :
// une composition dit « cette famille », pas « cet objet précis ».

type Composition = {
  objects: ReactNode
  corner: Corner
}

const COMPOSITIONS: Record<FamilyKey, Composition> = {
  VEL: {
    corner: 'top-right',
    objects: (
      <>
        <Placed centerX={48} scale={0.68}>
          <BicycleObject />
        </Placed>
        <Placed centerX={98} scale={0.3}>
          <ChainObject />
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
  /** Cadrage 4:3 resserré (tuiles de familles). */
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
