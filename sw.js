/* =====================================================================
   Service worker: tiene in cache il guscio dell'app (pagina, script,
   icone) cosi' l'app si apre anche se il PC che la serve e' spento.
   I DATI non vengono mai messi in cache: arrivano in tempo reale dal
   broker MQTT e non passano di qui.

   Quando modifichi index.html o app.js, alza il numero di VERSIONE:
   altrimenti il telefono continua a mostrare la copia vecchia.
   ===================================================================== */
var VERSIONE = "cruscotto-fv-v49";   // 02/11/2026: scritta THDv a due livelli (arancione 5-8 %, rosso oltre 8 %). Prima v48 (18/10)
// v47:   // 18/10/2026: utente predefinito ferdinando; ?completo non cancella piu' la password
// v46:   // 17/10/2026 notte: invio ogni 30 s, avviso "nessun dato" a 75 s
// v45: 17/10/2026 sera: Coefficienti VDE sempre visibile, settore in attesa al cambio strumento
//   // 17/10/2026: scelta dello strumento ICO Scout 01-04
//   // 10/10/2026: cliente in prova (solo lettura)
//   // 09/10/2026: beta di settore aggiornati (lotto 08/10) e settore commercio
var GUSCIO = [
  "./",
  "index.html",
  "app.js?v=49",
  "mqtt.min.js",
  "manifest.webmanifest",
  "icona-192.png",
  "icona-512.png",
  "icona-maskable-512.png"
];

self.addEventListener("install", function (ev) {
  ev.waitUntil(
    caches.open(VERSIONE).then(function (c) { return c.addAll(GUSCIO); })
          .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (ev) {
  ev.waitUntil(
    caches.keys().then(function (chiavi) {
      return Promise.all(chiavi.map(function (k) {
        if (k !== VERSIONE) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (ev) {
  var r = ev.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.origin !== self.location.origin) return;   /* il broker non passa di qui */

  /* Rete per prima, cache come rete di salvataggio: cosi' una modifica al
     file sul PC si vede subito, ma con il PC spento l'app parte lo stesso. */
  ev.respondWith(
    fetch(r).then(function (risp) {
      var copia = risp.clone();
      caches.open(VERSIONE).then(function (c) { c.put(r, copia); }).catch(function () {});
      return risp;
    }).catch(function () {
      return caches.match(r).then(function (hit) {
        return hit || caches.match("index.html");
      });
    })
  );
});
