# Vinořský rondel – Mapová archeologie

Interaktivní rekonstrukce 3.12.1, experimentální Babylon.js 8.0.0 a záložní WebGL. Archeologický půdorys a krajina jsou pracovní rekonstrukcí, nikoli geodeticky ověřeným modelem. Astronomické výsledky jsou orientační.

## GitHub Pages
1. Založte veřejný repozitář `vinorsky-rondel` s větví `main`.
2. Nahrajte obsah tohoto ZIPu včetně skryté složky `.github` (nikoli ZIP samotný). Alternativně použijte Git CLI.
3. Settings → Pages → Build and deployment → Source → GitHub Actions.
4. Actions → Publish Vinořský rondel → Run workflow (main).
5. Po úspěšném běhu je adresa webu uvedena v Settings → Pages.

Workflow stáhne přesně Babylon.js 8.0.0, zkopíruje knihovnu a dostupné licenční soubory do vendor a zveřejní pouze statický web. V aplikaci aktivujte Babylon.js v sekci Grafický engine 2.0. Pokud selže, použijte původní WebGL.

## Lokální provoz
`npm install --ignore-scripts` a `npm run prepare-engine`, následně například `python -m http.server 8000` a otevřít http://localhost:8000.

## Omezení
Workflow nebyl spuštěn na GitHubu, Babylon renderer nebyl vizuálně ověřen. Fotografické PBR textury nejsou přiloženy. Historické lunární efemeridy nejsou přesně validovány. Babylon.js má licenci Apache-2.0; licence samotného projektu musí být určena vlastníkem. Další informace viz přiložené dokumenty a material-sources.json.
