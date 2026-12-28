import type { DrinkType } from '../types/game';
import {
  DRINKS,
  ICE_ICON_DATA_URI,
  svgToDataUri,
  type DrinkMeta,
} from './drinks';

export type DrinkSetId = 'morning' | 'iced' | 'seasonal' | 'artisan' | 'midnight';

export const DRINK_SET_LABELS: Record<DrinkSetId, string> = {
  morning: 'Morning Classics',
  iced: 'Iced Bar',
  seasonal: 'Seasonal Roasts',
  artisan: 'Artisan Reserve',
  midnight: 'Midnight Espresso Bar',
};

const VALID_DRINK_SET_IDS = new Set<DrinkSetId>([
  'morning',
  'iced',
  'seasonal',
  'artisan',
  'midnight',
]);

export function isValidDrinkSetId(id?: string): id is DrinkSetId {
  return typeof id === 'string' && VALID_DRINK_SET_IDS.has(id as DrinkSetId);
}

export function getDrinkSetIdForLevel(levelId: number, explicitSet?: string): DrinkSetId {
  if (isValidDrinkSetId(explicitSet)) return explicitSet;
  if (levelId >= 1 && levelId <= 4) return 'morning';
  if (levelId >= 5 && levelId <= 8) return 'iced';
  if (levelId >= 9 && levelId <= 12) return 'seasonal';
  if (levelId >= 13 && levelId <= 16) return 'artisan';
  if (levelId >= 17 && levelId <= 20) return 'midnight';
  return 'morning';
}

// ==================== ERA 2: ICED BAR (TALL CHILLED GLASSES & FROST) ====================

const ICED_MATCHA_SVG = `<svg viewBox="10 3 80 94" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-iced-matcha-body" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#60EE98"/>
      <stop offset="48%" stop-color="#1E8E4E"/>
      <stop offset="56%" stop-color="#F7F5EA"/>
      <stop offset="100%" stop-color="#D2E8D8"/>
    </linearGradient>
  </defs>
  <path d="M58 24 L67 6 L82 4" fill="none" stroke="#0C3F21" stroke-width="7" stroke-linecap="round"/>
  <path d="M58 24 L67 6 L82 4" fill="none" stroke="#92FFBA" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="50" cy="93" rx="20" ry="3.8" fill="#07180E" fill-opacity="0.4"/>
  <path d="M26 22 L74 22 L68 89 C67.5 92 61 93 50 93 C39 93 32.5 92 32 89 Z" fill="url(#bc-iced-matcha-body)" stroke="#0D3A1F" stroke-width="3.2" stroke-linejoin="round"/>
  <rect x="33" y="28" width="13" height="12" rx="3" transform="rotate(-10 39 34)" fill="#E9FFF1" fill-opacity="0.82" stroke="#FFFFFF" stroke-width="1.5"/>
  <rect x="51" y="30" width="13" height="12" rx="3" transform="rotate(14 57 36)" fill="#E9FFF1" fill-opacity="0.76" stroke="#FFFFFF" stroke-width="1.5"/>
  <ellipse cx="50" cy="22" rx="24" ry="5.2" fill="#82F5AD" stroke="#0D3A1F" stroke-width="2.6"/>
  <path d="M32 62 Q45 55 55 61 T70 59 L68 84 Q50 88 33 84 Z" fill="#FFFFFF" fill-opacity="0.72"/>
  <circle cx="50" cy="72" r="5.5" fill="#1C7C45"/>
</svg>`;

const ICED_CARAMEL_SVG = `<svg viewBox="10 3 80 94" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-iced-caramel-body" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFE0A3"/>
      <stop offset="45%" stop-color="#E68B2E"/>
      <stop offset="100%" stop-color="#8F430F"/>
    </linearGradient>
  </defs>
  <path d="M52 20 L57 5" stroke="#5E2806" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M52 20 L57 5" stroke="#FFD685" stroke-width="2.8" stroke-linecap="round"/>
  <ellipse cx="50" cy="93" rx="20" ry="3.8" fill="#240E03" fill-opacity="0.4"/>
  <path d="M25 26 L75 26 L68 89 C67.5 92 61 93 50 93 C39 93 32.5 92 32 89 Z" fill="url(#bc-iced-caramel-body)" stroke="#4A1F06" stroke-width="3.2" stroke-linejoin="round"/>
  <rect x="33" y="33" width="12" height="12" rx="3" transform="rotate(-14 39 39)" fill="#FFF4DE" fill-opacity="0.78" stroke="#FFFFFF" stroke-width="1.4"/>
  <rect x="52" y="36" width="12" height="12" rx="3" transform="rotate(11 58 42)" fill="#FFF4DE" fill-opacity="0.72" stroke="#FFFFFF" stroke-width="1.4"/>
  <path d="M29 56 Q44 48 56 57 T71 54" fill="none" stroke="#7A2D05" stroke-width="4.2" stroke-linecap="round"/>
  <path d="M31 72 Q46 78 69 68" fill="none" stroke="#6B2503" stroke-width="3.8" stroke-linecap="round"/>
  <ellipse cx="50" cy="26" rx="25" ry="5.5" fill="#FFF7E6" stroke="#4A1F06" stroke-width="2.6"/>
</svg>`;

