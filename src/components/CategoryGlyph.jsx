// Small line icons for category chips, pickers and group headings.
// The icon is picked from the category name, so categories an admin adds later
// still get a fitting icon; failing that, the group's icon key, then a tag.
// (The big animated tiles in the homepage grid live in assets/category-icons.)
import '../styles/category-glyph.css';

const C = (cx, cy, r) => <circle cx={cx} cy={cy} r={r} />;
const P = (d) => <path d={d} />;
const R = (x, y, w, h, rx = 0) => <rect x={x} y={y} width={w} height={h} rx={rx} />;

const ICONS = {
  wrench: P('M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z'),
  zap: P('M13 2 3 14h9l-1 8 10-12h-9l1-8z'),
  flame: P('M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z'),
  toolbox: <>{R(2, 8, 20, 12, 2)}{P('M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 13h20M10 13v2h4v-2')}</>,
  snowflake: P('M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3.5l3 2 3-2M9 20.5l3-2 3 2M4 10.5l2.7-.9-.4-3.2M20 13.5l-2.7.9.4 3.2M4 13.5l2.7.9-.4 3.2M20 10.5l-2.7-.9.4-3.2'),
  sofa: P('M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3M2 11v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H6v-2a2 2 0 0 0-4 0ZM4 18v2M20 18v2'),
  sprout: P('M7 20h10M10 20c5.5-2.5.8-6.4 3-10M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8zM14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z'),
  sparkles: P('M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 3v4M17 5h4M5 17v4M3 19h4'),
  bug: P('M8 2l1.9 1.9M16 2l-1.9 1.9M9 7.1V6a3 3 0 1 1 6 0v1.1M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6ZM12 20v-9M6.5 9C4.6 9 3 7.4 3 5.5M6 13H2M3 21c0-2.1 1.7-3.9 3.8-4M21 5.5c0 1.9-1.6 3.5-3.5 3.5M22 13h-4M17.2 17c2.1.1 3.8 1.9 3.8 4'),
  house: P('M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .7-1.53l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'),
  loft: <>{P('M3 11 12 3l9 8M5 9.5V21h14V9.5')}{R(10, 9, 4, 4)}{P('M9 21v-4h6v4')}</>,
  hammer: P('m15 12-8.5 8.5a2.12 2.12 0 1 1-3-3L12 9M17.64 15 22 10.64m-1.09 1.06-1.25-1.25c-.6-.6-.93-1.4-.93-2.25v-.86L16.01 4.6a5.56 5.56 0 0 0-3.94-1.64H9l.92.82A6.18 6.18 0 0 1 12 8.4v1.56l2 2h2.47l2.26 1.91'),
  hardhat: P('M2 18a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1zM10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5M4 15v-3a6 6 0 0 1 6-6M14 6a6 6 0 0 1 6 6v3'),
  compass: <>{C(12, 5, 2)}{P('m12.99 6.74 1.93 3.44M19.14 12a10 10 0 0 1-14.28 0M21 21l-2.16-3.84M3 21l8.02-14.26')}</>,
  roof: P('M2 12 12 4l10 8M5 10v10h14V10M16 7V3h2v5.6M10 20v-5h4v5'),
  trowel: P('M3 21l4-4M7 17l2.5-7.5L20 4l-5.5 10.5z'),
  bricks: P('M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19'),
  scaffold: P('M5 3v18M19 3v18M5 8h14M5 14h14M5 8l14 6M3 21h18'),
  roller: <>{R(2, 2, 16, 6, 2)}{P('M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2')}{R(8, 16, 4, 6, 1)}</>,
  pot: P('M2 12h20M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8M4 8l16-4M8.86 6.78l-.45-1.81a2 2 0 0 1 1.45-2.43l1.94-.48a2 2 0 0 1 2.43 1.46l.45 1.8'),
  lock: <>{R(3, 11, 18, 11, 2)}{P('M7 11V7a5 5 0 0 1 10 0v4M12 15v3')}</>,
  cctv: P('M16.75 12h3.63a1 1 0 0 1 .9 1.45l-2.04 4.07a1 1 0 0 1-1.7.13l-2.13-2.97M17.1 9.05a1 1 0 0 1 .45 1.34l-3.1 6.21a1 1 0 0 1-1.35.45L3.6 12.3a2.92 2.92 0 0 1-1.3-3.91L3.7 5.6a2.92 2.92 0 0 1 3.9-1.3zM2 19h3.76a2 2 0 0 0 1.8-1.1L9 15M2 21v-4M7 9h.01'),
  siren: P('M7 18v-6a5 5 0 1 1 10 0v6M5 21a1 1 0 0 1-1-1v-1a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1zM21 12h1M18.5 4.5 18 5M2 12h1M12 2v1M4.93 4.93l.71.71'),
  truck: <>{P('M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14')}{C(17, 18, 2)}{C(7, 18, 2)}</>,
  warehouse: <>{P('M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35ZM6 18h12M6 14h12')}{R(6, 10, 12, 12)}</>,
  package: P('M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73zM12 22V12M3.3 7 12 12l8.7-5M7.5 4.27l9 5.15'),
  pallet: <>{P('M3 18h18M5 21v-3M12 21v-3M19 21v-3')}{R(4, 10, 7, 8)}{R(13, 10, 7, 8)}{R(8.5, 3, 7, 7)}</>,
  clipboard: <>{R(8, 2, 8, 4, 1)}{P('M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 14l2 2 4-4')}</>,
  car: <>{P('M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2M9 17h6')}{C(7, 17, 2)}{C(17, 17, 2)}</>,
  tyre: <>{C(12, 12, 10)}{C(12, 12, 4)}{P('M12 2v6M12 16v6M2 12h6M16 12h6')}</>,
  bike: <>{C(5.5, 17.5, 3.5)}{C(18.5, 17.5, 3.5)}{C(15, 5, 1)}{P('M12 17.5V14l-3-3 4-3 2 3h2')}</>,
  steering: <>{C(12, 12, 10)}{C(12, 12, 2)}{P('M12 14v8M10 12 2.3 10.5M14 12l7.7-1.5')}</>,
  spray: <>{P('M3 3h.01M7 5h.01M11 7h.01M3 7h.01M7 9h.01M3 11h.01')}{R(15, 5, 4, 4)}{P('m19 9 2 2v10c0 .6-.4 1-1 1h-6c-.6 0-1-.4-1-1V11l2-2M13 14l8-2M13 19l8-2')}</>,
  plug: P('M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4ZM2 22l3-3M7.5 13.5 10 11M10.5 16.5 13 14M18 3l-4 4h6l-4 4'),
  key: <>{C(7.5, 15.5, 5.5)}{P('m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3')}</>,
  ruler: P('M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0ZM14.5 12.5l2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2'),
  building: <>{R(4, 2, 16, 20, 2)}{P('M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01')}</>,
  gauge: P('m12 14 4-4M3.34 19a10 10 0 1 1 17.32 0'),
  cap: P('M21.42 10.92a1 1 0 0 0-.02-1.84L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0zM22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5'),
  scale: P('m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2'),
  calculator: <>{R(4, 2, 16, 20, 2)}{P('M8 6h8M16 14v4M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01')}</>,
  landmark: P('M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2l8 5H4z'),
  file: P('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17.5c1-1.5 2-1.5 3 0s2 1.5 3 0'),
  receipt: P('M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1ZM16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8M12 17.5v-11'),
  shield: P('M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4'),
  stethoscope: <>{P('M11 2v2M5 2v2M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1M8 15a6 6 0 0 0 12 0v-3')}{C(20, 10, 2)}</>,
  tooth: P('M12 5.5c-1.5-2-6-2.5-7 1-.6 2.2.5 4 1 6 .5 2 .5 5 1.5 7.5.6 1.4 2 1.2 2.3-.3l.7-3.7c.3-1.3 2.7-1.3 3 0l.7 3.7c.3 1.5 1.7 1.7 2.3.3 1-2.5 1-5.5 1.5-7.5.5-2 1.6-3.8 1-6-1-3.5-5.5-3-7-1z'),
  activity: P('M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2'),
  glasses: <>{C(6, 15, 4)}{C(18, 15, 4)}{P('M14 15a2 2 0 0 0-2-1 2 2 0 0 0-2 1M2.5 13 5 7c.7-1.3 1.4-2 3-2M21.5 13 19 7c-.7-1.3-1.5-2-3-2')}</>,
  pill: P('m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7'),
  footprints: P('M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0ZM20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0ZM16 17h4M4 13h4'),
  scissors: <>{C(6, 6, 3)}{C(6, 18, 3)}{P('M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12')}</>,
  leaf: P('M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10ZM2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12'),
  dumbbell: P('M14.4 14.4 9.6 9.6M18.66 21.49a2 2 0 1 1-2.83-2.83l-1.77 1.77a2 2 0 1 1-2.83-2.83l6.37-6.36a2 2 0 1 1 2.83 2.83l-1.77 1.77a2 2 0 1 1 2.83 2.83zM21.5 21.5l-1.4-1.4M3.9 3.9 2.5 2.5M6.4 12.77a2 2 0 1 1-2.83-2.83l1.77-1.77a2 2 0 1 1-2.83-2.83l2.83-2.83a2 2 0 1 1 2.83 2.83l1.77-1.77a2 2 0 1 1 2.83 2.83z'),
  person: <>{C(12, 4.5, 1.5)}{P('m9 20 3-6 3 6M6 8l6 2 6-2M12 10v4')}</>,
  book: P('M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z'),
  school: <>{P('M14 22v-4a2 2 0 1 0-4 0v4M18 10l3.45 1.72a1 1 0 0 1 .55.9V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7.38a1 1 0 0 1 .55-.9L6 10M18 5v17M4 6l7.1-3.55a2 2 0 0 1 1.8 0L20 6M6 5v17')}{C(12, 9, 2)}</>,
  music: <>{P('M9 18V5l12-2v13')}{C(6, 18, 3)}{C(18, 16, 3)}</>,
  languages: P('m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6'),
  baby: P('M9 12h.01M15 12h.01M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1'),
  heart: P('M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z'),
  calendar: <>{R(3, 4, 18, 18, 2)}{P('M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4')}</>,
  flower: <>{C(12, 12, 3)}{P('M12 16.5A4.5 4.5 0 1 1 7.5 12 4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 1 1 4.5 4.5 4.5 4.5 0 1 1-4.5 4.5M12 7.5V9M7.5 12H9M16.5 12H15M12 16.5V15')}</>,
  utensils: P('M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7'),
  tent: P('M3.5 21 14 3M20.5 21 10 3M15.5 21 12 15l-3.5 6M2 21h20'),
  camera: <>{P('M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z')}{C(12, 13, 3)}</>,
  beer: P('M17 11h1a3 3 0 0 1 0 6h-1M9 12v6M13 12v6M14 7.5c-1 0-1.44.5-3 .5s-2-.5-3-.5-1.72.5-2.5.5a2.5 2.5 0 0 1 0-5c.78 0 1.57.5 2.5.5S9.44 2 11 2s2 1.5 3 1.5 1.72-.5 2.5-.5a2.5 2.5 0 0 1 0 5c-.78 0-1.5-.5-2.5-.5ZM5 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8'),
  coffee: P('M10 2v2M14 2v2M6 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1'),
  basket: P('m15 11-1 9M19 11l-4-7M2 11h20M3.5 11l1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4M4.5 15.5h15M5 11l4-7M9 11l1 9'),
  bed: P('M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9'),
  palm: P('M13 8c0-2.76-2.46-5-5.5-5S2 5.24 2 8h2l1-1 1 1h4M13 7.14A5.82 5.82 0 0 1 16.5 6c3.04 0 5.5 2.24 5.5 5h-3l-1-1-1 1h-3M5.89 9.71c-2.15 2.15-2.3 5.47-.35 7.43l4.24-4.25.7-.7.71-.71 2.12-2.12c-1.95-1.96-5.27-1.8-7.42.35M11 15.5c.5 2.5-.17 4.5-1 6.5h4c2-5.5-.5-12-1-14'),
  paw: <>{C(11, 4, 2)}{C(18, 8, 2)}{C(20, 16, 2)}{P('M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.05Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z')}</>,
  grid: <>{R(3, 3, 7, 7, 1)}{R(14, 3, 7, 7, 1)}{R(3, 14, 7, 7, 1)}{R(14, 14, 7, 7, 1)}</>,
  tag: <>{P('M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z')}{C(7.5, 7.5, 1)}</>,
};

