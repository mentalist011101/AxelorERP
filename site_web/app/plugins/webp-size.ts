// Lecture des dimensions d'une image WebP au build, sans bibliothèque : il suffit de lire
// l'en-tête du fichier. Le site peut ainsi déclarer width et height sur chaque <img>
// (pas de saut de mise en page) et décrire chaque taille dans srcset.
//
// Format (https://developers.google.com/speed/webp/docs/riff_container) :
// « RIFF » + taille + « WEBP », puis un premier bloc dont le nom dit le codage :
// - « VP8 » (avec perte) : largeur et hauteur sur 14 bits, aux octets 26 et 28 ;
// - « VP8L » (sans perte) : largeur - 1 et hauteur - 1 sur 14 bits, à partir de l'octet 21 ;
// - « VP8X » (étendu) : largeur - 1 et hauteur - 1 sur 24 bits, aux octets 24 et 27.

import fs from 'node:fs'

export type ImageSize = { width: number; height: number }

/** Nombre de 24 bits rangé « petit-boutiste » (octet de poids faible en premier). */
function readUint24(buffer: Buffer, offset: number): number {
  const low = buffer[offset] ?? 0
  const middle = buffer[offset + 1] ?? 0
  const high = buffer[offset + 2] ?? 0
  return low + middle * 256 + high * 65536
}

function readLossySize(buffer: Buffer): ImageSize {
  const width = buffer.readUInt16LE(26) & 0x3fff
  const height = buffer.readUInt16LE(28) & 0x3fff
  return { width, height }
}

function readLosslessSize(buffer: Buffer): ImageSize {
  // Les 28 bits qui suivent la signature 0x2F : 14 bits de largeur - 1, puis 14 de hauteur - 1.
  const bits = buffer.readUInt32LE(21)
  const width = (bits & 0x3fff) + 1
  const height = ((bits >> 14) & 0x3fff) + 1
  return { width, height }
}

function readExtendedSize(buffer: Buffer): ImageSize {
  const width = readUint24(buffer, 24) + 1
  const height = readUint24(buffer, 27) + 1
  return { width, height }
}

/** Dimensions d'un fichier WebP, ou null si le fichier n'est pas un WebP lisible. */
export function readWebpSize(file: string): ImageSize | null {
  const buffer = Buffer.alloc(30)
  const handle = fs.openSync(file, 'r')
  const bytesRead = fs.readSync(handle, buffer, 0, 30, 0)
  fs.closeSync(handle)
  if (bytesRead < 30) {
    return null
  }
  const isRiff = buffer.toString('ascii', 0, 4) === 'RIFF'
  const isWebp = buffer.toString('ascii', 8, 12) === 'WEBP'
  if (!isRiff || !isWebp) {
    return null
  }
  const chunkName = buffer.toString('ascii', 12, 16)
  if (chunkName === 'VP8 ') {
    return readLossySize(buffer)
  }
  if (chunkName === 'VP8L') {
    return readLosslessSize(buffer)
  }
  if (chunkName === 'VP8X') {
    return readExtendedSize(buffer)
  }
  return null
}
