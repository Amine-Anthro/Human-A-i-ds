// ── Human A(i)ds — Helpers JS partagés par toutes les pages du site ────────
//
// Centralise l'URL de l'API, les helpers fetch et le formatage français des
// chiffres pour que chaque page n'ait qu'à appeler `HA.communityStats()` au
// lieu de répéter le boilerplate fetch + format.
//
// Ce fichier est chargé par chaque page via <script src="site.js"></script>.

(function () {
  // ── Config ────────────────────────────────────────────────────────────────
  // L'URL de l'API peut être surchargée AVANT le chargement de ce script :
  //   <script>window.HA_API_URL = 'https://api.human-aids.org'</script>
  //   <script src="site.js"></script>
  // Sinon : API locale quand la page est ouverte en local, API de production ailleurs.
  const isLocal = ['', 'localhost', '127.0.0.1'].includes(location.hostname);
  const API_URL = window.HA_API_URL || (isLocal ? 'http://localhost:5100' : 'https://api.human-aids.org');

  // ── Formats français ──────────────────────────────────────────────────────
  // Espace fine insécable comme séparateur de milliers, virgule décimale.
  const euroFmt = new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency: 'EUR',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  // Une pub rapporte une fraction de centime : sous 1 €, deux décimales afficheraient 0,00 €.
  const smallEuroFmt = new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency: 'EUR',
    minimumFractionDigits: 4, maximumFractionDigits: 4,
  });
  const numFmt = new Intl.NumberFormat('fr-FR');

  function formatEuros(n) {
    if (n == null || isNaN(n)) return '0,00 €';
    return (n > 0 && n < 1 ? smallEuroFmt : euroFmt).format(n);
  }

  function formatNumber(n) {
    if (n == null || isNaN(n)) return '0';
    return numFmt.format(n);
  }

  // ── Fetch helpers ─────────────────────────────────────────────────────────
  async function getJSON(path) {
    const r = await fetch(`${API_URL}${path}`, { mode: 'cors' });
    if (!r.ok) throw new Error(`${path} → ${r.status}`);
    return r.json();
  }

  // Récupère les stats communautaires (total généré, breakdown par ONG).
  // Cache simple en mémoire pendant 30 s pour ne pas marteler le backend
  // si plusieurs blocs de la même page consomment ces données.
  let statsCache = null;
  let statsCacheAt = 0;
  async function communityStats() {
    if (statsCache && Date.now() - statsCacheAt < 30_000) return statsCache;
    const data = await getJSON('/api/public/community-stats');
    statsCache = data;
    statsCacheAt = Date.now();
    return data;
  }

  // Liste publique des ONGs (utilisée par ong-partenaires.html).
  async function ongs() {
    return getJSON('/api/ongs');
  }

  // Historique mensuel d'une ONG (utilisé par transparence.html).
  async function ongContributions(id) {
    return getJSON(`/api/ongs/${id}/contributions`);
  }

  // ── Hydratation déclarative ───────────────────────────────────────────────
  // Pour chaque élément avec l'attribut `data-ha-bind="cleAttendue"`,
  // remplace son textContent par la valeur correspondante des stats.
  // Clés supportées :
  //   total-euros            → total cumulé généré
  //   today-euros            → généré aujourd'hui
  //   contributors-count     → nombre de contributeurs uniques
  //   ong:<short>:euros      → euros générés pour une ONG (ex. ong:PAM:euros)
  //   ong:<short>:units      → unités métaphore d'une ONG
  //
  // Avantage : les pages n'écrivent pas de JS spécifique, elles posent juste
  // des `<span data-ha-bind="total-euros">0,00 €</span>` dans le HTML.
  async function hydrate() {
    try {
      const stats = await communityStats();
      const byKey = {
        'total-euros': formatEuros(stats.totalEuros),
        'today-euros': formatEuros(stats.todayEuros),
        'contributors-count': formatNumber(stats.contributorsCount),
      };
      for (const ong of stats.ongs) {
        byKey[`ong:${ong.shortName}:euros`] = formatEuros(ong.totalEuros);
        byKey[`ong:${ong.shortName}:units`] = `${formatNumber(ong.totalMetaphorUnits)} ${ong.metaphorLabel}`;
      }

      document.querySelectorAll('[data-ha-bind]').forEach(el => {
        const key = el.dataset.haBind;
        if (key in byKey) el.textContent = byKey[key];
      });

      // Petit hook pour les pages qui veulent réagir à la dispo des stats.
      window.dispatchEvent(new CustomEvent('ha:stats', { detail: stats }));
    } catch (e) {
      // En cas d'erreur (API down), on laisse le contenu HTML par défaut.
      // Pas de toast — un site marketing ne casse pas pour un compteur.
      console.warn('[Human A(i)ds] stats unavailable:', e.message);
      window.dispatchEvent(new CustomEvent('ha:stats-error', { detail: e }));
    }
  }

  // ── Liens vers l'API ──────────────────────────────────────────────────────
  // `<a data-ha-api="/api/…">` : le lien suit l'API utilisée par la page.
  function linkApi() {
    document.querySelectorAll('[data-ha-api]').forEach(a => { a.href = API_URL + a.dataset.haApi; });
  }

  // ── Menu mobile ───────────────────────────────────────────────────────────
  function initMenu() {
    const burger = document.querySelector('.nav-burger');
    if (!burger) return;
    const nav = burger.closest('nav');
    const toggle = open => {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
    };
    burger.addEventListener('click', () => toggle(!nav.classList.contains('open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
    document.addEventListener('click', e => { if (!nav.contains(e.target)) toggle(false); });
  }

  function init() {
    initMenu();
    linkApi();
    hydrate();
  }

  // ── Exposition publique ───────────────────────────────────────────────────
  window.HA = {
    API_URL,
    formatEuros, formatNumber,
    communityStats, ongs, ongContributions,
    hydrate,
  };

  // Démarre automatiquement quand le DOM est prêt. Les pages qui veulent
  // un contrôle plus fin peuvent appeler `HA.hydrate()` ou les fetchs eux-mêmes.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
