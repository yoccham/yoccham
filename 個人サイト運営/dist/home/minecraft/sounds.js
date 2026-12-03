const effectsPlayer = new Audio();
const soundStatus = document.querySelector('#sound-status');
const soundStop = document.querySelector('#sound-stop');
const soundVolume = document.querySelector('#sound-volume');
const pitchSlider = document.querySelector('#note-pitch');
const pitchLabel = document.querySelector('#pitch-label');
const mobSearch = document.querySelector('#mob-search');
const mobKind = document.querySelector('#mob-kind');
const mobList = document.querySelector('#mob-list');
const mobCount = document.querySelector('#mob-count');
const mobEmpty = document.querySelector('#mob-empty');
const buttonPresses = new WeakMap();
const nativeVorbis = Boolean(effectsPlayer.canPlayType('audio/ogg; codecs="vorbis"'));
let currentPlayback = 0;
let effectGain = 1;
let fallbackContext;
let fallbackGain;
let fallbackSource;
let fallbackRequest;
let decoderScript;

const mobKinds = {
  passive: '友好・非攻撃', neutral: '中立', hostile: '敵対', boss: 'ボス', command: 'コマンド限定'
};
const pitchNames = ['F♯', 'G', 'G♯', 'A', 'A♯', 'B', 'C', 'C♯', 'D', 'D♯', 'E', 'F'];

function stopSound() {
  currentPlayback += 1;
  effectsPlayer.pause();
  fallbackRequest?.abort();
  fallbackRequest = null;
  if (fallbackSource) {
    fallbackSource.onended = null;
    fallbackSource.stop();
    fallbackSource.disconnect();
    fallbackSource = null;
  }
  soundStop.disabled = true;
}

soundStop.addEventListener('click', () => {
  stopSound();
  soundStatus.textContent = '再生を停止しました。';
});
window.addEventListener('pagehide', stopSound);
effectsPlayer.addEventListener('ended', () => { soundStop.disabled = true; });

function updateSoundVolume() {
  const volume = Math.min(1, effectGain * Number(soundVolume.value) / 100);
  effectsPlayer.volume = volume;
  if (fallbackGain) fallbackGain.gain.value = volume;
}
soundVolume.addEventListener('input', updateSoundVolume);

function loadVorbisDecoder() {
  decoderScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'vendor/ogg-vorbis-decoder.min.js';
    script.onload = () => resolve(window['ogg-vorbis-decoder'].OggVorbisDecoder);
    script.onerror = () => reject(new Error('Vorbis decoder unavailable'));
    document.head.append(script);
  }).catch(error => {
    decoderScript = null;
    throw error;
  });
  return decoderScript;
}

async function playWithWebAudio(path, rate, playback) {
  const AudioEngine = window.AudioContext ?? window.webkitAudioContext;
  fallbackContext ??= new AudioEngine();
  const resume = fallbackContext.resume();
  fallbackRequest = new AbortController();
  const url = `https://assets.mcasset.cloud/26.3/assets/minecraft/sounds/${path}`;
  const [VorbisDecoder, response] = await Promise.all([
    loadVorbisDecoder(), fetch(url, { signal: fallbackRequest.signal }), resume
  ]);
  if (!response.ok) throw new Error('Sound unavailable');
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (currentPlayback !== playback) return;
  const decoder = new VorbisDecoder();
  await decoder.ready;
  let sampled;
  try {
    sampled = await decoder.decodeFile(bytes);
  } finally {
    decoder.free();
  }
  if (currentPlayback !== playback) return;
  if (!sampled.samplesDecoded) throw new Error('Sound has no samples');
  const { channelData, samplesDecoded, sampleRate } = sampled;
  const buffer = fallbackContext.createBuffer(channelData.length, samplesDecoded, sampleRate);
  channelData.forEach((samples, channel) => buffer.copyToChannel(samples, channel));
  fallbackGain ??= fallbackContext.createGain();
  fallbackGain.disconnect();
  fallbackGain.connect(fallbackContext.destination);
  updateSoundVolume();
  const source = fallbackContext.createBufferSource();
  fallbackSource = source;
  source.buffer = buffer;
  source.playbackRate.value = rate;
  source.connect(fallbackGain);
  source.onended = () => {
    source.disconnect();
    fallbackSource = null;
    soundStop.disabled = true;
  };
  source.start();
}

