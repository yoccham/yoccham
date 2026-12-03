const shaderOptions = [
  {
    name: 'BSL Shaders', style: '柔らかい光と色', theme: 'cyan',
    link: 'bsl-shaders.html',
    intro: '水と空の色、柔らかな光を細かく調整できます。見た目を作り込みたいときの候補です。',
    traits: {
      speed: [2, '低めの品質プロファイルから調整できます。'],
      water: [2, '水の色、波、反射を調整できます。'],
      vanilla: [1, '雲や色調を控えめに調整できます。'],
      light: [3, '光の筋や発光のにじみで、森や夕暮れに柔らかさが出ます。'],
      realistic: [1, '対応リソースパックと組み合わせて材質感を強められます。']
    }
  },
  {
    name: 'Complementary Reimagined', style: 'バニラの形を活かす', theme: 'purple',
    link: 'complementary-shaders.html#reimagined',
    intro: 'ブロック調の雲やMinecraftらしい色合いを残しながら、光と影を加えます。',
    traits: {
      speed: [2, 'Potatoなど軽いプロファイルから試せます。'],
      water: [1, '設定から写実寄りの水に切り替えられます。'],
      vanilla: [3, 'ブロック調の雲や素朴な地形の見え方を残す初期設定です。'],
      light: [2, '元の雰囲気に近いまま、空や光の奥行きが出ます。'],
      realistic: [1, '写実寄りの効果を個別に選べます。']
    }
  },
  {
    name: 'Complementary Unbound', style: '風景と水の質感', theme: 'purple',
    link: 'complementary-shaders.html#unbound',
    intro: '写実寄りの水面と雲を最初から使えるスタイルです。水辺の景色を重視するときに向いています。',
    traits: {
      speed: [2, 'Reimaginedと同じく軽いプロファイルを選べます。'],
      water: [3, '写実寄りの水面が初期設定で、川辺や湖の反射が見どころです。'],
      vanilla: [1, 'シェーダー設定からブロック調の雲を選び直せます。'],
      light: [2, '自然な雲と光を活かした景観を作れます。'],
      realistic: [2, '水や空を写実寄りにしたいときに試しやすいスタイルです。']
    }
  },
  {
    name: 'SEUS Renewed', style: '自然な陰影', theme: 'gold',
    link: 'seus.html#renewed',
    intro: '従来型の描画方式を使うSEUSです。光の当たる屋外と暗い室内の差を楽しめます。',
    traits: {
      water: [2, '水辺や雨上がりに反射と陰影を見比べやすいです。'],
      light: [2, '屋内と屋外を移動したときの光の変化が見どころです。'],
      realistic: [2, '自然な陰影や水面の質感を楽しめます。']
    }
  },
  {
    name: 'SEUS PTGI', style: '間接光とレイトレース反射', theme: 'gold',
    link: 'seus.html#ptgi',
    intro: '光の回り込みと反射を計算する実験版です。対応環境で建築や水面を撮影したいときの候補です。',
    traits: {
      water: [3, '水辺などでレイトレーシングによる反射を楽しめます。動作負荷は高めです。'],
      light: [2, '建物の窓から入った光が室内に回り込む様子を表現します。'],
      realistic: [3, '間接光とレイトレース反射を重視するならこの実験版が候補です。']
    }
  },
  {
    name: 'MakeUp – Ultra Fast', style: '軽さを優先', theme: 'green',
    link: 'makeup-ultra-fast.html',
    intro: '影や雲などを個別に切り替えられます。描画負荷を抑えながら遊びたいときに向いています。',
    traits: {
      speed: [3, 'Shadowless Lowで影の描画を抑えた設定から始められます。'],
      water: [1, '軽い設定を使いながら、水面の反射を個別に調整できます。'],
      vanilla: [1, '雲や光の効果を控えめに調整できます。'],
      light: [1, '軽い状態から光や雲の効果を一つずつ足せます。'],
      realistic: [1, '水面の反射と屈折を調整できます。']
    }
  },
  {
    name: 'Sildur’s Vibrant Shaders', style: '光と色を鮮やかに', theme: 'gold',
    link: 'sildurs-vibrant-shaders.html',
    intro: 'LiteからExtremeまで別々のZIPがあり、発光や水面、朝夕の光を鮮やかに楽しめます。',
    traits: {
      speed: [2, 'Vibrant Liteで影の範囲や水の反射を短くして始められます。'],
      water: [2, '鮮やかな空の色と水面反射を組み合わせられます。'],
      light: [3, '炎や夕日の発光、Extreme-VLの体積光など、光を強調したいときに向いています。']
    }
  },
  {
    name: 'Photon Shaders', style: '天候・洞窟・水を半写実で', theme: 'cyan',
    link: 'photon-shaders.html',
    intro: '浅瀬の境界や海底の光、暗い場所の露出を個別に調整できます。色付き光にはIrisが必要です。',
    traits: {
      speed: [2, 'LowやTAA Upscalingで見た目と負荷を比較できます。'],
      water: [3, 'Water Edge Highlight、コースティクス、波の凹凸を分けて調整できます。'],
      light: [3, '霧と体積光、色付き光を別々に試せます。'],
      realistic: [2, '半写実的な雲や天候、水面を重視するときに向いています。']
    }
  },
  {
    name: 'Vanilla Plus Shader', style: 'バニラ風の雲と陰影', theme: 'green',
    link: 'vanilla-plus-shader.html',
    intro: '四角い雲とバニラ風の色に影や水面反射を加えます。3.3の配布表示はJava 1.21.4までです。',
    traits: {
      vanilla: [3, 'バニラの景色に近い雲の形と色を残しやすいです。'],
      speed: [2, 'Fast・Default・Fancyから始めて反射や雲を個別に調整できます。'],
      water: [1, '波とスクリーンスペース反射を選べます。']
    }
  },
  {
    name: 'Potato Shaders', style: '旧版向けの軽い色調補正', theme: 'green',
    link: 'potato-shaders.html',
    intro: '動的な影を省き、霧や発光、色だけを調整できます。1.0dの配布表示はJava 1.20.1までです。',
    traits: {
      speed: [3, '動的な影を使わず、効果の少ない状態で遊べます。'],
      vanilla: [2, '影の追加より色と空気感だけを変えたい場合に向いています。']
    }
  }
];

