const minecraftWiki = 'https://minecraft.wiki';

class WikiMusicPlayer {
  constructor(container) {
    this.audio = container.querySelector('audio');
    this.audio.volume = 0.6;
    this.title = container.querySelector('[data-player-title]');
    this.meta = container.querySelector('[data-player-meta]');
    this.error = container.querySelector('[data-player-error]');
    this.sourceLink = container.querySelector('[data-player-source]');
    this.disc = container.querySelector('[data-player-disc]');
    this.audio.addEventListener('error', () => {
      if (this.audio.error) this.showError();
    });
    this.audio.addEventListener('playing', () => {
      this.error.textContent = '';
      this.disc?.classList.add('playing');
    });
    for (const event of ['waiting', 'pause', 'ended', 'emptied']) {
      this.audio.addEventListener(event, () => this.disc?.classList.remove('playing'));
    }
    window.addEventListener('pagehide', () => this.audio.pause());
  }

  select(track, play = false) {
    if (this.track !== track || (play && (this.audio.error || this.audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE))) {
      this.track = track;
      this.title.textContent = track.title;
      if (this.sourceLink) this.sourceLink.href = minecraftWiki + track.wiki;
      this.meta.textContent = [track.artist, track.places?.join('・') ?? 'レコード'].join(' / ');
      this.error.textContent = '';

      const sources = [
        ['audio/mpeg', track.mp3],
        ['audio/ogg; codecs="vorbis"', track.ogg]
      ].map(([type, path]) => {
        const source = document.createElement('source');
        source.type = type;
        source.src = minecraftWiki + path;
        return source;
      });
      sources.at(-1).addEventListener('error', () => {
        if (this.track === track && this.audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
          this.showError();
        }
      });
      this.audio.replaceChildren(...sources);
      this.audio.load();
    }

    if (play) {
      this.audio.play().catch(error => {
        if (this.track === track && error.name !== 'AbortError') this.showError();
      });
    }
  }

  showError() {
    this.disc?.classList.remove('playing');
    this.error.textContent = '試聴音源を読み込めませんでした。少し時間をおいて再生してください。';
    this.audio.dispatchEvent(new Event('previewerror'));
  }
}

const biomePlayer = document.querySelector('#biome-player');

if (biomePlayer) {
  const player = new WikiMusicPlayer(biomePlayer);
  const select = biomePlayer.querySelector('#bgm-track-select');
  const buttons = Array.from(biomePlayer.querySelectorAll('[data-biome]'));
  const byTitle = new Map(minecraftMusic.bgm.map(track => [track.title, track]));
  const tracksByBiome = {
    plains: ['Sweden', 'Minecraft', 'Subwoofer Lullaby', 'Wet Hands'].map(title => byTitle.get(title)),
    nether: minecraftMusic.bgm.filter(track => track.group === 'nether'),
    end: ['The End', 'Boss', 'Alpha'].map(title => byTitle.get(title)),
    dark: minecraftMusic.bgm.filter(track => track.places.includes('ディープダーク'))
  };
  let tracks;

  function selectCurrentTrack() {
    player.select(tracks[select.selectedIndex], !player.audio.paused && !player.audio.ended);
  }

  function selectBiome(biome) {
    tracks = tracksByBiome[biome];
    select.replaceChildren(...tracks.map(track => new Option(`${track.title} — ${track.artist}`, track.title)));

    for (const button of buttons) {
      const active = button.dataset.biome === biome;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    selectCurrentTrack();
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') !== 'true') selectBiome(button.dataset.biome);
    });
  }
  select.addEventListener('change', selectCurrentTrack);
  for (const [selector, offset] of [['#btn-prev', -1], ['#btn-next-track', 1]]) {
    biomePlayer.querySelector(selector).addEventListener('click', () => {
      select.selectedIndex = (select.selectedIndex + offset + tracks.length) % tracks.length;
      selectCurrentTrack();
    });
  }
  selectBiome('plains');
}
