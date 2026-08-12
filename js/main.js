import { JINNAH_VIDEO_ID, NIGHT_TIMELINE, JINNAH_MILESTONES, SACRIFICE_STATS } from './timeline-data.js';

const pad = n => String(n).padStart(2, '0');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let audioCtx = null;
let masterGain = null;
let muted = false;

const FLAG_SVG = `<svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
  <rect width="300" height="200" fill="var(--paper)"/>
  <rect x="75" width="225" height="200" fill="var(--pk-green-deep)"/>
  <circle cx="187.5" cy="100" r="42" fill="var(--paper)"/>
  <circle cx="200" cy="88" r="34" fill="var(--pk-green-deep)"/>
  <path d="M228 84l4.9 10.5 11.6 1.3-8.6 8 2.3 11.4-10.2-5.4-10.2 5.4 2.3-11.4-8.6-8 11.6-1.3z" fill="var(--paper)"/>
</svg>`;

const MILESTONE_ICONS = {
  speech: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M30 40h40l-6 44H36z"/><line x1="50" y1="40" x2="50" y2="18"/><circle cx="50" cy="14" r="4" fill="currentColor" stroke="none"/></svg>`,
  league: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="4"><circle cx="40" cy="50" r="22"/><circle cx="60" cy="50" r="22"/></svg>`,
  founder: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><line x1="30" y1="14" x2="30" y2="84"/><path d="M30 18l38 10-38 10z"/></svg>`,
  death: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M50 20c6 8 6 12 0 18-6-6-6-10 0-18z" fill="currentColor" stroke="none"/><rect x="40" y="38" width="20" height="42" rx="2"/><line x1="40" y1="50" x2="60" y2="50" opacity=".5"/></svg>`,
};

// hand-drawn line-art fallbacks, shown until the real editorial illustration
// (assets/img/<id>.png) loads; kept minimal/symbolic, not photoreal
const EDITORIAL_ICONS = {
  radio: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="42" y="18" width="16" height="34" rx="8"/><path d="M28 46a22 22 0 0044 0"/><line x1="50" y1="68" x2="50" y2="80"/><line x1="36" y1="80" x2="64" y2="80"/><path d="M66 30q10 6 0 20" opacity=".6"/><path d="M34 30q-10 6 0 20" opacity=".6"/></svg>`,
  signing: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="26" y="16" width="40" height="54" rx="2"/><line x1="34" y1="30" x2="58" y2="30"/><line x1="34" y1="40" x2="58" y2="40"/><line x1="34" y1="50" x2="50" y2="50"/><path d="M56 62l24-18 8 8-24 18-11 3 3-11z"/></svg>`,
  oath: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="30" y1="14" x2="30" y2="84"/><path d="M30 18l38 10-38 10z"/><path d="M14 84c8-8 16-8 22-4 8 5 20 5 28-2" opacity=".7"/></svg>`,
  migration: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="80" x2="92" y2="80"/><circle cx="24" cy="34" r="5"/><path d="M24 40v16M17 82l7-26 7 26M17 56l-6 10M31 56l6 10"/><circle cx="50" cy="30" r="5"/><path d="M50 36v16M43 82l7-30 7 30M43 52l-6 10M57 52l6 10"/><circle cx="76" cy="34" r="5"/><path d="M76 40v16M69 82l7-26 7 26M69 56l-6 10M83 56l6 10"/></svg>`,
};

