# Gjedda i sivet

Nettside med norske uttrykk, ordtak, gamle ord, dialektord og slang. Ren HTML, CSS og JavaScript uten byggesteg.

## Kjør lokalt

```sh
python3 -m http.server
```

Åpne <http://localhost:8000>. Siden virker ikke ved å åpne `index.html` direkte, fordi nettleseren blokkerer lasting av JSON fra `file://`.

## Publiser på GitHub Pages

1. Legg innholdet i denne mappa i roten av et repo.
2. Gå til **Settings → Pages**, velg **Deploy from a branch**, `main` og `/ (root)`.

Alle stier er relative, så siden fungerer også under `brukernavn.github.io/reponavn/`.

## Legg til et uttrykk

Legg et objekt i `data/uttrykk.json`. Rekkefølgen er likegyldig.

| Felt | Påkrevd | Innhold |
| --- | --- | --- |
| `tittel` | ja | Uttrykket, med liten forbokstav |
| `kategori` | ja | `uttrykk`, `ordtak`, `gammelt`, `dialekt` eller `slang` |
| `betydning` | ja | Forklaring |
| `eksempel` | nei | Eksempelsetning |
| `opphav` | nei | Hvor uttrykket kommer fra |
| `omrade` | nei | Hvor i landet det brukes |
| `stikkord` | nei | Liste med ekstra søkeord |
| `id` | nei | Lages av tittelen. Sett den selv hvis du endrer en tittel og vil beholde gamle lenker |

## Slik virker dagens uttrykk

Uttrykket regnes ut fra datoen i Norge, så alle ser det samme uten server. Utvalget er uttrykk og ordtak (`DAGENS_KATEGORIER` i `app.js`), og alle vises én gang før noe gjentas. Når du legger til eller fjerner uttrykk og ordtak, endres rekkefølgen, også for dagen i dag.

## Filer

- `app.js`: visning, søk, lagring og dagens uttrykk
- `band.js`: det vevde båndet, som er unikt for hvert uttrykk
- `stil.css`: farger og typografi, med fargene samlet øverst
- `fonter/`: Vollkorn og Alegreya Sans, begge under SIL Open Font License