const ICED_BERRY_SVG = `<svg viewBox="10 4 80 93" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-iced-berry-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FF85AE"/>
      <stop offset="52%" stop-color="#DC1E5C"/>
      <stop offset="100%" stop-color="#78082E"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="93" rx="20" ry="3.8" fill="#240410" fill-opacity="0.4"/>
  <path d="M62 24 L74 6" stroke="#5E0826" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M62 24 L74 6" stroke="#FFD1E0" stroke-width="2.8" stroke-dasharray="4 3" stroke-linecap="round"/>
  <path d="M25 25 L75 25 L69 89 C68.5 92 61 93 50 93 C39 93 31.5 92 31 89 Z" fill="url(#bc-iced-berry-grad)" stroke="#49061E" stroke-width="3.2" stroke-linejoin="round"/>
  <rect x="31" y="34" width="13" height="12" rx="3" transform="rotate(10 37 40)" fill="#FFEAF1" fill-opacity="0.65" stroke="#FFFFFF" stroke-width="1.4"/>
  <rect x="52" y="35" width="13" height="12" rx="3" transform="rotate(-12 58 41)" fill="#FFEAF1" fill-opacity="0.6" stroke="#FFFFFF" stroke-width="1.4"/>
  <circle cx="43" cy="65" r="6.5" fill="#420620" stroke="#FFB3CA" stroke-width="1.4"/>
  <circle cx="59" cy="72" r="5.5" fill="#360419" stroke="#FFA3BF" stroke-width="1.4"/>
  <ellipse cx="50" cy="25" rx="25" ry="5.5" fill="#FFA6C4" stroke="#49061E" stroke-width="2.6"/>
</svg>`;

const ICED_COLDBREW_SVG = `<svg viewBox="10 6 80 91" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-iced-coldbrew-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#9B6242"/>
      <stop offset="35%" stop-color="#4A2615"/>
      <stop offset="100%" stop-color="#1E0E06"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="93" rx="22" ry="3.8" fill="#0B0502" fill-opacity="0.48"/>
  <path d="M24 20 L76 20 L72 88 C71.5 91.5 64 93 50 93 C36 93 28.5 91.5 28 88 Z" fill="url(#bc-iced-coldbrew-grad)" stroke="#170903" stroke-width="3.2" stroke-linejoin="round"/>
  <rect x="31" y="29" width="14" height="13" rx="3" transform="rotate(-12 38 35)" fill="#E9D6C0" fill-opacity="0.72" stroke="#FFF8EE" stroke-width="1.5"/>
  <rect x="52" y="31" width="14" height="13" rx="3" transform="rotate(14 59 37)" fill="#E9D6C0" fill-opacity="0.66" stroke="#FFF8EE" stroke-width="1.5"/>
  <path d="M28 50 Q42 44 54 52 T72 49" fill="none" stroke="#F0D8B8" stroke-width="3.2" stroke-opacity="0.78"/>
  <ellipse cx="50" cy="20" rx="26" ry="5.6" fill="#FBF5EB" stroke="#170903" stroke-width="2.6"/>
</svg>`;

const ICED_PUMPKIN_SVG = `<svg viewBox="10 4 80 93" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-iced-pumpkin-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFA64D"/>
      <stop offset="50%" stop-color="#E86214"/>
      <stop offset="100%" stop-color="#9E3705"/>
    </linearGradient>
  </defs>
  <path d="M51 20 L55 5" stroke="#5A2003" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M51 20 L55 5" stroke="#FFE0B2" stroke-width="2.8" stroke-linecap="round"/>
  <ellipse cx="50" cy="93" rx="20" ry="3.8" fill="#240C02" fill-opacity="0.4"/>
  <path d="M25 25 L75 25 L68 89 C67.5 92 61 93 50 93 C39 93 32.5 92 32 89 Z" fill="url(#bc-iced-pumpkin-grad)" stroke="#4A1A03" stroke-width="3.2" stroke-linejoin="round"/>
  <rect x="33" y="33" width="12" height="11.5" rx="3" transform="rotate(-10 39 38)" fill="#FFF2E2" fill-opacity="0.74" stroke="#FFFFFF" stroke-width="1.4"/>
  <rect x="52" y="35" width="12" height="11.5" rx="3" transform="rotate(12 58 40)" fill="#FFF2E2" fill-opacity="0.7" stroke="#FFFFFF" stroke-width="1.4"/>
  <circle cx="50" cy="64" r="8.5" fill="#FFF6EA" stroke="#6E2D08" stroke-width="1.6"/>
  <path d="M50 58 C54 58 55.5 62 54.5 66 C53.5 68 51 68.5 50 68 C49 68.5 46.5 68 45.5 66 C44.5 62 46 58 50 58 Z" fill="#EB6515"/>
  <ellipse cx="50" cy="25" rx="25" ry="5.4" fill="#FFF6E8" stroke="#4A1A03" stroke-width="2.6"/>
</svg>`;

