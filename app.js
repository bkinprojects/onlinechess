import { Chess } from 'https://cdn.jsdelivr.net/npm/chess.js@1.0.0-beta.8/+esm';

// ============================================================================
// SUPABASE CONFIGURATION
// Paste your Supabase project URL and anon key below to enable Online mode.
// Leave empty to run offline (vs. Computer and Pass & Play work out of the box).
// ============================================================================
const SUPABASE_URL = 'https://xjdjbdgqjmfgjquzuefy.supabase.co'; 
const SUPABASE_ANON_KEY = 'sb_publishable_5c1Fo6fP7U1CHrba10aExQ_KuEV9IkR';

const ONLINE_ENABLED = Boolean(SUPABASE_URL.trim() && SUPABASE_ANON_KEY.trim());

// ============================================================================
// STAUNTON CHESS PIECE SVGs (High-contrast outlines for dark mode boards)
// ============================================================================
function svgToDataUri(svg) {
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg.trim());
}

const PIECE_SVGS = {
  wK: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#0f172a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#f8fafc" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#f8fafc"/><path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0"/></g></svg>`),
  wQ: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="#f8fafc" stroke="#0f172a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.75"/><circle cx="14" cy="9" r="2.75"/><circle cx="22.5" cy="8" r="2.75"/><circle cx="31" cy="9" r="2.75"/><circle cx="39" cy="12" r="2.75"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none"/></g></svg>`),
  wR: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="#f8fafc" stroke="#0f172a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" stroke-linecap="butt"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none" stroke-linejoin="miter"/></g></svg>`),
  wB: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#0f172a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="#f8fafc" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke-linejoin="miter"/></g></svg>`),
  wN: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#0f172a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="#f8fafc"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="#f8fafc"/><circle cx="9.5" cy="25.5" r=".5" fill="#0f172a"/><path d="M14.933 15.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z" fill="#0f172a"/></g></svg>`),
  wP: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.5" stroke-linecap="round"/></svg>`),
  bK: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#e2e8f0" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#090d16" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#090d16"/><path d="M20 8h5" stroke-linejoin="miter"/><path d="M32 29.5s8.5-4 6.03-9.65C34.15 14 25 18 22.5 24.5l.01 2.1-.01-2.1C20 18 9.906 14 6.997 19.85c-2.497 5.65 4.853 9 4.853 9" stroke="#e2e8f0"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" stroke="#e2e8f0"/></g></svg>`),
  bQ: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="#090d16" stroke="#e2e8f0" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.75"/><circle cx="14" cy="9" r="2.75"/><circle cx="22.5" cy="8" r="2.75"/><circle cx="31" cy="9" r="2.75"/><circle cx="39" cy="12" r="2.75"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11 38.5a35 35 1 0 0 23 0" fill="none" stroke-linecap="butt"/><path d="M11 29a35 35 1 0 1 23 0M12.5 31.5h20M11.5 34.5a35 35 1 0 0 22 0M10.5 37.5a35 35 1 0 1 24 0" fill="none" stroke="#e2e8f0"/></g></svg>`),
  bR: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="#090d16" stroke="#e2e8f0" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z" stroke-linecap="butt"/><path d="M14 29.5v-13h17v13H14z" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z" stroke-linecap="butt"/><path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" fill="none" stroke="#e2e8f0" stroke-width="1.1" stroke-linejoin="miter"/></g></svg>`),
  bB: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#e2e8f0" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><g fill="#090d16" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke="#e2e8f0" stroke-linejoin="miter"/></g></svg>`),
  bN: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#e2e8f0" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="#090d16"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="#090d16"/><circle cx="9.5" cy="25.5" r=".5" fill="#e2e8f0" stroke="#e2e8f0"/><path d="M14.933 15.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z" fill="#e2e8f0" stroke="#e2e8f0"/><path d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z" fill="#e2e8f0" stroke="none"/></g></svg>`),
  bP: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#090d16" stroke="#e2e8f0" stroke-width="1.6" stroke-linecap="round"/></svg>`)
};

const BOT_LABELS = {
  250: 'Beginner (250)',
  500: 'Novice (500)',
  800: 'Casual (800)',
  1100: 'Club Starter (1100)',
  1400: 'Intermediate (1400)',
  1700: 'Advanced (1700)',
  2000: 'Expert (2000)',
  2300: 'Master (2300)'
};

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const START_COUNTS = { p: 8, n: 2, b: 2, r: 2, q: 1 };

// ============================================================================
// WEB AUDIO SYNTHESIZER (Subtle, crisp chess sound effects)
// ============================================================================
const AudioFX = (() => {
  let ctx = null;
  let muted = localStorage.getItem('chess_muted') === '1';

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function woodTap(timeOffset = 0, freq = 185, gainPeak = 0.14) {
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime + timeOffset;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(68, t + 0.045);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(gainPeak, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  function captureSnap() {
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime;
    const bufferSize = Math.floor(c.sampleRate * 0.05);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22));
    }
    const noise = c.createBufferSource();
    noise.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, t);
    filter.Q.setValueAtTime(1.4, t);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    noise.start(t);
    woodTap(0, 150, 0.16);
  }

  function checkChime() {
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime;
    [330, 261.63].forEach((freq, idx) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.055);
      gain.gain.setValueAtTime(0.001, t + idx * 0.055);
      gain.gain.linearRampToValueAtTime(0.11, t + idx * 0.055 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + idx * 0.055 + 0.16);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t + idx * 0.055);
      osc.stop(t + idx * 0.055 + 0.18);
    });
  }

  function castleTap() {
    woodTap(0, 180, 0.13);
    woodTap(0.085, 205, 0.13);
  }

  function playForMove(move, inCheck) {
    if (muted || !move) return;
    if (inCheck) {
      checkChime();
    } else if (move.flags && (move.flags.includes('k') || move.flags.includes('q'))) {
      castleTap();
    } else if (move.captured) {
      captureSnap();
    } else {
      woodTap();
    }
  }

  return {
    playForMove,
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      localStorage.setItem('chess_muted', muted ? '1' : '0');
      return muted;
    }
  };
})();

// ============================================================================
// ANONYMOUS PLAYER ID (per tab via sessionStorage)
// ============================================================================
function getPlayerId() {
  let id = sessionStorage.getItem('chess_player_id');
  if (!id) {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      id = window.crypto.randomUUID();
    } else {
      id = 'p_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
    sessionStorage.setItem('chess_player_id', id);
  }
  return id;
}

const PLAYER_ID = getPlayerId();

// ============================================================================
// SUPABASE RPC CLIENT (Lightweight, zero-dependency fetch)
// ============================================================================
async function supabaseRpc(fnName, params) {
  if (!ONLINE_ENABLED) {
    throw new Error('Online mode is not configured.');
  }
  const url = SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/rpc/' + fnName;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + SUPABASE_ANON_KEY
    },
    body: JSON.stringify(params)
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const msg = (data && (data.message || data.error || data.hint)) || 'Request failed';
    throw new Error(msg);
  }
  return data;
}

