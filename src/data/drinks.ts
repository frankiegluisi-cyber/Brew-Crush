import type { DrinkType } from '../types/game';

export interface DrinkMeta {
  type: DrinkType;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  rimColor: string;
  cardBg: string;
  particleColors: [string, string, string];
  svg: string;
  dataUri: string;
}

export function svgToDataUri(svg: string): string {
  const compact = svg
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(compact)}`;
}

const MATCHA_SVG = `<svg viewBox="8 3 84 94" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-matcha-green" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#48D47D"/>
      <stop offset="54%" stop-color="#1D8A4B"/>
      <stop offset="58%" stop-color="#FAF4E6"/>
      <stop offset="100%" stop-color="#E4D6B8"/>
    </linearGradient>
    <linearGradient id="bc-matcha-glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.52"/>
      <stop offset="30%" stop-color="#FFFFFF" stop-opacity="0.06"/>
      <stop offset="85%" stop-color="#FFFFFF" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.05"/>
    </linearGradient>
  </defs>
  <path d="M56 32 L63 10 L81 7" fill="none" stroke="#0F4726" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M56 32 L63 10 L81 7" fill="none" stroke="#75F2A3" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  <ellipse cx="50" cy="92.5" rx="23" ry="4.2" fill="#07180E" fill-opacity="0.4"/>
  <path d="M22 30 L78 30 L70 88 C69.5 91.2 65 93 50 93 C35 93 30.5 91.2 30 88 Z" fill="url(#bc-matcha-green)" stroke="#0E3E22" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M26.2 58 Q39 50 50 57 T73.8 56 L71 77 Q50 82 29 77 Z" fill="#FBF6EA" fill-opacity="0.92"/>
  <path d="M28 66 Q41 61 51 67 T72 65" fill="none" stroke="#29A35B" stroke-width="2.4" stroke-opacity="0.5"/>
  <rect x="32" y="36" width="13" height="11.5" rx="2.8" transform="rotate(-12 38 41)" fill="#E4FFED" fill-opacity="0.78" stroke="#FFFFFF" stroke-width="1.6"/>
  <rect x="49" y="38" width="13.5" height="11.5" rx="2.8" transform="rotate(10 55 43)" fill="#E4FFED" fill-opacity="0.72" stroke="#FFFFFF" stroke-width="1.6"/>
  <rect x="42" y="47" width="10.5" height="9.5" rx="2.2" transform="rotate(18 47 51)" fill="#FFFFFF" fill-opacity="0.58"/>
  <ellipse cx="50" cy="30" rx="28" ry="6" fill="#63DF8F" stroke="#0E3E22" stroke-width="2.8"/>
  <ellipse cx="50" cy="30" rx="21" ry="3.4" fill="#A6FBC2" fill-opacity="0.62"/>
  <path d="M19 28 C19 24 81 24 81 28 C81 32.5 19 32.5 19 28 Z" fill="#ECFFF2" fill-opacity="0.32" stroke="#0E3E22" stroke-width="2.4"/>
  <path d="M28 35 L33 85 L41 86 L37 35 Z" fill="url(#bc-matcha-glass)"/>
  <path d="M50 67 C57 67 60 72 57.5 77.5 C52 78.5 47.5 74 50 67 Z" fill="#187841" fill-opacity="0.88"/>
