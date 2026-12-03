const $ = (selector) => document.querySelector(selector);
const STORAGE_KEY = 'chamuchamu-state-v3';
const FRAME_ROOT = 'assets/frames';
const SLEEPY_AFTER_MS = 45000;
const PLAY_SLEEPINESS_STEP_MS = 3000;
const MAX_PLAY_SLEEPINESS_MS = 15000;
const NEEDS_TICK_MS = 6000;
const SNACK_WINDOW_MS = 60000;
const SNACK_LIMIT = 5;
const PLAY_RELIEF_TARGET = 3;
const PLAY_FULLNESS_COST = 4;
// 起きていて撫でられていない間、1秒ごとにごくわずかずつ減らす。
const UNPETTED_JOY_DECAY_PER_MINUTE = 1.2;
const JOY_DECAY_TICK_MS = 1000;
const LOW_JOY_THRESHOLD = 50;
const NEGLECTED_JOY_THRESHOLD = 30;
const NEGLECT_AFTER_MS = 60000;
const FRIEND_SOCIAL_INTERVAL_MS = 12000;
const FRIEND_SOCIAL_DURATION_MS = 3400;

const PRESENTS = [
  { id: 'stone', name: 'まるい小石', rarity: 'ふつう', weight: 12, growth: 'sprout', coin: 1, sheet: 'present', cell: 0 },
  { id: 'leaf', name: 'きれいな枯れ葉', rarity: 'ふつう', weight: 10, growth: 'sprout', coin: 1, sheet: 'present', cell: 1 },
  { id: 'screw', name: 'ちいさなねじ', rarity: 'ふつう', weight: 8, growth: 'sprout', coin: 1, sheet: 'present', cell: 2 },
  { id: 'button', name: '古いボタン', rarity: 'ふつう', weight: 8, growth: 'sprout', coin: 1, sheet: 'present', cell: 3 },
  { id: 'branch', name: 'かっこいい枝', rarity: 'ふつう', weight: 8, growth: 'sprout', coin: 1, sheet: 'present', cell: 7 },
  { id: 'mudball', name: 'ぴかぴかの泥だんご', rarity: 'ふつう', weight: 12, growth: 'sprout', coin: 1, sheet: 'present-extra', cell: 0 },
  { id: 'acorn', name: 'どんぐり', rarity: 'ふつう', weight: 11, growth: 'sprout', coin: 1, sheet: 'present-extra', cell: 1 },
  { id: 'twinFoxtail', name: '二又のねこじゃらし', rarity: 'ふつう', weight: 8, growth: 'sprout', coin: 1, sheet: 'present-extra', cell: 2 },
  { id: 'dandelionFluff', name: 'たんぽぽのわたげ', rarity: 'ふつう', weight: 7, growth: 'sprout', coin: 1, sheet: 'present-extra', cell: 3 },
  { id: 'bambooBoat', name: '笹の葉船', rarity: 'ふつう', weight: 6, growth: 'sprout', coin: 1, sheet: 'present-extra', cell: 4 },
  { id: 'paperCrane', name: 'ちっちゃい折り鶴', rarity: 'ふつう', weight: 6, growth: 'sprout', coin: 1, sheet: 'present-extra', cell: 5 },
  { id: 'ohajiki', name: 'おはじき', rarity: 'ふつう', weight: 6, growth: 'sprout', coin: 1, sheet: 'present-extra', cell: 6 },
  { id: 'birdFeather', name: '鳥の羽', rarity: 'ふつう', weight: 6, growth: 'sprout', coin: 1, sheet: 'present-extra', cell: 7 },
  { id: 'marble', name: 'きれいなビー玉', rarity: 'めずらしい', weight: 5, growth: 'flower', coin: 3, sheet: 'present', cell: 4 },
  { id: 'key', name: 'ちいさな鍵', rarity: 'めずらしい', weight: 4, growth: 'flower', coin: 3, sheet: 'present', cell: 5 },
  { id: 'shell', name: '月色の貝がら', rarity: 'めずらしい', weight: 4, growth: 'flower', coin: 3, sheet: 'present', cell: 6 },
  { id: 'sakuraPetal', name: '桜の花びら', rarity: 'めずらしい', weight: 3, growth: 'flower', coin: 3, sheet: 'present-extra', cell: 8 },
  { id: 'pressedFlower', name: '押し花', rarity: 'めずらしい', weight: 3, growth: 'flower', coin: 3, sheet: 'present-extra', cell: 9 },
  { id: 'plant', name: 'ちいさな鉢植え', rarity: 'レア', weight: 0, growth: 'clover', coin: 8, sheet: 'present', cell: 8 },
  { id: 'bell', name: 'ちいさな鈴', rarity: 'レア', weight: 0, growth: 'clover', coin: 8, sheet: 'present', cell: 9 },
  { id: 'gourd', name: 'ひょうたん', rarity: 'レア', weight: 0, growth: 'clover', coin: 8, sheet: 'present', cell: 10 },
  { id: 'foreignCoin', name: 'どこかの国のコイン', rarity: 'レア', weight: 0, growth: 'clover', coin: 8, sheet: 'present-extra', cell: 10 },
  { id: 'magatama', name: '勾玉', rarity: 'レア', weight: 0, growth: 'clover', coin: 8, sheet: 'present-extra', cell: 11 },
  { id: 'star', name: '星のかけら', rarity: '激レア', weight: 0, growth: 'clover', coin: 20, sheet: 'present', cell: 11 }
];

const SNACKS = [
  { id: 'plain', cell: 0, name: 'いつものクッキー', stock: Infinity, fullness: 24, joy: 12, note: 'いつでもあげられる定番', rewardHint: 'ふつう・めずらしいのお礼' },
  { id: 'berry', cell: 1, name: '木の実クッキー', cost: { stone: 2, leaf: 1 }, fullness: 32, joy: 18, note: '甘酸っぱくてごきげん', preferredRewards: ['acorn', 'sakuraPetal'], rewardHint: 'どんぐりや桜の花びらが少し出やすい' },
  { id: 'nut', cell: 2, name: 'ねじ巻きナッツケーキ', cost: { screw: 1, stone: 1 }, fullness: 42, joy: 16, note: 'ずっしり、おなかいっぱい', rareRewards: ['bell'], rareChance: 0.1, rewardHint: 'まれに、ちいさな鈴' },
  { id: 'buttonCandy', cell: 3, name: 'ボタン飴', cost: { button: 2 }, fullness: 20, joy: 24, note: 'ころころ甘い小粒のおやつ', preferredRewards: ['ohajiki', 'marble'], rewardHint: 'おはじきやビー玉が少し出やすい' },
  { id: 'marbleJelly', cell: 4, name: 'ビー玉ゼリー', cost: { marble: 1, button: 1 }, fullness: 26, joy: 30, note: 'ぷるんと光る青いゼリー', rareRewards: ['gourd'], rareChance: 0.14, rewardHint: 'まれに、ひょうたん' },
  { id: 'keyPretzel', cell: 5, name: '鍵っこプレッツェル', cost: { key: 1, screw: 1 }, fullness: 38, joy: 22, note: 'かりかり香ばしいごほうび', rareRewards: ['foreignCoin'], rareChance: 0.16, rewardHint: 'まれに、どこかの国のコイン' },
  { id: 'moonPudding', cell: 6, name: '月色プリン', cost: { shell: 2, leaf: 1 }, fullness: 34, joy: 34, note: '月明かりみたいにやさしい味', rareRewards: ['gourd'], rareChance: 0.24, rewardHint: 'ひょうたんを見つけることがある' },
  { id: 'herb', cell: 7, name: '若葉のふわふわパン', cost: { plant: 1, leaf: 2 }, fullness: 28, joy: 38, note: '鉢植えの香りがする特別なおやつ', rareRewards: ['plant'], rareChance: 0.38, starChance: 0.06, rewardHint: '鉢植えが出やすく、星のかけらの可能性も' },
  { id: 'starCake', cell: 8, name: '星鈴カップケーキ', cost: { star: 1, bell: 1 }, fullness: 50, joy: 50, note: 'きらきら鳴る、とびきりのごちそう', rareRewards: ['bell', 'gourd', 'magatama'], rareChance: 0.5, starChance: 0.18, rewardHint: 'レアが出やすく、星のかけらの可能性が高い' },
  { id: 'mudTruffle', cell: 9, name: 'ぴかぴかショコラ', cost: { mudball: 2 }, fullness: 26, joy: 20, note: 'つやつや丸いショコラ', preferredRewards: ['mudball', 'ohajiki'], rewardHint: '泥だんごやおはじきが少し出やすい' },
  { id: 'acornSable', cell: 10, name: 'どんぐり二又サブレ', cost: { acorn: 2, twinFoxtail: 1 }, fullness: 31, joy: 25, note: 'さくさく香ばしい二枚組', preferredRewards: ['acorn', 'twinFoxtail'], rewardHint: 'どんぐりや二又のねこじゃらしが出やすい' },
  { id: 'fluffMarshmallow', cell: 11, name: 'わたげマシュマロ', cost: { dandelionFluff: 2 }, fullness: 18, joy: 32, note: 'ふわっと消える軽い甘さ', rareRewards: ['plant'], rareChance: 0.16, rewardHint: 'まれに、ちいさな鉢植え' },
  { id: 'bambooYokan', cell: 12, name: '笹舟ようかん', cost: { bambooBoat: 1, paperCrane: 1 }, fullness: 34, joy: 28, note: '葉っぱの舟にのったひとくち菓子', rareRewards: ['gourd'], rareChance: 0.2, rewardHint: 'まれに、ひょうたん' },
  { id: 'ohajikiSoda', cell: 13, name: 'おはじきソーダゼリー', cost: { ohajiki: 2 }, fullness: 23, joy: 36, note: '光をころがす、しゅわしゅわゼリー', rareRewards: ['foreignCoin'], rareChance: 0.2, rewardHint: 'まれに、どこかの国のコイン' },
  { id: 'featherMillefeuille', cell: 14, name: '羽根のミルフィーユ', cost: { birdFeather: 2, sakuraPetal: 1 }, fullness: 38, joy: 33, note: '花びらを添えた軽いパイ', rareRewards: ['bell'], rareChance: 0.23, rewardHint: 'まれに、ちいさな鈴' },
  { id: 'flowerRusk', cell: 15, name: '押し花ラスク', cost: { pressedFlower: 1, sakuraPetal: 2 }, fullness: 24, joy: 39, note: '花模様のやさしいラスク', rareRewards: ['plant'], rareChance: 0.26, rewardHint: 'ちいさな鉢植えを見つけることがある' },
  { id: 'ancientTart', cell: 16, name: '古代のお月さまタルト', cost: { foreignCoin: 1, magatama: 1 }, fullness: 46, joy: 48, note: '遠い昔の月みたいなタルト', rareRewards: ['foreignCoin', 'magatama', 'gourd'], rareChance: 0.52, starChance: 0.12, rewardHint: 'レアが出やすく、星のかけらの可能性も' },
  { id: 'branchChocolate', cell: 17, name: '枝チョコスティック', cost: { branch: 2, acorn: 1 }, fullness: 29, joy: 27, note: 'ぽきぽき楽しい枝のチョコ', rareRewards: ['magatama'], rareChance: 0.16, rewardHint: 'まれに、勾玉' }
];