// ============================================================================
// CUSTOM THEMES (Discord/Nitro-inspired presets + custom primary/accent)
// ============================================================================
function shiftHex(hex, amount) {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function applyThemeSettings() {
  const savedTheme = localStorage.getItem('chess_theme') || 'cobalt';
  const customBg = localStorage.getItem('chess_custom_bg');
  const customAccent = localStorage.getItem('chess_custom_accent');
  const root = document.documentElement;

  if (savedTheme === 'cobalt') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', savedTheme);

  ['--bg', '--panel', '--elevated', '--elevated-hover', '--border', '--accent', '--accent-hover', '--sq-selected-dark'].forEach(
    (v) => root.style.removeProperty(v)
  );

  if (customBg && customAccent) {
    root.style.setProperty('--bg', customBg);
    root.style.setProperty('--panel', shiftHex(customBg, 10));
    root.style.setProperty('--elevated', shiftHex(customBg, 20));
    root.style.setProperty('--elevated-hover', shiftHex(customBg, 30));
    root.style.setProperty('--border', shiftHex(customBg, 42));
    root.style.setProperty('--accent', customAccent);
    root.style.setProperty('--accent-hover', shiftHex(customAccent, -18));
    root.style.setProperty('--sq-selected-dark', customAccent);
  }

  document.querySelectorAll('#theme-preset-grid .theme-option').forEach((btn) => {
    btn.classList.toggle('active', !customBg && btn.dataset.themeId === savedTheme);
  });
}

// ============================================================================
// PREMOVE PSEUDO-LEGAL GENERATOR (Allows queuing moves on opponent's turn)
// ============================================================================
function getPseudoPremoveMoves(chess, sq) {
  const piece = chess.get(sq);
  if (!piece) return [];
  const color = piece.color;
  const type = piece.type;
  const file = sq.charCodeAt(0) - 97;
  const rank = parseInt(sq[1], 10) - 1;
  const moves = [];

  const add = (f, r, isPromo = false) => {
    if (f < 0 || f > 7 || r < 0 || r > 7) return;
    const to = String.fromCharCode(97 + f) + (r + 1);
    const occ = chess.get(to);
    if (occ && occ.color === color) return;
    moves.push({ from: sq, to, captured: Boolean(occ), promotion: isPromo ? 'q' : undefined });
  };

  if (type === 'p') {
    const dir = color === 'w' ? 1 : -1;
    const startRank = color === 'w' ? 1 : 6;
    const promoRank = color === 'w' ? 7 : 0;
    const nextR = rank + dir;
    if (nextR >= 0 && nextR <= 7) {
      const isPromo = nextR === promoRank;
      const fwd1 = String.fromCharCode(97 + file) + (nextR + 1);
      if (!chess.get(fwd1)) {
        moves.push({ from: sq, to: fwd1, captured: false, promotion: isPromo ? 'q' : undefined });
        if (rank === startRank) {
          const fwd2 = String.fromCharCode(97 + file) + (rank + dir * 2 + 1);
          if (!chess.get(fwd2)) {
            moves.push({ from: sq, to: fwd2, captured: false });
          }
        }
      }
      // Allow diagonal capture premoves even if target is currently empty (in case opponent moves there)
      for (const df of [-1, 1]) {
        const cf = file + df;
        if (cf >= 0 && cf <= 7) {
          const to = String.fromCharCode(97 + cf) + (nextR + 1);
          const occ = chess.get(to);
          if (!occ || occ.color !== color) {
            moves.push({ from: sq, to, captured: Boolean(occ), promotion: isPromo ? 'q' : undefined });
          }
        }
      }
    }
  } else if (type === 'n') {
    for (const [df, dr] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
      add(file + df, rank + dr);
    }
  } else if (type === 'k') {
    for (let df = -1; df <= 1; df++) {
      for (let dr = -1; dr <= 1; dr++) {
        if (df !== 0 || dr !== 0) add(file + df, rank + dr);
      }
    }
    // Castling premove squares
    const homeRank = color === 'w' ? 0 : 7;
    if (file === 4 && rank === homeRank) {
      add(6, homeRank);
      add(2, homeRank);
    }
  } else {
    const dirs =
      type === 'b'
        ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
        : type === 'r'
        ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
        : [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [df, dr] of dirs) {
      let f = file + df;
      let r = rank + dr;
      while (f >= 0 && f <= 7 && r >= 0 && r <= 7) {
        const to = String.fromCharCode(97 + f) + (r + 1);
        const occ = chess.get(to);
        if (occ) {
          if (occ.color !== color) moves.push({ from: sq, to, captured: true });
          break;
        }
        moves.push({ from: sq, to, captured: false });
        f += df;
        r += dr;
      }
    }
  }
  return moves;
}

// ============================================================================
// APPLICATION STATE
// ============================================================================
const state = {
  view: 'home',
  mode: null,
  chess: new Chess(),
  historyFens: [],
  orientation: 'w',
  selectedSq: null,
  legalTargets: [],
  lastMove: null,
  premove: null, // { from, to, promotion? }
  pendingPromotion: null, // { from, to, color, isPremove }
  gameOver: false,
  resultText: '',
  onlineColor: 'random',
  onlineTimeMs: 300000,
  onlineIncMs: 0,
  botElo: 1100,
  botColor: 'w',
  botTimeMs: 0,
  botIncMs: 0,
  localTimeMs: 0,
  localIncMs: 0,
  autoFlip: false,
  playerColor: 'w',
  timeMs: 0,
  incMs: 0,
  whiteMs: 0,
  blackMs: 0,
  lastTickAt: null,
  clockInterval: null,
  worker: null,
  aiThinking: false,
  searchId: 0,
  aiDelayTimer: null,
  roomCode: null,
  roomVer: 0,
  roomStatus: null,
  drawOfferBy: null,
  rematchBy: null,
  serverClockOffset: 0,
  roomLastMoveAt: null,
  pollTimer: null,
  pollInFlight: false,
  timeoutClaimed: false,
  drag: null
};

// ============================================================================
// DOM ELEMENTS
// ============================================================================
const els = {
  brandBtn: document.getElementById('brand-btn'),
  homeBtn: document.getElementById('home-btn'),
  themeBtn: document.getElementById('theme-btn'),
  suggestBtn: document.getElementById('suggest-btn'),
  muteBtn: document.getElementById('mute-btn'),
  iconSoundOn: document.getElementById('icon-sound-on'),
  iconSoundOff: document.getElementById('icon-sound-off'),
  homeView: document.getElementById('home-view'),
  gameView: document.getElementById('game-view'),
  themeModal: document.getElementById('theme-modal'),
  closeThemeBtn: document.getElementById('close-theme-btn'),
  themePresetGrid: document.getElementById('theme-preset-grid'),
  customBgPicker: document.getElementById('custom-bg-picker'),
  customAccentPicker: document.getElementById('custom-accent-picker'),
  resetCustomThemeBtn: document.getElementById('reset-custom-theme-btn'),
  suggestModal: document.getElementById('suggest-modal'),
  closeSuggestBtn: document.getElementById('close-suggest-btn'),
  suggestForm: document.getElementById('suggest-form'),
  suggestInput: document.getElementById('suggest-input'),
  suggestCount: document.getElementById('suggest-count'),
  suggestFeedback: document.getElementById('suggest-feedback'),
  suggestSubmitBtn: document.getElementById('suggest-submit-btn'),
  onlineDisabledNote: document.getElementById('online-disabled-note'),
  onlineControls: document.getElementById('online-controls'),
  createRoomBtn: document.getElementById('create-room-btn'),
  joinRoomForm: document.getElementById('join-room-form'),
  joinCodeInput: document.getElementById('join-code-input'),
  joinRoomBtn: document.getElementById('join-room-btn'),
  onlineError: document.getElementById('online-error'),
  botSelector: document.getElementById('bot-selector'),
  startBotBtn: document.getElementById('start-bot-btn'),
  autoFlipToggle: document.getElementById('auto-flip-toggle'),
  startLocalBtn: document.getElementById('start-local-btn'),
  board: document.getElementById('board'),
  promoModal: document.getElementById('promo-modal'),
  promoChoices: document.getElementById('promo-choices'),
  dragGhost: document.getElementById('drag-ghost'),
  topPlayerBar: document.getElementById('top-player-bar'),
  bottomPlayerBar: document.getElementById('bottom-player-bar'),
  topColorDot: document.getElementById('top-color-dot'),
  bottomColorDot: document.getElementById('bottom-color-dot'),
  topPlayerName: document.getElementById('top-player-name'),
  bottomPlayerName: document.getElementById('bottom-player-name'),
  topCaptured: document.getElementById('top-captured'),
  bottomCaptured: document.getElementById('bottom-captured'),
  topClock: document.getElementById('top-clock'),
  bottomClock: document.getElementById('bottom-clock'),
  roomPanel: document.getElementById('room-panel'),
  roomCodeDisplay: document.getElementById('room-code-display'),
  copyCodeBtn: document.getElementById('copy-code-btn'),
  copyLinkBtn: document.getElementById('copy-link-btn'),
  gameModeLabel: document.getElementById('game-mode-label'),
  gameStatusText: document.getElementById('game-status-text'),
  drawOfferBanner: document.getElementById('draw-offer-banner'),
  drawOfferText: document.getElementById('draw-offer-text'),
  drawOfferActions: document.getElementById('draw-offer-actions'),
  acceptDrawBtn: document.getElementById('accept-draw-btn'),
  declineDrawBtn: document.getElementById('decline-draw-btn'),
  moveCount: document.getElementById('move-count'),
  moveList: document.getElementById('move-list'),
  flipBtn: document.getElementById('flip-btn'),
  takebackBtn: document.getElementById('takeback-btn'),
  offerDrawBtn: document.getElementById('offer-draw-btn'),
  resignBtn: document.getElementById('resign-btn'),
  rematchBtn: document.getElementById('rematch-btn')
};

// ============================================================================
// WORKER MANAGEMENT
// ============================================================================
function ensureWorker() {
  if (!state.worker) {
    state.worker = new Worker('./worker.js');
    state.worker.onmessage = handleWorkerMessage;
    state.worker.onerror = (err) => {
      console.error('AI worker error:', err);
      state.aiThinking = false;
      updateStatusUI();
    };
  }
  return state.worker;
}

function cancelAiSearch() {
  state.searchId++;
  state.aiThinking = false;
  if (state.aiDelayTimer) {
    clearTimeout(state.aiDelayTimer);
    state.aiDelayTimer = null;
  }
}

function triggerAiMoveIfNeeded() {
  if (state.mode !== 'bot' || state.gameOver) return;
  if (state.chess.turn() === state.playerColor) return;

  cancelAiSearch();
  const currentSearchId = state.searchId;
  state.aiThinking = true;
  updateStatusUI();

  const worker = ensureWorker();
  const requestTime = performance.now();
  const minDelay = 350 + Math.floor(Math.random() * 350);

  state._pendingAiMeta = { searchId: currentSearchId, requestTime, minDelay };

  worker.postMessage({
    type: 'search',
    searchId: currentSearchId,
    fen: state.chess.fen(),
    elo: state.botElo,
    historyFens: state.historyFens,
    plyCount: state.chess.history().length
  });
}

function handleWorkerMessage(e) {
  const data = e.data;
  if (!data || data.searchId !== state.searchId) return;
  if (state.mode !== 'bot' || state.gameOver) return;

  const meta = state._pendingAiMeta || { requestTime: performance.now(), minDelay: 400 };
  const elapsed = performance.now() - meta.requestTime;
  const remaining = Math.max(0, meta.minDelay - elapsed);

  state.aiDelayTimer = setTimeout(() => {
    state.aiDelayTimer = null;
    if (data.searchId !== state.searchId || state.gameOver) return;
    state.aiThinking = false;

    let moveObj = null;
    if (data.type === 'result' && data.move) {
      try {
        moveObj = state.chess.move({
          from: data.move.from,
          to: data.move.to,
          promotion: data.move.promotion || 'q'
        });
      } catch {
        moveObj = null;
      }
    }

    if (!moveObj) {
      const legal = state.chess.moves({ verbose: true });
      if (legal.length > 0) {
        moveObj = state.chess.move(legal[0]);
      }
    }

    if (moveObj) {
      onMoveApplied(moveObj, false);
      tryExecutePremove();
    } else {
      renderAll();
    }
  }, remaining);
}

// ============================================================================
// CLOCKS
// ============================================================================
function stopClocks() {
  if (state.clockInterval) {
    clearInterval(state.clockInterval);
    state.clockInterval = null;
  }
  state.lastTickAt = null;
}

function startClockLoop() {
  stopClocks();
  if (state.timeMs <= 0) return;
  state.lastTickAt = performance.now();
  state.clockInterval = setInterval(tickClocks, 100);
}

function getDisplayedClocks() {
  if (state.timeMs <= 0) return { w: 0, b: 0 };

  if (state.mode === 'online') {
    let w = state.whiteMs;
    let b = state.blackMs;
    const hasStarted = state.roomStatus === 'playing' && state.chess.history().length > 0 && state.roomLastMoveAt;
    if (hasStarted && !state.gameOver) {
      const serverNow = Date.now() + state.serverClockOffset;
      const elapsed = Math.max(0, serverNow - state.roomLastMoveAt);
      if (state.chess.turn() === 'w') w = Math.max(0, w - elapsed);
      else b = Math.max(0, b - elapsed);
    }
    return { w, b };
  }

  return { w: state.whiteMs, b: state.blackMs };
}

function tickClocks() {
  if (state.timeMs <= 0 || state.gameOver) return;

  if (state.mode === 'online') {
    const { w, b } = getDisplayedClocks();
    renderClocks(w, b);
    if (state.roomStatus === 'playing' && state.chess.history().length > 0 && !state.timeoutClaimed) {
      const activeMs = state.chess.turn() === 'w' ? w : b;
      if (activeMs <= 0) {
        state.timeoutClaimed = true;
        supabaseRpc('room_action', {
          p_player_id: PLAYER_ID,
          p_code: state.roomCode,
          p_action: 'claim_timeout'
        })
          .then((room) => applyRoomState(room, false))
          .catch(() => {
            state.timeoutClaimed = false;
          });
      }
    }
    return;
  }

  const now = performance.now();
  const dt = state.lastTickAt ? now - state.lastTickAt : 0;
  state.lastTickAt = now;

  if (state.chess.history().length === 0) {
    renderClocks(state.whiteMs, state.blackMs);
    return;
  }

  const turn = state.chess.turn();
  if (turn === 'w') {
    state.whiteMs = Math.max(0, state.whiteMs - dt);
    if (state.whiteMs <= 0) {
      endOfflineGame('0-1 · White ran out of time');
    }
  } else {
    state.blackMs = Math.max(0, state.blackMs - dt);
    if (state.blackMs <= 0) {
      endOfflineGame('1-0 · Black ran out of time');
    }
  }
  renderClocks(state.whiteMs, state.blackMs);
}

function formatClock(ms) {
  const clamped = Math.max(0, ms);
  const totalSec = Math.ceil(clamped / 1000);
  if (clamped < 20000 && clamped > 0) {
    const sec = Math.floor(clamped / 1000);
    const tenths = Math.floor((clamped % 1000) / 100);
    return `00:${String(sec).padStart(2, '0')}.${tenths}`;
  }
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function renderClocks(wMs, bMs) {
  if (state.timeMs <= 0) {
    els.topClock.classList.add('hidden');
    els.bottomClock.classList.add('hidden');
    return;
  }
  els.topClock.classList.remove('hidden');
  els.bottomClock.classList.remove('hidden');

  const topColor = state.orientation === 'w' ? 'b' : 'w';
  const bottomColor = state.orientation;
  const topVal = topColor === 'w' ? wMs : bMs;
  const bottomVal = bottomColor === 'w' ? wMs : bMs;

  els.topClock.textContent = formatClock(topVal);
  els.bottomClock.textContent = formatClock(bottomVal);

  const running = !state.gameOver && (state.mode !== 'online' || state.roomStatus === 'playing');
  const turn = state.chess.turn();

  els.topClock.classList.toggle('running', running && turn === topColor);
  els.bottomClock.classList.toggle('running', running && turn === bottomColor);
  els.topClock.classList.toggle('low', topVal > 0 && topVal < 20000);
  els.bottomClock.classList.toggle('low', bottomVal > 0 && bottomVal < 20000);
}

// ============================================================================
// GAME LIFECYCLE
// ============================================================================
function showView(viewName) {
  state.view = viewName;
  els.homeView.classList.toggle('hidden', viewName !== 'home');
  els.gameView.classList.toggle('hidden', viewName !== 'game');
  els.homeBtn.classList.toggle('hidden', viewName !== 'game');
}

function cleanupSession() {
  cancelAiSearch();
  stopClocks();
  stopRoomPolling();
  state.selectedSq = null;
  state.legalTargets = [];
  state.premove = null;
  state.pendingPromotion = null;
  els.promoModal.classList.add('hidden');
  state.drag = null;
  els.dragGhost.classList.add('hidden');
  state.roomCode = null;
  state.roomVer = 0;
  state.roomStatus = null;
  state.drawOfferBy = null;
  state.rematchBy = null;
  state.timeoutClaimed = false;
  if (window.location.search.includes('room=')) {
    const cleanUrl = window.location.pathname;
    window.history.replaceState({}, '', cleanUrl);
  }
}

function startBotGame() {
  cleanupSession();
  state.mode = 'bot';
  state.chess = new Chess();
  state.historyFens = [state.chess.fen()];
  state.lastMove = null;
  state.premove = null;
  state.gameOver = false;
  state.resultText = '';

  const chosenColor =
    state.botColor === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : state.botColor;
  state.playerColor = chosenColor;
  state.orientation = chosenColor;

  state.timeMs = state.botTimeMs;
  state.incMs = state.botIncMs;
  state.whiteMs = state.timeMs;
  state.blackMs = state.timeMs;

  showView('game');
  startClockLoop();
  renderAll();
  triggerAiMoveIfNeeded();
}

function startLocalGame() {
  cleanupSession();
  state.mode = 'local';
  state.chess = new Chess();
  state.historyFens = [state.chess.fen()];
  state.lastMove = null;
  state.premove = null;
  state.gameOver = false;
  state.resultText = '';
  state.orientation = 'w';

  state.timeMs = state.localTimeMs;
  state.incMs = state.localIncMs;
  state.whiteMs = state.timeMs;
  state.blackMs = state.timeMs;

  showView('game');
  startClockLoop();
  renderAll();
}

function endOfflineGame(resultText) {
  state.gameOver = true;
  state.premove = null;
  state.resultText = resultText;
  cancelAiSearch();
  stopClocks();
  renderAll();
}

function evaluateGameEnd() {
  if (state.chess.isCheckmate()) {
    const winner = state.chess.turn() === 'w' ? 'Black' : 'White';
    const score = state.chess.turn() === 'w' ? '0-1' : '1-0';
    return `${score} · Checkmate (${winner} wins)`;
  }
  if (state.chess.isStalemate()) return '½-½ · Draw by stalemate';
  if (state.chess.isThreefoldRepetition()) return '½-½ · Draw by repetition';
  if (state.chess.isInsufficientMaterial()) return '½-½ · Insufficient material';
  if (state.chess.isDraw()) return '½-½ · Draw (50-move rule)';
  return null;
}

function onMoveApplied(moveObj, isLocalPlayerAction) {
  state.lastMove = { from: moveObj.from, to: moveObj.to };
  state.selectedSq = null;
  state.legalTargets = [];
  state.historyFens.push(state.chess.fen());

  if (state.mode !== 'online' && state.timeMs > 0 && state.incMs > 0) {
    if (moveObj.color === 'w') state.whiteMs += state.incMs;
    else state.blackMs += state.incMs;
  }

  AudioFX.playForMove(moveObj, state.chess.inCheck());

  const endReason = evaluateGameEnd();
  if (endReason) {
    state.gameOver = true;
    state.premove = null;
    state.resultText = endReason;
    if (state.mode !== 'online') {
      stopClocks();
      cancelAiSearch();
    }
  }

  if (state.mode === 'local' && state.autoFlip && !state.gameOver) {
    state.orientation = state.chess.turn();
  }

  renderAll();

  if (state.mode === 'online' && isLocalPlayerAction) {
    pushOnlineMove(endReason);
  } else if (state.mode === 'bot' && !state.gameOver) {
    triggerAiMoveIfNeeded();
  }
}

function tryExecutePremove() {
  if (!state.premove || state.gameOver) return;
  if (state.mode !== 'online' && state.mode !== 'bot') {
    state.premove = null;
    return;
  }
  if (state.mode === 'online' && state.roomStatus !== 'playing') return;
  if (state.chess.turn() !== state.playerColor) return;

  const pm = state.premove;
  state.premove = null;
  state.selectedSq = null;
  state.legalTargets = [];

  let moveObj = null;
  try {
    moveObj = state.chess.move({
      from: pm.from,
      to: pm.to,
      promotion: pm.promotion || 'q'
    });
  } catch {
    moveObj = null;
  }

  if (moveObj) {
    onMoveApplied(moveObj, true);
  } else {
    renderAll();
  }
}

// ============================================================================
// ONLINE MULTIPLAYER (SUPABASE RPCs)
// ============================================================================
function showOnlineError(msg) {
  if (!msg) {
    els.onlineError.classList.add('hidden');
    els.onlineError.textContent = '';
    return;
  }
  els.onlineError.textContent = msg;
  els.onlineError.classList.remove('hidden');
}

function friendlyRpcError(err) {
  const m = (err && err.message) || '';
  if (m.includes('ROOM_NOT_FOUND')) return 'Room not found. Check the 4-letter code.';
  if (m.includes('ROOM_FULL')) return 'That room is already full.';
  if (m.includes('NOT_YOUR_TURN')) return 'It is not your turn.';
  return m || 'Connection error. Please try again.';
}

async function createOnlineRoom() {
  showOnlineError('');
  els.createRoomBtn.disabled = true;
  try {
    const room = await supabaseRpc('create_room', {
      p_player_id: PLAYER_ID,
      p_color: state.onlineColor,
      p_time_ms: state.onlineTimeMs,
      p_inc_ms: state.onlineIncMs
    });
    enterOnlineRoom(room);
  } catch (err) {
    showOnlineError(friendlyRpcError(err));
  } finally {
    els.createRoomBtn.disabled = false;
  }
}

async function joinOnlineRoom(code) {
  const normalized = (code || '').trim().toUpperCase();
  if (normalized.length !== 4) {
    showOnlineError('Enter a 4-letter room code.');
    return;
  }
  showOnlineError('');
  els.joinRoomBtn.disabled = true;
  try {
    const room = await supabaseRpc('join_room', {
      p_player_id: PLAYER_ID,
      p_code: normalized
    });
    enterOnlineRoom(room);
  } catch (err) {
    showOnlineError(friendlyRpcError(err));
  } finally {
    els.joinRoomBtn.disabled = false;
  }
}

function enterOnlineRoom(room) {
  cleanupSession();
  state.mode = 'online';
  state.roomCode = room.code;

  const newUrl = `${window.location.pathname}?room=${encodeURIComponent(room.code)}`;
  window.history.replaceState({}, '', newUrl);

  applyRoomState(room, true);
  showView('game');
  startClockLoop();
  startRoomPolling();
}

function applyRoomState(room, isInitial) {
  if (!room) return;
  if (room.now) {
    state.serverClockOffset = Date.parse(room.now) - Date.now();
  }

  const prevPly = state.chess.history().length;
  const prevStatus = state.roomStatus;

  state.roomVer = room.ver;
  state.roomStatus = room.status;
  state.timeMs = room.time_ms || 0;
  state.incMs = room.inc_ms || 0;
  state.whiteMs = room.white_ms || 0;
  state.blackMs = room.black_ms || 0;
  state.roomLastMoveAt = room.last_move_at ? Date.parse(room.last_move_at) : null;
  state.drawOfferBy = room.draw_offer_by || null;
  state.rematchBy = room.rematch_by || null;
  state.timeoutClaimed = false;

  const myColor =
    room.host_id === PLAYER_ID
      ? room.host_color
      : room.host_color === 'w'
      ? 'b'
      : 'w';

  const colorChanged = state.playerColor !== myColor;
  state.playerColor = myColor;
  if (isInitial || colorChanged || (prevStatus === 'done' && room.status === 'playing')) {
    state.orientation = myColor;
    state.premove = null;
  }

  const nextChess = new Chess();
  if (room.pgn && room.pgn.trim()) {
    try {
      nextChess.loadPgn(room.pgn);
    } catch {
      nextChess.load(room.fen);
    }
  } else if (room.fen) {
    nextChess.load(room.fen);
  }

  const verboseHist = nextChess.history({ verbose: true });
  state.chess = nextChess;
  state.lastMove =
    verboseHist.length > 0
      ? {
          from: verboseHist[verboseHist.length - 1].from,
          to: verboseHist[verboseHist.length - 1].to
        }
      : null;

  state.gameOver = room.status === 'done';
  state.resultText = room.result || '';

  if (state.gameOver) {
    state.selectedSq = null;
    state.legalTargets = [];
    state.premove = null;
  }

  if (!isInitial && verboseHist.length > prevPly) {
    const latest = verboseHist[verboseHist.length - 1];
    if (latest.color !== state.playerColor) {
      AudioFX.playForMove(latest, state.chess.inCheck());
    }
  }

  renderAll();

  if (!state.gameOver && state.roomStatus === 'playing' && state.chess.turn() === state.playerColor) {
    tryExecutePremove();
  }
}

async function pushOnlineMove(endReason) {
  try {
    const room = await supabaseRpc('make_move', {
      p_player_id: PLAYER_ID,
      p_code: state.roomCode,
      p_fen: state.chess.fen(),
      p_pgn: state.chess.pgn(),
      p_turn: state.chess.turn(),
      p_status: endReason ? 'done' : 'playing',
      p_result: endReason || null
    });
    applyRoomState(room, false);
  } catch (err) {
    console.error('make_move failed:', err);
    pollOnlineRoomOnce(true);
  }
}

async function sendOnlineAction(action) {
  if (state.mode !== 'online' || !state.roomCode) return;
  try {
    const room = await supabaseRpc('room_action', {
      p_player_id: PLAYER_ID,
      p_code: state.roomCode,
      p_action: action
    });
    applyRoomState(room, false);
  } catch (err) {
    console.error('room_action failed:', err);
  }
}

function startRoomPolling() {
  stopRoomPolling();
  state.pollTimer = setInterval(() => pollOnlineRoomOnce(false), 600);
}

function stopRoomPolling() {
  if (state.pollTimer) {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
  state.pollInFlight = false;
}

async function pollOnlineRoomOnce(forceFull) {
  if (state.mode !== 'online' || !state.roomCode || state.pollInFlight) return;
  state.pollInFlight = true;
  try {
    const res = await supabaseRpc('poll_room', {
      p_player_id: PLAYER_ID,
      p_code: state.roomCode,
      p_ver: forceFull ? 0 : state.roomVer
    });
    if (res && res.now) {
      state.serverClockOffset = Date.parse(res.now) - Date.now();
    }
    if (res && res.same === false) {
      applyRoomState(res, false);
    }
  } catch (err) {
    console.error('poll_room error:', err);
  } finally {
    state.pollInFlight = false;
  }
}

// ============================================================================
// PLAYER INPUT (CLICK-TO-MOVE, DRAG-AND-DROP & PREMOVES)
// ============================================================================
function getInteractionMode() {
  if (state.gameOver || state.pendingPromotion) return 'none';
  if (state.mode === 'bot') {
    if (!state.aiThinking && state.chess.turn() === state.playerColor) return 'move';
    return 'premove';
  }
  if (state.mode === 'online') {
    if (state.roomStatus !== 'playing') return 'none';
    if (state.chess.turn() === state.playerColor) return 'move';
    return 'premove';
  }
  return state.mode === 'local' ? 'move' : 'none';
}

function selectSquare(sq, mode) {
  const activeColor = mode === 'premove' ? state.playerColor : state.chess.turn();
  const piece = state.chess.get(sq);
  if (!piece || piece.color !== activeColor) {
    state.selectedSq = null;
    state.legalTargets = [];
    renderBoard();
    return false;
  }
  state.selectedSq = sq;
  state.legalTargets =
    mode === 'premove'
      ? getPseudoPremoveMoves(state.chess, sq)
      : state.chess.moves({ square: sq, verbose: true });
  renderBoard();
  return true;
}

function attemptMove(from, to, mode) {
  const matching = state.legalTargets.filter((m) => m.from === from && m.to === to);
  if (matching.length === 0) return false;

  const isPromo = matching.some((m) => m.promotion);
  const activeColor = mode === 'premove' ? state.playerColor : state.chess.turn();

  if (isPromo) {
    openPromotionModal(from, to, activeColor, mode === 'premove');
    return true;
  }

  if (mode === 'premove') {
    state.premove = { from, to };
    state.selectedSq = null;
    state.legalTargets = [];
    renderBoard();
    updateStatusUI();
    return true;
  }

  const moveObj = state.chess.move({ from, to });
  if (!moveObj) return false;
  onMoveApplied(moveObj, true);
  return true;
}

function openPromotionModal(from, to, color, isPremove) {
  state.pendingPromotion = { from, to, color, isPremove };
  els.promoChoices.innerHTML = '';
  ['q', 'r', 'b', 'n'].forEach((pieceType) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'promo-choice-btn';
    btn.setAttribute('aria-label', 'Promote to ' + pieceType);
    const img = document.createElement('img');
    img.src = PIECE_SVGS[color + pieceType.toUpperCase()];
    img.alt = pieceType;
    btn.appendChild(img);
    btn.addEventListener('click', () => {
      const pending = state.pendingPromotion;
      state.pendingPromotion = null;
      els.promoModal.classList.add('hidden');
      if (!pending) return;

      if (pending.isPremove) {
        state.premove = { from: pending.from, to: pending.to, promotion: pieceType };
        state.selectedSq = null;
        state.legalTargets = [];
        renderBoard();
        updateStatusUI();
        return;
      }

      const moveObj = state.chess.move({
        from: pending.from,
        to: pending.to,
        promotion: pieceType
      });
      if (moveObj) onMoveApplied(moveObj, true);
    });
    els.promoChoices.appendChild(btn);
  });
  els.promoModal.classList.remove('hidden');
}

function getSquareFromPoint(clientX, clientY) {
  const rect = els.board.getBoundingClientRect();
  if (
    clientX < rect.left ||
    clientX >= rect.right ||
    clientY < rect.top ||
    clientY >= rect.bottom
  ) {
    return null;
  }
  const col = Math.floor(((clientX - rect.left) / rect.width) * 8);
  const row = Math.floor(((clientY - rect.top) / rect.height) * 8);
  const fileIdx = state.orientation === 'w' ? col : 7 - col;
  const rankIdx = state.orientation === 'w' ? 7 - row : row;
  return String.fromCharCode(97 + fileIdx) + (rankIdx + 1);
}

function onBoardPointerDown(e) {
  // Right-click cancels any queued premove
  if (e.button === 2) {
    if (state.premove) {
      state.premove = null;
      state.selectedSq = null;
      state.legalTargets = [];
      renderBoard();
      updateStatusUI();
    }
    return;
  }

  if (e.button !== 0 && e.pointerType === 'mouse') return;
  const mode = getInteractionMode();
  if (mode === 'none') return;

  const sq = getSquareFromPoint(e.clientX, e.clientY);
  if (!sq) return;

  if (state.selectedSq && state.legalTargets.some((m) => m.to === sq)) {
    attemptMove(state.selectedSq, sq, mode);
    return;
  }

  const activeColor = mode === 'premove' ? state.playerColor : state.chess.turn();
  const piece = state.chess.get(sq);
  if (piece && piece.color === activeColor) {
    if (mode === 'premove' && state.premove) {
      state.premove = null;
      updateStatusUI();
    }
    const wasSelected = state.selectedSq === sq;
    selectSquare(sq, mode);
    const pieceKey = piece.color + piece.type.toUpperCase();
    state.drag = {
      from: sq,
      pieceKey,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      wasSelected,
      mode
    };
    els.board.setPointerCapture(e.pointerId);
  } else {
    state.selectedSq = null;
    state.legalTargets = [];
    if (state.premove) {
      state.premove = null;
      updateStatusUI();
    }
    renderBoard();
  }
}

function onBoardPointerMove(e) {
  if (!state.drag) return;
  const dx = e.clientX - state.drag.startX;
  const dy = e.clientY - state.drag.startY;

  if (!state.drag.active && dx * dx + dy * dy > 25) {
    state.drag.active = true;
    const sqEl = els.board.querySelector(`[data-sq="${state.drag.from}"] .piece`);
    if (sqEl) sqEl.classList.add('dragging-source');
    const sqSize = els.board.getBoundingClientRect().width / 8;
    els.dragGhost.style.width = `${sqSize * 0.92}px`;
    els.dragGhost.style.height = `${sqSize * 0.92}px`;
    els.dragGhost.innerHTML = `<img src="${PIECE_SVGS[state.drag.pieceKey]}" alt="" />`;
    els.dragGhost.classList.remove('hidden');
  }

  if (state.drag.active) {
    els.dragGhost.style.left = `${e.clientX}px`;
    els.dragGhost.style.top = `${e.clientY}px`;
  }
}

function onBoardPointerUp(e) {
  if (!state.drag) return;
  const drag = state.drag;
  state.drag = null;
  els.dragGhost.classList.add('hidden');

  if (drag.active) {
    const targetSq = getSquareFromPoint(e.clientX, e.clientY);
    if (targetSq && targetSq !== drag.from && state.legalTargets.some((m) => m.to === targetSq)) {
      attemptMove(drag.from, targetSq, drag.mode);
    } else {
      renderBoard();
    }
  } else if (drag.wasSelected) {
    state.selectedSq = null;
    state.legalTargets = [];
    renderBoard();
  }
}

// ============================================================================
// RENDERING
// ============================================================================
function renderAll() {
  renderBoard();
  renderPlayerBars();
  renderMoveHistory();
  updateStatusUI();
  const { w, b } = getDisplayedClocks();
  renderClocks(w, b);
}

function findCheckedKingSquare() {
  if (!state.chess.inCheck()) return null;
  const turn = state.chess.turn();
  const boardArr = state.chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = boardArr[r][c];
      if (cell && cell.type === 'k' && cell.color === turn) {
        return cell.square;
      }
    }
  }
  return null;
}