const ICED_VANILLA_SVG = `<svg viewBox="10 4 80 93" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-iced-vanilla-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E5F6FF"/>
      <stop offset="45%" stop-color="#84CBFA"/>
      <stop offset="100%" stop-color="#225F9E"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="93" rx="20" ry="3.8" fill="#091E33" fill-opacity="0.4"/>
  <path d="M25 26 L75 26 L68 89 C67.5 92 61 93 50 93 C39 93 32.5 92 32 89 Z" fill="url(#bc-iced-vanilla-grad)" stroke="#12365C" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M28 54 Q43 48 53 55 T72 53 L70 66 Q55 70 43 64 T29 65 Z" fill="#6E3E22" fill-opacity="0.78"/>
  <rect x="33" y="34" width="12" height="11" rx="3" transform="rotate(-12 39 39)" fill="#FFFFFF" fill-opacity="0.78" stroke="#D8F0FF" stroke-width="1.4"/>
  <rect x="52" y="35" width="12" height="11" rx="3" transform="rotate(10 58 40)" fill="#FFFFFF" fill-opacity="0.74" stroke="#D8F0FF" stroke-width="1.4"/>
  <path d="M22 28 C20 21 28 16 36 18 C40 11 52 10 58 16 C65 13 76 18 76 26 C70 32 30 32 22 28 Z" fill="#FFFFFF" stroke="#12365C" stroke-width="2.4"/>
</svg>`;

// ==================== ERA 3: SEASONAL ROASTS (WARM CERAMIC MUGS) ====================

const SEASONAL_MATCHA_SVG = `<svg viewBox="6 8 88 86" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-seasonal-matcha-mug" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4AD482"/>
      <stop offset="100%" stop-color="#196E3C"/>
    </linearGradient>
  </defs>
  <path d="M70 42 C85 42 86 68 68 70" fill="none" stroke="#124C29" stroke-width="7" stroke-linecap="round"/>
  <path d="M70 42 C85 42 86 68 68 70" fill="none" stroke="#62E094" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="46" cy="88" rx="24" ry="4" fill="#07180E" fill-opacity="0.4"/>
  <path d="M20 32 L72 32 L68 78 C67 86 58 89 46 89 C34 89 25 86 24 78 Z" fill="url(#bc-seasonal-matcha-mug)" stroke="#0D3B20" stroke-width="3.2"/>
  <ellipse cx="46" cy="32" rx="26" ry="7" fill="#FAF4E6" stroke="#0D3B20" stroke-width="2.6"/>
  <ellipse cx="46" cy="32" rx="20" ry="4.5" fill="#4AD482"/>
  <path d="M46 29 C51 29 52 33 49 35 C45 36 42 32 46 29 Z" fill="#FFF8EB"/>
  <path d="M36 18 Q33 12 38 7" fill="none" stroke="#FFF4DF" stroke-width="2.4" stroke-linecap="round" stroke-opacity="0.8"/>
  <path d="M54 17 Q51 11 56 6" fill="none" stroke="#FFF4DF" stroke-width="2.4" stroke-linecap="round" stroke-opacity="0.8"/>
</svg>`;

const SEASONAL_CARAMEL_SVG = `<svg viewBox="6 8 88 86" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-seasonal-caramel-mug" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F7C572"/>
      <stop offset="100%" stop-color="#A65214"/>
    </linearGradient>
  </defs>
  <path d="M70 42 C85 42 86 68 68 70" fill="none" stroke="#5E2908" stroke-width="7" stroke-linecap="round"/>
  <path d="M70 42 C85 42 86 68 68 70" fill="none" stroke="#F8C87A" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="46" cy="88" rx="24" ry="4" fill="#240E03" fill-opacity="0.4"/>
  <path d="M20 35 L72 35 L68 78 C67 86 58 89 46 89 C34 89 25 86 24 78 Z" fill="url(#bc-seasonal-caramel-mug)" stroke="#4E2307" stroke-width="3.2"/>
  <path d="M25 35 C24 22 36 16 46 15 C56 16 68 22 67 35 Z" fill="#FFF8EA" stroke="#4E2307" stroke-width="2.4"/>
  <path d="M31 30 Q46 21 61 30" fill="none" stroke="#C65F0E" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M30 56 Q46 49 62 56" fill="none" stroke="#FFF2D6" stroke-width="2.8" stroke-linecap="round" stroke-opacity="0.72"/>
</svg>`;

