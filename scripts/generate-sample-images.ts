/**
 * Generate original placeholder artwork (no third-party/copyrighted imagery) for the sample catalogue.
 *   npx tsx scripts/generate-sample-images.ts
 * Writes WebP files into public/sample/. They are committed, so they ship with the deployment as static assets.
 */
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';

const OUT = path.resolve(process.cwd(), 'public/sample');
mkdirSync(OUT, { recursive: true });

export const PALETTES: Record<string, [string, string, string]> = {
  burgundy: ['#681C2D', '#4A1420', '#CBA96E'],
  emerald: ['#0F5A47', '#0A3D30', '#E3C98B'],
  midnight: ['#1F2A55', '#131B3A', '#D9B96A'],
  ivory: ['#F3E9D6', '#E2D2B3', '#681C2D'],
  copper: ['#9A4B2A', '#6D2F18', '#F0D9A8'],
  rose: ['#9C3B52', '#6E2236', '#F1D7A4'],
};

function boxSvg(w: number, h: number, pal: [string, string, string], cavities: number, view: 'front' | 'top' | 'detail', label: string) {
  const [base, dark, gold] = pal;
  const cx = w / 2, cy = h / 2;
  const bw = w * 0.56, bh = h * 0.42;
  const cols = Math.max(1, Math.round(Math.sqrt(cavities * 1.4)));
  const rows = Math.max(1, Math.ceil(cavities / cols));
  let inner = '';
  if (view !== 'front') {
    const pad = bw * 0.06;
    const cw = (bw - pad * (cols + 1)) / cols, ch = (bh - pad * (rows + 1)) / rows;
    for (let i = 0; i < cavities; i++) {
      const r = Math.floor(i / cols), c = i % cols;
      inner += `<rect x="${cx - bw / 2 + pad + c * (cw + pad)}" y="${cy - bh / 2 + pad + r * (ch + pad)}" width="${cw}" height="${ch}" rx="${Math.min(cw, ch) * 0.18}" fill="${dark}" opacity="0.55"/>` +
        `<circle cx="${cx - bw / 2 + pad + c * (cw + pad) + cw / 2}" cy="${cy - bh / 2 + pad + r * (ch + pad) + ch / 2}" r="${Math.min(cw, ch) * 0.28}" fill="${gold}" opacity="0.85"/>`;
    }
  }
  const lid = view === 'front'
    ? `<rect x="${cx - bw / 2}" y="${cy - bh / 2 - 20}" width="${bw}" height="${bh * 0.55}" rx="14" fill="${base}"/>
       <rect x="${cx - bw / 2}" y="${cy - bh / 2 - 20 + bh * 0.55 - 10}" width="${bw}" height="10" fill="${dark}" opacity="0.35"/>
       <rect x="${cx - bw / 2}" y="${cy - bh / 2 + bh * 0.55 - 12}" width="${bw}" height="${bh * 0.5}" rx="14" fill="${dark}"/>
       <rect x="${cx - bw * 0.22}" y="${cy - bh * 0.2}" width="${bw * 0.44}" height="${bh * 0.2}" rx="6" fill="none" stroke="${gold}" stroke-width="3"/>
       <text x="${cx}" y="${cy - bh * 0.05}" text-anchor="middle" font-family="Georgia,serif" font-size="${w * 0.032}" fill="${gold}" letter-spacing="3">MITHAI</text>`
    : `<rect x="${cx - bw / 2}" y="${cy - bh / 2}" width="${bw}" height="${bh}" rx="16" fill="${base}"/>
       <rect x="${cx - bw / 2 + 6}" y="${cy - bh / 2 + 6}" width="${bw - 12}" height="${bh - 12}" rx="12" fill="none" stroke="${gold}" stroke-width="2.5" opacity="0.9"/>`;
  const detail = view === 'detail'
    ? `<circle cx="${cx}" cy="${cy}" r="${bh * 0.62}" fill="none" stroke="${gold}" stroke-width="2" opacity="0.35"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs><radialGradient id="g" cx="50%" cy="40%" r="75%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#EDE4D6"/></radialGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#g)"/>
    <ellipse cx="${cx}" cy="${cy + bh * 0.62}" rx="${bw * 0.55}" ry="${bh * 0.12}" fill="#24211F" opacity="0.12"/>
    ${detail}${lid}${inner}
    <text x="${cx}" y="${h - 38}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="${w * 0.02}" fill="#24211F" opacity="0.55" letter-spacing="2">${label.replace(/&/g, "and")}</text>
    <text x="${w - 24}" y="30" text-anchor="end" font-family="Inter,Arial,sans-serif" font-size="${w * 0.016}" fill="#681C2D" opacity="0.6">SAMPLE</text>
  </svg>`;
}

async function writeWebp(svg: string, file: string) {
  await sharp(Buffer.from(svg)).webp({ quality: 82 }).toFile(path.join(OUT, file));
}