function renderBoard() {
  const checkedKingSq = findCheckedKingSquare();
  const targetMap = new Map();
  for (const m of state.legalTargets) {
    targetMap.set(m.to, Boolean(m.captured || (m.flags && m.flags.includes('e'))));
  }

  const frag = document.createDocumentFragment();
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const fileIdx = state.orientation === 'w' ? col : 7 - col;
      const rankIdx = state.orientation === 'w' ? 7 - row : row;
      const sq = String.fromCharCode(97 + fileIdx) + (rankIdx + 1);
      const isLight = (fileIdx + rankIdx) % 2 === 1;

      const sqEl = document.createElement('div');
      sqEl.className = 'square ' + (isLight ? 'light' : 'dark');
      sqEl.dataset.sq = sq;

      if (state.lastMove && (state.lastMove.from === sq || state.lastMove.to === sq)) {
        sqEl.classList.add('last-move');
      }
      if (state.premove && (state.premove.from === sq || state.premove.to === sq)) {
        sqEl.classList.add('premove');
      }
      if (state.selectedSq === sq) {
        sqEl.classList.add('selected');
      }
      if (checkedKingSq === sq) {
        sqEl.classList.add('in-check');
      }

      if (col === 0) {
        const rankSpan = document.createElement('span');
        rankSpan.className = 'coord-rank';
        rankSpan.textContent = String(rankIdx + 1);
        sqEl.appendChild(rankSpan);
      }
      if (row === 7) {
        const fileSpan = document.createElement('span');
        fileSpan.className = 'coord-file';
        fileSpan.textContent = String.fromCharCode(97 + fileIdx);
        sqEl.appendChild(fileSpan);
      }

      const piece = state.chess.get(sq);
      if (piece) {
        const img = document.createElement('img');
        img.className = 'piece';
        img.src = PIECE_SVGS[piece.color + piece.type.toUpperCase()];
        img.alt = piece.color + piece.type;
        img.draggable = false;
        sqEl.appendChild(img);
      }

      if (targetMap.has(sq)) {
        const marker = document.createElement('span');
        marker.className = targetMap.get(sq) ? 'capture-ring' : 'move-dot';
        sqEl.appendChild(marker);
      }

      frag.appendChild(sqEl);
    }
  }

  els.board.innerHTML = '';
  els.board.appendChild(frag);
}

