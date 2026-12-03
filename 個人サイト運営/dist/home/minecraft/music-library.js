const catalogPlayer = new WikiMusicPlayer(document.querySelector('#library-player'));
const titleFilter = document.querySelector('#music-title-filter');
const artistFilter = document.querySelector('#music-artist-filter');
const placeFilter = document.querySelector('#music-place-filter');
const sortFilter = document.querySelector('#music-sort');
const types = [...document.querySelectorAll('[data-music-type]')];
const bgmResults = document.querySelector('#bgm-results');
const discResults = document.querySelector('#disc-results');
const bgmList = document.querySelector('#bgm-list');
const discList = document.querySelector('#disc-list');
const difficultyHeader = document.querySelector('#difficulty-header');
const difficultyDirection = document.querySelector('#difficulty-direction');
const trackCount = document.querySelector('#music-count');
const emptyState = document.querySelector('#music-empty');
const officialPlayer = document.querySelector('#official-player');
const officialFrame = document.querySelector('#official-frame');
const supportsYoutubeEmbed = ['http:', 'https:'].includes(location.protocol);

const queueStart = document.querySelector('#queue-start');
const queueRepeat = document.querySelector('#queue-repeat');
const queueNext = document.querySelector('#queue-next');
const queueStop = document.querySelector('#queue-stop');
const queueStatus = document.querySelector('#queue-status');
let visibleBgm = [];
let queue = [];
let queueIndex = 0;

function showQueue(message = '') {
  const active = queue.length > 0;
  queueNext.hidden = !active;
  queueStop.hidden = !active;
  queueStatus.textContent = active
    ? `再生リスト ${queueIndex + 1} / ${queue.length} · ${queue[queueIndex].title}`
    : message;
}

function clearQueue(message) {
  queue = [];
  queueIndex = 0;
  showQueue(message);
}

function playQueuedTrack(index) {
  queueIndex = index;
  const track = queue[index];
  if (catalogPlayer.track === track) catalogPlayer.audio.currentTime = 0;
  catalogPlayer.select(track, true);
  showQueue();
}

function nextQueuedTrack(wrap) {
  if (!queue.length) return;
  if (queueIndex + 1 < queue.length) {
    playQueuedTrack(queueIndex + 1);
  } else if (wrap) {
    playQueuedTrack(0);
  } else {
    catalogPlayer.audio.pause();
    clearQueue('再生リストの終わりです。');
  }
}

queueStart.addEventListener('click', () => {
  if (!visibleBgm.length) return;
  queue = visibleBgm.slice();
  playQueuedTrack(0);
});
queueRepeat.addEventListener('change', () => {
  catalogPlayer.audio.loop = queueRepeat.value === 'one';
});
queueNext.addEventListener('click', () => nextQueuedTrack(queueRepeat.value !== 'off'));
queueStop.addEventListener('click', () => {
  catalogPlayer.audio.pause();
  clearQueue();
});
catalogPlayer.audio.addEventListener('ended', () => nextQueuedTrack(queueRepeat.value === 'all'));
catalogPlayer.audio.addEventListener('previewerror', () => {
  if (queue.length) clearQueue('試聴音源を読み込めなかったため、連続再生を停止しました。');
});

function playPreview(track) {
  const index = queue.indexOf(track);
  if (index !== -1) {
    playQueuedTrack(index);
    return;
  }
  clearQueue();
  catalogPlayer.select(track, true);
}


function closeOfficialPlayer() {
  officialFrame.replaceChildren();
  officialPlayer.close();
}

document.querySelector('#official-close').addEventListener('click', closeOfficialPlayer);
officialPlayer.addEventListener('cancel', event => {
  event.preventDefault();
  closeOfficialPlayer();
});
window.addEventListener('pagehide', () => {
  if (officialPlayer.open) closeOfficialPlayer();
});

const alphabetical = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
const byTitle = (a, b) => alphabetical.compare(a.title, b.title);
const sorters = {
  title: byTitle,
  artist: (a, b) => alphabetical.compare(a.artist, b.artist) || byTitle(a, b),
  duration: (a, b) => a.duration - b.duration || byTitle(a, b),
  'difficulty-up': (a, b) => a.difficulty - b.difficulty || byTitle(a, b),
  'difficulty-down': (a, b) => b.difficulty - a.difficulty || byTitle(a, b)
};