export const SAMPLE_SPECS: { slug: string; palette: keyof typeof PALETTES; cavities: number; label: string }[] = [
  { slug: 'royal-heritage-12-cavity-gold-mithai-box', palette: 'burgundy', cavities: 12, label: 'ROYAL HERITAGE 12-CAVITY' },
  { slug: 'kaju-katli-1kg-window-mithai-box', palette: 'ivory', cavities: 1, label: 'KAJU KATLI 1 KG WINDOW BOX' },
  { slug: 'shagun-500g-magnetic-mithai-box', palette: 'emerald', cavities: 4, label: 'SHAGUN 500 G MAGNETIC' },
  { slug: 'diwali-shubh-4-partition-dry-fruit-box', palette: 'burgundy', cavities: 4, label: 'DIWALI SHUBH 4-PARTITION' },
  { slug: 'imperial-6-cavity-dry-fruit-hamper-tray', palette: 'midnight', cavities: 6, label: 'IMPERIAL 6-CAVITY TRAY' },
  { slug: 'elegance-16-piece-chocolate-box', palette: 'rose', cavities: 16, label: 'ELEGANCE 16-PIECE' },
  { slug: 'one-kg-cake-box-window', palette: 'ivory', cavities: 1, label: '1 KG CAKE BOX' },
  { slug: 'royal-wedding-celebration-hamper-box', palette: 'copper', cavities: 9, label: 'ROYAL WEDDING HAMPER' },
  { slug: 'shaadi-card-mithai-combo-box', palette: 'rose', cavities: 6, label: 'SHAADI CARD & MITHAI COMBO' },
  { slug: 'folding-250g-mithai-box', palette: 'copper', cavities: 1, label: '250 G FOLDING BOX' },
  { slug: 'executive-diwali-gift-box-logo', palette: 'midnight', cavities: 4, label: 'EXECUTIVE DIWALI GIFT BOX' },
  { slug: 'custom-die-cut-sweet-box', palette: 'emerald', cavities: 6, label: 'CUSTOM DIE-CUT SWEET BOX' },
  { slug: 'festive-assorted-sweets-gift-box-sold-out', palette: 'burgundy', cavities: 8, label: 'FESTIVE ASSORTED GIFT BOX' },
];

async function main() {
  for (const s of SAMPLE_SPECS) {
    const pal = PALETTES[s.palette];
    await writeWebp(boxSvg(1200, 1200, pal, s.cavities, 'front', s.label), `${s.slug}.webp`);
    await writeWebp(boxSvg(1200, 1200, pal, s.cavities, 'top', s.label + ' · TOP VIEW'), `${s.slug}-2.webp`);
    await writeWebp(boxSvg(1200, 1200, pal, s.cavities, 'detail', s.label + ' · DETAIL'), `${s.slug}-3.webp`);
  }
  const banners: [string, string, string, string][] = [
    ['banner-hero.webp', 'burgundy', 'DIWALI AND WEDDING SEASON', 'Premium Mithai Packaging'],
    ['banner-wholesale.webp', 'midnight', 'WHOLESALE AND BULK ORDERS', 'Direct from the manufacturer'],
    ['banner-festive.webp', 'copper', 'FESTIVE COLLECTION', 'Gift boxes for every celebration'],
  ];
  for (const [file, pal, a, b] of banners) {
    const [base, dark, gold] = PALETTES[pal];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="720" viewBox="0 0 1920 720"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs><rect width="1920" height="720" fill="url(#g)"/>
    <g opacity="0.14" fill="${gold}"><circle cx="1650" cy="130" r="260"/><circle cx="1500" cy="620" r="180"/><circle cx="260" cy="650" r="140"/></g>
    <text x="120" y="330" font-family="Inter,Arial,sans-serif" font-size="28" fill="${gold}" letter-spacing="8">${a}</text>
    <text x="120" y="430" font-family="Georgia,serif" font-size="84" fill="#FAF7F0">${b}</text></svg>`;
    await writeWebp(svg, file);
  }
  for (const [slug, pal, cav] of [['mithai-boxes','burgundy',12],['dry-fruit-boxes','midnight',6],['chocolate-boxes','rose',16],['sweet-boxes','copper',9],['cake-boxes','ivory',1],['gift-hampers','emerald',6],['wedding-boxes','copper',9],['folding-boxes','ivory',1],['corporate-gifting','midnight',4],['customized-packaging','emerald',6]] as const) {
    await writeWebp(boxSvg(800, 800, PALETTES[pal], cav, 'top', slug.replace(/-/g, ' ').toUpperCase()), `cat-${slug}.webp`);
  }
  writeFileSync(path.join(OUT, 'README.txt'), 'Original generated placeholder artwork for sample data (scripts/generate-sample-images.ts). Free to use and delete.\n');
  console.log('Generated sample images in public/sample');
}
main();