const SEASONAL_BERRY_SVG = `<svg viewBox="6 8 88 86" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-seasonal-berry-mug" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F76496"/>
      <stop offset="100%" stop-color="#8A0B38"/>
    </linearGradient>
  </defs>
  <path d="M70 42 C85 42 86 68 68 70" fill="none" stroke="#4E0721" stroke-width="7" stroke-linecap="round"/>
  <path d="M70 42 C85 42 86 68 68 70" fill="none" stroke="#FF8EB4" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="46" cy="88" rx="24" ry="4" fill="#240410" fill-opacity="0.4"/>
  <path d="M20 33 L72 33 L68 78 C67 86 58 89 46 89 C34 89 25 86 24 78 Z" fill="url(#bc-seasonal-berry-mug)" stroke="#4E0721" stroke-width="3.2"/>
  <ellipse cx="46" cy="33" rx="26" ry="7" fill="#FF9EBF" stroke="#4E0721" stroke-width="2.6"/>
  <circle cx="46" cy="60" r="8" fill="#42061E" stroke="#FFC2D6" stroke-width="1.6"/>
  <path d="M56 29 L68 12" stroke="#8C4820" stroke-width="4.2" stroke-linecap="round"/>
</svg>`;

const SEASONAL_COLDBREW_SVG = `<svg viewBox="6 8 88 86" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-seasonal-coldbrew-mug" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#8C5638"/>
      <stop offset="100%" stop-color="#29140A"/>
    </linearGradient>
  </defs>
  <path d="M70 42 C85 42 86 68 68 70" fill="none" stroke="#190A04" stroke-width="7" stroke-linecap="round"/>
  <path d="M70 42 C85 42 86 68 68 70" fill="none" stroke="#C99A74" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="46" cy="88" rx="24" ry="4" fill="#0B0502" fill-opacity="0.48"/>
  <path d="M20 32 L72 32 L68 78 C67 86 58 89 46 89 C34 89 25 86 24 78 Z" fill="url(#bc-seasonal-coldbrew-mug)" stroke="#190A04" stroke-width="3.2"/>
  <ellipse cx="46" cy="32" rx="26" ry="7" fill="#FFF9F0" stroke="#190A04" stroke-width="2.6"/>
  <path d="M32 56 Q46 64 60 56" fill="none" stroke="#EED8B8" stroke-width="3" stroke-linecap="round"/>
</svg>`;

const SEASONAL_PUMPKIN_SVG = `<svg viewBox="6 8 88 86" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-seasonal-pumpkin-mug" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FF943D"/>
      <stop offset="100%" stop-color="#AD3C06"/>
    </linearGradient>
  </defs>
  <path d="M70 42 C85 42 86 68 68 70" fill="none" stroke="#4E1C04" stroke-width="7" stroke-linecap="round"/>
  <path d="M70 42 C85 42 86 68 68 70" fill="none" stroke="#FFB370" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="46" cy="88" rx="24" ry="4" fill="#240C02" fill-opacity="0.4"/>
  <path d="M20 33 L72 33 L68 78 C67 86 58 89 46 89 C34 89 25 86 24 78 Z" fill="url(#bc-seasonal-pumpkin-mug)" stroke="#4E1C04" stroke-width="3.2"/>
  <ellipse cx="46" cy="33" rx="26" ry="7" fill="#FFF6E8" stroke="#4E1C04" stroke-width="2.6"/>
  <circle cx="46" cy="60" r="9.5" fill="#FFF7EB" stroke="#6E2D08" stroke-width="1.8"/>
  <path d="M46 54 C50.5 54 52 58.5 51 62.5 C50 64.5 47.5 65.5 46 65 C44.5 65.5 42 64.5 41 62.5 C40 58.5 41.5 54 46 54 Z" fill="#EB6515"/>
  <path d="M55 29 L66 11" stroke="#8C4820" stroke-width="4.4" stroke-linecap="round"/>
</svg>`;

const SEASONAL_VANILLA_SVG = `<svg viewBox="6 8 88 86" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-seasonal-vanilla-mug" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#9BD7FF"/>
      <stop offset="100%" stop-color="#225B96"/>
    </linearGradient>
  </defs>
  <path d="M70 42 C85 42 86 68 68 70" fill="none" stroke="#12365C" stroke-width="7" stroke-linecap="round"/>
  <path d="M70 42 C85 42 86 68 68 70" fill="none" stroke="#BCE4FF" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="46" cy="88" rx="24" ry="4" fill="#091E33" fill-opacity="0.4"/>
  <path d="M20 34 L72 34 L68 78 C67 86 58 89 46 89 C34 89 25 86 24 78 Z" fill="url(#bc-seasonal-vanilla-mug)" stroke="#12365C" stroke-width="3.2"/>
  <path d="M22 33 C20 23 30 17 38 19 C42 12 52 12 56 18 C64 16 72 23 70 33 C65 39 27 39 22 33 Z" fill="#FFFFFF" stroke="#12365C" stroke-width="2.4"/>
  <path d="M46 50 L48 55 L53 57 L48 59 L46 64 L44 59 L39 57 L44 55 Z" fill="#FFFFFF"/>
</svg>`;

