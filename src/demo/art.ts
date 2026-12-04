/**
 * Line icons drawn for this project (24x24, stroked with currentColor unless
 * `fill` is set). Brand logos and mascot artwork from the reference app are
 * intentionally not reproduced; `mascot*` entries are neutral placeholders.
 */
export type ArtDef = { body: string; fill?: boolean; viewBox?: string };

export const ART = {
  back: { body: '<path d="M15 4 7 12l8 8"/>' },
  close: { body: '<path d="M5 5l14 14M19 5 5 19"/>' },
  home: { body: '<path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9v11h13V9"/><path d="M10 20v-5.5h4V20"/>' },
  menu: { body: '<path d="M3.5 6h17M3.5 12h17M3.5 18h17"/>' },
  bell: { body: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>' },
  search: { body: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>' },
  chatbot: {
    body:
      '<path d="M4.5 12a7.5 7.5 0 0 1 15 0v2.5a2 2 0 0 1-2 2h-.5V10.5"/><path d="M7 10.5v6h-.5a2 2 0 0 1-2-2V12"/><circle cx="9.5" cy="12" r=".6" fill="currentColor"/><circle cx="14.5" cy="12" r=".6" fill="currentColor"/><path d="M10 14.6c1.1.8 2.9.8 4 0"/><path d="M17 16.5c0 2.3-1.8 3.5-4 3.5"/>',
  },
  gear: {
    body:
      '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  },
  copy: { body: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 5.5v-.5a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 5v8a1.5 1.5 0 0 0 1.5 1.5h.5"/>' },
  pencil: { body: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>' },
  chevronDown: { body: '<path d="m6 9 6 6 6-6"/>' },
  chevronUp: { body: '<path d="m6 15 6-6 6 6"/>' },
  chevronRight: { body: '<path d="m9 5 7 7-7 7"/>' },
  calendar: { body: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>' },
  listView: { body: '<rect x="4" y="4.5" width="16" height="6" rx="1.5"/><rect x="4" y="13.5" width="16" height="6" rx="1.5"/>' },
  arrowUp: { body: '<path d="M12 19V5M6 11l6-6 6 6"/>' },
  star: { body: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>' },
  starFilled: { fill: true, body: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>' },
  camera: { body: '<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13.2" r="3.4"/>' },
  contact: { body: '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 19.5c.6-3.4 3.2-5.5 6.5-5.5 1.5 0 2.8.4 3.8 1.2"/><path d="M15.5 17.5h5M18.5 15l2.5 2.5-2.5 2.5"/>' },
  plusCircle: { body: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>' },
  share: { body: '<circle cx="17.5" cy="5.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="m8.7 10.8 6.6-4M8.7 13.2l6.6 4"/>' },
  download: { body: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 16v3.5h15V16"/>' },
  alarm: { body: '<path d="M6.5 17V11a5.5 5.5 0 0 1 11 0v6"/><path d="M4.5 17h15"/><path d="M12 3v1.5M3.8 6.6l1.3.8M20.2 6.6l-1.3.8"/>' },
  info: { body: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".7" fill="currentColor"/>' },
  edit: { body: '<path d="M4.5 19.5h4l10-10-4-4-10 10z"/><path d="M13 7l4 4"/><path d="M4 21.5h16"/>' },
  // bottom tab bar
  tabProduct: { body: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8.5 10c.4 2 1.8 3.2 3.5 3.2s3.1-1.2 3.5-3.2"/><text x="12" y="9.3" font-size="5.5" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">W</text>' },
  tabAsset: { body: '<circle cx="12" cy="12" r="8"/><path d="M12 4v8l6 4.8"/>' },
  tabWallet: { body: '<path d="M4 7.5h14.5a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M4 7.5 15.5 4v3.5"/><path d="M15.5 13.5h4.5"/>' },
  tabBenefit: { body: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11"/><path d="M12 9C10 5 7 5.5 7.5 7.5 8 9 12 9 12 9s4 0 4.5-1.5C17 5.5 14 5 12 9z"/>' },
  tabEstate: { body: '<path d="M3.5 20.5h17"/><path d="M5.5 20.5V10L12 5l6.5 5v10.5"/><rect x="10" y="13" width="4" height="7.5"/>' },
  tabTheme: { body: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>' },
  // neutral placeholders standing in for the reference app's illustrations
  mascotDot: {
    fill: true,
    viewBox: "0 0 48 48",
    body: '<circle cx="24" cy="24" r="22" fill="#F9D136"/><circle cx="24" cy="24" r="10" fill="#fff"/><circle cx="24" cy="24" r="5" fill="#F9D136"/>',
  },
  placeholderArt: {
    fill: true,
    viewBox: "0 0 120 90",
    body: '<rect x="2" y="2" width="116" height="86" rx="14" fill="#F4F4F2" stroke="#E2E2DE" stroke-width="2" stroke-dasharray="6 5"/><circle cx="44" cy="38" r="12" fill="#F9D136"/><path d="M20 72l24-20 16 12 14-10 26 18z" fill="#E6E4DC"/>',
  },
} satisfies Record<string, ArtDef>;

export type ArtName = keyof typeof ART;