const artists = [...new Set([...minecraftMusic.bgm, ...minecraftMusic.discs].map(track => track.artist))]
  .sort(alphabetical.compare);
for (const artist of artists) {
  artistFilter.add(new Option(artist, artist));
}

const difficultyNames = ['易しい', 'ふつう', 'やや難しい', '難しい'];
const groups = new Map([
  ['overworld', 'オーバーワールド全般'],
  ['underwater', '水中全般'],
  ['nether', 'ネザー全般'],
  ['end', 'ジ・エンド全般'],
  ['other', 'メニュー・クレジット']
]);
const places = [...new Set(minecraftMusic.bgm.flatMap(track => track.places))].sort((a, b) => a.localeCompare(b, 'ja'));
for (const [value, label] of groups) {
  placeFilter.add(new Option(label, `group:${value}`));
}
for (const place of places) {
  placeFilter.add(new Option(place, place));
}

let musicType = 'bgm';

function normalize(value) {
  return value.normalize('NFKD').replace(/\p{Mark}/gu, '').replace(/[・･]/g, ' ').toLocaleLowerCase();
}

function matches(value, query) {
  const normalized = normalize(value);
  return normalize(query).trim().split(/\s+/).every(word => normalized.includes(word));
}

function matchesPlace(track, place) {
  if (!place) return true;
  if (place.startsWith('group:')) return track.group === place.slice(6);
  return track.places.includes(place);
}

function formatDuration(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function openOfficialTrack(track, release, youtubeUrl) {
  catalogPlayer.audio.pause();
  clearQueue();
  const bandcamp = Boolean(release.bandcampTrack);
  document.querySelector('#official-track-title').textContent = track.title;
  document.querySelector('#official-track-meta').textContent =
    `${track.artist} · ${bandcamp ? 'Bandcamp' : 'YouTube'}`;
  document.querySelector('#official-youtube').href = youtubeUrl;

  const frame = document.createElement('iframe');
  frame.className = bandcamp ? 'official-bandcamp' : 'official-video';
  frame.title = `${track.title} — ${bandcamp ? 'Bandcamp' : 'YouTube'}`;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.allowFullscreen = !bandcamp;
  frame.src = bandcamp
    ? `https://bandcamp.com/EmbeddedPlayer/track=${release.bandcampTrack}/size=small/bgcol=333333/linkcol=2ebd59/transparent=true/`
    : `https://www.youtube-nocookie.com/embed/${release.youtube}`;
  officialFrame.replaceChildren(frame);
  officialPlayer.showModal();
}

function addOfficialActions(actions, track, release) {
  const youtubeUrl = `https://www.youtube.com/watch?v=${release.youtube}`;
  const canOpenDialog = typeof officialPlayer.showModal === 'function';
  const canEmbed = canOpenDialog && (release.bandcampTrack || supportsYoutubeEmbed);
  const link = document.createElement('a');
  link.className = 'music-action music-full-action';
  link.href = youtubeUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'フルで聴く';
  if (canEmbed) link.setAttribute('aria-haspopup', 'dialog');
  link.setAttribute('aria-label', canEmbed ? `${track.title} をフルで聴く` : `${track.title} をYouTubeでフル再生（新しいタブ）`);

  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (canEmbed) {
      event.preventDefault();
      openOfficialTrack(track, release, youtubeUrl);
    } else {
      catalogPlayer.audio.pause();
      clearQueue();
    }
  });
  actions.append(link);

}

function trackInfo(track) {
  const info = document.createElement('div');
  info.className = 'music-track-info';

  const title = document.createElement('strong');
  title.textContent = track.title;
  const artist = document.createElement('span');
  artist.textContent = `${track.artist} · ${formatDuration(track.duration)}`;
  const actions = document.createElement('div');
  actions.className = 'music-track-actions';
  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'music-action';
  play.textContent = '試聴';
  play.setAttribute('aria-label', `${track.title} を試聴`);
  play.addEventListener('click', () => playPreview(track));
  actions.append(play);
  const release = typeof officialMusic === 'undefined' ? null : officialMusic[track.wiki];
  if (release) addOfficialActions(actions, track, release);
  info.append(title, artist, actions);
  return info;
}

