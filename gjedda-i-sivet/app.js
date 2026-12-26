import { hash, tegnBand } from './band.js';

const KATEGORIER = {
  uttrykk: { en: 'Uttrykk', flere: 'Uttrykk' },
  ordtak: { en: 'Ordtak', flere: 'Ordtak' },
  gammelt: { en: 'Gammelt ord', flere: 'Gamle ord' },
  dialekt: { en: 'Dialektord', flere: 'Dialekt' },
  slang: { en: 'Slang', flere: 'Slang' },
};
// Kategoriene «Dagens uttrykk» trekkes fra
const DAGENS_KATEGORIER = ['uttrykk', 'ordtak'];
const LAGER = 'gjedda-lagrede';

const $ = (id) => document.getElementById(id);
const stor = (s) => s.charAt(0).toUpperCase() + s.slice(1);

let samling = [];
let gjeldende = null;
let vistDato = null; // satt når dagens uttrykk vises
let bunke = [];
let lagrede = lesLagrede();

/* ---------- Data ---------- */

function lagId(tittel) {
  return tittel.toLowerCase()
    .replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// «å gå på limpinnen» skal stå under G, ikke Å
const sorteringsnokkel = (tittel) => tittel.replace(/^å /i, '');

const normaliser = (s) => s.toLowerCase().replace(/[«»",.!?]/g, '').trim();

function klargjor(rader) {
  const sorter = new Intl.Collator('nb').compare;
  return rader
    .map((rad) => ({
      ...rad,
      id: rad.id ?? lagId(rad.tittel),
      sokTittel: normaliser(rad.tittel),
      sokAlt: normaliser([rad.tittel, rad.betydning, rad.omrade ?? '', ...(rad.stikkord ?? [])].join(' ')),
    }))
    .sort((a, b) => sorter(sorteringsnokkel(a.tittel), sorteringsnokkel(b.tittel)));
}

/* ---------- Dagens og tilfeldig ---------- */

// Datoen i Norge, slik at alle får samme uttrykk samtidig
const datoINorge = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo' }).format(new Date());

// Går gjennom hele utvalget i stokket rekkefølge før noe gjentas
function dagens(dato) {
  const utvalg = samling.filter((u) => DAGENS_KATEGORIER.includes(u.kategori));
  const dag = Math.floor(Date.parse(dato) / 864e5);
  const runde = Math.floor(dag / utvalg.length);
  const stokket = utvalg
    .map((u) => [hash(`${runde}:${u.id}`), u])
    .sort((a, b) => a[0] - b[0]);
  return stokket[dag % utvalg.length][1];
}

function trekkTilfeldig() {
  if (!bunke.length) {
    bunke = [...samling];
    for (let i = bunke.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bunke[i], bunke[j]] = [bunke[j], bunke[i]];
    }
  }
  const neste = bunke.pop();
  return neste === gjeldende ? trekkTilfeldig() : neste;
}

/* ---------- Lagrede uttrykk ---------- */

function lesLagrede() {
  try {
    const verdi = JSON.parse(localStorage.getItem(LAGER));
    return new Set(Array.isArray(verdi) ? verdi : []);
  } catch {
    return new Set();
  }
}

function byttLagret(id) {
  lagrede.has(id) ? lagrede.delete(id) : lagrede.add(id);
  try {
    localStorage.setItem(LAGER, JSON.stringify([...lagrede]));
  } catch { /* privat modus: valgene varer til siden lukkes */ }
  oppdaterLagreknapp();
  oppdaterAntallLagrede();
  if (valgtKategori() === 'lagrede') {
    visListe();
  } else {
    const knapp = document.querySelector(`.liste button[data-id="${CSS.escape(id)}"]`);
    if (knapp) settLagret(knapp, id);
  }
}

function settLagret(knapp, id) {
  const er = lagrede.has(id);
  knapp.setAttribute('aria-pressed', er);
  knapp.textContent = er ? 'Lagret' : 'Lagre';
}

const oppdaterLagreknapp = () => gjeldende && settLagret($('lagre'), gjeldende.id);

function oppdaterAntallLagrede() {
  const kjente = samling.filter((u) => lagrede.has(u.id)).length;
  document.querySelector('[data-antall=lagrede]').textContent = kjente;
}

/* ---------- Visning av ett uttrykk ---------- */

function vis(uttrykk, { dato = null, animer = false } = {}) {
  gjeldende = uttrykk;
  vistDato = dato;

  const kontekst = $('kontekst');
  if (dato) {
    const pen = new Intl.DateTimeFormat('nb', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
      .format(new Date(dato));
    kontekst.textContent = `Dagens uttrykk, ${pen}`;
  } else {
    kontekst.textContent = KATEGORIER[uttrykk.kategori]?.en ?? '';
    const lenke = Object.assign(document.createElement('a'), { href: '#', textContent: 'Vis dagens uttrykk' });
    kontekst.append(lenke);
  }

  const tittel = $('tittel');
  tittel.textContent = stor(uttrykk.tittel);
  tittel.classList.toggle('lang', uttrykk.tittel.length > 32);
  $('betydning').textContent = uttrykk.betydning;
  $('eksempel').textContent = uttrykk.eksempel ?? '';
  $('eksempel').hidden = !uttrykk.eksempel;

  $('detaljer').replaceChildren(
    ...[['Opphav', uttrykk.opphav], ['Område', uttrykk.omrade && stor(uttrykk.omrade)]]
      .filter(([, verdi]) => verdi)
      .map(([navn, verdi]) => {
        const div = document.createElement('div');
        div.append(
          Object.assign(document.createElement('dt'), { textContent: navn }),
          Object.assign(document.createElement('dd'), { textContent: verdi }),
        );
        return div;
      }),
  );

  $('del').textContent = 'Kopier lenke';
  $('knapper').hidden = false;
  oppdaterLagreknapp();
  document.title = dato ? 'Gjedda i sivet – norske ord og uttrykk' : `${stor(uttrykk.tittel)} – Gjedda i sivet`;
  tegnBand($('band'), uttrykk.id, animer);
}

// Adressen styrer hva som vises: #/id for ett uttrykk, ellers dagens
function visFraAdresse(animer = false) {
  const treff = location.hash.match(/^#\/(.+)$/);
  const uttrykk = treff && samling.find((u) => u.id === treff[1]);
  if (uttrykk) return vis(uttrykk, { animer });
  const dato = datoINorge();
  vis(dagens(dato), { dato, animer });
}

/* ---------- Liste, søk og filter ---------- */

const valgtKategori = () => new FormData($('filter')).get('kategori');

function lagFilter() {
  const antall = (k) => samling.filter((u) => u.kategori === k).length;
  const valg = [
    ['alle', 'Alle', samling.length],
    ...Object.entries(KATEGORIER).map(([k, navn]) => [k, navn.flere, antall(k)]),
    ['lagrede', 'Lagrede', 0],
  ];
  $('valg').innerHTML = valg.map(([verdi, navn, n], i) => `
    <label><input type="radio" name="kategori" value="${verdi}" ${i ? '' : 'checked'}>${navn} <span data-antall="${verdi}">${n}</span></label>`).join('');
  oppdaterAntallLagrede();
}

function finn() {
  const ord = normaliser($('sok').value).split(/\s+/).filter(Boolean);
  const kategori = valgtKategori();
  const treff = samling.filter((u) =>
    (kategori === 'alle' || (kategori === 'lagrede' ? lagrede.has(u.id) : u.kategori === kategori))
    && ord.every((o) => u.sokAlt.includes(o)));
  if (!ord.length) return treff;
  // Treff i selve uttrykket kommer før treff i forklaringen
  const iTittel = (u) => ord.every((o) => u.sokTittel.includes(o));
  return [...treff.filter(iTittel), ...treff.filter((u) => !iTittel(u))];
}

function visListe() {
  const treff = finn();
  const sok = $('sok').value.trim();
  $('antall').textContent = treff.length
    ? `${treff.length} oppslag`
    : valgtKategori() === 'lagrede' && !sok
      ? 'Du har ikke lagret noe ennå. Trykk «Lagre» ved et uttrykk for å samle det her.'
      : `Ingen treff på «${sok}». Prøv et kortere ord eller en annen kategori.`;

  $('liste').replaceChildren(...treff.map((u) => {
    const li = document.createElement('li');
    const h3 = document.createElement('h3');
    h3.append(Object.assign(document.createElement('a'), { href: `#/${u.id}`, textContent: stor(u.tittel) }));
    const p = Object.assign(document.createElement('p'), { textContent: u.betydning });
    const knapp = Object.assign(document.createElement('button'), { type: 'button' });
    knapp.dataset.id = u.id;
    knapp.setAttribute('aria-label', `Lagre ${u.tittel}`);
    settLagret(knapp, u.id);
    li.append(h3, p, knapp);
    return li;
  }));
}

/* ---------- Hendelser ---------- */

function koble() {
  $('tilfeldig').addEventListener('click', () => {
    location.hash = `/${trekkTilfeldig().id}`;
  });
  $('lagre').addEventListener('click', () => byttLagret(gjeldende.id));
  $('del').addEventListener('click', async () => {
    const adresse = `${location.origin}${location.pathname}#/${gjeldende.id}`;
    try {
      await navigator.clipboard.writeText(adresse);
      $('del').textContent = 'Lenke kopiert';
    } catch {
      prompt('Kopier lenken:', adresse);
    }
  });

  $('filter').addEventListener('input', visListe);
  $('filter').addEventListener('submit', (e) => e.preventDefault());
  $('liste').addEventListener('click', (e) => {
    const knapp = e.target.closest('button');
    if (knapp) return byttLagret(knapp.dataset.id);
    if (e.target.closest('a')) {
      scrollTo({ top: 0 });
      $('tittel').focus({ preventScroll: true });
    }
  });

  addEventListener('hashchange', () => {
    if (location.hash !== '#samling') visFraAdresse(true);
  });

  // Tegn båndet på nytt når plassen endrer seg
  let bredde = innerWidth;
  let hoyde = $('band').clientHeight;
  new ResizeObserver(() => {
    const ny = $('band').clientHeight;
    if (innerWidth === bredde && ny === hoyde) return;
    bredde = innerWidth;
    hoyde = ny;
    tegnBand($('band'), gjeldende.id, false);
  }).observe($('band'));

  // Bytt til nytt uttrykk hvis fanen har stått åpen over midnatt
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && vistDato && vistDato !== datoINorge()) visFraAdresse(true);
  });
}

try {
  const svar = await fetch('data/uttrykk.json');
  if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
  samling = klargjor(await svar.json());
  lagFilter();
  visFraAdresse();
  visListe();
  koble();
} catch (feil) {
  console.error(feil);
  $('kontekst').textContent = location.protocol === 'file:'
    ? 'Siden må kjøres fra en webserver. Kjør «python3 -m http.server» i mappa og åpne localhost:8000.'
    : 'Ordsamlingen kunne ikke lastes. Last siden på nytt, og sjekk at data/uttrykk.json er gyldig JSON.';
}