// ==================== ERA 4: ARTISAN RESERVE (GOLD-RIMMED ROASTERY VESSELS) ====================

const ARTISAN_MATCHA_SVG = `<svg viewBox="8 6 84 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-artisan-matcha-cup" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#5AF09A"/>
      <stop offset="60%" stop-color="#197843"/>
      <stop offset="100%" stop-color="#0D4023"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="89" rx="26" ry="5" fill="#07180E" fill-opacity="0.45"/>
  <ellipse cx="50" cy="86" rx="24" ry="5" fill="#F2D488" stroke="#6E470A" stroke-width="2"/>
  <path d="M22 28 L78 28 C76 62 66 84 50 84 C34 84 24 62 22 28 Z" fill="url(#bc-artisan-matcha-cup)" stroke="#F6C967" stroke-width="3.2"/>
  <ellipse cx="50" cy="28" rx="28" ry="6.5" fill="#A6FBC2" stroke="#F6C967" stroke-width="2.6"/>
  <path d="M44 46 C52 46 57 53 53 60 C46 62 40 55 44 46 Z" fill="#E8FFF0" fill-opacity="0.88"/>
</svg>`;

const ARTISAN_CARAMEL_SVG = `<svg viewBox="8 6 84 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-artisan-caramel-cup" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFE09C"/>
      <stop offset="52%" stop-color="#DE8426"/>
      <stop offset="100%" stop-color="#873D0B"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="89" rx="24" ry="5" fill="#240E03" fill-opacity="0.45"/>
  <ellipse cx="50" cy="86" rx="22" ry="5" fill="#F2D488" stroke="#6E470A" stroke-width="2"/>
  <path d="M24 30 L76 30 C74 64 64 84 50 84 C36 84 26 64 24 30 Z" fill="url(#bc-artisan-caramel-cup)" stroke="#F6C967" stroke-width="3.2"/>
  <path d="M28 48 Q45 40 56 50 T72 48" fill="none" stroke="#6E2804" stroke-width="3.8" stroke-linecap="round"/>
  <path d="M31 64 Q48 70 69 62" fill="none" stroke="#FFF2D1" stroke-width="2.8" stroke-linecap="round"/>
  <ellipse cx="50" cy="30" rx="26" ry="6.2" fill="#FFF8E8" stroke="#F6C967" stroke-width="2.6"/>
</svg>`;

const ARTISAN_BERRY_SVG = `<svg viewBox="8 6 84 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-artisan-berry-cup" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FF78A6"/>
      <stop offset="55%" stop-color="#D11B58"/>
      <stop offset="100%" stop-color="#6E072A"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="89" rx="22" ry="4.5" fill="#240410" fill-opacity="0.45"/>
  <rect x="46" y="64" width="8" height="20" fill="#F2D488" stroke="#6E470A" stroke-width="1.6"/>
  <ellipse cx="50" cy="85" rx="20" ry="4.8" fill="#F2D488" stroke="#6E470A" stroke-width="2"/>
  <path d="M20 28 L80 28 C78 52 66 67 50 67 C34 67 22 52 20 28 Z" fill="url(#bc-artisan-berry-cup)" stroke="#F6C967" stroke-width="3"/>
  <ellipse cx="50" cy="28" rx="30" ry="6.5" fill="#FFB3CC" stroke="#F6C967" stroke-width="2.5"/>
  <circle cx="44" cy="46" r="5.5" fill="#3B051C" stroke="#FFC7DA" stroke-width="1.4"/>
  <circle cx="57" cy="50" r="4.8" fill="#3B051C" stroke="#FFC7DA" stroke-width="1.4"/>
</svg>`;

const ARTISAN_COLDBREW_SVG = `<svg viewBox="8 6 84 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-artisan-coldbrew-cup" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#9A6040"/>
      <stop offset="45%" stop-color="#4A2513"/>
      <stop offset="100%" stop-color="#1C0B04"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="89" rx="24" ry="4.8" fill="#0B0502" fill-opacity="0.48"/>
  <path d="M30 22 L70 22 L76 74 C76.5 82 65 88 50 88 C35 88 23.5 82 24 74 Z" fill="url(#bc-artisan-coldbrew-cup)" stroke="#F6C967" stroke-width="3"/>
  <path d="M27 54 Q44 46 56 56 T73 52" fill="none" stroke="#F2D8B6" stroke-width="3.2" stroke-linecap="round"/>
  <ellipse cx="50" cy="22" rx="20" ry="5" fill="#FFF8EE" stroke="#F6C967" stroke-width="2.4"/>
</svg>`;