function makeBgmRow(track) {
  const row = document.createElement('li');
  const place = document.createElement('span');
  place.className = 'music-track-place';
  place.textContent = track.places.join('・');
  row.append(trackInfo(track), place);
  return row;
}

function makeDiscRow(track) {
  const row = document.createElement('tr');
  const disc = document.createElement('div');
  disc.className = 'disc-track';
  const icon = document.createElement('img');
  icon.className = 'disc-icon';
  icon.src = `assets/discs/${track.icon}.png`;
  icon.width = 40;
  icon.height = 40;
  icon.alt = '';
  icon.loading = 'lazy';
  disc.append(icon, trackInfo(track));
  row.insertCell().append(disc);
  row.insertCell().textContent = track.place;
  row.insertCell().textContent = track.method;
  const difficulty = document.createElement('span');
  difficulty.className = 'disc-difficulty';
  difficulty.dataset.level = track.difficulty;
  difficulty.textContent = `${track.difficulty} · ${difficultyNames[track.difficulty - 1]}`;
  row.insertCell().append(difficulty);
  return row;
}

function renderCatalog() {
  const discs = musicType === 'discs';
  const sort = sortFilter.value || 'title';
  const tracks = minecraftMusic[musicType]
    .filter(track => matches(track.title, titleFilter.value) &&
      (!artistFilter.value || track.artist === artistFilter.value) &&
      (discs || matchesPlace(track, placeFilter.value)))
    .sort(sorters[sort] ?? byTitle);

  const list = discs ? discList : bgmList;
  list.replaceChildren(...tracks.map(discs ? makeDiscRow : makeBgmRow));
  visibleBgm = discs ? [] : tracks;
  queueStart.hidden = discs;
  queueStart.disabled = visibleBgm.length === 0;
  trackCount.textContent = `${tracks.length}曲`;
  emptyState.hidden = tracks.length !== 0;

  const difficultySort = sort.startsWith('difficulty-');
  const ascending = sort === 'difficulty-up';
  if (difficultySort) {
    difficultyHeader.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
  } else {
    difficultyHeader.removeAttribute('aria-sort');
  }
  difficultyDirection.textContent = difficultySort ? (ascending ? '↑' : '↓') : '↕';
}

for (const button of types) {
  button.addEventListener('click', () => {
    musicType = button.dataset.musicType;
    const discs = musicType === 'discs';
    bgmResults.hidden = discs;
    discResults.hidden = !discs;
    document.querySelector('#music-place-field').hidden = discs;
    for (const type of types) {
      const active = type === button;
      type.classList.toggle('active', active);
      type.setAttribute('aria-pressed', String(active));
    }
    for (const option of sortFilter.querySelectorAll('[data-disc-sort]')) {
      option.disabled = !discs;
      option.hidden = !discs;
    }
    if (!discs && sortFilter.value.startsWith('difficulty-')) sortFilter.value = 'title';
    renderCatalog();
  });
}

document.querySelector('#difficulty-sort').addEventListener('click', () => {
  sortFilter.value = sortFilter.value === 'difficulty-up' ? 'difficulty-down' : 'difficulty-up';
  renderCatalog();
});
titleFilter.addEventListener('input', renderCatalog);
artistFilter.addEventListener('change', renderCatalog);
placeFilter.addEventListener('change', renderCatalog);
sortFilter.addEventListener('change', renderCatalog);
renderCatalog();
document.querySelector('.music-filters').inert = false;
document.querySelector('.music-queue').inert = false;
document.querySelector('#music-loading').hidden = true;

const navigation = performance.getEntriesByType('navigation')[0];
if (location.hash === '#music-catalog' && navigation?.type === 'navigate') {
  document.querySelector('#music-catalog').scrollIntoView({ block: 'start', behavior: 'instant' });
}
