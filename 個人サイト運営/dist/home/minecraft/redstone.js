const difficultyLabels = ['', '入門', '初級', '中級', '上級'];
const circuitById = new Map(circuitPlans.map(plan => [plan.id, plan]));
const circuitDirections = {
  north: ['↑', '北'], east: ['→', '東'], south: ['↓', '南'], west: ['←', '西'],
  up: ['⇧', '上'], down: ['⇩', '下']
};

function circuitNode(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function planCells(plan) {
  return [...new Map(plan.cells.map(cell => [cell.slice(0, 3).join(','), cell])).values()];
}

function describeBlock(state) {
  const [block, properties = ''] = state.split('[');
  const [name, icon] = circuitBlocks[block];
  const direction = properties.match(/(?:facing|orientation)=([a-z]+)/)?.[1];
  const pointing = circuitDirections[block === 'repeater' || block === 'comparator' ? opposite[direction] : direction];
  const suffixes = [];
  if (pointing) {
    const action = { repeater: '出力が', comparator: '出力が', observer: '観察する顔が', piston: '押し出す面が', sticky_piston: '粘着面が', hopper: '排出口が', crafter: '排出口が', redstone_wall_torch: '取り付けた石から見て' }[block] ?? '正面が';
    suffixes.push(`${action}${pointing[1]}`);
  }
  const delay = properties.match(/delay=(\d+)/)?.[1];
  if (delay) suffixes.push(`遅延${delay}`);
  if (properties.includes('mode=subtract')) suffixes.push('減算モード');
  if (properties.includes('half=upper')) suffixes.push('上半分・下半分と一体');
  if (properties.includes('shape=north_south')) suffixes.push('南北方向');
  const note = properties.match(/note=(\d+)/)?.[1];
  if (note) suffixes.push(`右クリック${note}回`);
  return {name, icon, arrow: pointing?.[0], text: [name, ...suffixes].join(' · ')};
}

function renderDiagram(host, plan, mini = false) {
  const cells = planCells(plan);
  const width = Math.max(plan.width ?? 0, ...cells.map(cell => cell[0] + 1));
  const depth = Math.max(...cells.map(cell => cell[2] + 1));
  const levels = [...new Set(cells.map(cell => cell[1]))].sort((a, b) => a - b);
  const choices = circuitNode('div', 'diagram-layers');
  choices.setAttribute('aria-label', '配置図の高さ');
  choices.setAttribute('role', 'group');
  const viewport = circuitNode('div', 'diagram-scroll');
  const legend = circuitNode('details', 'diagram-legend');
  const list = circuitNode('ul', 'diagram-coordinates');
  const north = circuitNode('p', 'diagram-north', '↑ 北  ·  東 →');
  const floorButtons = new Map();
  legend.append(circuitNode('summary', '', 'この高さの座標・ブロック名・向き'), list);

  function showLayer(y) {
    for (const [height, button] of floorButtons) button.setAttribute('aria-pressed', String(height === y));
    const layer = cells.filter(cell => cell[1] === y);
    const keyed = new Map(layer.map(([x, , z, state]) => [`${x},${z}`, state]));
    const board = circuitNode('table', 'diagram-table');
    board.setAttribute('aria-label', `${plan.name}の高さY${y}の配置`);
    const head = board.createTHead().insertRow();
    head.append(circuitNode('td', 'diagram-corner', 'Z↓'));
    for (let x = 0; x < width; x++) {
      const label = circuitNode('th', '', `X${x}`);
      label.scope = 'col';
      head.append(label);
    }
    const body = board.createTBody();
    for (let z = 0; z < depth; z++) {
      const row = body.insertRow();
      const label = circuitNode('th', '', `${z}`);
      label.scope = 'row';
      row.append(label);
      for (let x = 0; x < width; x++) {
        const tile = row.insertCell();
        const state = keyed.get(`${x},${z}`);
        if (!state) continue;
        const block = describeBlock(state);
        tile.className = 'diagram-tile';
        tile.title = `X${x} · Y${y} · Z${z} · ${block.text}`;
        const icon = circuitNode('img', '');
        icon.src = `assets/circuits/${block.icon}.png`;
        icon.alt = block.text;
        icon.width = 32;
        icon.height = 32;
        tile.append(icon);
        if (block.arrow) {
          const arrow = circuitNode('span', 'diagram-arrow', block.arrow);
          arrow.setAttribute('aria-hidden', 'true');
          tile.append(arrow);
        }
      }
    }
    viewport.replaceChildren(board);
    list.replaceChildren(...layer.sort((a, b) => a[2] - b[2] || a[0] - b[0]).map(([x, , z, state]) =>
      circuitNode('li', '', `X${x} · Z${z}  —  ${describeBlock(state).text}`)));
  }

  for (const y of levels) {
    const button = circuitNode('button', 'music-action', `Y${y}`);
    button.type = 'button';
    button.addEventListener('click', () => showLayer(y));
    floorButtons.set(y, button);
    choices.append(button);
  }
  host.classList.add('circuit-diagram');
  host.append(choices, north, viewport, legend);
  if (!mini) legend.open = true;
  showLayer(mini && levels.includes(1) ? 1 : levels[0]);
}

function showCircuitLibrary(form) {
  const category = form.querySelector('#circuit-category');
  const sort = form.querySelector('#circuit-sort');
  const search = form.querySelector('#circuit-search');
  const priorities = form.querySelector('#circuit-priorities');
  const list = document.querySelector('#circuit-list');

  for (const [key, name] of Object.entries(circuitCategories)) category.add(new Option(name, key));
  for (const [key, name] of Object.entries(circuitPriorities)) {
    const chip = circuitNode('label', 'circuit-chip');
    const input = circuitNode('input', '');
    input.type = 'checkbox';
    input.value = key;
    chip.append(input, circuitNode('span', '', name));
    priorities.append(chip);
  }
  const params = new URLSearchParams(location.search);
  category.value = circuitCategories[params.get('category')] ? params.get('category') : '';
  search.value = params.get('q') ?? '';
  const storedSort = params.get('sort');
  if ([...sort.options].some(option => option.value === storedSort)) sort.value = storedSort;
  for (const input of priorities.querySelectorAll('input')) input.checked = params.getAll('focus').includes(input.value);

  function render() {
    const selected = [...priorities.querySelectorAll('input:checked')].map(input => input.value);
    const terms = search.value.normalize('NFKC').trim().toLowerCase().split(/\s+/);
    const options = new URLSearchParams();
    if (category.value) options.set('category', category.value);
    if (search.value.trim()) options.set('q', search.value.trim());
    if (sort.value !== 'recommended') options.set('sort', sort.value);
    for (const key of selected) options.append('focus', key);
    const matches = circuitPlans.filter(plan => (!category.value || plan.category === category.value)
      && terms.every(term => `${plan.name} ${plan.description} ${circuitCategories[plan.category]}`.normalize('NFKC').toLowerCase().includes(term)));
    const rating = plan => selected.filter(key => plan.tags.includes(key)).length;
    const byName = (a, b) => a.name.localeCompare(b.name, 'ja');
    const lowFirst = (a, b) => a.level - b.level || byName(a, b);
    const order = {
      easy: lowFirst, hard: (a, b) => b.level - a.level || byName(a, b), name: byName,
      recommended: (a, b) => rating(b) - rating(a) || lowFirst(a, b)
    };
    matches.sort(order[sort.value] ?? order.recommended);
    list.replaceChildren(...matches.map(plan => {
      const card = circuitNode('li', 'circuit-card');
      const match = selected.filter(key => plan.tags.includes(key)).map(key => circuitPriorities[key]);
      const info = circuitNode('p', 'circuit-meta', `${circuitCategories[plan.category]}  ·  難易度 ${plan.level} / 4 ${difficultyLabels[plan.level]}`);
      const title = circuitNode('h3', '', plan.name);
      const description = circuitNode('p', '', plan.description);
      const reason = circuitNode('p', 'circuit-reason', match.length ? `${match.join('・')}に合う  ·  ${plan.why}` : plan.why);
      const path = new URLSearchParams({plan:plan.id});
      if (options.size) path.set('from', options.toString());
      const link = circuitNode('a', 'music-action', '配置図と作り方を見る');
      link.href = `redstone-build.html?${path}`;
      link.setAttribute('aria-label', `${plan.name}の配置図と作り方を見る`);
      card.append(info, title, description, reason, link);
      return card;
    }));
    document.querySelector('#circuit-count').textContent = `${matches.length} / ${circuitPlans.length}件`;
    document.querySelector('#circuit-empty').hidden = matches.length !== 0;
  }

  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', render);
  form.addEventListener('reset', () => queueMicrotask(render));
  render();
}

function showCircuitBuild(build) {
  const params = new URLSearchParams(location.search);
  const plan = circuitById.get(params.get('plan'));
  const fromHome = params.get('source') === 'home';
  const filters = new URLSearchParams(params.get('from') ?? '');
  for (const back of document.querySelectorAll('[data-back-to-circuits]')) {
    if (fromHome) {
      back.href = 'index.html#redstone';
      back.textContent = 'レッドストーンに戻る';
    } else if (filters.size) {
      back.href = `redstone.html?${filters}#circuit-catalog`;
    }
  }
  if (!plan) {
    document.querySelector('#build-missing').hidden = false;
    return;
  }
  build.hidden = false;
  document.title = `${plan.name} | Minecraft World`;
  document.querySelector('#build-heading').textContent = plan.name;
  document.querySelector('#build-intro').textContent = plan.description;
  document.querySelector('#build-level').textContent = `Java版 26.3  ·  難易度 ${plan.level} / 4 ${difficultyLabels[plan.level]}`;
  renderDiagram(document.querySelector('#build-diagram'), plan);
  const materialCounts = new Map();
  for (const [, , , state] of planCells(plan)) {
    const block = state.split('[')[0];
    if (state.includes('half=upper')) continue;
    materialCounts.set(block, (materialCounts.get(block) ?? 0) + 1);
  }
  const materials = [...materialCounts].map(([block, count]) => `${circuitBlocks[block][0]} × ${count}`);
  document.querySelector('#build-materials').replaceChildren(...materials.concat(plan.extras ?? []).map(text => circuitNode('li', '', text)));
  document.querySelector('#build-steps').replaceChildren(...plan.steps.map(text => circuitNode('li', '', text)));
}

const circuitForm = document.querySelector('#circuit-filters');
if (circuitForm) showCircuitLibrary(circuitForm);
const circuitBuild = document.querySelector('#circuit-build');
if (circuitBuild) showCircuitBuild(circuitBuild);
for (const preview of document.querySelectorAll('[data-circuit-preview]')) {
  const plan = circuitById.get(preview.dataset.circuitPreview);
  if (plan) renderDiagram(preview, plan, true);
}