const ARTISAN_PUMPKIN_SVG = `<svg viewBox="8 6 84 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-artisan-pumpkin-cup" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFA352"/>
      <stop offset="55%" stop-color="#DF5B10"/>
      <stop offset="100%" stop-color="#8A2D03"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="89" rx="24" ry="5" fill="#240C02" fill-opacity="0.45"/>
  <ellipse cx="50" cy="86" rx="22" ry="5" fill="#F2D488" stroke="#6E470A" stroke-width="2"/>
  <path d="M22 30 L78 30 C75 64 64 84 50 84 C36 84 25 64 22 30 Z" fill="url(#bc-artisan-pumpkin-cup)" stroke="#F6C967" stroke-width="3.2"/>
  <circle cx="50" cy="56" r="9" fill="#FFF6E8" stroke="#6E2D08" stroke-width="1.8"/>
  <path d="M50 50 C54.5 50 56 54.5 55 58.5 C54 60.5 51.5 61.5 50 61 C48.5 61.5 46 60.5 45 58.5 C44 54.5 45.5 50 50 50 Z" fill="#EB6515"/>
  <ellipse cx="50" cy="30" rx="28" ry="6.2" fill="#FFF6E8" stroke="#F6C967" stroke-width="2.6"/>
</svg>`;

const ARTISAN_VANILLA_SVG = `<svg viewBox="8 6 84 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-artisan-vanilla-cup" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#D4F0FF"/>
      <stop offset="50%" stop-color="#60B2F0"/>
      <stop offset="100%" stop-color="#1C528E"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="89" rx="22" ry="4.5" fill="#091E33" fill-opacity="0.45"/>
  <rect x="46" y="64" width="8" height="20" fill="#F2D488" stroke="#6E470A" stroke-width="1.6"/>
  <ellipse cx="50" cy="85" rx="20" ry="4.8" fill="#F2D488" stroke="#6E470A" stroke-width="2"/>
  <path d="M20 30 L80 30 C77 54 65 67 50 67 C35 67 23 54 20 30 Z" fill="url(#bc-artisan-vanilla-cup)" stroke="#F6C967" stroke-width="3"/>
  <path d="M22 29 C20 20 30 14 38 16 C42 10 54 10 58 16 C66 14 76 20 74 29 C68 35 28 35 22 29 Z" fill="#FFFFFF" stroke="#F6C967" stroke-width="2.2"/>
  <path d="M50 42 L52 47 L57 49 L52 51 L50 56 L48 51 L43 49 L48 47 Z" fill="#FFFFFF"/>
</svg>`;

// ==================== ERA 5: MIDNIGHT ESPRESSO BAR (DARK ROAST & NEON GOLD) ====================

const MIDNIGHT_MATCHA_SVG = `<svg viewBox="8 6 84 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-midnight-matcha-glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#4FFFB0"/>
      <stop offset="48%" stop-color="#137A52"/>
      <stop offset="100%" stop-color="#091C19"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="89" rx="23" ry="4.5" fill="#05080C" fill-opacity="0.65"/>
  <path d="M24 26 L76 26 L69 86 C68.5 89 61 91 50 91 C39 91 31.5 89 31 86 Z" fill="url(#bc-midnight-matcha-glass)" stroke="#F6C967" stroke-width="3"/>
  <ellipse cx="50" cy="26" rx="26" ry="5.8" fill="#172326" stroke="#FFE07D" stroke-width="2.4"/>
  <ellipse cx="50" cy="26" rx="19" ry="3.4" fill="#63F7B8"/>
  <path d="M31 54 Q46 47 56 55 T70 53" fill="none" stroke="#FFE07D" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="50" cy="69" r="6" fill="#0D2620" stroke="#7BFFCA" stroke-width="1.6"/>
</svg>`;

const MIDNIGHT_CARAMEL_SVG = `<svg viewBox="8 6 84 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-midnight-caramel-glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFE082"/>
      <stop offset="48%" stop-color="#C86D19"/>
      <stop offset="100%" stop-color="#21100A"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="89" rx="23" ry="4.5" fill="#05080C" fill-opacity="0.65"/>
  <path d="M24 28 L76 28 L69 86 C68.5 89 61 91 50 91 C39 91 31.5 89 31 86 Z" fill="url(#bc-midnight-caramel-glass)" stroke="#F6C967" stroke-width="3"/>
  <path d="M28 49 Q45 41 56 51 T72 48" fill="none" stroke="#FFE69E" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M31 68 Q48 75 69 66" fill="none" stroke="#F6C967" stroke-width="2.6" stroke-linecap="round"/>
  <ellipse cx="50" cy="28" rx="26" ry="5.8" fill="#2A1810" stroke="#FFE07D" stroke-width="2.4"/>
  <ellipse cx="50" cy="28" rx="18" ry="3.2" fill="#F8C864"/>
</svg>`;