const SPRITE_SHEETS = {
  present: { columns: 4, rows: 3 },
  'present-extra': { columns: 4, rows: 3 },
  snack: { columns: 6, rows: 3 },
  store: { columns: 3, rows: 3 },
  'friend-sleep': { columns: 3, rows: 1 }
};

const FRAMES = {
  idle: Array.from({ length: 6 }, (_, i) => `${FRAME_ROOT}/idle-${i}.webp`),
  walk: Array.from({ length: 4 }, (_, i) => `${FRAME_ROOT}/walk-${i}.webp`),
  sleep: [`${FRAME_ROOT}/pose-sleep.webp`],
  roll: [`${FRAME_ROOT}/pose-roll.webp`],
  happy: [`${FRAME_ROOT}/face-happy.webp`],
  shy: [`${FRAME_ROOT}/face-shy.webp`],
  sulky: [`${FRAME_ROOT}/face-sulky.webp`],
  angry: [`${FRAME_ROOT}/face-angry.webp`],
  sad: [`${FRAME_ROOT}/face-sad.webp`],
  stuffed: [`${FRAME_ROOT}/face-stuffed.webp`],
  proud: [`${FRAME_ROOT}/face-happy.webp`]
};

const STORE_ITEMS = [
  { id: 'leafFriend', name: 'はっぱみみの ぽよる', type: 'friend', motion: 'skip', cost: 20, cell: 0, sleepCell: 0, slot: 'friend-one' },
  { id: 'spiralFriend', name: 'ぐるみみの ももる', type: 'friend', motion: 'waddle', cost: 35, cell: 1, sleepCell: 1, slot: 'friend-two' },
  { id: 'starFriend', name: 'ほしみみの ふわる', type: 'friend', motion: 'drift', cost: 55, cell: 2, sleepCell: 2, slot: 'friend-three' },
  { id: 'mushroomLamp', name: 'きのこランプ', type: 'interior', cost: 15, cell: 3, slot: 'interior-one' },
  { id: 'leafClock', name: '葉っぱ時計', type: 'interior', cost: 25, cell: 4, slot: 'interior-two' },
  { id: 'moonCushion', name: '月のクッション', type: 'interior', cost: 30, cell: 5, slot: 'interior-three' },
  { id: 'bellBall', name: '鈴つきボール', type: 'toy', cost: 12, cell: 6, slot: 'toy-one' },
  { id: 'ribbonRing', name: 'リボンの輪っか', type: 'toy', cost: 18, cell: 7, slot: 'toy-two' },
  { id: 'featherSpinner', name: '羽根のくるくる', type: 'toy', cost: 28, cell: 8, slot: 'toy-three' }
];

const FRIEND_MOTION_PROFILES = {
  leafFriend: {
    duration: [1500, 2300],
    pause: [350, 850],
    maximumStep: 150,
    floorBand: [0.15, 1]
  },
  spiralFriend: {
    duration: [3200, 4600],
    pause: [900, 1700],
    maximumStep: 95,
    floorBand: [0, 0.55]
  },
  starFriend: {
    duration: [2600, 3900],
    pause: [650, 1300],
    maximumStep: null,
    floorBand: [0.45, 1]
  }
};

const DEFAULT_STATE = {
  stats: { bond: 12, fullness: 54, joy: 70 },
  inventory: Object.fromEntries(PRESENTS.map((item) => [item.id, 0])),
  discovered: Object.fromEntries(PRESENTS.map((item) => [item.id, false])),
  snacks: Object.fromEntries(SNACKS.filter((snack) => snack.id !== 'plain').map((snack) => [snack.id, 0])),
  ownedStore: Object.fromEntries(STORE_ITEMS.map((item) => [item.id, false])),
  activeStore: Object.fromEntries(STORE_ITEMS.map((item) => [item.id, false]))
};

const saved = loadState();
const state = {
  stats: { ...DEFAULT_STATE.stats, ...saved.stats },
  inventory: { ...DEFAULT_STATE.inventory, ...saved.inventory },
  discovered: Object.fromEntries(PRESENTS.map((item) => [
    item.id,
    Boolean(saved.discovered?.[item.id] ?? ((saved.inventory?.[item.id] || 0) > 0))
  ])),
  snacks: { ...DEFAULT_STATE.snacks, ...saved.snacks },
  coins: Math.max(0, Number(saved.coins) || 0),
  ownedStore: { ...DEFAULT_STATE.ownedStore, ...saved.ownedStore },
  activeStore: { ...DEFAULT_STATE.activeStore, ...saved.activeStore },
  overfull: Boolean(saved.overfull),
  playRelief: Math.max(0, Number(saved.playRelief) || 0),
  snackHistory: Array.isArray(saved.snackHistory) ? saved.snackHistory.filter(Number.isFinite) : [],
  action: 'idle',
  expression: 'neutral',
  lastPetAt: saved.lastPetAt || Date.now(),
  awakeSince: saved.awakeSince || Date.now(),
  playSleepinessMs: Math.max(
    0,
    Math.min(MAX_PLAY_SLEEPINESS_MS, Number(saved.playSleepinessMs) || 0)
  ),
  soundEnabled: Boolean(saved.soundEnabled),
  petHistory: [],
  sleepyNotified: false,
  neglectApplied: Boolean(saved.neglectApplied),
  growthUntil: 0,
  growthType: 'sprout',
  actionTimer: null,
  futonTimer: null,
  frameTimer: null,
  currentFrameSet: ''
};

const pet = $('#pet');
const room = $('.room');
const frame = $('#chamu-frame');
const status = $('#status');
const thought = $('#thought');
const gift = $('#gift');
const sparkles = $('#sparkles');
const collection = $('#items');
const shopDialog = $('#shop-dialog');
const cashDialog = $('#cash-dialog');
const storeDialog = $('#store-dialog');
const snackTray = $('#snack-tray');
const bedtimeButton = $('#bedtime');
const futon = $('#futon');
const roomExtras = $('#room-extras');
const conditionBadge = $('#condition-badge');
const soundToggle = $('#sound-toggle');
const bgm = $('#bgm');
let draggedSnackId = null;
let dragGhost = null;
let suppressNextPet = false;
const petGesture = {
  active: false,
  pointerId: null,
  lastX: 0,
  lastY: 0,
  distance: 0,
  lastTrigger: 0
};
const friendMotionTimers = new Map();
let friendSocialBusy = false;
let friendSocialTurn = 0;
let friendSocialTimer = null;
let audioContext = null;
let sfxMaster = null;
let sfxLimiter = null;
let bgmFadeFrame = null;
let audioStarted = false;
let lastMovementSoundAt = 0;
let loadedBgmKey = 'day';
let desiredBgmKey = 'day';
let bgmTransitionToken = 0;

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      stats: state.stats,
      inventory: state.inventory,
      discovered: state.discovered,
      snacks: state.snacks,
      coins: state.coins,
      ownedStore: state.ownedStore,
      activeStore: state.activeStore,
      overfull: state.overfull,
      playRelief: state.playRelief,
      snackHistory: state.snackHistory,
      lastPetAt: state.lastPetAt,
      awakeSince: state.awakeSince,
      playSleepinessMs: state.playSleepinessMs,
      soundEnabled: state.soundEnabled,
      neglectApplied: state.neglectApplied
    }));
  } catch {
    // 保存できない環境でも、ゲーム自体は続けられるようにする。
  }
}

const BGM_TRACKS = {
  day: {
    src: 'assets/audio/sunday-morning-poyo-loop.mp3',
    volume: 0.28,
    label: 'Sunday Morning Poyo'
  },
  sleep: {
    src: 'assets/audio/until-the-morning-bell-loop.mp3',
    volume: 0.24,
    label: 'Until The Morning Bell'
  }
};

function renderSoundButton() {
  const playing = state.soundEnabled && audioStarted && !bgm.paused;
  soundToggle.setAttribute('aria-pressed', String(playing));
  soundToggle.classList.toggle('is-waiting', state.soundEnabled && !playing);
  soundToggle.textContent = playing
    ? '♫ 音 ON'
    : state.soundEnabled
    ? '♪ 音を再開'
    : '♪ 音をつける';
  soundToggle.setAttribute(
    'aria-label',
    playing ? 'BGMと効果音を消す' : 'BGMと効果音をつける'
  );
  soundToggle.title = playing
    ? `再生中：${BGM_TRACKS[loadedBgmKey].label}`
    : 'BGMと効果音をつける';
}

function getAudioContext() {
  if (audioContext) return audioContext;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  audioContext = new AudioContextClass();
  sfxMaster = audioContext.createGain();
  sfxMaster.gain.value = 1.8;
  sfxLimiter = audioContext.createDynamicsCompressor();
  sfxLimiter.threshold.value = -5;
  sfxLimiter.knee.value = 4;
  sfxLimiter.ratio.value = 12;
  sfxLimiter.attack.value = 0.003;
  sfxLimiter.release.value = 0.18;
  sfxMaster.connect(sfxLimiter);
  sfxLimiter.connect(audioContext.destination);
  return audioContext;
}

function runWithReadyAudioContext(callback) {
  if (!state.soundEnabled || !audioStarted) return;
  const context = getAudioContext();
  if (!context) return;
  const run = () => {
    if (state.soundEnabled && audioStarted && context.state === 'running') callback(context);
  };
  if (context.state === 'running') run();
  else context.resume().then(run).catch(() => {});
}

function fadeBgm(targetVolume, duration = 600, onComplete) {
  cancelAnimationFrame(bgmFadeFrame);
  const startVolume = bgm.volume;
  const startedAt = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = progress * progress * (3 - 2 * progress);
    bgm.volume = startVolume + (targetVolume - startVolume) * eased;
    if (progress < 1) bgmFadeFrame = requestAnimationFrame(step);
    else {
      bgmFadeFrame = null;
      onComplete?.();
    }
  };
  bgmFadeFrame = requestAnimationFrame(step);
}

function bgmKeyForAction(action = state.action) {
  return action === 'sleeping' ? 'sleep' : 'day';
}

function loadBgmTrack(trackKey) {
  const track = BGM_TRACKS[trackKey] || BGM_TRACKS.day;
  loadedBgmKey = trackKey in BGM_TRACKS ? trackKey : 'day';
  bgm.src = track.src;
  bgm.load();
  bgm.currentTime = 0;
}

