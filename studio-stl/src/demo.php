<?php if (!defined('DEMO_DESIGNER_CLUB')) { http_response_code(404); exit; } ?>
<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="referrer" content="no-referrer">
  <meta name="robots" content="noindex,nofollow">
  <title>Demo Designer Club · STL dal catalogo web</title>
  <link rel="stylesheet" href="?asset=studio.css">
  <script type="module" src="?asset=studio.js"></script>
</head>
<body>
  <header><span class="brand">CAD3D<span>.Expert</span></span><i></i><b>Demo Designer Club</b><button id="splitWindows" disabled>Affianca finestre</button><form method="post"><button name="logout" value="1">Esci</button></form></header>
  <main>
    <h1>Lo STL dal catalogo web</h1>
    <p class="intro">Questa demo verifica se la tavola 3D del sito provvisorio invia al browser uno STL che si può visualizzare e salvare.</p>
    <form id="lookup">
      <label for="source">Pagina o codice articolo Designer Club</label>
      <div class="search"><input id="source" type="text" autocomplete="off" spellcheck="false" placeholder="Incolla il link della scheda oppure il codice articolo" required><button>Apri scheda</button></div>
      <p id="inputError" role="alert" hidden></p>
    </form>
    <div class="split">
      <section class="panel product" aria-labelledby="productHeading">
        <div class="bar"><h2 id="productHeading">Scheda prodotto</h2><a id="original" target="_blank" rel="noopener noreferrer" hidden>Apri sito originale</a></div>
        <div class="photo">
          <img id="photo" alt="" hidden><span id="photoStatus">Caricamento catalogo…</span>
          <div class="tabs" aria-label="Immagini prodotto"><button id="pic" aria-pressed="true">Prodotto</button><button id="drawing" aria-pressed="false" disabled>Disegno quotato</button></div>
        </div>
        <div class="details"><div class="meta">DESIGNER CLUB · PLASTIC PRONGS</div><h3 id="name">Catalogo Designer Club</h3>
          <div class="choices"><label>Articolo<select id="family"></select></label><label>Variante<select id="variant"></select></label></div>
        </div>
      </section>
      <section class="panel model" aria-labelledby="modelHeading">
        <div class="bar"><h2 id="modelHeading">Anteprima STL</h2><button id="reset" class="link" disabled>Ripristina vista</button></div>
        <div id="stage" class="stage">
          <canvas id="canvas" tabindex="0" aria-label="Anteprima tridimensionale. Trascina o usa le frecce per ruotare. Usa la rotella, più o meno per lo zoom."></canvas>
          <div id="empty" class="empty" role="status">Attendo una scheda prodotto.</div>
          <div class="stage-caption" id="gesture" hidden>Trascina per ruotare · Scorri per lo zoom</div>
        </div>
        <div class="details"><div class="model-top"><div><div class="meta">FILE STL</div><h3 id="filename">Nessun file selezionato</h3></div><a id="download" class="save" aria-disabled="true">Salva STL</a></div>
          <div class="stats"><div><span>Ingombro X × Y × Z</span><strong id="bounds">—</strong></div><div><span>Triangoli</span><strong id="faces">—</strong></div></div>
          <p class="status" id="status" role="status"></p>
        </div>
      </section>
    </div>
    <details class="evidence" id="proof" hidden><summary>Verifica la provenienza del file</summary>
      <p>La tavola indicata qui sotto ha fornito i byte mostrati in anteprima. Confronta l’impronta SHA-256 con quella del file salvato per verificarne l’identità.</p>
      <dl><dt>Fonte sul sito provvisorio</dt><dd><a id="originLink" target="_blank" rel="noopener noreferrer"></a></dd>
        <dt>Dimensione del file</dt><dd id="payloadSize"></dd><dt>SHA-256</dt><dd><code id="digest"></code></dd></dl>
    </details>
  </main>
</body>
</html>
