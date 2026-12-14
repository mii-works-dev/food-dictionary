const svg = (body, vb = '0 0 24 24') =>
  `<svg class="icon" viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const icons = {
  home: svg('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h4.5v-5h4v5h4.5V10"/>'),
  heart: svg('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
  chart: svg('<path d="M6 19v-6M12 19V7M18 19v-9"/>'),
  sliders: svg('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
  list: svg('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
  arrow: svg('<path d="m9 5 7 7-7 7"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  table: svg('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M9 9.5v10"/>'),
  book: svg('<path d="M4 5.5A2 2 0 0 1 6 4h6v15H6a2 2 0 0 0-2 1.5Z"/><path d="M20 5.5A2 2 0 0 0 18 4h-6v15h6a2 2 0 0 1 2 1.5Z"/>'),
  kidney: svg('<path d="M9.5 4C6 4 4 7 4 11s2 8 5.5 8c2 0 2.5-1.8 2.5-3.5V13c0-1 .8-1.5 1.5-1.5"/><path d="M14.5 4C18 4 20 7 20 11s-2 8-5.5 8"/><path d="M12 11.5V8"/>'),
  shield: svg('<path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6Z"/><path d="M12 9v6M9 12h6"/>'),
  bowl: svg('<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0Z"/><circle cx="9" cy="8" r="1.2"/><circle cx="12.5" cy="7" r="1.2"/><circle cx="15.5" cy="8.3" r="1.2"/>'),
  senior: svg('<path d="M5 20v-8l3-5 2 3h4l2-3 3 5v8"/><circle cx="9.5" cy="13" r=".6" fill="currentColor"/><circle cx="14.5" cy="13" r=".6" fill="currentColor"/><path d="M11 16.2c.6.5 1.4.5 2 0"/>'),
  can: svg('<ellipse cx="12" cy="7" rx="7" ry="2.5"/><path d="M5 7v10c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V7"/><path d="M5 11.5c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>'),
  treat: svg('<path d="M7 7l10 10"/><path d="M5.5 8.5a2 2 0 1 1 3-3 2 2 0 1 1 3 3l-3 3a2 2 0 1 1-3-3Z" transform="translate(0 0)"/><path d="M18.5 15.5a2 2 0 1 1-3 3 2 2 0 1 1-3-3l3-3a2 2 0 1 1 3 3Z"/>'),
  drop: svg('<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>'),
};

export const CATEGORY_ICONS = {
  kidney: 'kidney', quasi: 'shield', complete: 'bowl', senior: 'senior', general: 'can', treat: 'treat', support: 'drop',
};