function switchBgmForAction(action) {
  const nextKey = bgmKeyForAction(action);
  desiredBgmKey = nextKey;
  if (loadedBgmKey === nextKey) {
    renderSoundButton();
    return;
  }

  const token = ++bgmTransitionToken;
  const wasPlaying = state.soundEnabled && audioStarted && !bgm.paused;
  const swap = async () => {
    if (token !== bgmTransitionToken) return;
    bgm.pause();
    loadBgmTrack(nextKey);
    bgm.volume = 0;
    if (!wasPlaying || !state.soundEnabled || !audioStarted) {
      renderSoundButton();
      return;
    }
    try {
      await bgm.play();
      if (token !== bgmTransitionToken) return;
      fadeBgm(BGM_TRACKS[nextKey].volume, 900);
      renderSoundButton();
    } catch {
      audioStarted = false;
      renderSoundButton();
    }
  };

  if (wasPlaying) fadeBgm(0, 650, swap);
  else swap();
}

async function startAudio() {
  state.soundEnabled = true;
  desiredBgmKey = bgmKeyForAction();
  const token = ++bgmTransitionToken;
  try {
    const context = getAudioContext();
    if (context?.state === 'suspended') await context.resume();
    if (loadedBgmKey !== desiredBgmKey) loadBgmTrack(desiredBgmKey);
    bgm.volume = 0;
    await bgm.play();
    if (token !== bgmTransitionToken) return;
    audioStarted = true;
    fadeBgm(BGM_TRACKS[loadedBgmKey].volume, 1800);
  } catch {
    audioStarted = false;
  }
  saveState();
  renderSoundButton();
}

function stopAudio() {
  state.soundEnabled = false;
  audioStarted = false;
  bgmTransitionToken += 1;
  fadeBgm(0, 450, () => bgm.pause());
  audioContext?.suspend();
  saveState();
  renderSoundButton();
}

function toggleAudio() {
  if (state.soundEnabled && audioStarted && !bgm.paused) stopAudio();
  else startAudio();
}

function playTone({
  start = 0,
  duration = 0.12,
  frequency = 280,
  endFrequency = frequency,
  volume = 0.16,
  type = 'sine'
}) {
  runWithReadyAudioContext((context) => {
    const beginsAt = context.currentTime + start;
    const endsAt = beginsAt + duration;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, beginsAt);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), endsAt);
    gain.gain.setValueAtTime(0.0001, beginsAt);
    gain.gain.exponentialRampToValueAtTime(volume, beginsAt + Math.min(0.018, duration / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, endsAt);
    oscillator.connect(gain);
    gain.connect(sfxMaster);
    oscillator.start(beginsAt);
    oscillator.stop(endsAt + 0.02);
  });
}

