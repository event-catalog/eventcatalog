export type CollectionColor =
  | 'orange'
  | 'blue'
  | 'green'
  | 'pink'
  | 'yellow'
  | 'teal'
  | 'purple'
  | 'red'
  | 'gray'
  | 'cyan'
  | 'sky'
  | 'indigo'
  | 'violet';

export const getColorForCollection = (collection: string): CollectionColor => {
  switch (collection) {
    case 'events':
      return 'orange';
    case 'commands':
      return 'blue';
    case 'queries':
      return 'green';
    case 'flows':
      return 'teal';
    case 'teams':
      return 'gray';
    case 'users':
      return 'gray';
    case 'channels':
      return 'purple';
    case 'ubiquitousLanguages':
      return 'green';
    case 'entities':
      return 'purple';
    case 'domains':
      return 'yellow';
    case 'systems':
      return 'violet';
    case 'agents':
      return 'sky';
    case 'adrs':
      return 'purple';
    case 'proposals':
      return 'yellow';
    case 'services':
      return 'pink';
    case 'data-products':
      return 'cyan';
    case 'containers':
      return 'indigo';
    default:
      return 'gray';
  }
};

export const tailwind500RgbByColor: Record<CollectionColor, string> = {
  orange: '249 115 22',
  blue: '59 130 246',
  green: '34 197 94',
  pink: '236 72 153',
  yellow: '234 179 8',
  teal: '20 184 166',
  purple: '168 85 247',
  red: '239 68 68',
  gray: '107 114 128',
  cyan: '6 182 212',
  sky: '14 165 233',
  indigo: '99 102 241',
  violet: '139 92 246',
};

/**
 * Each colour from Radix's scales (step 9, the palette Vercel's Geist colours are built on), as the visualiser's nodes
 * draw them: for graphs that should match the diagrams. Yellow is Radix's amber (its yellow is lemon), sky its cyan
 */
export const radixRgbByColor: Record<CollectionColor, string> = {
  orange: '247 107 21',
  blue: '0 144 255',
  green: '48 164 108',
  pink: '214 64 159',
  yellow: '255 197 61',
  teal: '18 165 148',
  purple: '142 78 198',
  red: '229 72 77',
  gray: '141 141 141',
  cyan: '0 162 199',
  sky: '0 162 199',
  indigo: '62 99 221',
  violet: '110 86 207',
};

export const collectionTextColorClassByColor: Record<CollectionColor, string> = {
  orange: 'text-orange-500',
  blue: 'text-blue-500',
  green: 'text-green-500',
  pink: 'text-pink-500',
  yellow: 'text-yellow-500',
  teal: 'text-teal-500',
  purple: 'text-purple-500',
  red: 'text-red-500',
  gray: 'text-gray-500',
  cyan: 'text-cyan-500',
  sky: 'text-sky-500',
  indigo: 'text-indigo-500',
  violet: 'text-violet-500',
};

export const getCollectionTextColorClass = (color: string, fallback = 'text-gray-500'): string =>
  collectionTextColorClassByColor[color as CollectionColor] || fallback;