function computeCapturedAndMaterial() {
  const current = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0 }
  };
  let wMat = 0;
  let bMat = 0;

  const grid = state.chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = grid[r][c];
      if (!cell || cell.type === 'k') continue;
      current[cell.color][cell.type]++;
      if (cell.color === 'w') wMat += PIECE_VALUES[cell.type];
      else bMat += PIECE_VALUES[cell.type];
    }
  }

  const order = ['q', 'r', 'b', 'n', 'p'];
  const capturedByWhite = [];
  const capturedByBlack = [];
  for (const t of order) {
    const missB = Math.max(0, START_COUNTS[t] - current.b[t]);
    for (let i = 0; i < missB; i++) capturedByWhite.push('b' + t.toUpperCase());
    const missW = Math.max(0, START_COUNTS[t] - current.w[t]);
    for (let i = 0; i < missW; i++) capturedByBlack.push('w' + t.toUpperCase());
  }

  return {
    capturedByWhite,
    capturedByBlack,
    deltaW: wMat - bMat,
    deltaB: bMat - wMat
  };
}

function renderCapturedRow(container, pieces, delta) {
  container.innerHTML = '';
  for (const key of pieces) {
    const img = document.createElement('img');
    img.className = 'captured-piece';
    img.src = PIECE_SVGS[key];
    img.alt = key;
    container.appendChild(img);
  }
  if (delta > 0) {
    const span = document.createElement('span');
    span.className = 'material-delta';
    span.textContent = `+${delta}`;
    container.appendChild(span);
  }
}