const MIDNIGHT_BERRY_SVG = `<svg viewBox="8 6 84 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-midnight-berry-glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FF6EA8"/>
      <stop offset="52%" stop-color="#9E1148"/>
      <stop offset="100%" stop-color="#1E0718"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="89" rx="22" ry="4.5" fill="#05080C" fill-opacity="0.65"/>
  <rect x="46" y="64" width="8" height="19" fill="#F6C967" stroke="#4D2E05" stroke-width="1.6"/>
  <ellipse cx="50" cy="84" rx="20" ry="4.6" fill="#F6C967" stroke="#4D2E05" stroke-width="2"/>
  <path d="M20 28 L80 28 C77 52 66 66 50 66 C34 66 23 52 20 28 Z" fill="url(#bc-midnight-berry-glass)" stroke="#FFE07D" stroke-width="3"/>
  <ellipse cx="50" cy="28" rx="30" ry="6.2" fill="#280D22" stroke="#FFE07D" stroke-width="2.4"/>
  <circle cx="43" cy="46" r="5" fill="#FFE07D" stroke="#4D2E05" stroke-width="1.4"/>
  <circle cx="57" cy="50" r="4.5" fill="#FF9AC2" stroke="#4D2E05" stroke-width="1.4"/>
</svg>`;

const MIDNIGHT_COLDBREW_SVG = `<svg viewBox="8 6 84 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-midnight-coldbrew-glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7A4B31"/>
      <stop offset="42%" stop-color="#28140C"/>
      <stop offset="100%" stop-color="#0B0605"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="89" rx="23" ry="4.5" fill="#05080C" fill-opacity="0.65"/>
  <path d="M24 24 L76 24 L71 86 C70.5 89 62 91 50 91 C38 91 29.5 89 29 86 Z" fill="url(#bc-midnight-coldbrew-glass)" stroke="#F6C967" stroke-width="3"/>
  <rect x="33" y="34" width="12" height="11" rx="2.5" transform="rotate(-12 39 39)" fill="#FFE07D" fill-opacity="0.28" stroke="#FFE07D" stroke-width="1.4"/>
  <rect x="52" y="36" width="12" height="11" rx="2.5" transform="rotate(14 58 41)" fill="#FFE07D" fill-opacity="0.24" stroke="#FFE07D" stroke-width="1.4"/>
  <path d="M29 58 Q46 50 56 59 T71 56" fill="none" stroke="#FFE07D" stroke-width="2.8" stroke-linecap="round"/>
  <ellipse cx="50" cy="24" rx="26" ry="5.6" fill="#1D120E" stroke="#FFE07D" stroke-width="2.4"/>
</svg>`;

const MIDNIGHT_PUMPKIN_SVG = `<svg viewBox="8 6 84 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-midnight-pumpkin-glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFB15E"/>
      <stop offset="50%" stop-color="#C94B0A"/>
      <stop offset="100%" stop-color="#290D04"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="89" rx="23" ry="4.5" fill="#05080C" fill-opacity="0.65"/>
  <path d="M23 28 L77 28 L70 86 C69.5 89 61 91 50 91 C39 91 30.5 89 30 86 Z" fill="url(#bc-midnight-pumpkin-glass)" stroke="#F6C967" stroke-width="3"/>
  <ellipse cx="50" cy="28" rx="27" ry="6" fill="#2A1208" stroke="#FFE07D" stroke-width="2.4"/>
  <circle cx="50" cy="58" r="9" fill="#1B0B06" stroke="#FFE07D" stroke-width="1.8"/>
  <path d="M50 52 L52 56 L56 58 L52 60 L50 64 L48 60 L44 58 L48 56 Z" fill="#FFE07D"/>
</svg>`;

const MIDNIGHT_VANILLA_SVG = `<svg viewBox="8 6 84 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bc-midnight-vanilla-glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#9CE0FF"/>
      <stop offset="48%" stop-color="#2D6EB5"/>
      <stop offset="100%" stop-color="#0B1933"/>
    </linearGradient>
  </defs>
  <ellipse cx="50" cy="89" rx="22" ry="4.5" fill="#05080C" fill-opacity="0.65"/>
  <path d="M24 29 L76 29 L69 86 C68.5 89 61 91 50 91 C39 91 31.5 89 31 86 Z" fill="url(#bc-midnight-vanilla-glass)" stroke="#FFE07D" stroke-width="3"/>
  <path d="M22 29 C20 20 30 14 38 16 C42 10 54 10 58 16 C66 14 76 20 74 29 C68 35 28 35 22 29 Z" fill="#F2F8FF" stroke="#FFE07D" stroke-width="2.2"/>
  <path d="M50 48 L52.5 54 L58.5 56.5 L52.5 59 L50 65 L47.5 59 L41.5 56.5 L47.5 54 Z" fill="#FFE07D"/>
</svg>`;