function playSoftNoise({ start = 0, duration = 0.16, volume = 0.05, cutoff = 1500 } = {}) {
  runWithReadyAudioContext((context) => {
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      const envelope = 1 - index / length;
      data[index] = (Math.random() * 2 - 1) * envelope;
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const beginsAt = context.currentTime + start;
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(volume, beginsAt);
    gain.gain.exponentialRampToValueAtTime(0.0001, beginsAt + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(sfxMaster);
    source.start(beginsAt);
  });
}

function playMovementSound(motion = 'chamu') {
  if (!state.soundEnabled || !audioStarted) return;
  const now = performance.now();
  if (now - lastMovementSoundAt < 180) return;
  lastMovementSoundAt = now;
  if (motion === 'skip') {
    playTone({ frequency: 260, endFrequency: 460, duration: 0.11, volume: 0.18 });
    playTone({ start: 0.09, frequency: 330, endFrequency: 560, duration: 0.1, volume: 0.15 });
  } else if (motion === 'waddle') {
    playTone({ frequency: 175, endFrequency: 225, duration: 0.18, volume: 0.17, type: 'triangle' });
  } else if (motion === 'drift') {
    playTone({ frequency: 430, endFrequency: 540, duration: 0.24, volume: 0.12 });
  } else {
    playTone({ frequency: 220, endFrequency: 390, duration: 0.13, volume: 0.17 });
    playTone({ start: 0.11, frequency: 280, endFrequency: 460, duration: 0.11, volume: 0.14 });
  }
}

function playPetSound() {
  playSoftNoise({ duration: 0.2, volume: 0.1, cutoff: 1200 });
  playTone({ start: 0.03, frequency: 520, endFrequency: 660, duration: 0.13, volume: 0.11 });
}

function playToySound() {
  playTone({ frequency: 260, endFrequency: 520, duration: 0.14, volume: 0.18, type: 'triangle' });
  playTone({ start: 0.1, frequency: 390, endFrequency: 690, duration: 0.16, volume: 0.14 });
  playSoftNoise({ start: 0.04, duration: 0.12, volume: 0.07, cutoff: 2200 });
}

function playEatSound() {
  playSoftNoise({ duration: 0.1, volume: 0.12, cutoff: 2400 });
  playSoftNoise({ start: 0.11, duration: 0.1, volume: 0.1, cutoff: 1900 });
  playTone({ start: 0.2, frequency: 300, endFrequency: 430, duration: 0.13, volume: 0.12 });
}

function clamp(value) {
  return Math.max(0, Math.min(100, value));
}

function normalizeFullnessState() {
  state.stats.fullness = clamp(state.stats.fullness);
  if (!state.overfull || state.stats.fullness > 0) return false;
  state.overfull = false;
  state.playRelief = 0;
  state.snackHistory = [];
  return true;
}

function spriteMarkup(kind, cell, className = '') {
  const { columns, rows } = SPRITE_SHEETS[kind] || SPRITE_SHEETS.present;
  const column = cell % columns;
  const row = Math.floor(cell / columns);
  const positionX = columns > 1 ? (column / (columns - 1)) * 100 : 0;
  const positionY = rows > 1 ? (row / (rows - 1)) * 100 : 0;
  return `<span class="asset-sprite ${kind}-sprite ${className}" style="--sprite-cols:${columns};--sprite-rows:${rows};--sprite-pos-x:${positionX}%;--sprite-pos-y:${positionY}%" aria-hidden="true"></span>`;
}

function setFrameSet(name) {
  if (state.currentFrameSet === name) return;
  state.currentFrameSet = name;
  clearInterval(state.frameTimer);
  const frames = FRAMES[name] || FRAMES.idle;
  let index = 0;
  frame.src = frames[0];
  if (frames.length > 1) {
    const speed = name === 'walk' ? 145 : 520;
    state.frameTimer = setInterval(() => {
      index = (index + 1) % frames.length;
      frame.src = frames[index];
    }, speed);
  }
}

function effectiveExpression() {
  const condition = primaryCondition();
  if (condition === 'hungry') return 'sad';
  if (condition === 'overfull') return 'stuffed';
  if (condition === 'neglected' || condition === 'overpetted-angry' || condition === 'low-joy') return 'angry';
  if (condition === 'sulky') return 'sulky';
  if (condition === 'shy') return 'shy';
  if (condition === 'sleeping') return 'neutral';
  if (state.expression !== 'neutral') return state.expression;
  return 'neutral';
}

function isSleepy() {
  return Date.now() - state.awakeSince + state.playSleepinessMs >= SLEEPY_AFTER_MS;
}

function isNeglected(now = Date.now()) {
  return now - state.lastPetAt >= NEGLECT_AFTER_MS
    && state.stats.joy < NEGLECTED_JOY_THRESHOLD;
}

function primaryCondition() {
  normalizeFullnessState();
  if (state.action === 'sleeping') return 'sleeping';
  if (state.overfull) return 'overfull';
  if (state.stats.fullness === 0) return 'hungry';
  if (isNeglected()) return 'neglected';
  const pettingMood = petHistoryExpression();
  if (pettingMood === 'angry') return 'overpetted-angry';
  if (pettingMood === 'sulky') return 'sulky';
  if (pettingMood === 'shy') return 'shy';
  if (state.stats.joy <= LOW_JOY_THRESHOLD) return 'low-joy';
  if (isSleepy()) return 'sleepy';
  return 'normal';
}

function conditionStatus(condition = primaryCondition()) {
  const messages = {
    sleeping: 'ちゃむちゃむは、おふとんですやすや眠っている。',
    hungry: 'おなかが空っぽで、ちゃむちゃむはしょんぼりしている。',
    overfull: 'ちゃむちゃむは食べすぎて苦しそう。しばらく一緒に遊んであげよう。',
    neglected: 'ずっと撫でてもらえず、ちゃむちゃむはご機嫌ななめ。',
    'overpetted-angry': '撫ですぎて、ちゃむちゃむはぷいっと怒っている。',
    'low-joy': 'ごきげんが下がって、ちゃむちゃむはむすっとしている。',
    sulky: 'ちゃむちゃむは、撫ですぎられてむすっとしている。',
    shy: 'ちゃむちゃむは、撫でられて少し照れている。',
    sleepy: 'ちゃむちゃむは、目をこすって眠そうにしている。',
    normal: 'ちゃむちゃむは、ゆっくり部屋を見回している。'
  };
  return messages[condition] || messages.normal;
}

function conditionThought(condition = primaryCondition()) {
  const messages = {
    sleeping: 'すや…',
    hungry: 'おなか ぺこぺこ…',
    overfull: 'おなか ぱんぱん…',
    neglected: 'なでてほしい…',
    'overpetted-angry': 'もう なでないで…',
    'low-joy': 'ごきげん なおして…',
    sulky: 'むぅ…',
    shy: 'はずかしい…',
    sleepy: 'ねむい…'
  };
  return messages[condition] || '';
}

function renderCharacter() {
  const condition = primaryCondition();
  const expression = effectiveExpression();
  const visualAction = state.action === 'sleepy' && condition !== 'sleepy'
    ? 'idle'
    : state.action;
  const growthClass = Date.now() < state.growthUntil
    ? ` growth-visible growth-${state.growthType}`
    : '';
  const dropClass = pet.classList.contains('drop-ready') ? ' drop-ready' : '';
  const strokeClass = pet.classList.contains('being-stroked') ? ' being-stroked' : '';
  pet.className = `creature action-${visualAction} expression-${expression}${growthClass}${dropClass}${strokeClass}`;
  if (visualAction === 'sleeping') {
    setFrameSet('sleep');
  } else if (['happy', 'shy', 'sulky', 'angry', 'sad', 'stuffed'].includes(expression)) {
    setFrameSet(expression);
  } else if (visualAction === 'wander') {
    setFrameSet('walk');
  } else if (visualAction === 'rolling' || visualAction === 'playing') {
    setFrameSet('roll');
  } else if (visualAction === 'proud') {
    setFrameSet('proud');
  } else {
    setFrameSet('idle');
  }
}

function updateUI() {
  normalizeFullnessState();
  alignMoodJoy();
  for (const key of ['bond', 'fullness', 'joy']) {
    $(`#${key}`).textContent = Math.round(state.stats[key]);
    $(`#${key}-bar`).style.width = `${state.stats[key]}%`;
  }
  renderCollection();
  renderShop();
  renderCashList();
  renderStore();
  renderRoomExtras();
  renderSnackTray();
  renderBedtimeButton();
  renderCondition();
  renderCharacter();
  saveState();
}

function renderJoyMeter() {
  $('#joy').textContent = Math.round(state.stats.joy);
  $('#joy-bar').style.width = `${state.stats.joy}%`;
}

function setAction(next, message, duration = 2400) {
  clearTimeout(state.actionTimer);
  state.action = next;
  switchBgmForAction(next);
  status.textContent = message;
  renderCharacter();
  if (next !== 'sleeping' && duration) {
    state.actionTimer = setTimeout(() => {
      if (state.action !== next) return;
      state.action = 'idle';
      state.expression = petHistoryExpression();
      if (primaryCondition() === 'sleepy') {
        enterSleepyState();
        return;
      }
      status.textContent = idleStatus();
      renderCharacter();
    }, duration);
  }
}

function idleStatus() {
  return conditionStatus();
}

function petHistoryExpression() {
  const count = state.petHistory.length;
  if (count >= 14) return 'angry';
  if (count >= 10) return 'sulky';
  if (count >= 6) return 'shy';
  return 'neutral';
}

function alignMoodJoy() {
  if (state.action === 'sleeping') return;
  const pettingMood = petHistoryExpression();
  if (pettingMood === 'angry') {
    state.stats.joy = Math.min(clamp(state.stats.joy), 45);
  } else if (pettingMood === 'sulky') {
    state.stats.joy = Math.min(clamp(state.stats.joy), 55);
  }
}

function positionThought() {
  if (thought.hidden) return;
  const roomRect = room.getBoundingClientRect();
  const petRect = pet.getBoundingClientRect();
  const bubbleWidth = thought.offsetWidth;
  const bubbleHeight = thought.offsetHeight;
  const margin = 8;
  const rightSideLeft = petRect.right - roomRect.left - 26;
  const leftSideLeft = petRect.left - roomRect.left - bubbleWidth + 26;
  const useLeftSide = rightSideLeft + bubbleWidth > roomRect.width - margin && leftSideLeft >= margin;
  const preferredLeft = useLeftSide ? leftSideLeft : rightSideLeft;
  const maximumLeft = Math.max(margin, roomRect.width - bubbleWidth - margin);
  const preferredTop = petRect.top - roomRect.top - bubbleHeight + 28;
  const maximumTop = Math.max(margin, roomRect.height - bubbleHeight - margin);

  thought.style.left = `${Math.max(margin, Math.min(maximumLeft, preferredLeft))}px`;
  thought.style.top = `${Math.max(margin, Math.min(maximumTop, preferredTop))}px`;
  thought.classList.toggle('thought-left', useLeftSide);
}

function followThought() {
  if (thought.hidden) return;
  positionThought();
  showThought.frame = requestAnimationFrame(followThought);
}

function hideThought() {
  thought.hidden = true;
  cancelAnimationFrame(showThought.frame);
  showThought.frame = null;
}

function showThought(text, duration = 1700) {
  cancelAnimationFrame(showThought.frame);
  thought.textContent = text;
  thought.hidden = false;
  positionThought();
  showThought.frame = requestAnimationFrame(followThought);
  clearTimeout(showThought.timer);
  showThought.timer = setTimeout(hideThought, duration);
}

function sparkle(amount = 7, color = '') {
  for (let i = 0; i < amount; i++) {
    const node = document.createElement('i');
    node.className = 'sparkle';
    node.textContent = ['✦', '·', '✧', '✶'][i % 4];
    node.style.left = `${24 + Math.random() * 52}%`;
    node.style.top = `${30 + Math.random() * 42}%`;
    node.style.animationDelay = `${i * 50}ms`;
    if (color) node.style.color = color;
    sparkles.append(node);
    setTimeout(() => node.remove(), 1350);
  }
}

function petNow() {
  playPetSound();
  if (state.action === 'sleeping') {
    state.lastPetAt = Date.now();
    state.neglectApplied = false;
    state.petHistory = [];
    state.awakeSince = Date.now();
    state.sleepyNotified = false;
    hideFuton();
    state.action = 'idle';
    const wakeCondition = primaryCondition();
    if (wakeCondition === 'normal') {
      state.expression = 'happy';
      setAction('wake', '撫でられて、ちゃむちゃむが嬉しそうに目を覚ました。');
      showThought('おはよ…');
    } else {
      state.expression = effectiveExpression();
      setAction('idle', conditionStatus(wakeCondition), 2200);
      const wakeThought = conditionThought(wakeCondition);
      if (wakeThought) showThought(wakeThought);
    }
    updateUI();
    return;
  }

  const now = Date.now();
  state.lastPetAt = now;
  state.neglectApplied = false;
  state.petHistory = state.petHistory.filter((time) => now - time <= 20000);
  state.petHistory.push(now);
  const count = state.petHistory.length;

  if (state.stats.fullness === 0) {
    state.expression = 'sad';
    state.stats.bond = clamp(state.stats.bond + 1);
    setAction('petting', '撫でられて少し安心したけれど、おなかはまだぺこぺこ。', 2300);
    showThought('おやつ ほしい…');
  } else if (state.overfull) {
    state.petHistory = [];
    state.expression = 'stuffed';
    state.stats.bond = clamp(state.stats.bond + 1);
    setAction('idle', '撫でられて安心しつつ、ちゃむちゃむはおなかをさすっている。', 2300);
    showThought(conditionThought('overfull'));
  } else if (count >= 14) {
    state.expression = 'angry';
    state.stats.joy = Math.min(clamp(state.stats.joy - 18), 45);
    setAction('petting', 'もうっ。ちゃむちゃむは、ぷいっとそっぽを向いた。', 3000);
    showThought('むすーっ');
  } else if (count >= 10) {
    state.expression = 'sulky';
    state.stats.joy = Math.min(clamp(state.stats.joy - 6), 55);
    setAction('petting', '撫ですぎかも。ちゃむちゃむは、むすっとしている。', 2600);
    showThought('むぅ…');
  } else if (count >= 6) {
    state.expression = 'shy';
    state.stats.bond = clamp(state.stats.bond + 1);
    setAction('petting', 'ちゃむちゃむは照れて、ちらっとこちらを見た。', 2200);
    showThought('はずかしい…');
  } else {
    state.stats.bond = clamp(state.stats.bond + 3);
    state.stats.joy = clamp(state.stats.joy + 6);
    if (state.stats.joy <= LOW_JOY_THRESHOLD) {
      state.expression = 'angry';
      setAction('petting', '撫でられて少し嬉しそうだけれど、まだごきげんななめ。', 1900);
      showThought(conditionThought('low-joy'));
    } else {
      state.expression = 'happy';
      setAction('petting', 'ちゃむちゃむは、ニコニコして嬉しそう！', 1900);
      showThought('えへへ');
      sparkle(8);
    }
  }
  updateUI();
}

function weightedPresent(items) {
  const totalWeight = items.reduce((total, item) => total + Math.max(0, item.weight || 1), 0);
  let roll = Math.random() * totalWeight;
  let total = 0;
  return items.find((item) => (total += Math.max(0, item.weight || 1)) >= roll) || items[0];
}

function choosePresent(snack) {
  if (snack.starChance && Math.random() < snack.starChance) {
    return PRESENTS.find((item) => item.id === 'star');
  }

  if (snack.rareRewards?.length && Math.random() < (snack.rareChance || 0)) {
    const rarePool = snack.rareRewards
      .map((id) => PRESENTS.find((item) => item.id === id))
      .filter(Boolean);
    if (rarePool.length) return rarePool[Math.floor(Math.random() * rarePool.length)];
  }

  const regularPool = PRESENTS.filter((item) => ['ふつう', 'めずらしい'].includes(item.rarity));
  const weightedPool = regularPool.map((item) => ({
    ...item,
    weight: item.weight * (snack.preferredRewards?.includes(item.id) ? 3 : 1)
  }));
  return weightedPresent(weightedPool);
}

function growthMessage(item) {
  if (item.growth === 'clover') return `四つ葉がひらいた！ ${item.rarity}なお礼の予感。`;
  if (item.growth === 'flower') return `頭に小さな花が咲いた！ ${item.rarity}なお礼の予感。`;
  return `${item.name.includes('葉') ? '葉っぱ' : '双葉'}がぴこん。何か届けてくれそう。`;
}

function deliver(item) {
  state.inventory[item.id] += 1;
  state.discovered[item.id] = true;
  gift.hidden = false;
  gift.innerHTML = `${spriteMarkup(item.sheet, item.cell, 'gift-sprite')}<small>${item.name}</small>`;
  const condition = primaryCondition();
  if (condition === 'overfull') {
    state.expression = 'stuffed';
    setAction('stuffed', `「${item.name}」を届けたあと、おなかをさすっている。`, 2800);
    showThought(conditionThought(condition));
  } else if (condition === 'neglected') {
    state.expression = 'angry';
    setAction('idle', `「${item.name}」を届けてくれたけれど、まだ少し寂しそう。`, 2800);
    showThought(conditionThought(condition));
  } else if (condition === 'low-joy') {
    state.expression = 'angry';
    setAction('idle', `「${item.name}」を届けてくれたけれど、まだごきげんななめ。`, 2800);
    showThought(conditionThought(condition));
  } else if (['shy', 'sulky', 'overpetted-angry'].includes(condition)) {
    state.expression = condition === 'shy' ? 'shy' : condition === 'sulky' ? 'sulky' : 'angry';
    setAction('idle', `照れながら「${item.name}」をそっと届けてくれた。`, 2800);
    showThought('…どうぞ');
  } else {
    state.expression = 'happy';
    setAction('proud', `ちゃむちゃむは「${item.name}」を届けてくれた！`, 2800);
    showThought('みつけた！');
  }
  sparkle(12, item.rarity === '激レア' ? '#8c79b9' : item.rarity === 'レア' ? '#c99a37' : item.rarity === 'めずらしい' ? '#b57991' : '');
  updateUI();
  setTimeout(() => { gift.hidden = true; }, 2900);
}

function feedSnack(snackId) {
  const snack = SNACKS.find((entry) => entry.id === snackId);
  if (!snack) return false;
  normalizeFullnessState();
  if (state.action === 'sleeping' && state.overfull) {
    showThought('すや…');
    renderCharacter();
    return false;
  }
  if (state.overfull) {
    status.textContent = 'ちゃむちゃむはおなかいっぱい。まずはおもちゃで一緒に遊んであげよう。';
    showThought('もう はいらない…');
    renderCharacter();
    return false;
  }
  if (snack.id !== 'plain') {
    if ((state.snacks[snack.id] || 0) < 1) return false;
    state.snacks[snack.id] -= 1;
  }
  playEatSound();

  if (state.action === 'sleeping') {
    state.awakeSince = Date.now();
    state.sleepyNotified = false;
    hideFuton();
  }

  const overpetted = ['sulky', 'angry'].includes(petHistoryExpression());
  if (overpetted) {
    const now = Date.now();
    state.petHistory = Array.from({ length: 6 }, (_, index) => now - index * 50);
  }
  const item = choosePresent(snack);
  state.stats.fullness = clamp(state.stats.fullness + snack.fullness);
  state.stats.joy = clamp(state.stats.joy + snack.joy);
  const neglected = isNeglected();
  if (!neglected) state.neglectApplied = false;
  state.stats.bond = clamp(state.stats.bond + 1);
  const now = Date.now();
  state.snackHistory = state.snackHistory.filter((time) => now - time <= SNACK_WINDOW_MS);
  state.snackHistory.push(now);
  if (state.snackHistory.length >= SNACK_LIMIT) {
    state.overfull = true;
    state.playRelief = 0;
  }
  const stillLowJoy = state.stats.joy <= LOW_JOY_THRESHOLD;
  state.expression = state.overfull ? 'stuffed' : neglected ? 'angry' : overpetted ? 'shy' : stillLowJoy ? 'angry' : 'happy';
  state.growthType = item.growth;
  state.growthUntil = Date.now() + 3000;
  const feedingAction = state.overfull
    ? 'stuffed'
    : (neglected || overpetted || stillLowJoy)
    ? 'idle'
    : 'happy';
  setAction(
    feedingAction,
    state.overfull
      ? `${snack.name}を食べたけれど、さすがにおなかいっぱいみたい…。`
      : neglected
      ? `${snack.name}は嬉しいけれど、まだ撫でてほしそうに見つめている。`
      : overpetted
      ? `${snack.name}を受け取って、照れながらこちらを見た。`
      : stillLowJoy
      ? `${snack.name}を食べて少し元気が出たけれど、まだごきげんななめ。`
      : `${snack.name}だ！ ${growthMessage(item)}`,
    2100
  );
  if (state.overfull) showThought('たべすぎた…');
  else if (neglected) showThought('なでてもほしい…');
  else if (overpetted) showThought('…ありがと');
  else if (stillLowJoy) showThought(conditionThought('low-joy'));
  else showThought('おいしい！');
  sparkle(10);
  updateUI();
  setTimeout(() => deliver(item), 1150);
  setTimeout(renderCharacter, 3050);
  return true;
}

function renderBedtimeButton() {
  const sleeping = state.action === 'sleeping';
  bedtimeButton.disabled = sleeping;
  bedtimeButton.classList.toggle('is-ready', isSleepy() && !sleeping);
  bedtimeButton.innerHTML = sleeping
    ? 'ねむっています <span>☁</span>'
    : 'おふとんをしく <span>🛏️</span>';
  bedtimeButton.setAttribute(
    'aria-label',
    sleeping ? 'ちゃむちゃむは眠っています' : 'ちゃむちゃむのおふとんをしく'
  );
}

function showFuton(duration = 0) {
  clearTimeout(state.futonTimer);
  futon.hidden = false;
  futon.classList.remove('is-visible', 'is-leaving');
  void futon.offsetWidth;
  futon.classList.add('is-visible');
  if (duration) state.futonTimer = setTimeout(hideFuton, duration);
}

function hideFuton() {
  clearTimeout(state.futonTimer);
  if (futon.hidden) return;
  futon.classList.remove('is-visible');
  futon.classList.add('is-leaving');
  state.futonTimer = setTimeout(() => {
    futon.hidden = true;
    futon.classList.remove('is-leaving');
  }, 420);
}

function bedtimeNow() {
  if (state.action === 'sleeping') return;
  const sleepy = isSleepy();
  showFuton(sleepy ? 0 : 3600);
  if (!sleepy) {
    status.textContent = 'おふとんを用意したけれど、ちゃむちゃむはまだ眠くないみたい。';
    showThought('まだ あそぶ');
    return;
  }

  state.expression = 'neutral';
  state.awakeSince = Date.now();
  state.playSleepinessMs = 0;
  state.sleepyNotified = false;
  pet.style.left = '50%';
  setAction('sleeping', 'おふとんを整えると、ちゃむちゃむは安心して眠りについた。', 0);
  showThought('すや…');
  updateUI();
  state.actionTimer = setTimeout(() => {
    state.stats.joy = clamp(state.stats.joy + 12);
    state.awakeSince = Date.now();
    state.sleepyNotified = false;
    hideFuton();
    setAction('wake', 'むにゃ…よく眠れたみたい。');
    const wakeCondition = primaryCondition();
    if (!['normal', 'sleepy'].includes(wakeCondition)) {
      state.action = 'idle';
      status.textContent = conditionStatus(wakeCondition);
      const wakeThought = conditionThought(wakeCondition);
      if (wakeThought) showThought(wakeThought);
    }
    updateUI();
  }, 8000);
}

function ballNow() {
  if (state.action === 'sleeping') return;
  const condition = primaryCondition();
  if (condition === 'sleepy') {
    status.textContent = conditionStatus(condition);
    showThought(conditionThought(condition));
    return;
  }
  if (condition === 'hungry' && !state.overfull) {
    if (state.action === 'sleepy') state.action = 'idle';
    status.textContent = 'ちゃむちゃむは毛糸玉より、おやつが気になるみたい。';
    showThought(conditionThought(condition));
    renderCharacter();
    return;
  }
  if (condition === 'neglected') {
    if (state.action === 'sleepy') state.action = 'idle';
    status.textContent = 'ちゃむちゃむは遊ぶ前に、撫でてほしそうに見つめている。';
    showThought(conditionThought(condition));
    renderCharacter();
    return;
  }
  if (!playWithToy('毛糸玉', 'rolling')) return;
  $('#ball').classList.add('rolling-ball');
  setTimeout(() => $('#ball').classList.remove('rolling-ball'), 1800);
}

function playWithToy(name, action = 'playing') {
  if (state.action === 'sleeping' || ['rolling', 'playing'].includes(state.action)) return false;
  const conditionBeforePlay = primaryCondition();
  if (!state.overfull && ['sleepy', 'hungry', 'neglected'].includes(conditionBeforePlay)) {
    status.textContent = conditionStatus(conditionBeforePlay);
    const matchingThought = conditionThought(conditionBeforePlay);
    if (matchingThought) showThought(matchingThought);
    renderCharacter();
    return false;
  }
  playToySound();
  state.playSleepinessMs = Math.min(
    MAX_PLAY_SLEEPINESS_MS,
    state.playSleepinessMs + PLAY_SLEEPINESS_STEP_MS
  );
  state.stats.fullness = clamp(state.stats.fullness - PLAY_FULLNESS_COST);
  const emptiedWhileOverfull = normalizeFullnessState();
  state.stats.joy = clamp(state.stats.joy + 9);
  state.expression = state.overfull ? 'stuffed' : 'happy';
  let message = `ちゃむちゃむは${name}で遊んだ！`;
  let nextAction = action;
  if (emptiedWhileOverfull) {
    state.expression = 'sad';
    nextAction = 'idle';
    message = `${name}で遊んで苦しさはなくなったけれど、今度はおなかがぺこぺこみたい。`;
    showThought(conditionThought('hungry'));
  } else if (state.overfull) {
    state.playRelief += 1;
    const remaining = PLAY_RELIEF_TARGET - state.playRelief;
    if (remaining <= 0) {
      state.overfull = false;
      state.playRelief = 0;
      state.snackHistory = [];
      const revealedCondition = primaryCondition();
      if (revealedCondition === 'hungry') {
        state.expression = 'sad';
        nextAction = 'idle';
        message = `${name}でおなかはすっきり。今度はおなかがぺこぺこみたい。`;
        showThought(conditionThought(revealedCondition));
      } else if (revealedCondition === 'neglected') {
        state.expression = 'angry';
        nextAction = 'idle';
        message = `${name}でおなかはすっきり。でも、まだ撫でてほしそう。`;
        showThought(conditionThought(revealedCondition));
      } else if (revealedCondition === 'sleepy') {
        state.expression = 'neutral';
        nextAction = 'sleepy';
        message = `${name}でおなかはすっきり。今度は眠そうに目をこすっている。`;
        showThought(conditionThought(revealedCondition));
      } else if (revealedCondition === 'low-joy') {
        state.expression = 'angry';
        nextAction = 'idle';
        message = `${name}でおなかはすっきりしたけれど、まだごきげんななめ。`;
        showThought(conditionThought(revealedCondition));
      } else if (['overpetted-angry', 'sulky', 'shy'].includes(revealedCondition)) {
        state.expression = revealedCondition === 'shy' ? 'shy' : revealedCondition === 'sulky' ? 'sulky' : 'angry';
        nextAction = 'idle';
        message = `${name}でおなかはすっきりしたけれど、撫でられた余韻が残っている。`;
        showThought(conditionThought(revealedCondition));
      } else {
        state.expression = 'happy';
        message = `${name}でたっぷり遊んで、おなかがすっきりしたみたい！`;
        showThought('すっきり！');
      }
      sparkle(10, '#8ba66c');
    } else {
      if (primaryCondition() === 'hungry') {
        state.expression = 'sad';
        message = `おなかはぺこぺこ。${name}で苦しさが取れるまで、あと${remaining}回くらい。`;
        showThought(conditionThought('hungry'));
      } else {
        message = `${name}で少し遊んだ。すっきりするまで、あと${remaining}回くらい。`;
        showThought('もうちょっと あそぶ');
      }
    }
  } else if (state.stats.fullness === 0) {
    state.expression = 'sad';
    nextAction = 'idle';
    message = `${name}でたくさん遊んで、おなかがぺこぺこになったみたい。`;
    showThought(conditionThought('hungry'));
  } else if (conditionBeforePlay === 'overpetted-angry' || conditionBeforePlay === 'sulky') {
    state.expression = conditionBeforePlay === 'sulky' ? 'sulky' : 'angry';
    message = `${name}は気になるけれど、ちゃむちゃむはまだむすっとしている。`;
    showThought(conditionThought(conditionBeforePlay));
  } else if (primaryCondition() === 'low-joy') {
    state.expression = 'angry';
    nextAction = 'idle';
    message = `${name}で遊んで少し気がまぎれたけれど、まだごきげんななめ。`;
    showThought(conditionThought('low-joy'));
  }
  setAction(nextAction, message, nextAction === 'sleepy' ? 0 : 2500);
  updateUI();
  return true;
}

function renderCondition() {
  conditionBadge.hidden = !state.overfull;
  if (state.overfull) {
    conditionBadge.textContent = `おなかいっぱい　あそび ${state.playRelief} / ${PLAY_RELIEF_TARGET}`;
  }
}

function renderCollection() {
  const found = PRESENTS.filter((item) => state.discovered[item.id]).length;
  $('#count').textContent = `${found} / ${PRESENTS.length} 種`;
  collection.innerHTML = PRESENTS.map((item) => {
    const amount = state.inventory[item.id];
    const discovered = state.discovered[item.id];
    return `
      <article class="collection-slot ${discovered ? 'is-found' : 'is-unknown'} rarity-${item.rarity}">
        <span class="collection-icon">${discovered ? spriteMarkup(item.sheet, item.cell, 'collection-sprite') : '?'}</span>
        <strong>${discovered ? item.name : 'まだ見ぬもの'}</strong>
        <small>${discovered ? item.rarity : '？？？'}</small>
        <em>${discovered ? `× ${amount}` : '未発見'}</em>
      </article>`;
  }).join('');
}

function costLabel(cost) {
  return Object.entries(cost).map(([id, amount]) => {
    const item = PRESENTS.find((entry) => entry.id === id);
    return state.discovered[id]
      ? `<span class="cost-chip">${spriteMarkup(item.sheet, item.cell, 'cost-sprite')}<span>必要 ${amount}<b>所持 ${state.inventory[id] || 0}</b></span></span>`
      : '<span class="cost-chip is-unknown">？</span>';
  }).join(' ＋ ');
}

function canExchange(cost) {
  return Object.entries(cost).every(([id, amount]) => state.discovered[id] && state.inventory[id] >= amount);
}

function maxExchangeCount(cost) {
  if (!Object.keys(cost).length || Object.keys(cost).some((id) => !state.discovered[id])) return 0;
  return Math.max(0, Math.min(...Object.entries(cost).map(([id, amount]) => (
    Math.floor((state.inventory[id] || 0) / amount)
  ))));
}

function normalizedQuantity(value, maximum) {
  const quantity = Math.floor(Number(value));
  return Number.isFinite(quantity) ? Math.max(1, Math.min(maximum, quantity)) : 1;
}

function exchangeSnack(snackId, requestedQuantity = 1) {
  const snack = SNACKS.find((entry) => entry.id === snackId);
  if (!snack?.cost) return;
  const maximum = maxExchangeCount(snack.cost);
  if (maximum < 1) return;
  const quantity = normalizedQuantity(requestedQuantity, maximum);
  for (const [id, amount] of Object.entries(snack.cost)) state.inventory[id] -= amount * quantity;
  state.snacks[snack.id] = (state.snacks[snack.id] || 0) + quantity;
  status.textContent = `${snack.name}を ${quantity}個まとめて交換した！`;
  sparkle(8, '#8b9f69');
  updateUI();
}

function renderShop() {
  const previousQuantities = Object.fromEntries(
    [...document.querySelectorAll('[data-exchange-qty]')].map((input) => [input.dataset.exchangeQty, input.value])
  );
  $('#shop-list').innerHTML = SNACKS.filter((snack) => snack.cost).map((snack) => {
    const available = canExchange(snack.cost);
    const maximum = maxExchangeCount(snack.cost);
    const hasUnknownMaterial = Object.keys(snack.cost).some((id) => !state.discovered[id]);
    const visibleName = hasUnknownMaterial ? '？？？のおやつ' : snack.name;
    const visibleNote = hasUnknownMaterial ? '材料を見つけると、どんなおやつか分かります。' : snack.note;
    return `
      <article class="shop-card ${hasUnknownMaterial ? 'is-locked' : ''}">
        <span class="shop-icon">${hasUnknownMaterial ? '?' : spriteMarkup('snack', snack.cell, 'shop-snack-sprite')}</span>
        <div><h3>${visibleName}</h3><p>${visibleNote}</p><small>必要：${costLabel(snack.cost)}</small><small class="reward-hint">お礼：${hasUnknownMaterial ? '？？？' : snack.rewardHint}</small></div>
        <div class="shop-action">
          <em>所持 ${state.snacks[snack.id] || 0}</em>
          <label>個数 <input type="number" min="1" max="${Math.max(1, maximum)}" value="${normalizedQuantity(previousQuantities[snack.id] || 1, Math.max(1, maximum))}" data-exchange-qty="${snack.id}" ${available ? '' : 'disabled'}></label>
          <button type="button" data-exchange="${snack.id}" ${available ? '' : 'disabled'}>${hasUnknownMaterial ? '未発見' : 'まとめて交換'}</button>
        </div>
      </article>`;
  }).join('');
}

function sellPresent(presentId, requestedQuantity = 1) {
  const item = PRESENTS.find((entry) => entry.id === presentId);
  if (!item || !state.discovered[item.id] || state.inventory[item.id] < 1) return;
  const quantity = normalizedQuantity(requestedQuantity, state.inventory[item.id]);
  const earned = item.coin * quantity;
  state.inventory[item.id] -= quantity;
  state.coins += earned;
  status.textContent = `${item.name}を ${quantity}個まとめて ${earned}コインに換えた！`;
  sparkle(7, '#c7a052');
  updateUI();
}

function renderCashList() {
  const previousQuantities = Object.fromEntries(
    [...document.querySelectorAll('[data-sell-qty]')].map((input) => [input.dataset.sellQty, input.value])
  );
  $('#coins').textContent = state.coins;
  $('#cash-coins').textContent = state.coins;
  $('#cash-list').innerHTML = PRESENTS.map((item) => {
    const discovered = state.discovered[item.id];
    const amount = state.inventory[item.id];
    return `
      <article class="cash-card ${discovered ? '' : 'is-locked'}">
        <span class="cash-icon">${discovered ? spriteMarkup(item.sheet, item.cell, 'cash-sprite') : '?'}</span>
        <div>
          <strong>${discovered ? item.name : '？？？'}</strong>
          <small>${discovered ? `${item.rarity}・1個 → ${item.coin}コイン` : 'まだ見つけていません'}</small>
          <small class="cash-stock">${discovered ? `所持 ${amount}個` : '所持 ？個'}</small>
        </div>
        <div class="cash-action">
          <label>個数 <input type="number" min="1" max="${Math.max(1, amount)}" value="${normalizedQuantity(previousQuantities[item.id] || 1, Math.max(1, amount))}" data-sell-qty="${item.id}" ${discovered && amount > 0 ? '' : 'disabled'}></label>
          <button type="button" data-sell="${item.id}" ${discovered && amount > 0 ? '' : 'disabled'}>${discovered ? 'まとめて交換' : '？'}</button>
        </div>
      </article>`;
  }).join('');
}

function buyStoreItem(itemId) {
  const item = STORE_ITEMS.find((entry) => entry.id === itemId);
  if (!item || state.ownedStore[item.id] || state.coins < item.cost) return;
  state.coins -= item.cost;
  state.ownedStore[item.id] = true;
  state.activeStore[item.id] = true;
  status.textContent = `${item.name}をお部屋に迎えた！`;
  sparkle(10, '#8b9f69');
  updateUI();
}

function toggleStoreItem(itemId) {
  const item = STORE_ITEMS.find((entry) => entry.id === itemId);
  if (!item || !state.ownedStore[item.id]) return;
  state.activeStore[item.id] = !state.activeStore[item.id];
  status.textContent = state.activeStore[item.id]
    ? `${item.name}をお部屋に出した。`
    : `${item.name}をしまった。`;
  updateUI();
}

function storeTypeLabel(type) {
  return type === 'friend' ? 'お友達' : type === 'interior' ? 'インテリア' : 'おもちゃ';
}

function renderStore() {
  $('#store-coins').textContent = state.coins;
  const groups = ['friend', 'interior', 'toy'];
  $('#store-list').innerHTML = groups.map((type) => `
    <section class="store-group">
      <h3>${storeTypeLabel(type)}</h3>
      <div class="store-grid">
        ${STORE_ITEMS.filter((item) => item.type === type).map((item) => {
          const owned = state.ownedStore[item.id];
          const active = state.activeStore[item.id];
          return `
            <article class="store-card ${owned ? 'is-owned' : ''}">
              ${spriteMarkup('store', item.cell, 'store-card-sprite')}
              <strong>${item.name}</strong>
              <small>${owned ? '購入ずみ' : `${item.cost} コイン`}</small>
              ${owned
                ? `<button type="button" class="${active ? 'is-on' : ''}" data-toggle-store="${item.id}">${active ? 'ON' : 'OFF'}</button>`
                : `<button type="button" data-buy-store="${item.id}" ${state.coins >= item.cost ? '' : 'disabled'}>交換</button>`}
            </article>`;
        }).join('')}
      </div>
    </section>`).join('');
}

function stopFriendMotion(itemId) {
  clearTimeout(friendMotionTimers.get(itemId));
  friendMotionTimers.delete(itemId);
}

function randomBetween([minimum, maximum]) {
  return minimum + Math.random() * (maximum - minimum);
}

function friendFloorBounds(node) {
  const padding = 18;
  const floorTop = room.clientHeight * 0.7;
  const floorClearance = 12;
  const minimumBottom = Math.max(30, room.clientHeight * 0.075);
  const maximumBottom = Math.max(
    minimumBottom,
    room.clientHeight - floorTop - node.offsetHeight - floorClearance
  );
  return {
    minimumLeft: padding,
    maximumLeft: Math.max(padding, room.clientWidth - node.offsetWidth - padding),
    minimumBottom,
    maximumBottom
  };
}

function setFriendPosition(node, left, bottom, duration = 850) {
  const bounds = friendFloorBounds(node);
  node.style.right = 'auto';
  node.style.top = 'auto';
  node.style.transitionDuration = `${duration}ms`;
  node.style.left = `${Math.max(bounds.minimumLeft, Math.min(bounds.maximumLeft, left))}px`;
  node.style.bottom = `${Math.max(bounds.minimumBottom, Math.min(bounds.maximumBottom, bottom))}px`;
}

function finishFriendSocial(participants) {
  clearTimeout(friendSocialTimer);
  friendSocialTimer = null;
  participants.forEach(({ item, node }) => {
    node?.classList.remove('is-socializing', 'social-first', 'social-second', 'social-with-chamu');
    node?.setAttribute('aria-label', item.name);
    if (node && state.action !== 'sleeping' && state.activeStore[item.id]) {
      keepFriendInBounds(node);
      scheduleFriendMove(item, 500 + Math.random() * 500);
    }
  });
  friendSocialBusy = false;
  if (state.action === 'idle' && primaryCondition() === 'normal') {
    status.textContent = idleStatus();
    renderCharacter();
  }
}

function friendSocialPlay() {
  if (friendSocialBusy || state.action !== 'idle') return;
  const condition = primaryCondition();
  if (['sleeping', 'sleepy', 'hungry', 'overfull', 'neglected', 'overpetted-angry', 'sulky', 'shy', 'low-joy'].includes(condition)) return;

  const friends = STORE_ITEMS
    .filter((item) => item.type === 'friend' && state.ownedStore[item.id] && state.activeStore[item.id])
    .map((item) => ({ item, node: roomExtras.querySelector(`[data-room-item="${item.id}"]`) }))
    .filter(({ node }) => node);
  if (!friends.length) return;

  friendSocialBusy = true;
  friendSocialTurn += 1;
  const playTogether = friends.length >= 2 && friendSocialTurn % 2 === 1;
  let participants;

  if (playTogether) {
    const firstIndex = Math.floor(friendSocialTurn / 2) % friends.length;
    const first = friends[firstIndex];
    const second = friends[(firstIndex + 1) % friends.length];
    participants = [first, second];
    participants.forEach(({ item, node }, index) => {
      stopFriendMotion(item.id);
      node.classList.remove('is-moving', 'moving-left');
      node.classList.add('is-socializing', index === 0 ? 'social-first' : 'social-second');
      node.setAttribute('aria-label', `${item.name}（お友達と遊んでいる）`);
    });
    const gap = 6;
    const totalWidth = first.node.offsetWidth + second.node.offsetWidth + gap;
    const groupLeft = room.clientWidth / 2 - totalWidth / 2;
    const commonBottom = Math.max(
      friendFloorBounds(first.node).minimumBottom,
      friendFloorBounds(second.node).minimumBottom
    ) + 7;
    setFriendPosition(first.node, groupLeft, commonBottom);
    setFriendPosition(second.node, groupLeft + first.node.offsetWidth + gap, commonBottom);
    status.textContent = `${first.item.name}と${second.item.name}が、顔を見合わせてぽよぽよ遊んでいる。`;
    playToySound();
  } else {
    const friend = friends[Math.floor(friendSocialTurn / 2) % friends.length];
    participants = [friend];
    stopFriendMotion(friend.item.id);
    friend.node.classList.remove('is-moving', 'moving-left');
    friend.node.classList.add('is-socializing', 'social-with-chamu');
    friend.node.setAttribute('aria-label', `${friend.item.name}（ちゃむちゃむと遊んでいる）`);
    const side = friendSocialTurn % 4 < 2 ? -1 : 1;
    const targetLeft = pet.offsetLeft + side * pet.offsetWidth * 0.44 - friend.node.offsetWidth / 2;
    setFriendPosition(friend.node, targetLeft, 48);

    state.playSleepinessMs = Math.min(
      MAX_PLAY_SLEEPINESS_MS,
      state.playSleepinessMs + PLAY_SLEEPINESS_STEP_MS
    );
    state.stats.fullness = clamp(state.stats.fullness - PLAY_FULLNESS_COST);
    state.stats.joy = clamp(state.stats.joy + 6);
    state.stats.bond = clamp(state.stats.bond + 1);
    const afterPlayCondition = primaryCondition();
    if (afterPlayCondition === 'hungry') {
      state.expression = 'sad';
      setAction('idle', `${friend.item.name}と遊んで、ちゃむちゃむはおなかがぺこぺこになった。`, 2800);
      showThought(conditionThought('hungry'));
    } else if (afterPlayCondition === 'low-joy') {
      state.expression = 'angry';
      setAction('idle', `${friend.item.name}と遊んで、少しだけ気がまぎれたみたい。`, 2800);
      showThought(conditionThought('low-joy'));
    } else {
      state.expression = 'happy';
      setAction('playing', `${friend.item.name}とちゃむちゃむが、一緒にぽよぽよ遊んでいる！`, 2800);
      showThought('たのしい！');
    }
    playToySound();
    updateUI();
  }

  friendSocialTimer = setTimeout(() => finishFriendSocial(participants), FRIEND_SOCIAL_DURATION_MS);
}

function scheduleFriendMove(item, delay) {
  stopFriendMotion(item.id);
  const profile = FRIEND_MOTION_PROFILES[item.id] || FRIEND_MOTION_PROFILES.leafFriend;
  const wait = delay ?? randomBetween(profile.pause);
  const timer = setTimeout(() => {
    const node = roomExtras.querySelector(`[data-room-item="${item.id}"]`);
    if (!node || !state.activeStore[item.id] || node.classList.contains('is-socializing') || state.action === 'sleeping') return;

    const bounds = friendFloorBounds(node);
    const currentLeft = node.offsetLeft;
    const unrestrictedLeft = bounds.minimumLeft
      + Math.random() * (bounds.maximumLeft - bounds.minimumLeft);
    const steppedLeft = currentLeft + (Math.random() * 2 - 1) * profile.maximumStep;
    const nextLeft = profile.maximumStep === null
      ? unrestrictedLeft
      : Math.max(bounds.minimumLeft, Math.min(bounds.maximumLeft, steppedLeft));
    const bottomRange = bounds.maximumBottom - bounds.minimumBottom;
    const bottomRatio = randomBetween(profile.floorBand);
    const nextBottom = bounds.minimumBottom + bottomRange * bottomRatio;
    const duration = randomBetween(profile.duration);

    node.classList.toggle('moving-left', nextLeft < currentLeft);
    node.classList.add('is-moving');
    node.style.right = 'auto';
    node.style.top = 'auto';
    node.style.transitionDuration = `${duration}ms`;
    node.style.left = `${nextLeft}px`;
    node.style.bottom = `${nextBottom}px`;
    playMovementSound(item.motion);

    const finishTimer = setTimeout(() => {
      const currentNode = roomExtras.querySelector(`[data-room-item="${item.id}"]`);
      currentNode?.classList.remove('is-moving');
      scheduleFriendMove(item);
    }, duration);
    friendMotionTimers.set(item.id, finishTimer);
  }, wait);
  friendMotionTimers.set(item.id, timer);
}

function setFriendPose(item, node, pose) {
  if (item.type !== 'friend' || node.dataset.friendPose === pose) return;
  const sleeping = pose === 'sleeping';
  node.innerHTML = spriteMarkup(
    sleeping ? 'friend-sleep' : 'store',
    sleeping ? item.sleepCell : item.cell,
    'room-extra-sprite'
  );
  node.dataset.friendPose = pose;
}

function settleFriendForSleep(item, node) {
  clearTimeout(friendSocialTimer);
  friendSocialTimer = null;
  friendSocialBusy = false;
  stopFriendMotion(item.id);
  node.classList.remove(
    'is-moving',
    'moving-left',
    'is-socializing',
    'social-first',
    'social-second',
    'social-with-chamu',
    'nap-left',
    'nap-right',
    'nap-center'
  );
  setFriendPose(item, node, 'sleeping');
  node.setAttribute('aria-label', `${item.name}（ちゃむちゃむの隣で眠っている）`);

  const padding = 10;
  const petWidth = pet.offsetWidth;
  const friendWidth = node.offsetWidth;
  const center = room.clientWidth / 2;
  const sleepPositions = {
    leafFriend: {
      left: center - petWidth / 2 - friendWidth * 0.58,
      bottom: 44,
      className: 'nap-left'
    },
    spiralFriend: {
      left: center + petWidth / 2 - friendWidth * 0.42,
      bottom: 44,
      className: 'nap-right'
    },
    starFriend: {
      left: center - friendWidth / 2,
      bottom: 38,
      className: 'nap-center'
    }
  };
  const target = sleepPositions[item.id] || sleepPositions.starFriend;
  const maximumLeft = Math.max(padding, room.clientWidth - friendWidth - padding);

  node.classList.add('is-sleeping', target.className);
  node.style.right = 'auto';
  node.style.top = 'auto';
  node.style.transitionDuration = '850ms';
  node.style.left = `${Math.max(padding, Math.min(maximumLeft, target.left))}px`;
  node.style.bottom = `${target.bottom}px`;
}

function wakeFriend(item, node) {
  setFriendPose(item, node, 'awake');
  if (node.classList.contains('is-socializing')) return;
  const wasSleeping = node.classList.contains('is-sleeping');
  node.classList.remove('is-sleeping', 'nap-left', 'nap-right', 'nap-center');
  node.setAttribute('aria-label', item.name);
  keepFriendInBounds(node);
  if (wasSleeping || !friendMotionTimers.has(item.id)) {
    scheduleFriendMove(item);
  }
}

function createRoomExtra(item) {
  const interactive = item.type === 'toy';
  const node = document.createElement(interactive ? 'button' : 'span');
  node.className = `room-extra room-${item.type} ${item.slot}${item.motion ? ` friend-motion-${item.motion}` : ''}`;
  node.dataset.roomItem = item.id;
  if (interactive) {
    node.type = 'button';
    node.dataset.roomToy = item.id;
    node.setAttribute('aria-label', `${item.name}で遊ぶ`);
  } else {
    node.setAttribute('aria-label', item.name);
  }
  if (item.type === 'friend') setFriendPose(item, node, 'awake');
  else node.innerHTML = spriteMarkup('store', item.cell, 'room-extra-sprite');
  roomExtras.append(node);
  if (item.type === 'friend') scheduleFriendMove(item);
}

function keepFriendInBounds(node) {
  const bounds = friendFloorBounds(node);
  const currentBottom = Number.parseFloat(getComputedStyle(node).bottom) || bounds.minimumBottom;
  const nextLeft = Math.max(bounds.minimumLeft, Math.min(bounds.maximumLeft, node.offsetLeft));
  const nextBottom = Math.max(
    bounds.minimumBottom,
    Math.min(bounds.maximumBottom, currentBottom)
  );
  if (nextLeft === node.offsetLeft && nextBottom === currentBottom) return;
  node.style.transitionDuration = '0ms';
  node.style.right = 'auto';
  node.style.top = 'auto';
  node.style.left = `${nextLeft}px`;
  node.style.bottom = `${nextBottom}px`;
}

function renderRoomExtras() {
  const activeItems = STORE_ITEMS.filter((item) => state.ownedStore[item.id] && state.activeStore[item.id]);
  const activeIds = new Set(activeItems.map((item) => item.id));

  roomExtras.querySelectorAll('[data-room-item]').forEach((node) => {
    if (activeIds.has(node.dataset.roomItem)) return;
    stopFriendMotion(node.dataset.roomItem);
    node.remove();
  });

  activeItems.forEach((item) => {
    if (!roomExtras.querySelector(`[data-room-item="${item.id}"]`)) createRoomExtra(item);
  });
  const sleeping = state.action === 'sleeping';
  const activeFriends = activeItems.filter((item) => item.type === 'friend');
  activeFriends.forEach((item) => {
    const node = roomExtras.querySelector(`[data-room-item="${item.id}"]`);
    if (!node) return;
    if (sleeping) settleFriendForSleep(item, node);
    else wakeFriend(item, node);
  });
}

function renderSnackTray() {
  const visibleSnacks = SNACKS.filter((snack) => snack.id === 'plain' || (state.snacks[snack.id] || 0) > 0);
  snackTray.innerHTML = visibleSnacks.map((snack) => {
    const amount = snack.id === 'plain' ? Infinity : (state.snacks[snack.id] || 0);
    return `
      <button type="button" class="snack-token" data-snack="${snack.id}"
        aria-label="${snack.name}。ちゃむちゃむへドラッグしてあげる">
        ${spriteMarkup('snack', snack.cell, 'snack-token-sprite')}<strong>${snack.name}</strong>
        <em>${snack.id === 'plain' ? '∞' : amount}</em>
      </button>`;
  }).join('');
}

function clearDragVisuals() {
  draggedSnackId = null;
  pet.classList.remove('drop-ready');
  document.body.classList.remove('dragging-snack');
  if (dragGhost) {
    dragGhost.remove();
    dragGhost = null;
  }
}

function isPointOverPet(x, y) {
  const rect = pet.getBoundingClientRect();
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function startPointerSnackDrag(event) {
  const token = event.target.closest('[data-snack]');
  if (!token) return;
  draggedSnackId = token.dataset.snack;
  suppressNextPet = true;
  token.setPointerCapture?.(event.pointerId);
  dragGhost = token.cloneNode(true);
  dragGhost.classList.add('snack-drag-ghost');
  dragGhost.removeAttribute('draggable');
  document.body.append(dragGhost);
  movePointerSnackDrag(event);
  document.body.classList.add('dragging-snack');
  event.preventDefault();
}

function movePointerSnackDrag(event) {
  if (!dragGhost) return;
  dragGhost.style.left = `${event.clientX}px`;
  dragGhost.style.top = `${event.clientY}px`;
  pet.classList.toggle('drop-ready', isPointOverPet(event.clientX, event.clientY));
  event.preventDefault();
}

function finishPointerSnackDrag(event) {
  if (!dragGhost) return;
  const shouldFeed = isPointOverPet(event.clientX, event.clientY);
  const snackId = draggedSnackId;
  clearDragVisuals();
  if (shouldFeed) feedSnack(snackId);
  else status.textContent = 'おやつは、ちゃむちゃむのところまで運んでね。';
  setTimeout(() => { suppressNextPet = false; }, 80);
  event.preventDefault();
}

function cancelPointerSnackDrag() {
  clearDragVisuals();
  setTimeout(() => { suppressNextPet = false; }, 80);
}

function startPetGesture(event) {
  if (suppressNextPet || (event.button !== undefined && event.button !== 0)) return;
  petGesture.active = true;
  petGesture.pointerId = event.pointerId;
  petGesture.lastX = event.clientX;
  petGesture.lastY = event.clientY;
  petGesture.distance = 0;
  petGesture.lastTrigger = 0;
  pet.setPointerCapture?.(event.pointerId);
  pet.classList.add('being-stroked');
  event.preventDefault();
}

function movePetGesture(event) {
  if (!petGesture.active || event.pointerId !== petGesture.pointerId) return;
  const rect = pet.getBoundingClientRect();
  const inside = event.clientX >= rect.left && event.clientX <= rect.right
    && event.clientY >= rect.top && event.clientY <= rect.bottom;
  const distance = Math.hypot(event.clientX - petGesture.lastX, event.clientY - petGesture.lastY);
  petGesture.lastX = event.clientX;
  petGesture.lastY = event.clientY;
  if (inside) petGesture.distance += distance;
  const now = Date.now();
  if (petGesture.distance >= 45 && now - petGesture.lastTrigger >= 280) {
    petGesture.distance = 0;
    petGesture.lastTrigger = now;
    petNow();
  }
  event.preventDefault();
}

function endPetGesture(event) {
  if (!petGesture.active || event.pointerId !== petGesture.pointerId) return;
  petGesture.active = false;
  petGesture.pointerId = null;
  petGesture.distance = 0;
  pet.classList.remove('being-stroked');
  event.preventDefault();
}

function enterSleepyState() {
  if (
    primaryCondition() !== 'sleepy'
    || ['sleeping', 'sleepy', 'happy', 'proud', 'petting'].includes(state.action)
  ) return;
  state.sleepyNotified = true;
  state.expression = 'neutral';
  setAction('sleepy', 'ちゃむちゃむは、ふぁ…とあくびをして目をこすっている。', 0);
  showThought('ねむい…', 2400);
}

function checkMoodTimers() {
  const now = Date.now();
  state.petHistory = state.petHistory.filter((time) => now - time <= 20000);
  alignMoodJoy();
  if (['shy', 'sulky', 'angry'].includes(state.expression)) state.expression = petHistoryExpression();
  if (state.action === 'sleeping') {
    renderCharacter();
    return;
  }

  const neglected = isNeglected(now);
  if (!neglected) state.neglectApplied = false;

  if (neglected && !state.neglectApplied) {
    state.neglectApplied = true;
    if (primaryCondition() === 'neglected') {
      state.expression = 'angry';
      state.action = 'idle';
      status.textContent = conditionStatus('neglected');
      showThought(conditionThought('neglected'));
    }
  } else if (state.action === 'sleepy' && primaryCondition() !== 'sleepy') {
    state.action = 'idle';
    const condition = primaryCondition();
    status.textContent = conditionStatus(condition);
    const matchingThought = conditionThought(condition);
    if (matchingThought) showThought(matchingThought);
  } else if (primaryCondition() === 'low-joy' && ['idle', 'looking'].includes(state.action)) {
    state.action = 'idle';
    state.expression = 'angry';
    status.textContent = conditionStatus('low-joy');
    showThought(conditionThought('low-joy'));
  }
  enterSleepyState();
  renderCharacter();
}

function autonomous() {
  if (friendSocialBusy) return;
  const condition = primaryCondition();
  if (condition === 'hungry') {
    state.expression = 'sad';
    state.action = 'idle';
    status.textContent = conditionStatus(condition);
    showThought(conditionThought(condition));
    renderCharacter();
    return;
  }
  if (condition === 'overfull') {
    state.expression = 'stuffed';
    state.action = 'idle';
    status.textContent = conditionStatus(condition);
    if (Math.random() < 0.4) showThought(conditionThought(condition));
    renderCharacter();
    return;
  }
  if (condition === 'sleepy') {
    enterSleepyState();
    return;
  }
  if (condition === 'low-joy') {
    state.expression = 'angry';
    state.action = 'idle';
    status.textContent = conditionStatus(condition);
    if (Math.random() < 0.45) showThought(conditionThought(condition));
    renderCharacter();
    return;
  }
  if (
    ['neglected', 'overpetted-angry', 'sulky', 'shy'].includes(condition)
    || ['sleeping', 'sleepy', 'happy', 'proud', 'petting'].includes(state.action)
  ) return;
  const choices = [
    ['wander', 'ちゃむちゃむは部屋のすみを探検している。'],
    ['looking', 'ちゃむちゃむは窓の外の鳥を見ている。'],
    ['rolling', 'ちゃむちゃむは、ひとりでごろごろしている。'],
    ['idle', 'ちゃむちゃむは、のんびりしている。']
  ];
  const [next, message] = choices[Math.floor(Math.random() * choices.length)];
  state.expression = 'neutral';
  if (next === 'wander') {
    const roomWidth = $('.room').clientWidth;
    const halfPet = pet.offsetWidth / 2;
    const minimum = halfPet + 14;
    const maximum = roomWidth - halfPet - 14;
    pet.style.left = maximum > minimum ? `${minimum + Math.random() * (maximum - minimum)}px` : '50%';
    playMovementSound('chamu');
  }
  setAction(next, message, 3200);
}

function preloadSecondaryFrames() {
  const urls = [...new Set(Object.values(FRAMES).flat().filter((url) => !url.endsWith('idle-0.webp')))];
  const load = () => urls.forEach((url) => { const image = new Image(); image.decoding = 'async'; image.src = url; });
  if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 1800 });
  else setTimeout(load, 350);
}