const shaderCompatibility = new Map([
  ["BSL Shaders", ["26.3", "26.2", "26.1.2", "1.21.11", "1.21.4", "1.21.1", "1.20.4", "1.20.1", "1.16.5"]],
  ["Complementary Reimagined", ["26.3", "26.2", "26.1.2", "1.21.11", "1.21.4", "1.21.1", "1.20.4", "1.20.1", "1.16.5"]],
  ["Complementary Unbound", ["26.3", "26.2", "26.1.2", "1.21.11", "1.21.4", "1.21.1", "1.20.4", "1.20.1", "1.16.5"]],
  ["SEUS Renewed", []],
  ["SEUS PTGI", []],
  ["MakeUp \u2013 Ultra Fast", ["26.3", "26.2", "26.1.2", "1.21.11", "1.21.4", "1.21.1", "1.20.4", "1.20.1", "1.16.5"]],
  ["Sildur\u2019s Vibrant Shaders", ["26.3", "26.2", "26.1.2", "1.21.11", "1.21.4", "1.21.1", "1.20.4", "1.20.1", "1.16.5"]],
  ["Photon Shaders", ["26.3", "26.2", "26.1.2", "1.21.11", "1.21.4", "1.21.1", "1.20.4", "1.20.1", "1.16.5"]],
  ["Vanilla Plus Shader", ["1.21.4", "1.21.1", "1.20.4", "1.20.1", "1.16.5"]],
  ["Potato Shaders", ["1.20.1", "1.16.5"]]
]);

const shaderForm = document.querySelector('#shader-form');
const preferences = Array.from(shaderForm.querySelectorAll('input[name="focus"]'));
const results = document.querySelector('#shader-results');
const scoreStatus = document.querySelector('#shader-result-status');
const clearButton = document.querySelector('#shader-reset');
const gameVersion = document.querySelector('#shader-game-version');

function resultCard(entry, recommended) {
  const { shader, matches } = entry;
  const card = document.createElement('li');
  card.className = `shader-result shader-result-${shader.theme}`;
  if (recommended) card.classList.add('shader-result-top');

  const label = document.createElement('p');
  label.className = 'shader-result-style';
  label.textContent = recommended ? `おすすめ · ${shader.style}` : shader.style;
  const title = document.createElement('h3');
  title.textContent = shader.name;
  const intro = document.createElement('p');
  intro.textContent = shader.intro;
  card.append(label, title, intro);

  if (matches.length) {
    const reasons = document.createElement('ul');
    reasons.className = 'shader-reasons';
    for (const [, reason] of matches) {
      const item = document.createElement('li');
      item.textContent = reason;
      reasons.append(item);
    }
    card.append(reasons);
  }

  const link = document.createElement('a');
  link.className = 'back-link guide-back';
  link.href = shader.link;
  link.textContent = '設定と導入を見る';
  link.setAttribute('aria-label', `${shader.name} の設定と導入を見る`);
  card.append(link);
  return card;
}

function renderRecommendations() {
  const selected = preferences.filter(input => input.checked).map(input => input.value);
  const ranked = shaderOptions
    .filter(shader => !gameVersion.value || shaderCompatibility.get(shader.name).includes(gameVersion.value))
    .map(shader => {
      const ratings = selected.map(focus => shader.traits[focus] ?? [0, '']);
      return {
        shader,
        matches: ratings.filter(([score]) => score > 0),
        score: ratings.reduce((sum, [score]) => sum + score, 0),
        minimum: selected.length ? Math.min(...ratings.map(([score]) => score)) : 0
      };
    })
    .filter(entry => selected.length === 0 || entry.score > 0)
    .sort((a, b) => b.score - a.score || b.minimum - a.minimum);

  results.replaceChildren(...ranked.map((entry, index) => resultCard(entry, selected.length > 0 && index === 0)));
  const count = `表示 ${ranked.length}件 / 全${shaderOptions.length}候補`;
  scoreStatus.textContent = ranked.length === 0
    ? `${count} · ゲーム版かこだわりポイントを変更してください。`
    : selected.length ? `${count} · 選んだ条件に合う順` : count;
  clearButton.disabled = selected.length === 0 && !gameVersion.value;
}

shaderForm.addEventListener('change', renderRecommendations);
shaderForm.addEventListener('reset', () => setTimeout(renderRecommendations, 0));
window.addEventListener('pageshow', renderRecommendations);
renderRecommendations();