function withEraSvg(
  base: DrinkMeta,
  name: string,
  shortName: string,
  svg: string
): DrinkMeta {
  return {
    ...base,
    name,
    shortName,
    svg,
    dataUri: svgToDataUri(svg),
  };
}

export const DRINK_SETS: Record<DrinkSetId, Record<DrinkType, DrinkMeta>> = {
  morning: DRINKS,
  iced: {
    matcha: withEraSvg(DRINKS.matcha, 'Iced Matcha Fizz', 'Matcha', ICED_MATCHA_SVG),
    caramel: withEraSvg(DRINKS.caramel, 'Iced Caramel Macchiato', 'Caramel', ICED_CARAMEL_SVG),
    berry: withEraSvg(DRINKS.berry, 'Iced Berry Spritz', 'Hibiscus', ICED_BERRY_SVG),
    coldbrew: withEraSvg(DRINKS.coldbrew, 'Nitro Cold Brew', 'Cold Brew', ICED_COLDBREW_SVG),
    pumpkin: withEraSvg(DRINKS.pumpkin, 'Iced Pumpkin Cream', 'Pumpkin', ICED_PUMPKIN_SVG),
    vanilla: withEraSvg(DRINKS.vanilla, 'Iced Vanilla Cloud', 'Cloud', ICED_VANILLA_SVG),
  },
  seasonal: {
    matcha: withEraSvg(DRINKS.matcha, 'Matcha Oat Latte', 'Matcha', SEASONAL_MATCHA_SVG),
    caramel: withEraSvg(DRINKS.caramel, 'Salted Caramel Mug', 'Caramel', SEASONAL_CARAMEL_SVG),
    berry: withEraSvg(DRINKS.berry, 'Spiced Berry Cider', 'Hibiscus', SEASONAL_BERRY_SVG),
    coldbrew: withEraSvg(DRINKS.coldbrew, 'Maple Roast Brew', 'Cold Brew', SEASONAL_COLDBREW_SVG),
    pumpkin: withEraSvg(DRINKS.pumpkin, 'Harvest Pumpkin Latte', 'Pumpkin', SEASONAL_PUMPKIN_SVG),
    vanilla: withEraSvg(DRINKS.vanilla, 'Toasted Vanilla Steamer', 'Cloud', SEASONAL_VANILLA_SVG),
  },
  artisan: {
    matcha: withEraSvg(DRINKS.matcha, 'Ceremonial Matcha Bowl', 'Matcha', ARTISAN_MATCHA_SVG),
    caramel: withEraSvg(DRINKS.caramel, 'Gold-Leaf Caramel', 'Caramel', ARTISAN_CARAMEL_SVG),
    berry: withEraSvg(DRINKS.berry, 'Hibiscus Velvet Coupe', 'Hibiscus', ARTISAN_BERRY_SVG),
    coldbrew: withEraSvg(DRINKS.coldbrew, 'Single-Origin Siphon', 'Cold Brew', ARTISAN_COLDBREW_SVG),
    pumpkin: withEraSvg(DRINKS.pumpkin, 'Reserve Spiced Mocha', 'Pumpkin', ARTISAN_PUMPKIN_SVG),
    vanilla: withEraSvg(DRINKS.vanilla, 'Cloud Affogato Coupe', 'Cloud', ARTISAN_VANILLA_SVG),
  },
  midnight: {
    matcha: withEraSvg(DRINKS.matcha, 'Neon Matcha Tonic', 'Matcha', MIDNIGHT_MATCHA_SVG),
    caramel: withEraSvg(DRINKS.caramel, 'Midnight Gold Macchiato', 'Caramel', MIDNIGHT_CARAMEL_SVG),
    berry: withEraSvg(DRINKS.berry, 'Velvet Hibiscus Fizz', 'Hibiscus', MIDNIGHT_BERRY_SVG),
    coldbrew: withEraSvg(DRINKS.coldbrew, 'Obsidian Nitro Shot', 'Cold Brew', MIDNIGHT_COLDBREW_SVG),
    pumpkin: withEraSvg(DRINKS.pumpkin, 'Ember Spiced Espresso', 'Pumpkin', MIDNIGHT_PUMPKIN_SVG),
    vanilla: withEraSvg(DRINKS.vanilla, 'Moonlight Vanilla Cloud', 'Cloud', MIDNIGHT_VANILLA_SVG),
  },
};

export function getDrinkMetaForLevel(
  levelId: number,
  drinkType: DrinkType,
  explicitSet?: string
): DrinkMeta {
  const setId = getDrinkSetIdForLevel(levelId, explicitSet);
  return DRINK_SETS[setId]?.[drinkType] ?? DRINKS[drinkType];
}

export function getTargetIconDataUriForLevel(
  levelId: number,
  key: DrinkType | 'ice',
  explicitSet?: string
): string {
  return key === 'ice'
    ? ICE_ICON_DATA_URI
    : getDrinkMetaForLevel(levelId, key, explicitSet).dataUri;
}
