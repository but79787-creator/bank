export type ArtDef = { body: string; fill?: boolean; viewBox?: string; w?: number; h?: number; stroke?: number };

function gearPath() {
  const pts: string[] = [];
  for (let i = 0; i < 144; i++) {
    const a = (i / 144) * Math.PI * 2;
    const t = Math.min(1, Math.max(0, (Math.cos(6 * a) + 0.15) / 0.75));
    const r = 6.95 + 1.35 * t * t * (3 - 2 * t);
    pts.push(`${(12 + r * Math.sin(a)).toFixed(2)} ${(12 - r * Math.cos(a)).toFixed(2)}`);
  }
  return `M${pts.join(" ")}Z`;
}

export const ART = {
  back: { body: '<path d="M15 4 7 12l8 8"/>' },
  close: { body: '<path d="M5 5l14 14M19 5 5 19"/>' },
  home: { w: 26, h: 26, stroke: 1.55, body: '<path d="M2.4 11.5 13.15 2.9 23.9 11.5"/><path d="M4.75 10v12.2H21.6V10"/><path d="M11.3 22.2v-6.6h3.6v6.6"/>' },
  menu: { w: 26, h: 26, stroke: 1.3, body: '<path d="M4.6 4.8h19.6M4.6 12.5h19.6M4.6 20.4h19.6"/>' },
  bell: { body: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>' },
  search: { body: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>' },
  searchWide: { stroke: 1.6, body: '<circle cx="11.5" cy="12" r="7.2"/><path d="m16.7 17.2 4 4"/>' },
  chatbot: {
    w: 30,
    h: 30,
    stroke: 1.55,
    body:
      '<path d="M14 21.3h-3c-2.9 0-4.3-1.5-4.3-4.3V11c0-3.1 1.6-4.7 5.3-4.7h6c3.7 0 5.3 1.6 5.3 4.7v6.5c0 3.1-1.6 4.8-5 5"/><path d="M6.7 11.5h-.8c-1.4 0-2.1.7-2.1 2v1.8c0 1.3.7 2 2.1 2h.8M23.3 11.5h1.1c1.4 0 2.1.7 2.1 2v1.8c0 1.3-.7 2-2.1 2h-1.1"/><ellipse cx="17.2" cy="24.3" rx="2.3" ry="1.7"/><circle cx="12" cy="12.6" r=".55" fill="currentColor"/><circle cx="17.5" cy="12.6" r=".55" fill="currentColor"/><path d="M11.8 15.2c1.6 2.3 4.4 2.3 6 0"/>',
  },
  gear: { stroke: 1.5, body: `<path d="${gearPath()}"/><circle cx="12" cy="12" r="2.8"/>` },
  copy: { body: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 5.5v-.5a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 5v8a1.5 1.5 0 0 0 1.5 1.5h.5"/>' },
  pencil: {
    w: 15,
    h: 15,
    fill: true,
    body: '<path d="M3 13.4 3.7 10.5 10.2 4 12.4 6.2 5.9 12.7z"/><path d="M11 3.2 12.2 2a1.1 1.1 0 0 1 1.6 0l.6.6a1.1 1.1 0 0 1 0 1.6l-1.2 1.2z"/>',
  },
  chevronDown: { body: '<path d="m6 9 6 6 6-6"/>' },
  chevronUp: { body: '<path d="m6 15 6-6 6 6"/>' },
  chevronRight: { body: '<path d="m9 5 7 7-7 7"/>' },
  calendar: { stroke: 1.15, body: '<rect x="3.5" y="5" width="17" height="14.5" rx="1.6"/><path d="M3.5 8.8h17M9 3.2v3.4M15 3.2v3.4"/>' },
  listView: { stroke: 1.5, body: '<rect x="4.5" y="5" width="14" height="5.2" rx="1.3"/><rect x="4.5" y="13" width="14" height="5.2" rx="1.3"/>' },
  arrowUp: { stroke: 1.75, body: '<path d="M12 19.6V3.4M5.6 9.8 12 3.4l6.4 6.4"/>' },
  star: { body: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>' },
  starFilled: { fill: true, body: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>' },
  camera: {
    w: 18,
    h: 16,
    stroke: 1.7,
    body: '<path d="M2.6 3.6h3.2L7.2 1.4h3.6l1.4 2.2h3.2a1.6 1.6 0 0 1 1.6 1.6v8.2a1.6 1.6 0 0 1-1.6 1.6H2.6A1.6 1.6 0 0 1 1 13.4V5.2a1.6 1.6 0 0 1 1.6-1.6zM9 6.1a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 1 0 0-6.2zM13.9 6h.01"/>',
  },
  contact: {
    w: 17,
    h: 21,
    stroke: 1.5,
    body: '<path d="M8.75 3.25a3 3 0 1 1 0 6 3 3 0 1 1 0-6zM6 10.4C3.5 11 1.8 12.7 1.8 15v3.3h14.3M11.5 10.4c1.6.4 2.8 1.4 3.4 3M14.1 16.2l2 2.1-2 2.1"/>',
  },
  plusCircle: { body: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>' },
  share: { body: '<circle cx="17.5" cy="5.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="m8.7 10.8 6.6-4M8.7 13.2l6.6 4"/>' },
  download: { body: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 16v3.5h15V16"/>' },
  edit: {
    w: 16,
    h: 16,
    stroke: 1.7,
    body: '<path d="M7.2 1.3H2.8a1.5 1.5 0 0 0-1.5 1.5v10.4a1.5 1.5 0 0 0 1.5 1.5h10.4a1.5 1.5 0 0 0 1.5-1.5V8.8M14.2 1.8 6.6 9.4"/>',
  },
  mail: { w: 20, h: 16, stroke: 1.6, body: '<rect x="1" y="1" width="18" height="14" rx="1.2"/><path d="m1.5 1.8 8.5 7 8.5-7"/>' },
  // this app's own additions, still plain geometric glyphs
  sparkle: {
    fill: true,
    body: '<path d="M12 2.4c.5 3.6 1.3 5.8 2.5 7s3.4 2 7 2.5c-3.6.5-5.8 1.3-7 2.5s-2 3.4-2.5 7c-.5-3.6-1.3-5.8-2.5-7s-3.4-2-7-2.5c3.6-.5 5.8-1.3 7-2.5s2-3.4 2.5-7Z"/>',
  },
  alertFill: {
    fill: true,
    body: '<circle cx="12" cy="12" r="10"/><rect x="10.85" y="6" width="2.3" height="8.2" rx="1.15" fill="#fff"/><circle cx="12" cy="17.1" r="1.35" fill="#fff"/>',
  },
  checkCircle: {
    fill: true,
    body: '<circle cx="12" cy="12" r="10"/><path d="m7.3 12.4 3.2 3.2 6.2-6.8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  // neutral placeholders standing in for the reference app's illustrations/logo
  mascotDot: {
    fill: true,
    viewBox: "0 0 48 48",
    body: '<circle cx="24" cy="24" r="22" fill="#FEE500"/><circle cx="24" cy="24" r="10" fill="#191919"/>',
  },
  placeholderArt: {
    fill: true,
    viewBox: "0 0 120 90",
    body: '<rect x="2" y="2" width="116" height="86" rx="14" fill="#F7F7F5" stroke="#E7E7E2" stroke-width="2" stroke-dasharray="6 5"/><circle cx="44" cy="38" r="12" fill="#FEE500"/><path d="M20 72l24-20 16 12 14-10 26 18z" fill="#E9E9E3"/>',
  },
  tilePouch: {
    fill: true,
    viewBox: "0 0 32 32",
    body: '<path d="M10 7h12l4 9c1.2 6-3 12-10 12S2 22 4 16Z" fill="#FFE98C"/><path d="M12 7c0-3 2-5 4-5s4 2 4 5Z" fill="none" stroke="#B59400" stroke-width="2"/>',
  },
  tileCard: {
    fill: true,
    viewBox: "0 0 32 32",
    body: '<rect x="3" y="7" width="26" height="18" rx="4" fill="#FEE500"/><rect x="3" y="12" width="26" height="4" fill="#191919"/><rect x="7" y="20" width="8" height="2.4" rx="1.2" fill="#191919"/>',
  },
  tileCoin: {
    fill: true,
    viewBox: "0 0 32 32",
    body: '<circle cx="13" cy="19" r="9" fill="#F2D33B"/><circle cx="20" cy="12" r="9" fill="#FEE500"/>',
  },
} satisfies Record<string, ArtDef>;

export type ArtName = keyof typeof ART;