function getPlayerLabel(color) {
  if (state.mode === 'bot') {
    return color === state.playerColor ? 'You' : BOT_LABELS[state.botElo] || `Bot (${state.botElo})`;
  }
  if (state.mode === 'online') {
    return color === state.playerColor ? 'You' : 'Opponent';
  }
  return color === 'w' ? 'White' : 'Black';
}

function renderPlayerBars() {
  const topColor = state.orientation === 'w' ? 'b' : 'w';
  const bottomColor = state.orientation;
  const turn = state.chess.turn();
  const active = !state.gameOver && (state.mode !== 'online' || state.roomStatus === 'playing');

  els.topColorDot.className = 'color-dot ' + (topColor === 'w' ? 'white' : 'black');
  els.bottomColorDot.className = 'color-dot ' + (bottomColor === 'w' ? 'white' : 'black');
  els.topPlayerName.textContent = getPlayerLabel(topColor);
  els.bottomPlayerName.textContent = getPlayerLabel(bottomColor);

  els.topPlayerBar.classList.toggle('active-turn', active && turn === topColor);
  els.bottomPlayerBar.classList.toggle('active-turn', active && turn === bottomColor);

  const mat = computeCapturedAndMaterial();
  renderCapturedRow(
    els.topCaptured,
    topColor === 'w' ? mat.capturedByWhite : mat.capturedByBlack,
    topColor === 'w' ? mat.deltaW : mat.deltaB
  );
  renderCapturedRow(
    els.bottomCaptured,
    bottomColor === 'w' ? mat.capturedByWhite : mat.capturedByBlack,
    bottomColor === 'w' ? mat.deltaW : mat.deltaB
  );
}

