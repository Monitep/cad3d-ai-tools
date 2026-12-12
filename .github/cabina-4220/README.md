# Cabina 4220, Costa Smeralda

Applicazione statica autonoma in `/ai/cabina-4220/`. Modello basato sul video della cabina, sulla [posizione sul ponte](https://cruisesheet.com/cruise-lines/costa/smeralda/cabin/4220) e sulle [cabine esterne](https://cruisedeckplans.com/ships/category-detail.php?c=2932&ship=Costa-Smeralda). Le proporzioni sono ricostruite a vista. Il disegno dietro la TV è un’interpretazione della decorazione architettonica. L’unico fotogramma utilizzato mostra il mare, senza persone. Tenere il filmato originale fuori dal repository.

Il pacchetto pubblicato contiene già il codice compilato, le luci precalcolate e cinque panorami di riserva. Tutte le risorse necessarie sono locali. La visita parte in WebGL 2 e passa alla versione Canvas 2D se necessario. Per provare direttamente i panorami aggiungere `?panorama` all’URL.

## Manutenzione

Da un checkout di lavoro pulito, nella radice del repository, con Node, Python 3, NumPy ed embreex 4.4.0.post1. Gli script di calcolo creano i file temporanei P, N, T e spots.json. Usare una copia di lavoro separata.

```sh
D=.github/cabina-4220
npm install --no-save --no-package-lock three@0.175.0 esbuild@0.28.2
node "$D/geometria.mjs"
python "$D/bake.py"
node_modules/.bin/esbuild "$D/app.mjs" --bundle --minify --outfile=cabina-4220/visita.js
python -m http.server 8304 --bind 127.0.0.1 --directory cabina-4220
```

Dopo un cambiamento alla geometria rigenerare insieme `luce.bin` e `visita.js`. Per aggiornare i panorami lasciare il server acceso, installare Playwright per Python con Chromium e usare un secondo terminale dalla radice.

```sh
D=.github/cabina-4220
cat "$D/app.mjs" "$D/cubemap.mjs" > "$D/foto-locale.mjs"
node_modules/.bin/esbuild "$D/foto-locale.mjs" --bundle --outfile=shot.js
python "$D/panorami.py"
```

Per l'anteprima social acquisire la vista iniziale a 1200 × 675 pixel senza controlli. Tenere nel repository solo i sorgenti di questa cartella e i risultati in `cabina-4220/`. La pubblicazione usa il flusso esistente su main. La home del sito resta invariata.
