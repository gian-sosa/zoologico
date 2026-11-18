/** Centros de los números de Mapa_ilustrado.webp (1672 × 941).
 * Estas coordenadas pertenecen a la ilustración, no al croquis del catálogo.
 * Ambos rótulos 54 abren el mismo recinto. El 60 no aparece en la imagen.
 */
export const ILLUSTRATED_MAP = {
  src: '/Mapa_ilustrado.webp',
  width: 1672,
  height: 941,
} as const

export const ILLUSTRATED_MAP_POINTS: readonly (readonly [number, number, number])[] = [
  [1, 291, 585], [2, 336, 585], [3, 338, 622], [4, 292, 629],
  [5, 426, 674], [6, 409, 708], [7, 396, 744], [8, 381, 778],
  [9, 337, 796], [10, 447, 783], [11, 480, 667], [12, 545, 672],
  [13, 590, 685], [14, 585, 625], [15, 693, 680], [16, 745, 645],
  [17, 680, 634], [18, 714, 608], [19, 765, 609], [20, 720, 572],
  [21, 775, 574], [22, 785, 537], [23, 827, 534], [24, 805, 485],
  [25, 1188, 585], [26, 1184, 533], [27, 1227, 425], [28, 1306, 291],
  [29, 1302, 245], [30, 1284, 201], [31, 1070, 260], [32, 1005, 162],
  [33, 962, 232], [34, 875, 155], [35, 840, 249], [36, 897, 286],
  [37, 850, 305], [38, 848, 385], [39, 849, 438], [40, 899, 382],
  [41, 715, 264], [42, 717, 300], [43, 716, 339], [44, 662, 335],
  [45, 602, 350], [46, 597, 312], [47, 661, 274], [48, 583, 264],
  [49, 599, 205], [50, 518, 210], [51, 463, 232], [52, 450, 275],
  [53, 448, 329], [54, 450, 373], [54, 430, 499],
  [59, 545, 409], [61, 441, 418],
]

export function illustratedMapPoint(n: number) {
  return ILLUSTRATED_MAP_POINTS.find(([number]) => number === n)
}
