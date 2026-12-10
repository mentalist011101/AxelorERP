import type { ReactNode } from 'react'
import type { ObjectType } from '../../data/object-types'
import { IllustrationFrame, type Corner } from './IllustrationFrame'
import {
  AirConditionerObject,
  BedObject,
  BicycleObject,
  BottleObject,
  ChainObject,
  ChairObject,
  ChestFreezerObject,
  FanObject,
  FridgeObject,
  GlassesObject,
  IronObject,
  MattressObject,
  PlantObject,
  PlatesObject,
  PotObject,
  SpeakerObject,
  StoveObject,
  StrollerObject,
  TableObject,
  TireObject,
  TvObject,
  WasherObject,
} from './objects'

// Illustration d'un type d'objet précis (« Cuisinière 4 feux » → cuisinière).
// Le type est reconnu dans le nom de l'article : voir data/object-types.ts.

type Drawing = {
  object: ReactNode
  /** Coin du disque décoratif, varié d'un type à l'autre. */
  corner: Corner
}

const OBJECT_DRAWINGS: Record<ObjectType, Drawing> = {
  velo: { object: <BicycleObject />, corner: 'top-right' },
  chaine: { object: <ChainObject />, corner: 'bottom-left' },
  pneu: { object: <TireObject />, corner: 'top-left' },
  refrigerateur: { object: <FridgeObject />, corner: 'bottom-left' },
  congelateur: { object: <ChestFreezerObject />, corner: 'top-right' },
  cuisiniere: { object: <StoveObject />, corner: 'top-right' },
  'machine-a-laver': { object: <WasherObject />, corner: 'bottom-right' },
  climatiseur: { object: <AirConditionerObject />, corner: 'bottom-right' },
  ventilateur: { object: <FanObject />, corner: 'bottom-left' },
  'fer-a-repasser': { object: <IronObject />, corner: 'top-left' },
  televiseur: { object: <TvObject />, corner: 'top-left' },
  enceinte: { object: <SpeakerObject />, corner: 'bottom-right' },
  marmite: { object: <PotObject />, corner: 'bottom-right' },
  assiettes: { object: <PlatesObject />, corner: 'top-left' },
  verres: { object: <GlassesObject />, corner: 'bottom-left' },
  chaise: { object: <ChairObject />, corner: 'top-right' },
  table: { object: <TableObject />, corner: 'bottom-left' },
  lit: { object: <BedObject />, corner: 'top-right' },
  matelas: { object: <MattressObject />, corner: 'top-left' },
  plante: { object: <PlantObject />, corner: 'top-left' },
  poussette: { object: <StrollerObject />, corner: 'bottom-left' },
  biberon: { object: <BottleObject />, corner: 'top-right' },
}

type Props = {
  type: ObjectType
  className?: string
}

export function ObjectIllustration({ type, className }: Props) {
  const drawing = OBJECT_DRAWINGS[type]
  return (
    <IllustrationFrame corner={drawing.corner} className={className}>
      {drawing.object}
    </IllustrationFrame>
  )
}
