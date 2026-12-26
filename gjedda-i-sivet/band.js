// Lager et vevd bånd som er unikt for hvert uttrykk.
// Samme id gir alltid samme mønster. Motivene er tegnet i et rutenett på
// 15 ruter i bredden, speilet om midten.

export function hash(tekst) {
  let h = 2166136261;
  for (const tegn of tekst) h = Math.imul(h ^ tegn.codePointAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

// Liten tilfeldighetsgenerator med fast startverdi (mulberry32)
function generator(fro) {
  return () => {
    fro = (fro + 0x6d2b79f5) | 0;
    let t = Math.imul(fro ^ (fro >>> 15), 1 | fro);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Hvert motiv: antall rader og en funksjon (dx = avstand fra midten, y = rad)
// som gir 1 (hovedfarge), 2 (bifarge) eller 0 (bunn).
const symmetrisk = (f) => ({ rader: 15, f: (dx, y) => f(dx, Math.abs(y - 7)) });

const motiver = [
  // Åttebladsrose
  symmetrisk((dx, dy) => {
    const a = Math.max(dx, dy), b = Math.min(dx, dy);
    if (b >= 1 && b <= 3 && a - b >= 1 && a - b <= 4) return 1;
    return (a === 0 || (dx === dy && a >= 5 && a <= 6)) ? 2 : 0;
  }),
  // Ruter i ruter
  symmetrisk((dx, dy) => {
    const s = dx + dy;
    return s === 7 || s === 6 ? 1 : s === 3 ? 2 : s === 0 ? 1 : 0;
  }),
  // Kors med tverrender
  symmetrisk((dx, dy) => {
    const a = Math.max(dx, dy), b = Math.min(dx, dy);
    if (b === 0 && a <= 6) return 1;
    if (a === 5 && b <= 2) return 1;
    return dx === dy && a >= 2 && a <= 4 ? 2 : 0;
  }),
  // Krysset rute med prikker
  symmetrisk((dx, dy) => {
    if (Math.abs(dx - dy) <= 1 && Math.max(dx, dy) <= 6) return 1;
    return (dx === 0 && dy === 5) || (dy === 0 && dx === 5) ? 2 : 0;
  }),
  // Grantrær
  { rader: 14, f: (dx, y) => (y >= 12 ? (dx === 0 ? 2 : 0) : dx <= (y % 4) + Math.floor(y / 4) ? 1 : 0) },
  // Sikksakk
  { rader: 9, f: (dx, y) => { const v = (dx + y) % 8; return y > 0 && y < 8 && v < 2 ? 1 : y > 0 && y < 8 && v === 4 ? 2 : 0; } },
  // Trappet timeglass
  symmetrisk((dx, dy) => (dx <= dy && dy <= 6 ? 1 : dx - dy === 3 && dx <= 6 ? 2 : 0)),
];

const fargepar = [['a', 'b'], ['a', 'd'], ['b', 'a'], ['a', 'c'], ['c', 'b'], ['b', 'c']];

function rapport(id) {
  const tilfeldig = generator(hash(id));
  const igjen = [...motiver];
  const valgte = Array.from({ length: 3 }, () => igjen.splice(Math.floor(tilfeldig() * igjen.length), 1)[0]);
  const [en, to] = fargepar[Math.floor(tilfeldig() * fargepar.length)];
  const skille = Math.floor(tilfeldig() * 3);
  const rader = [];
  const rad = (f) => rader.push(Array.from({ length: 15 }, (_, x) => f(Math.abs(x - 7))));

  for (const motiv of valgte) {
    rad(() => 0);
    for (let y = 0; y < motiv.rader; y++) rad((dx) => [0, en, to][motiv.f(dx, y)]);
    rad(() => 0);
    if (skille !== 1) rad(() => to);
    if (skille !== 0) rad((dx) => (dx % 2 ? en : 0));
    if (skille !== 0) rad(() => to);
  }
  return { rader, kant: en, kant2: to };
}

export function tegnBand(element, id, animer) {
  const liggende = matchMedia('(max-width: 46rem)').matches;
  const tykkelse = liggende ? element.clientHeight : element.clientWidth;
  const lengde = liggende ? element.clientWidth : element.clientHeight;
  const rute = tykkelse / 19;
  const antall = Math.ceil(lengde / rute);
  const { rader, kant, kant2 } = rapport(id);

  let ruter = '';
  const tegn = (x, y, bredde, farge) => {
    ruter += liggende
      ? `<rect x="${y}" y="${x}" width="1" height="${bredde}" class="${farge}"/>`
      : `<rect x="${x}" y="${y}" width="${bredde}" height="1" class="${farge}"/>`;
  };
  for (let y = 0; y < antall; y++) {
    const rad = rader[y % rader.length];
    tegn(0, y, 1, kant2);
    tegn(18, y, 1, kant2);
    if (y % 2) { tegn(1, y, 1, kant); tegn(17, y, 1, kant); }
    for (let x = 0; x < 15; ) {
      let slutt = x + 1;
      while (slutt < 15 && rad[slutt] === rad[x]) slutt++;
      if (rad[x]) tegn(x + 2, y, slutt - x, rad[x]);
      x = slutt;
    }
  }
  const [b, h] = liggende ? [antall, 19] : [19, antall];
  element.innerHTML = `<svg width="${b * rute}" height="${h * rute}" viewBox="0 0 ${b} ${h}" shape-rendering="crispEdges">${ruter}</svg>`;
  element.classList.toggle('vev', Boolean(animer));
}