function renderMoveHistory() {
  const history = state.chess.history();
  els.moveCount.textContent = String(history.length);

  const frag = document.createDocumentFragment();
  for (let i = 0; i < history.length; i += 2) {
    const row = document.createElement('div');
    row.className = 'move-row';

    const num = document.createElement('span');
    num.className = 'move-num';
    num.textContent = `${i / 2 + 1}.`;

    const wSan = document.createElement('span');
    wSan.className = 'move-san' + (i === history.length - 1 ? ' latest' : '');
    wSan.textContent = history[i];

    const bSan = document.createElement('span');
    bSan.className = 'move-san' + (i + 1 === history.length - 1 ? ' latest' : '');
    bSan.textContent = history[i + 1] || '';

    row.appendChild(num);
    row.appendChild(wSan);
    row.appendChild(bSan);
    frag.appendChild(row);
  }

  els.moveList.innerHTML = '';
  els.moveList.appendChild(frag);
  els.moveList.scrollTop = els.moveList.scrollHeight;
}

function updateStatusUI() {
  if (state.mode === 'online') {
    els.roomPanel.classList.remove('hidden');
    els.roomCodeDisplay.textContent = state.roomCode || '----';
    els.gameModeLabel.textContent = `Online · Room ${state.roomCode}`;
    els.takebackBtn.classList.add('hidden');
    els.offerDrawBtn.classList.remove('hidden');
  } else if (state.mode === 'bot') {
    els.roomPanel.classList.add('hidden');
    els.gameModeLabel.textContent = `vs. Computer · ${BOT_LABELS[state.botElo]}`;
    els.takebackBtn.classList.remove('hidden');
    els.offerDrawBtn.classList.add('hidden');
  } else {
    els.roomPanel.classList.add('hidden');
    els.gameModeLabel.textContent = 'Pass & Play · Local';
    els.takebackBtn.classList.remove('hidden');
    els.offerDrawBtn.classList.add('hidden');
  }

  let statusText = '';
  let isDanger = false;
  let isPremove = false;

  if (state.mode === 'online' && state.roomStatus === 'waiting') {
    statusText = 'Waiting for opponent to join...';
  } else if (state.gameOver) {
    statusText = state.resultText || 'Game over';
  } else if (state.premove) {
    statusText = `Premove queued (${state.premove.from} → ${state.premove.to}) · Right-click to cancel`;
    isPremove = true;
  } else if (state.aiThinking) {
    statusText = 'Computer is thinking...';
  } else {
    const turnName = state.chess.turn() === 'w' ? 'White' : 'Black';
    if (state.chess.inCheck()) {
      statusText = `${turnName} to move · Check`;
      isDanger = true;
    } else {
      statusText = `${turnName} to move`;
    }
  }

  els.gameStatusText.textContent = statusText;
  els.gameStatusText.classList.toggle('danger', isDanger);
  els.gameStatusText.classList.toggle('premove-note', isPremove);

  if (state.mode === 'online' && state.roomStatus === 'playing' && state.drawOfferBy) {
    els.drawOfferBanner.classList.remove('hidden');
    if (state.drawOfferBy === PLAYER_ID) {
      els.drawOfferText.textContent = 'Draw offer sent. Waiting for opponent...';
      els.drawOfferActions.classList.add('hidden');
    } else {
      els.drawOfferText.textContent = 'Opponent offered a draw.';
      els.drawOfferActions.classList.remove('hidden');
    }
  } else {
    els.drawOfferBanner.classList.add('hidden');
  }

  const playing = !state.gameOver && (state.mode !== 'online' || state.roomStatus === 'playing');
  els.resignBtn.disabled = !playing;
  els.offerDrawBtn.disabled = !playing || Boolean(state.drawOfferBy);
  els.takebackBtn.disabled =
    state.mode === 'online' || state.chess.history().length === 0 || state.gameOver;

  if (state.gameOver) {
    els.rematchBtn.classList.remove('hidden');
    if (state.mode === 'online') {
      if (state.rematchBy === PLAYER_ID) {
        els.rematchBtn.textContent = 'Waiting for Rematch...';
        els.rematchBtn.disabled = true;
      } else if (state.rematchBy) {
        els.rematchBtn.textContent = 'Accept Rematch';
        els.rematchBtn.disabled = false;
      } else {
        els.rematchBtn.textContent = 'Rematch';
        els.rematchBtn.disabled = false;
      }
    } else {
      els.rematchBtn.textContent = 'New Game';
      els.rematchBtn.disabled = false;
    }
  } else {
    els.rematchBtn.classList.add('hidden');
  }
}