/* ---------------------------------------------------------
   content rendering
--------------------------------------------------------- */
function renderContent() {
  const track = document.querySelector('#timelineTrack');
  track.innerHTML = NIGHT_TIMELINE.map(ev => `
    <div class="timeline-h__slide">
      <div class="laptop">
        <div class="laptop__screen">
          <div class="laptop__bar"><span class="laptop__dot"></span><span class="laptop__dot"></span><span class="laptop__dot"></span></div>
          <p class="laptop__time">${ev.time}</p>
          <p class="laptop__date">${ev.date}</p>
          <h3 class="laptop__title">${ev.title}</h3>
          <p class="laptop__body">${ev.body}</p>
        </div>
        <div class="laptop__base"></div>
      </div>
      <div class="editorial-frame">
        <div class="editorial-frame__fallback">${EDITORIAL_ICONS[ev.id] || ''}</div>
        <img class="editorial-frame__img" src="assets/img/${ev.image}" alt="" onerror="this.style.display='none'">
        <div class="editorial-frame__caption">${ev.time} &middot; ${ev.date}</div>
      </div>
    </div>
  `).join('');

  const progress = document.querySelector('#timelineProgress');
  progress.innerHTML = NIGHT_TIMELINE.map((_, i) => `<span class="timeline-h__dot${i === 0 ? ' is-active' : ''}"></span>`).join('');

  const milestones = document.querySelector('#milestones');
  milestones.innerHTML = JINNAH_MILESTONES.map(m => `
    <div class="milestone" title="${m.body.replace(/"/g, '&quot;')}">
      <div class="milestone__fallback">${MILESTONE_ICONS[m.id] || ''}</div>
      <img class="milestone__img" src="assets/img/${m.image}" alt="" loading="lazy" onerror="this.style.display='none'">
      <div class="milestone__caption">
        <div class="milestone__year">${m.year}</div>
        <div class="milestone__label">${m.label}</div>
      </div>
    </div>
  `).join('');

  const [deaths, displaced] = SACRIFICE_STATS;
  document.querySelector('#sacrificeStatLine').textContent =
    `${deaths.value} lives lost · ${displaced.value} displaced in the largest migration in recorded history`;

  document.querySelector('#flagLeft').innerHTML = FLAG_SVG;
  document.querySelector('#flagRight').innerHTML = FLAG_SVG;

  const frame = document.querySelector('#videoFrame');
  const poster = frame.querySelector('.video-frame__poster');
  frame.dataset.videoId = JINNAH_VIDEO_ID;
  // not every upload has a maxres thumbnail; YouTube serves a 120x90 grey
  // placeholder with a 404 status rather than failing the request outright,
  // so `error` never fires — detect the placeholder by its tiny natural size.
  const hqFallback = `https://i.ytimg.com/vi/${JINNAH_VIDEO_ID}/hqdefault.jpg`;
  poster.addEventListener('load', () => {
    if (poster.naturalWidth <= 120) poster.src = hqFallback;
  }, { once: true });
  poster.addEventListener('error', () => { poster.src = hqFallback; }, { once: true });
  poster.src = `https://i.ytimg.com/vi/${JINNAH_VIDEO_ID}/maxresdefault.jpg`;

  document.querySelector('#year').textContent = new Date().getUTCFullYear();
}

/* ---------------------------------------------------------
   smooth scroll (Lenis <-> GSAP ticker)
--------------------------------------------------------- */
function initSmoothScroll() {
  const lenis = new Lenis({
    duration: 1.15,
    easing: t => 1 - Math.pow(1 - t, 3),
    smoothWheel: true,
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

function initProgressRail() {
  const fill = document.querySelector('#progressFill');
  ScrollTrigger.create({
    trigger: document.body,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: self => { fill.style.width = (self.progress * 100).toFixed(2) + '%'; },
  });
}

/* ---------------------------------------------------------
   audio: synthesized whoosh (no external file / license risk)
--------------------------------------------------------- */
function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.6;
  masterGain.connect(audioCtx.destination);
}

function playWhoosh() {
  if (!audioCtx || muted) return;
  const now = audioCtx.currentTime;
  const dur = 1.5;

  const bufferSize = Math.floor(audioCtx.sampleRate * dur);
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.4);
  }
  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;

  const bandpass = audioCtx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.Q.value = 0.7;
  bandpass.frequency.setValueAtTime(120, now);
  bandpass.frequency.exponentialRampToValueAtTime(2600, now + dur * 0.5);
  bandpass.frequency.exponentialRampToValueAtTime(280, now + dur);

  const noiseGain = audioCtx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.85, now + dur * 0.35);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  noise.connect(bandpass).connect(noiseGain).connect(masterGain);
  noise.start(now);
  noise.stop(now + dur);

  const osc = audioCtx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(210, now);
  osc.frequency.exponentialRampToValueAtTime(50, now + dur * 0.8);

  const oscGain = audioCtx.createGain();
  oscGain.gain.setValueAtTime(0.0001, now);
  oscGain.gain.exponentialRampToValueAtTime(0.45, now + dur * 0.1);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(oscGain).connect(masterGain);
  osc.start(now);
  osc.stop(now + dur);
}

function initSoundToggle() {
  const btn = document.querySelector('#soundToggle');
  const icon = document.querySelector('#soundIcon');
  btn.addEventListener('click', () => {
    muted = !muted;
    btn.setAttribute('aria-pressed', String(muted));
    icon.textContent = muted ? '\u{1F508}' : '\u{1F50A}';
    if (masterGain) masterGain.gain.value = muted ? 0 : 0.6;
  });
}