</svg>`;

const CARAMEL_SVG = `<svg viewBox="8 3 84 94" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-caramel-body" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FBD08A"/>
      <stop offset="50%" stop-color="#DE8B36"/>
      <stop offset="100%" stop-color="#9A4D14"/>
    </linearGradient>
    <linearGradient id="bc-caramel-whip" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#F5E2C0"/>
    </linearGradient>
  </defs>
  <path d="M51 22 L55 6" stroke="#6E3009" stroke-width="7" stroke-linecap="round"/>
  <path d="M51 22 L55 6" stroke="#FFD175" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="50" cy="93" rx="22" ry="4" fill="#240E03" fill-opacity="0.4"/>
  <path d="M21 41 C21 16 79 16 79 41 Z" fill="#FFF8EB" fill-opacity="0.36" stroke="#5A2809" stroke-width="2.8"/>
  <path d="M29 41 C26 33 35 30 37 26 C38 20 48 16 54 14 C53 20 62 21 63 27 C68 29 73 35 70 41 Z" fill="url(#bc-caramel-whip)" stroke="#B08454" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M35 36 Q44 27 50 34 T64 31" fill="none" stroke="#C65F0E" stroke-width="3.4" stroke-linecap="round"/>
  <path d="M42 23 Q50 28 58 23" fill="none" stroke="#DF7B1B" stroke-width="2.8" stroke-linecap="round"/>
  <path d="M23 42 L77 42 L69.5 89 C69 92 63.5 93.5 50 93.5 C36.5 93.5 31 92 30.5 89 Z" fill="url(#bc-caramel-body)" stroke="#4E2307" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M26 52 Q42 45 55 55 T74 53" fill="none" stroke="#853506" stroke-width="4.4" stroke-linecap="round" stroke-opacity="0.78"/>
  <path d="M28 67 Q45 74 59 64 T72 70" fill="none" stroke="#722B04" stroke-width="4" stroke-linecap="round" stroke-opacity="0.76"/>
  <path d="M31 80 Q48 75 67 82" fill="none" stroke="#FFEBBE" stroke-width="2.8" stroke-linecap="round" stroke-opacity="0.65"/>
  <rect x="18" y="38" width="64" height="6.8" rx="3.4" fill="#FFF9EE" stroke="#4E2307" stroke-width="2.6"/>
  <path d="M28 33 C29 24 37 20 44 19" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-opacity="0.82"/>
  <path d="M30 48 L34 85" stroke="#FFFFFF" stroke-width="3.8" stroke-linecap="round" stroke-opacity="0.4"/>
</svg>`;

const BERRY_SVG = `<svg viewBox="9 5 82 91" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-berry-juice" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FF6B9B"/>
      <stop offset="50%" stop-color="#E0215D"/>
      <stop offset="100%" stop-color="#870B37"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="92" rx="23" ry="4.2" fill="#240410" fill-opacity="0.4"/>
  <path d="M61 32 L73 9" stroke="#6E0A2F" stroke-width="7" stroke-linecap="round"/>
  <path d="M61 32 L73 9" stroke="#FFC2D2" stroke-width="3" stroke-dasharray="4.2 3.2" stroke-linecap="round"/>
  <path d="M36 28 C23 22 24 11 37 13 C45 15 45 24 36 28 Z" fill="#32B266" stroke="#104425" stroke-width="2.2"/>
  <path d="M40 27 C42 14 54 12 55 21 C55 28 46 31 40 27 Z" fill="#52D686" stroke="#104425" stroke-width="2.2"/>
  <path d="M20 33 C20 33 19 67 26 82 C30 90 38.5 93 50 93 C61.5 93 70 90 74 82 C81 67 80 33 80 33 Z" fill="url(#bc-berry-juice)" stroke="#4E0721" stroke-width="3.2" stroke-linejoin="round"/>
  <ellipse cx="50" cy="33" rx="30" ry="6.6" fill="#FF8FB3" stroke="#4E0721" stroke-width="2.8"/>
  <ellipse cx="50" cy="33" rx="22" ry="3.5" fill="#FFD9E6" fill-opacity="0.58"/>
  <rect x="29" y="42" width="13" height="11.5" rx="3" transform="rotate(14 35 47)" fill="#FFE6EE" fill-opacity="0.52" stroke="#FFFFFF" stroke-width="1.4"/>
  <rect x="53" y="45" width="13" height="11.5" rx="3" transform="rotate(-16 59 50)" fill="#FFE6EE" fill-opacity="0.46" stroke="#FFFFFF" stroke-width="1.4"/>
  <g>
    <circle cx="42.5" cy="64" r="7" fill="#3F0722" stroke="#FFA8C3" stroke-width="1.5"/>
    <circle cx="40.5" cy="62" r="2" fill="#8C1D50"/>
    <circle cx="45" cy="65" r="1.7" fill="#8C1D50"/>
    <circle cx="60.5" cy="70" r="6.2" fill="#36051C" stroke="#FF94B5" stroke-width="1.4"/>
    <circle cx="59" cy="68.5" r="1.7" fill="#8C1D50"/>
    <circle cx="35.5" cy="77" r="5" fill="#4B092A" stroke="#FFC2D4" stroke-width="1.2"/>
  </g>
  <circle cx="52" cy="80" r="2.4" fill="#FFE0EB" fill-opacity="0.85"/>
  <circle cx="48" cy="53" r="2" fill="#FFE0EB" fill-opacity="0.78"/>
  <circle cx="67" cy="57" r="2.2" fill="#FFE0EB" fill-opacity="0.78"/>
  <path d="M25.5 42 C24.5 59 28 74 33.5 82" fill="none" stroke="#FFFFFF" stroke-width="3.8" stroke-linecap="round" stroke-opacity="0.48"/>