// First match wins, so specific names come before broad ones
// ("Driving Schools" before "school", "Bodywork & Paint" before "paint").
const RULES = [
  [/\bev\b|charger/, 'plug'],
  [/plumb|heating|gas safe/, 'wrench'],
  [/electric|niceic/, 'zap'],
  [/boiler/, 'flame'],
  [/maintenance|handyman|odd job/, 'toolbox'],
  [/hvac|air con|heat pump|refrigerat/, 'snowflake'],
  [/interior|upholster|furniture/, 'sofa'],
  [/garden|landscap|tree surgeon|fenc/, 'sprout'],
  [/clean|window wash/, 'sparkles'],
  [/pest/, 'bug'],
  [/loft|extension/, 'loft'],
  [/carpent|joiner/, 'hammer'],
  [/architect/, 'compass'],
  [/roof|gutter/, 'roof'],
  [/plaster|render/, 'trowel'],
  [/brick|stonemason/, 'bricks'],
  [/scaffold/, 'scaffold'],
  [/bodywork|respray|dent repair/, 'spray'],
  [/paint|decorat/, 'roller'],
  [/kitchen/, 'pot'],
  [/builder|building|construction/, 'hardhat'],
  [/cctv|camera/, 'cctv'],
  [/alarm/, 'siren'],
  [/lock|security/, 'lock'],
  [/storage/, 'warehouse'],
  [/courier|parcel|deliver/, 'package'],
  [/pallet|haulage|freight/, 'pallet'],
  [/removal|man with a van|\bmovers?\b/, 'truck'],
  [/\bmot\b/, 'clipboard'],
  [/tyre|tire/, 'tyre'],
  [/motorbike|motorcycle|scooter/, 'bike'],
  [/driving/, 'steering'],
  [/tool|van hire|plant hire/, 'truck'],
  [/garage|\bcar\b|mechanic|vehicle/, 'car'],
  [/student/, 'cap'],
  [/estate agent/, 'house'],
  [/letting|landlord/, 'key'],
  [/survey/, 'ruler'],
  [/epc|energy/, 'gauge'],
  [/property|apartment|block/, 'building'],
  [/solicitor|\blaw|legal/, 'scale'],
  [/accountant|bookkeep/, 'calculator'],
  [/mortgage|\bbank|loan/, 'landmark'],
  [/conveyanc|notar/, 'file'],
  [/\btax|\bvat\b/, 'receipt'],
  [/insurance/, 'shield'],
  [/\bgps?\b|doctor|clinic|medical/, 'stethoscope'],
  [/\bdent|orthodont/, 'tooth'], // \b so "Independent Schools" is not a dentist
  [/physio|osteopath|chiropract/, 'activity'],
  [/optic|optom|\beye/, 'glasses'],
  [/pharmac|chemist/, 'pill'],
  [/chiropod|podiat|foot/, 'footprints'],
  [/hair|barber|groom/, 'scissors'],
  [/\bspa\b|massage|wellness/, 'leaf'],
  [/beauty|nail|lash|brow|salon/, 'sparkles'],
  [/gym|trainer|fitness|leisure/, 'dumbbell'],
  [/pilates|yoga/, 'person'],
  [/language/, 'languages'],
  [/music|piano|guitar|singing/, 'music'],
  [/nurser|childcare|childmind/, 'baby'],
  [/tutor|lesson|teach/, 'book'],
  [/school|college|universit/, 'school'],
  [/photograph|video/, 'camera'],
  [/florist|flower/, 'flower'],
  [/cater/, 'utensils'],
  [/marquee/, 'tent'],
  [/venue/, 'heart'],
  [/event|wedding|party|bridal/, 'calendar'],
  [/\bpubs?\b|\bbars?\b|brewer|beer/, 'beer'],
  [/coffee|tea ?room|\bcaf/, 'coffee'],
  [/farm|deli|butcher|grocer/, 'basket'],
  [/hotel|b&b|bnb|guest ?house|\binn\b/, 'bed'],
  [/holiday|cottage/, 'palm'],
  [/dining|restaurant|takeaway|food/, 'utensils'],
  [/\bvets?\b|\bpets?\b|\bdogs?\b|\bcats?\b|animal/, 'paw'],
  [/all categor/, 'grid'],
];