pet.addEventListener('pointerdown', startPetGesture);
pet.addEventListener('pointermove', movePetGesture, { passive: false });
pet.addEventListener('pointerup', endPetGesture, { passive: false });
pet.addEventListener('pointercancel', endPetGesture);
pet.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    petNow();
  }
});
bedtimeButton.addEventListener('click', bedtimeNow);
soundToggle.addEventListener('click', toggleAudio);
$('#ball').addEventListener('click', ballNow);
$('#open-shop').addEventListener('click', () => { renderShop(); shopDialog.showModal(); });
$('#open-cash').addEventListener('click', () => { renderCashList(); cashDialog.showModal(); });
$('#open-store').addEventListener('click', () => { renderStore(); storeDialog.showModal(); });

document.addEventListener('click', (event) => {
  const exchange = event.target.closest('[data-exchange]');
  if (exchange) {
    const quantity = shopDialog.querySelector(`[data-exchange-qty="${exchange.dataset.exchange}"]`)?.value;
    exchangeSnack(exchange.dataset.exchange, quantity);
  }
  const sell = event.target.closest('[data-sell]');
  if (sell) {
    const quantity = cashDialog.querySelector(`[data-sell-qty="${sell.dataset.sell}"]`)?.value;
    sellPresent(sell.dataset.sell, quantity);
  }
  const buy = event.target.closest('[data-buy-store]');
  if (buy) buyStoreItem(buy.dataset.buyStore);
  const toggle = event.target.closest('[data-toggle-store]');
  if (toggle) toggleStoreItem(toggle.dataset.toggleStore);
  const roomToy = event.target.closest('[data-room-toy]');
  if (roomToy) {
    const item = STORE_ITEMS.find((entry) => entry.id === roomToy.dataset.roomToy);
    if (item && playWithToy(item.name)) {
      const refreshedToy = roomExtras.querySelector(`[data-room-toy="${item.id}"]`);
      refreshedToy?.classList.add('is-playing');
      setTimeout(() => refreshedToy?.classList.remove('is-playing'), 1800);
    }
  }
});