function playSound(clips, label, button, noteRate = 1) {
  const index = buttonPresses.get(button) ?? 0;
  buttonPresses.set(button, (index + 1) % clips.length);
  const [hash, rate, gain, path] = clips[index % clips.length];
  stopSound();
  const playback = currentPlayback;
  effectGain = gain;
  soundStatus.textContent = `${label}${clips.length > 1 ? `（${index % clips.length + 1} / ${clips.length}）` : ''}`;
  soundStop.disabled = false;

  let playing;
  if (nativeVorbis) {
    effectsPlayer.src = `https://resources.download.minecraft.net/${hash.slice(0, 2)}/${hash}`;
    effectsPlayer.preservesPitch = false;
    effectsPlayer.playbackRate = rate * noteRate;
    updateSoundVolume();
    playing = effectsPlayer.play();
  } else {
    playing = playWithWebAudio(path, rate * noteRate, playback);
  }
  playing.catch(() => {
    if (currentPlayback !== playback) return;
    soundStatus.textContent = `${label}を再生できませんでした。接続を確認してもう一度お試しください。`;
    soundStop.disabled = true;
  });
}

function playInstrument(instrument, button) {
  const rate = instrument.id.startsWith('imitate.') ? 1 : 2 ** ((Number(pitchSlider.value) - 12) / 12);
  playSound(instrument.sounds, instrument.name, button, rate);
}

function soundCard(item, subtitle) {
  const card = document.createElement('li');
  card.className = 'sound-card';
  const header = document.createElement('div');
  header.className = 'sound-card-header';
  const icon = document.createElement('img');
  icon.src = `assets/sounds/${item.image}`;
  icon.alt = '';
  icon.loading = 'lazy';
  icon.width = 56;
  icon.height = 56;
  const wording = document.createElement('div');
  const title = document.createElement('h3');
  title.textContent = item.name;
  const detail = document.createElement('p');
  detail.textContent = subtitle;
  wording.append(title, detail);
  header.append(icon, wording);
  card.append(header);
  return card;
}

function playButton(label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'music-action sound-play';
  button.textContent = '聴く';
  button.setAttribute('aria-label', label);
  return button;
}

function noteCard(instrument) {
  const card = soundCard(instrument, instrument.block);
  const usage = document.createElement('p');
  usage.className = 'sound-card-note';
  usage.textContent = instrument.info;
  const button = playButton(`${instrument.name}を聴く`);
  button.addEventListener('click', () => playInstrument(instrument, button));
  card.append(usage, button);
  return card;
}

function mobCard(mob) {
  const card = soundCard(mob, `${mobKinds[mob.group]} · ${mob.english}`);
  const player = document.createElement('div');
  player.className = 'mob-card-player';
  const choices = document.createElement('select');
  choices.setAttribute('aria-label', `${mob.name}の音の種類`);
  for (const [index, sound] of mob.sounds.entries()) choices.add(new Option(sound[0], index));
  const button = playButton(`${mob.name}の選んだ音を聴く`);
  choices.addEventListener('change', () => buttonPresses.delete(button));
  button.addEventListener('click', () => {
    const [title, , clips] = mob.sounds[choices.selectedIndex];
    playSound(clips, `${mob.name} · ${title}`, button);
  });
  player.append(choices, button);
  card.append(player);
  return card;
}

function searchable(value) {
  return value.normalize('NFKC').toLocaleLowerCase()
    .replace(/[ぁ-ゖ]/g, char => String.fromCharCode(char.charCodeAt(0) + 96)).replaceAll('_', ' ');
}

function renderMobs() {
  const words = searchable(mobSearch.value).trim().split(/\s+/);
  const matches = soundCatalog.mobs.filter(mob => (!mobKind.value || mob.group === mobKind.value)
    && words.every(word => searchable(`${mob.name} ${mob.english} ${mob.id}`).includes(word)));
  mobList.replaceChildren(...matches.map(mobCard));
  mobCount.textContent = `${matches.length} / ${soundCatalog.mobs.length}種`;
  mobEmpty.hidden = matches.length > 0;
}

document.querySelector('#note-list').replaceChildren(...soundCatalog.instruments.map(noteCard));
pitchSlider.addEventListener('input', () => {
  const pitch = Number(pitchSlider.value);
  pitchLabel.textContent = `${pitch} / 24 · ${pitchNames[pitch % 12]}`;
});
document.querySelector('#note-play-example').addEventListener('click', event => {
  playInstrument(soundCatalog.instruments[0], event.currentTarget);
});
mobSearch.addEventListener('input', renderMobs);
mobKind.addEventListener('change', renderMobs);
renderMobs();
