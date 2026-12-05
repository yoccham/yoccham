// Keep existing links to studies working after the gallery moved to Commissions.
(() => {
  const destinations = new Set([
    '#studio-studies', '#celadon-mug', '#oak-stool', '#lounge-chair',
    '#kasane-lamp', '#kohaku-bakeshop', '#courtyard-house',
  ]);

  function followMovedStudy() {
    const hash = window.location.hash;
    if (!destinations.has(hash) || document.getElementById(hash.slice(1))) return;

    const section = document.documentElement.lang === 'en' ? '/home/en/services/' : '/home/services/';
    window.location.replace(section + hash);
  }

  followMovedStudy();
  window.addEventListener('hashchange', followMovedStudy);
})();