// Group icon keys from the seed catalogue (categoryCatalog.js GROUPS[].icon)
const GROUP_ICONS = {
  home: 'house',
  build: 'hardhat',
  lock: 'lock',
  van: 'truck',
  car: 'car',
  key: 'key',
  scale: 'scale',
  health: 'stethoscope',
  beauty: 'sparkles',
  school: 'cap',
  event: 'calendar',
  food: 'utensils',
  pet: 'paw',
};

export function categoryIconKey(name, groupIcon) {
  const n = String(name || '').toLowerCase();
  const hit = RULES.find(([re]) => re.test(n));
  return hit?.[1] || GROUP_ICONS[groupIcon] || 'tag';
}

/** Line icon for a category (by name) or a group (by its icon key). Inherits text colour. */
export default function CategoryGlyph({ name, groupIcon, icon, size = 14, className = '' }) {
  const key = icon && ICONS[icon] ? icon : categoryIconKey(name, groupIcon);
  return (
    <svg
      className={`lw-cat-glyph ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[key]}
    </svg>
  );
}

/** Group heading icon: uses the group's icon key, else its name. */
export function GroupGlyph({ group, size = 15, className = '' }) {
  const key = GROUP_ICONS[group?.icon] || categoryIconKey(group?.name);
  return <CategoryGlyph icon={key} size={size} className={className} />;
}