// ============================================================================
// ACTIONS (TAKEBACK, RESIGN, COPY, ETC.)
// ============================================================================
function handleTakeback() {
  if (state.mode === 'online' || state.gameOver) return;
  const histLen = state.chess.history().length;
  if (histLen === 0) return;

  state.premove = null;

  if (state.mode === 'bot') {
    cancelAiSearch();
    state.chess.undo();
    state.historyFens.pop();
    if (state.chess.turn() !== state.playerColor && state.chess.history().length > 0) {
      state.chess.undo();
      state.historyFens.pop();
    }
  } else {
    state.chess.undo();
    state.historyFens.pop();
    if (state.autoFlip) {
      state.orientation = state.chess.turn();
    }
  }

  const verboseHist = state.chess.history({ verbose: true });
  state.lastMove =
    verboseHist.length > 0
      ? {
          from: verboseHist[verboseHist.length - 1].from,
          to: verboseHist[verboseHist.length - 1].to
        }
      : null;
  state.selectedSq = null;
  state.legalTargets = [];
  renderAll();

  if (state.mode === 'bot') {
    triggerAiMoveIfNeeded();
  }
}

function handleResign() {
  if (state.gameOver) return;
  state.premove = null;
  if (state.mode === 'online') {
    sendOnlineAction('resign');
    return;
  }
  const resignColor = state.mode === 'bot' ? state.playerColor : state.chess.turn();
  const text = resignColor === 'w' ? '0-1 · White resigned' : '1-0 · Black resigned';
  endOfflineGame(text);
}

function handleRematchOrNew() {
  if (state.mode === 'online') {
    sendOnlineAction('rematch');
  } else if (state.mode === 'bot') {
    startBotGame();
  } else if (state.mode === 'local') {
    startLocalGame();
  }
}

async function copyText(text, btnEl, defaultLabel) {
  try {
    await navigator.clipboard.writeText(text);
    btnEl.textContent = 'Copied';
    setTimeout(() => {
      btnEl.textContent = defaultLabel;
    }, 1400);
  } catch {
    btnEl.textContent = 'Copy failed';
    setTimeout(() => {
      btnEl.textContent = defaultLabel;
    }, 1400);
  }
}

// ============================================================================
// UI BINDINGS & INITIALIZATION
// ============================================================================
function updateMuteIcon() {
  const muted = AudioFX.isMuted();
  els.iconSoundOn.classList.toggle('hidden', muted);
  els.iconSoundOff.classList.toggle('hidden', !muted);
}

function setupSelectorGroup(selector, callback) {
  const group = document.querySelector(selector);
  if (!group) return;
  group.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    group.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    callback(btn);
  });
}

