function guideLookupText(value) {
  return value.normalize('NFKC').toLocaleLowerCase()
    .replace(/[ぁ-ゖ]/g, kana => String.fromCharCode(kana.charCodeAt(0) + 96));
}

for (const group of document.querySelectorAll('[data-guide-lookup]')) {
  const search = group.querySelector('input[type=search]');
  const output = group.querySelector('output');
  const rows = [...group.querySelectorAll('tbody tr')].map(row => [row, guideLookupText(row.textContent)]);
  search.closest('.guide-lookup').hidden = false;

  function filterGuideRows() {
    const words = guideLookupText(search.value).trim().split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const [row, content] of rows) {
      row.hidden = !words.every(word => content.includes(word));
      if (!row.hidden) visible++;
    }
    output.textContent = visible ? `${visible} / ${rows.length}件` : '該当する項目はありません。';
  }
  search.addEventListener('input', filterGuideRows);
  filterGuideRows();
}

function openLinkedGuideSection() {
  const id = location.hash.slice(1);
  const target = id && document.getElementById(id);
  if (!target) return;
  const details = target.closest('details');
  if (details && !details.open) {
    details.open = true;
    target.scrollIntoView({ block: 'start' });
  }
}
window.addEventListener('hashchange', openLinkedGuideSection);
openLinkedGuideSection();