snackTray.addEventListener('dragstart', (event) => {
  const token = event.target.closest('[data-snack]');
  if (!token) return;
  draggedSnackId = token.dataset.snack;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', draggedSnackId);
  document.body.classList.add('dragging-snack');
});
snackTray.addEventListener('dragend', clearDragVisuals);
pet.addEventListener('dragenter', (event) => {
  event.preventDefault();
  pet.classList.add('drop-ready');
});
pet.addEventListener('dragover', (event) => {
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  pet.classList.add('drop-ready');
});
pet.addEventListener('dragleave', (event) => {
  if (!pet.contains(event.relatedTarget)) pet.classList.remove('drop-ready');
});
pet.addEventListener('drop', (event) => {
  event.preventDefault();
  suppressNextPet = true;
  const snackId = event.dataTransfer.getData('text/plain') || draggedSnackId;
  clearDragVisuals();
  feedSnack(snackId);
  setTimeout(() => { suppressNextPet = false; }, 80);
});
snackTray.addEventListener('pointerdown', startPointerSnackDrag);
document.addEventListener('pointermove', movePointerSnackDrag, { passive: false });
document.addEventListener('pointerup', finishPointerSnackDrag, { passive: false });
document.addEventListener('pointercancel', cancelPointerSnackDrag);
window.addEventListener('resize', () => {
  if (state.action === 'sleeping') renderRoomExtras();
  else roomExtras.querySelectorAll('.room-friend').forEach(keepFriendInBounds);
  positionThought();
});

setInterval(() => {
  if (state.action !== 'sleeping') {
    const wasFed = state.stats.fullness > 0;
    state.stats.fullness = clamp(state.stats.fullness - 1);
    normalizeFullnessState();
    if (wasFed && state.stats.fullness === 0) {
      state.expression = 'sad';
      state.action = 'idle';
      status.textContent = 'おなかが空っぽで、ちゃむちゃむはしょんぼりしている。';
      showThought('おなか ぺこぺこ…', 2400);
    }
  }
  checkMoodTimers();
  updateUI();
}, NEEDS_TICK_MS);
setInterval(() => {
  if (state.action === 'sleeping') return;
  state.stats.joy = clamp(state.stats.joy - (UNPETTED_JOY_DECAY_PER_MINUTE / (60000 / JOY_DECAY_TICK_MS)));
  renderJoyMeter();
}, JOY_DECAY_TICK_MS);
setInterval(autonomous, 8500);
setInterval(friendSocialPlay, FRIEND_SOCIAL_INTERVAL_MS);

status.textContent = idleStatus();
renderSoundButton();
updateUI();
preloadSecondaryFrames();