</svg>`;

const COLDBREW_SVG = `<svg viewBox="10 11 80 86" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-coldbrew-coffee" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8C5436"/>
      <stop offset="30%" stop-color="#4F2A18"/>
      <stop offset="100%" stop-color="#241108"/>
    </linearGradient>
    <linearGradient id="bc-coldbrew-foam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#EED8B8"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="92.5" rx="24" ry="4.2" fill="#0B0502" fill-opacity="0.48"/>
  <path d="M23 22 L77 22 L74.5 87 C74.5 91 66.5 93 50 93 C33.5 93 25.5 91 25.5 87 Z" fill="url(#bc-coldbrew-coffee)" stroke="#190A04" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M23.5 23 L76.5 23 L75.6 42 C68 46 63 37 56 45 C48 52 40 38 34 46 C28.5 50 26 44 24.5 40 Z" fill="url(#bc-coldbrew-foam)"/>
  <path d="M35 44 C34 55 38.5 60 36.5 67" fill="none" stroke="#F0D8B8" stroke-width="3.4" stroke-linecap="round" stroke-opacity="0.72"/>
  <path d="M55 43 C57.5 54 52 59 55 69" fill="none" stroke="#E8C9A2" stroke-width="3.6" stroke-linecap="round" stroke-opacity="0.66"/>
  <path d="M65 42 C66.5 51 63 55 64 61" fill="none" stroke="#F0D8B8" stroke-width="2.8" stroke-linecap="round" stroke-opacity="0.54"/>
  <ellipse cx="50" cy="22" rx="27" ry="6.2" fill="#FFFDF9" stroke="#190A04" stroke-width="2.8"/>
  <circle cx="44" cy="21.5" r="1.6" fill="#6F4229"/>
  <circle cx="52" cy="20.5" r="1.4" fill="#6F4229"/>
  <circle cx="57" cy="23.5" r="1.5" fill="#6F4229"/>
  <circle cx="48.5" cy="24" r="1.3" fill="#8C5638"/>
  <path d="M27 81 C35 86 65 86 73 81 L73 86.5 C73 90 64 92 50 92 C36 92 27 90 27 86.5 Z" fill="#E6C9A8" fill-opacity="0.34"/>
  <path d="M30 30 L31.5 83" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-opacity="0.42"/>
  <path d="M69 34 L68 77" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-opacity="0.28"/>
</svg>`;

const PUMPKIN_SVG = `<svg viewBox="8 1 84 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-pumpkin-cup" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FF9136"/>
      <stop offset="52%" stop-color="#EB6515"/>
      <stop offset="100%" stop-color="#B54107"/>
    </linearGradient>
    <linearGradient id="bc-pumpkin-sleeve" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#E2BD90"/>
      <stop offset="50%" stop-color="#CCA06B"/>
      <stop offset="100%" stop-color="#A17442"/>
    </linearGradient>
  </defs>
  <path d="M39 16 C36 11 42 9 40 4" fill="none" stroke="#FFE9CC" stroke-width="2.8" stroke-linecap="round" stroke-opacity="0.88"/>
  <path d="M51 15 C48 10 54 8 52 3" fill="none" stroke="#FFE9CC" stroke-width="2.8" stroke-linecap="round" stroke-opacity="0.92"/>
  <path d="M63 16 C60 11 66 9 64 5" fill="none" stroke="#FFE9CC" stroke-width="2.6" stroke-linecap="round" stroke-opacity="0.82"/>
  <ellipse cx="50" cy="93" rx="21" ry="4" fill="#240C02" fill-opacity="0.4"/>
  <path d="M23 32 L77 32 L69.5 89 C69 92 63.5 93 50 93 C36.5 93 31 92 30.5 89 Z" fill="url(#bc-pumpkin-cup)" stroke="#4E1C04" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M25.6 50 L74.4 50 L71.6 74 L28.4 74 Z" fill="url(#bc-pumpkin-sleeve)" stroke="#4E1C04" stroke-width="2.6" stroke-linejoin="round"/>
  <line x1="35" y1="51" x2="36.8" y2="73" stroke="#85592D" stroke-width="1.4" stroke-opacity="0.55"/>
  <line x1="65" y1="51" x2="63.2" y2="73" stroke="#85592D" stroke-width="1.4" stroke-opacity="0.55"/>
  <circle cx="50" cy="62" r="9" fill="#FFF7EB" stroke="#6E2D08" stroke-width="1.8"/>
  <path d="M50 56 C55 56 56.8 60.5 55.6 64.8 C54.5 67 51.8 68 50 67.4 C48.2 68 45.5 67 44.4 64.8 C43.2 60.5 45 56 50 56 Z" fill="#EB6515"/>
  <path d="M50 56 L51.8 53" stroke="#286E3B" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M19 26.5 L81 26.5 L79 33.5 L21 33.5 Z" fill="#FFF9F0" stroke="#4E1C04" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M24.5 26.5 L28 19 L72 19 L75.5 26.5 Z" fill="#F6E8D4" stroke="#4E1C04" stroke-width="2.6" stroke-linejoin="round"/>
  <circle cx="38" cy="23" r="1.2" fill="#A04512"/>
  <circle cx="46" cy="22" r="1.1" fill="#A04512"/>
  <circle cx="55" cy="23" r="1.3" fill="#A04512"/>
  <circle cx="62" cy="22" r="1.1" fill="#A04512"/>
  <path d="M29.5 36 L33 84" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round" stroke-opacity="0.34"/>
</svg>`;

const VANILLA_SVG = `<svg viewBox="9 8 82 89" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-vanilla-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E4F5FF"/>
      <stop offset="42%" stop-color="#8FD0FA"/>
      <stop offset="68%" stop-color="#489AE0"/>
      <stop offset="100%" stop-color="#2765A6"/>
    </linearGradient>
    <linearGradient id="bc-vanilla-cloud" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#DCF0FF"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="92.5" rx="20" ry="4" fill="#091E33" fill-opacity="0.4"/>
  <path d="M22 33 C23 57 29 75 33 89 C34 92 41 93.5 50 93.5 C59 93.5 66 92 67 89 C71 75 77 57 78 33 Z" fill="url(#bc-vanilla-sky)" stroke="#12365C" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M25.5 57 Q40 51 51 58 T74.5 56 L72.5 68 Q56 72 45 66 T27.5 67 Z" fill="#734224" fill-opacity="0.78"/>
  <path d="M30 73 Q46 78 69.5 73 L67 86 C63 90 37 90 33 86 Z" fill="#F5FBFF" fill-opacity="0.9"/>
  <path d="M20 35 C17 28 24 21 32 22 C35 13 48 11 55 18 C61 13 72 18 73 24 C79.5 24.5 82 31 78 36.5 C72 42 28 42 20 35 Z" fill="url(#bc-vanilla-cloud)" stroke="#12365C" stroke-width="2.8" stroke-linejoin="round"/>
  <path d="M40 26 Q50 20 59 27 Q52 33 44 29" fill="none" stroke="#7A4826" stroke-width="2.8" stroke-linecap="round"/>
  <circle cx="32" cy="30" r="1.4" fill="#4E83B0"/>
  <circle cx="66" cy="31" r="1.4" fill="#4E83B0"/>
  <path d="M50 45 L51.8 48.8 L55.6 50.5 L51.8 52.2 L50 56 L48.2 52.2 L44.4 50.5 L48.2 48.8 Z" fill="#FFFFFF" fill-opacity="0.9"/>
  <path d="M27.5 43 C28.5 58 33 74 36.5 85" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" stroke-opacity="0.54"/>
</svg>`;

/**
 * 6 Copyright-free artisanal specialty coffeehouse drinks.
 * Tight viewBoxes + cached SVG data-URIs guarantee crisp 80%+ tile fill
 * and zero duplicate SVG <defs> IDs across the entire DOM.
 */
export const DRINKS: Record<DrinkType, DrinkMeta> = {
  matcha: {
    type: 'matcha',
    name: 'Emerald Matcha',
    shortName: 'Matcha',
    primaryColor: '#2E8B57',
    secondaryColor: '#A7E8B5',
    rimColor: '#5EE693',
    cardBg: 'rgba(26, 98, 57, 0.42)',
    particleColors: ['#34D378', '#A8F5BE', '#FFF8E8'],
    svg: MATCHA_SVG,
    dataUri: svgToDataUri(MATCHA_SVG),
  },

  caramel: {
    type: 'caramel',
    name: 'Caramel Swirl Freeze',
    shortName: 'Caramel',
    primaryColor: '#D9822B',
    secondaryColor: '#F6C270',
    rimColor: '#F8CA71',
    cardBg: 'rgba(176, 102, 24, 0.42)',
    particleColors: ['#F5A642', '#FFE6B3', '#B85A18'],
    svg: CARAMEL_SVG,
    dataUri: svgToDataUri(CARAMEL_SVG),
  },

  berry: {
    type: 'berry',
    name: 'Berry Hibiscus Cooler',
    shortName: 'Hibiscus',
    primaryColor: '#D6285A',
    secondaryColor: '#FF8FAB',
    rimColor: '#FF7FA8',
    cardBg: 'rgba(168, 24, 68, 0.42)',
    particleColors: ['#F23D76', '#FFA6C2', '#FFE0EB'],
    svg: BERRY_SVG,
    dataUri: svgToDataUri(BERRY_SVG),
  },

  coldbrew: {
    type: 'coldbrew',
    name: 'Velvet Cold Brew',
    shortName: 'Cold Brew',
    primaryColor: '#7A4A2F',
    secondaryColor: '#E8CBA5',
    rimColor: '#E5C29B',
    cardBg: 'rgba(112, 72, 46, 0.46)',
    particleColors: ['#A66B47', '#F2DEC2', '#5A311C'],
    svg: COLDBREW_SVG,
    dataUri: svgToDataUri(COLDBREW_SVG),
  },

  pumpkin: {
    type: 'pumpkin',
    name: 'Spiced Pumpkin Cup',
    shortName: 'Pumpkin',
    primaryColor: '#E56717',
    secondaryColor: '#F4A259',
    rimColor: '#FFA454',
    cardBg: 'rgba(186, 76, 14, 0.44)',
    particleColors: ['#FF8229', '#FFCA85', '#C2460A'],
    svg: PUMPKIN_SVG,
    dataUri: svgToDataUri(PUMPKIN_SVG),
  },

  vanilla: {
    type: 'vanilla',
    name: 'Vanilla Cloud Macchiato',
    shortName: 'Cloud',
    primaryColor: '#5DA9E9',
    secondaryColor: '#D6EEFF',
    rimColor: '#8ED3FF',
    cardBg: 'rgba(42, 114, 178, 0.42)',
    particleColors: ['#70C2FF', '#EBF7FF', '#FFFFFF'],
    svg: VANILLA_SVG,
    dataUri: svgToDataUri(VANILLA_SVG),
  },
};

export const DRINK_TYPES: DrinkType[] = [
  'matcha',
  'caramel',
  'berry',
  'coldbrew',
  'pumpkin',
  'vanilla',
];

/** Iridescent Golden Roast Bean (Match-5 straight line special) */
export const GOLDEN_BEAN_SVG = `<svg viewBox="4 4 92 92" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="bc-golden-aura" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF8C9" stop-opacity="0.98"/>
      <stop offset="56%" stop-color="#F7BC2E" stop-opacity="0.52"/>
      <stop offset="100%" stop-color="#F5B82E" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bc-golden-shell" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF6B3"/>
      <stop offset="35%" stop-color="#F8BC2E"/>
      <stop offset="72%" stop-color="#CD7510"/>
      <stop offset="100%" stop-color="#7D3E06"/>
    </linearGradient>
  </defs>
  <circle cx="50" cy="50" r="45" fill="url(#bc-golden-aura)"/>
  <path d="M17 22 L19.5 28 L25.5 30.5 L19.5 33 L17 39 L14.5 33 L8.5 30.5 L14.5 28 Z" fill="#FFF9CE"/>
  <path d="M83 61 L85.2 66 L90.2 68.2 L85.2 70.4 L83 75.4 L80.8 70.4 L75.8 68.2 L80.8 66 Z" fill="#FFF9CE"/>
  <circle cx="80" cy="23" r="3.4" fill="#FFE484"/>
  <circle cx="21" cy="77" r="3" fill="#FFE484"/>
  <g transform="rotate(-24 50 50)">
    <ellipse cx="50" cy="50" rx="28" ry="37" fill="url(#bc-golden-shell)" stroke="#522403" stroke-width="3.4"/>
    <path d="M50 14 C41 32 59 68 50 86" fill="none" stroke="#451C02" stroke-width="5.6" stroke-linecap="round"/>
    <path d="M51.2 16 C43 33 60 66 51.2 84" fill="none" stroke="#FFEF9C" stroke-width="1.9" stroke-linecap="round" stroke-opacity="0.8"/>
    <ellipse cx="37" cy="35" rx="6.5" ry="14" transform="rotate(-10 37 35)" fill="#FFFFFF" fill-opacity="0.54"/>
  </g>
</svg>`;

export const GOLDEN_BEAN_DATA_URI = svgToDataUri(GOLDEN_BEAN_SVG);

/** Frosted Ice Cube target icon */
export const ICE_ICON_SVG = `<svg viewBox="8 8 84 84" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-ice-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#EEFBFF"/>
      <stop offset="48%" stop-color="#9BE2FC"/>
      <stop offset="100%" stop-color="#3F9FD4"/>
    </linearGradient>
  </defs>
  <rect x="13" y="13" width="74" height="74" rx="17" fill="url(#bc-ice-grad)" stroke="#1B5D85" stroke-width="4.2"/>
  <rect x="21" y="21" width="58" height="58" rx="11" fill="#FFFFFF" fill-opacity="0.26" stroke="#FFFFFF" stroke-width="2.2" stroke-opacity="0.78"/>
  <path d="M23 38 L42 21 M54 79 L79 54 M31 67 L67 31" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" stroke-opacity="0.8"/>
  <path d="M50 27 L52.8 34.2 L60 37 L52.8 39.8 L50 47 L47.2 39.8 L40 37 L47.2 34.2 Z" fill="#FFFFFF"/>
</svg>`;

export const ICE_ICON_DATA_URI = svgToDataUri(ICE_ICON_SVG);

export function getTargetIconDataUri(key: DrinkType | 'ice'): string {
  return key === 'ice' ? ICE_ICON_DATA_URI : DRINKS[key].dataUri;
}