/* ---------------------------------------------------------
   gate screen
--------------------------------------------------------- */
function initGate(lenis) {
  const gate = document.querySelector('#gate');
  const btn = document.querySelector('#gateBtn');
  const main = document.querySelector('#main');
  const soundToggle = document.querySelector('#soundToggle');

  lenis.stop();

  btn.addEventListener('click', () => {
    initAudio();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    gate.classList.add('is-hidden');
    main.removeAttribute('aria-hidden');
    soundToggle.classList.add('is-visible');
    lenis.start();
    setTimeout(() => ScrollTrigger.refresh(), 150);
  }, { once: true });
}

/* ---------------------------------------------------------
   hero: scroll-scrubbed countdown 11:58:00 -> 12:00:00
--------------------------------------------------------- */
function initHeroCountdown() {
  const clockTime = document.querySelector('#clockTime');
  const clockSec = document.querySelector('#clockSec');
  let midnightFired = false;

  function updateClock(progress) {
    const startSeconds = 11 * 3600 + 58 * 60; // 11:58:00
    const total = startSeconds + progress * 120; // 120s span -> 12:00:00
    const hh = Math.floor(total / 3600) % 24;
    const mm = Math.floor((total % 3600) / 60);
    const ss = Math.floor(total % 60);
    clockTime.textContent = `${pad(hh)}:${pad(mm)}`;
    clockSec.textContent = pad(ss);
  }

  ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: '+=2600',
    scrub: 0.4,
    pin: true,
    anticipatePin: 1,
    onUpdate: self => {
      updateClock(self.progress);
      if (self.progress > 0.985 && !midnightFired) {
        midnightFired = true;
        triggerMidnight();
      }
    },
  });
}

function triggerMidnight() {
  playWhoosh();
  gsap.timeline()
    .to('#flash', { opacity: 0.92, duration: 0.12, ease: 'power1.in' })
    .to('#flash', { opacity: 0, duration: 0.9, ease: 'power2.out' });
}

/* ---------------------------------------------------------
   map split: one nation cracking into Pakistan + India
--------------------------------------------------------- */
function initMapSplit() {
  const pk = document.querySelector('#piecePk');
  const india = document.querySelector('#pieceIn');
  const pkPath = pk.querySelector('path');
  const inPath = india.querySelector('path');
  const pkLabel = pk.querySelector('text');
  const inLabel = india.querySelector('text');

  gsap.set([pkLabel, inLabel], { opacity: 0, y: 14 });

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '#mapSplit',
      start: 'top top',
      end: '+=2200',
      scrub: 0.6,
      pin: true,
      anticipatePin: 1,
    },
  });

  // absolute time positions (not relative '<'/'-=') so the sequence paces
  // evenly across the *entire* pinned scroll distance instead of front-loading
  tl.to(pkPath, { fillOpacity: 1, duration: 1 }, 0)
    .to(inPath, { fillOpacity: 1, duration: 1 }, 0)
    .to(pk, { x: -64, y: -14, rotation: -4, duration: 1.6, ease: 'power2.out' }, 0.4)
    .to(india, { x: 64, y: 18, rotation: 3, duration: 1.6, ease: 'power2.out' }, 0.4)
    .to(pkLabel, { opacity: 1, y: 0, duration: 0.8 }, 1.6)
    .to(inLabel, { opacity: 1, y: 0, duration: 0.8 }, 1.6);
}

function setMapStaticState() {
  gsap.set(['#piecePk path', '#pieceIn path'], { fillOpacity: 1 });
  gsap.set(['#piecePk', '#pieceIn'], { x: 0, y: 0, rotation: 0 });
  gsap.set('.piece__label', { opacity: 1, y: 0 });
}

/* ---------------------------------------------------------
   video: click-to-load YouTube IFrame Player API, custom
   play/pause button only — no title, caption or YouTube chrome
--------------------------------------------------------- */
let ytApiPromise = null;
function loadYouTubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise(resolve => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(s);
  });
  return ytApiPromise;
}

function initVideoFacade() {
  const frame = document.querySelector('#videoFrame');
  const poster = frame.querySelector('.video-frame__poster');
  const target = frame.querySelector('.video-frame__yt');
  const btn = frame.querySelector('.video-frame__play');
  const iconPlay = btn.querySelector('.icon-play');
  const iconPause = btn.querySelector('.icon-pause');
  let player = null;
  let ready = false;
  let loading = false;
  let pendingToggle = false; // a click that lands before onReady fires

  function setIcon(playing) {
    iconPlay.hidden = playing;
    iconPause.hidden = !playing;
    btn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
  }

  async function ensurePlayer() {
    if (player || loading) return;
    loading = true;
    const YT = await loadYouTubeApi();
    poster.style.opacity = '0';
    player = new YT.Player(target, {
      videoId: frame.dataset.videoId,
      playerVars: { autoplay: 1, controls: 0, rel: 0, modestbranding: 1, playsinline: 1, iv_load_policy: 3 },
      events: {
        onReady: e => {
          ready = true;
          if (pendingToggle) { pendingToggle = false; e.target.pauseVideo(); }
          else e.target.playVideo();
        },
        onStateChange: e => {
          const playing = e.data === YT.PlayerState.PLAYING;
          frame.classList.toggle('is-playing', playing);
          setIcon(playing);
        },
      },
    });
  }

  btn.addEventListener('click', () => {
    if (!ready) {
      if (player) pendingToggle = !pendingToggle; // toggle-while-loading intent
      else ensurePlayer();
      return;
    }
    if (player.getPlayerState() === 1) player.pauseVideo(); else player.playVideo();
  });
}

