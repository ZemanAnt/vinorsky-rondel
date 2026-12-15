Vinořský rondel 3.12.1 – Memory & Stability Fix

Rozbalte ZIP. Windows: INSTALACE.bat (Node.js LTS, připojení k internetu).
Alternativně npm install --ignore-scripts a npm run prepare-engine.
Otevřete index.html v Chrome/Edge. V panelu Grafický engine 2.0 klikněte na Spustit Babylon.js. Lokální vendor/babylon.js má přednost. Volitelný CDN lze vypnout.
Knihovna není přiložena. Po instalaci lze provozovat offline. Pro web publikujte index.html a vendor včetně licenčních souborů.

Změny: časový limit načítání, uvolnění rendereru při chybě, návrat k původnímu WebGL, samostatné vrstvy oblohy a objektů, cache astronomických linií, omezení rozlišení dle kvality. Archeologická geometrie a výpočty převzaty beze změn. Bez lidí a nových externích obrázků.

Ověření: node --check inline skriptů úspěšný. Chromium zablokovalo file:// (ERR_BLOCKED_BY_ADMINISTRATOR); DNS znemožnilo stažení Babylon.js. Runtime a vizuální výsledek neověřeny. Při chybě použijte původní renderer. WebGPU, skutečné fotografické PBR textury a plný přenos animací nejsou dokončeny.


2.1: V sekci PBR materiály vyberte lokální albedo, OpenGL normal a grayscale roughness mapy (ideálně 1K–2K). Mapy jsou jen v paměti relace. Fungují pouze v Babylon rendereru. Zdroje CC0 viz material-sources.json. Fotografie nejsou součástí balíčku, stažení v prostředí selhalo.


2.2: Nepravidelná políčka, pěšiny, členitost louky, klasy a druhové odstíny stromů. Oprava seskupování trojúhelníků Babylon. Procedurální podklady; bez nových externích obrázků. GLB import a animace vegetace v Babylon zatím nepřeneseny.

Atmospheric World: cinema/research mode, adjustable optical haze and cloud detail. Babylon runtime not verified.