function init() {
  applyThemeSettings();
  updateMuteIcon();

  if (els.customBgPicker && localStorage.getItem('chess_custom_bg')) {
    els.customBgPicker.value = localStorage.getItem('chess_custom_bg');
  }
  if (els.customAccentPicker && localStorage.getItem('chess_custom_accent')) {
    els.customAccentPicker.value = localStorage.getItem('chess_custom_accent');
  }

  // Online availability check
  if (!ONLINE_ENABLED) {
    els.onlineDisabledNote?.classList.remove('hidden');
    if (els.createRoomBtn) els.createRoomBtn.disabled = true;
    if (els.joinRoomBtn) els.joinRoomBtn.disabled = true;
    if (els.joinCodeInput) els.joinCodeInput.disabled = true;
  }

  // Topbar controls
  els.muteBtn?.addEventListener('click', () => {
    AudioFX.toggleMute();
    updateMuteIcon();
  });

  const goHome = () => {
    cleanupSession();
    showView('home');
  };
  els.brandBtn?.addEventListener('click', goHome);
  els.homeBtn?.addEventListener('click', goHome);

  // Theme & Suggestions modals (delegated so clicks always register)
  document.addEventListener('click', (e) => {
    if (e.target.closest('#theme-btn')) {
      els.themeModal?.classList.remove('hidden');
    } else if (e.target.closest('#close-theme-btn') || e.target === els.themeModal) {
      els.themeModal?.classList.add('hidden');
    } else if (e.target.closest('#suggest-btn')) {
      els.suggestFeedback?.classList.add('hidden');
      els.suggestModal?.classList.remove('hidden');
    } else if (e.target.closest('#close-suggest-btn') || e.target === els.suggestModal) {
      els.suggestModal?.classList.add('hidden');
    }
  });

  els.themePresetGrid?.addEventListener('click', (e) => {
    const btn = e.target.closest('.theme-option');
    if (!btn) return;
    localStorage.setItem('chess_theme', btn.dataset.themeId);
    localStorage.removeItem('chess_custom_bg');
    localStorage.removeItem('chess_custom_accent');
    applyThemeSettings();
  });

  const handleCustomColor = () => {
    if (!els.customBgPicker || !els.customAccentPicker) return;
    localStorage.setItem('chess_custom_bg', els.customBgPicker.value);
    localStorage.setItem('chess_custom_accent', els.customAccentPicker.value);
    applyThemeSettings();
  };
  els.customBgPicker?.addEventListener('input', handleCustomColor);
  els.customAccentPicker?.addEventListener('input', handleCustomColor);

  els.resetCustomThemeBtn?.addEventListener('click', () => {
    localStorage.removeItem('chess_custom_bg');
    localStorage.removeItem('chess_custom_accent');
    localStorage.setItem('chess_theme', 'cobalt');
    if (els.customBgPicker) els.customBgPicker.value = '#06080d';
    if (els.customAccentPicker) els.customAccentPicker.value = '#2563eb';
    applyThemeSettings();
  });

  els.suggestInput?.addEventListener('input', () => {
    if (els.suggestCount) els.suggestCount.textContent = String(els.suggestInput.value.length);
  });

  els.suggestForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = els.suggestInput.value.trim();
    if (body.length < 4) {
      els.suggestFeedback.className = 'error-text';
      els.suggestFeedback.textContent = 'Please write at least 4 characters.';
      els.suggestFeedback.classList.remove('hidden');
      return;
    }
    els.suggestSubmitBtn.disabled = true;
    els.suggestSubmitBtn.textContent = 'Sending...';
    try {
      await supabaseRpc('submit_suggestion', { p_player_id: PLAYER_ID, p_body: body });
      els.suggestInput.value = '';
      els.suggestCount.textContent = '0';
      els.suggestFeedback.className = 'success-text';
      els.suggestFeedback.textContent = 'Suggestion sent! Thanks for the feedback.';
      els.suggestFeedback.classList.remove('hidden');
    } catch (err) {
      els.suggestFeedback.className = 'error-text';
      els.suggestFeedback.textContent = err.message || 'Could not send suggestion right now.';
      els.suggestFeedback.classList.remove('hidden');
    } finally {
      els.suggestSubmitBtn.disabled = false;
      els.suggestSubmitBtn.textContent = 'Send Suggestion';
    }
  });

  // Home selectors
  setupSelectorGroup('[data-group="online-color"]', (btn) => {
    state.onlineColor = btn.dataset.value;
  });
  setupSelectorGroup('[data-group="online-tc"]', (btn) => {
    state.onlineTimeMs = parseInt(btn.dataset.time, 10) || 0;
    state.onlineIncMs = parseInt(btn.dataset.inc, 10) || 0;
  });

  setupSelectorGroup('#bot-selector', (btn) => {
    state.botElo = parseInt(btn.dataset.elo, 10) || 1100;
  });
  setupSelectorGroup('[data-group="bot-color"]', (btn) => {
    state.botColor = btn.dataset.value;
  });
  setupSelectorGroup('[data-group="bot-tc"]', (btn) => {
    state.botTimeMs = parseInt(btn.dataset.time, 10) || 0;
    state.botIncMs = parseInt(btn.dataset.inc, 10) || 0;
  });

  setupSelectorGroup('[data-group="local-tc"]', (btn) => {
    state.localTimeMs = parseInt(btn.dataset.time, 10) || 0;
    state.localIncMs = parseInt(btn.dataset.inc, 10) || 0;
  });
  els.autoFlipToggle?.addEventListener('change', () => {
    state.autoFlip = els.autoFlipToggle.checked;
  });

  // Start buttons
  els.createRoomBtn?.addEventListener('click', createOnlineRoom);
  els.joinRoomForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    joinOnlineRoom(els.joinCodeInput.value);
  });
  els.joinCodeInput?.addEventListener('input', () => {
    els.joinCodeInput.value = els.joinCodeInput.value.replace(/[^a-zA-Z]/g, '').toUpperCase();
  });

  els.startBotBtn?.addEventListener('click', startBotGame);
  els.startLocalBtn?.addEventListener('click', startLocalGame);

  // Board pointer events (click, drag-and-drop & premoves)
  els.board?.addEventListener('contextmenu', (e) => e.preventDefault());
  els.board?.addEventListener('pointerdown', onBoardPointerDown);
  els.board?.addEventListener('pointermove', onBoardPointerMove);
  els.board?.addEventListener('pointerup', onBoardPointerUp);
  els.board?.addEventListener('pointercancel', onBoardPointerUp);

  // Dismiss promotion modal if clicking backdrop
  els.promoModal?.addEventListener('click', (e) => {
    if (e.target === els.promoModal) {
      state.pendingPromotion = null;
      els.promoModal.classList.add('hidden');
    }
  });

  // Sidebar controls
  els.copyCodeBtn?.addEventListener('click', () => {
    if (state.roomCode) copyText(state.roomCode, els.copyCodeBtn, 'Copy Code');
  });
  els.copyLinkBtn?.addEventListener('click', () => {
    if (state.roomCode) {
      const link = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(state.roomCode)}`;
      copyText(link, els.copyLinkBtn, 'Copy Link');
    }
  });

  els.flipBtn?.addEventListener('click', () => {
    state.orientation = state.orientation === 'w' ? 'b' : 'w';
    renderAll();
  });
  els.takebackBtn?.addEventListener('click', handleTakeback);
  els.offerDrawBtn?.addEventListener('click', () => sendOnlineAction('offer_draw'));
  els.acceptDrawBtn?.addEventListener('click', () => sendOnlineAction('accept_draw'));
  els.declineDrawBtn?.addEventListener('click', () => sendOnlineAction('decline_draw'));
  els.resignBtn?.addEventListener('click', handleResign);
  els.rematchBtn?.addEventListener('click', handleRematchOrNew);

  // Auto-join room from ?room=XXXX invite link
  const params = new URLSearchParams(window.location.search);
  const roomParam = params.get('room');
  if (roomParam && roomParam.trim().length === 4) {
    const code = roomParam.trim().toUpperCase();
    if (els.joinCodeInput) els.joinCodeInput.value = code;
    if (ONLINE_ENABLED) {
      joinOnlineRoom(code);
    }
  }
}

init();