/* ---------------------------------------------------------
   timeline: horizontal pinned scroll, one slide per screen —
   laptop mockup (the words) + B&W editorial visual (the scene)
--------------------------------------------------------- */
function initTimelineHorizontal() {
  const pinwrap = document.querySelector('#timelinePinwrap');
  const track = document.querySelector('#timelineTrack');
  const slides = gsap.utils.toArray('.timeline-h__slide');
  const dots = gsap.utils.toArray('.timeline-h__dot');
  const getScrollAmount = () => track.scrollWidth - window.innerWidth;

  const tween = gsap.to(track, {
    x: () => -getScrollAmount(),
    ease: 'none',
    scrollTrigger: {
      trigger: pinwrap,
      start: 'top top',
      end: () => '+=' + getScrollAmount(),
      scrub: 0.7,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: self => {
        const idx = Math.round(self.progress * (slides.length - 1));
        dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
      },
    },
  });

  slides.forEach(slide => {
    gsap.to(slide.querySelectorAll('.laptop, .editorial-frame'), {
      opacity: 1, y: 0, scale: 1, duration: 1, stagger: 0.15, ease: 'power3.out',
      scrollTrigger: {
        trigger: slide,
        containerAnimation: tween,
        start: 'left 78%',
        toggleActions: 'play none none reverse',
      },
    });
  });
}

function setTimelineStaticState() {
  gsap.set('.laptop, .editorial-frame', { opacity: 1, y: 0, scale: 1 });
}

/* ---------------------------------------------------------
   vision: the 4 milestone cards stagger in as they enter view
--------------------------------------------------------- */
function initMilestoneReveal() {
  gsap.to('.milestone', {
    opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out',
    scrollTrigger: { trigger: '#milestones', start: 'top 85%', toggleActions: 'play none none reverse' },
  });
}

function setMilestoneStaticState() {
  gsap.set('.milestone', { opacity: 1, y: 0 });
}

/* ---------------------------------------------------------
   sacrifice: flanking flags settle in, question types on —
   a one-shot reveal (not scrubbed) so the typewriter feels natural
--------------------------------------------------------- */
function initSacrificeReveal() {
  const tl = gsap.timeline({
    scrollTrigger: { trigger: '#sacrifice', start: 'top 65%', toggleActions: 'play none none reverse' },
  });
  tl.to('#flagLeft', { opacity: 0.85, x: 0, rotation: -6, duration: 1, ease: 'power3.out' }, 0)
    .to('#flagRight', { opacity: 0.85, x: 0, rotation: 6, duration: 1, ease: 'power3.out' }, 0)
    .to('#sacrificeLine1', { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'steps(28)' }, 0.5)
    .to('#sacrificeLine2', { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'steps(30)' }, 1.7);
}

function setSacrificeStaticState() {
  gsap.set(['#flagLeft', '#flagRight'], { opacity: 0.85, x: 0, rotation: 0 });
  gsap.set(['#sacrificeLine1', '#sacrificeLine2'], { clipPath: 'inset(0 0% 0 0)' });
}

/* ---------------------------------------------------------
   boot
--------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  renderContent();
  gsap.registerPlugin(ScrollTrigger);

  if (reducedMotion) document.documentElement.classList.add('reduced-motion');

  const lenis = initSmoothScroll();

  initProgressRail();
  initVideoFacade();
  initSoundToggle();

  if (!reducedMotion) {
    initHeroCountdown();
    initMapSplit();
    initTimelineHorizontal();
    initMilestoneReveal();
    initSacrificeReveal();
  } else {
    document.querySelector('#clockTime').textContent = '12:00';
    document.querySelector('#clockSec').textContent = '00';
    setMapStaticState();
    setTimelineStaticState();
    setMilestoneStaticState();
    setSacrificeStaticState();
  }

  initGate(lenis);
});
