// Media Sync – frontend client (bento layout, QR, manual sync only)

const API = location.origin;
const CHANNELS = ["FL", "FR", "FC", "BL", "BR", "SL", "SR"];

// Inline SVG glyphs used by the format badges. Both use `currentColor` so the
// text color of the badge bleeds into the icon and the glow stays themed.
const DOLBY_GLYPH = `<svg viewBox="0 0 24 24" aria-hidden="true" class="w-3.5 h-3.5"><path fill="currentColor" d="M24 20.352V3.648H0v16.704h24zM18.433 5.806h2.736v12.387h-2.736c-2.839 0-5.214-2.767-5.214-6.194s2.375-6.193 5.214-6.193zm-15.602 0h2.736c2.839 0 5.214 2.767 5.214 6.194s-2.374 6.194-5.214 6.194H2.831V5.806z"/></svg>`;
const LOSSLESS_GLYPH = `<svg viewBox="0 0 15 9" aria-hidden="true" class="w-5 h-3"><path fill="currentColor" d="M8.184,0.35C9.944,0.35 10.703,3.296 11.338,5.238C11.673,3.842 11.497,3.542 11.857,3.542C11.99,3.542 12.126,3.633 12.126,3.798C12.126,3.809 12.123,3.839 12.117,3.883L12.091,4.058C12.02,4.522 11.845,5.494 11.654,6.144C13.198,10.191 14.345,4.861 14.474,3.772C14.493,3.615 14.612,3.542 14.731,3.542C14.891,3.542 15.022,3.662 14.997,3.843C14.72,5.605 14.295,8.35 12.547,8.35C11.582,8.35 11.04,7.595 10.611,6.73C9.54,4.626 9.047,1.093 7.997,1.093C7.66,1.093 7.411,1.444 7.394,1.444C7.362,1.444 7.337,1.301 7.023,0.909C7.322,0.567 7.734,0.35 8.184,0.35ZM2.458,0.354C5.211,0.354 5.456,7.618 7.014,7.618C7.197,7.618 7.394,7.507 7.61,7.256C7.729,7.458 7.851,7.638 7.978,7.796C7.667,8.151 7.28,8.35 6.795,8.35C5.054,8.349 4.306,5.434 3.663,3.466C3.511,4.097 3.432,4.669 3.402,4.925C3.382,5.088 3.263,5.163 3.143,5.163C3.009,5.163 2.874,5.071 2.874,4.908L2.874,4.908L2.877,4.87C2.966,4.223 3.146,3.243 3.347,2.56C3.079,1.858 2.745,1.091 2.252,1.091C1.257,1.091 0.687,3.591 0.527,4.925C0.508,5.088 0.388,5.163 0.268,5.163C0.135,5.163 0,5.071 0,4.908C0,4.896 0.001,4.883 0.002,4.87C0.283,2.836 0.808,0.354 2.458,0.354ZM5.315,0.35C5.809,0.35 6.339,0.608 6.797,1.211C6.822,1.241 7.078,1.639 7.159,1.777C8.277,3.802 8.818,7.627 9.881,7.627C10.065,7.627 10.264,7.513 10.484,7.256C10.604,7.458 10.726,7.638 10.852,7.796C10.542,8.15 10.155,8.35 9.67,8.35C6.933,8.349 6.636,1.09 5.128,1.09C4.788,1.09 4.536,1.444 4.519,1.444C4.487,1.444 4.462,1.301 4.148,0.909C4.455,0.558 4.87,0.35 5.315,0.35Z"/></svg>`;

// ---------- icon set ----------
// All icons inherit `currentColor`, so each button picks its own tint via
// its Tailwind text-* class. Switching `stroke` icons (download / close) and
// `fill` icons (play / pause / restart / sync / upload / stop) accordingly.
const ICONS = {
  play: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M20.4086 9.35258C22.5305 10.5065 22.5305 13.4935 20.4086 14.6474L7.59662 21.6145C5.53435 22.736 3 21.2763 3 18.9671L3 5.0329C3 2.72368 5.53435 1.26402 7.59661 2.38548L20.4086 9.35258Z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="M5.948 1.25H6.052C6.95048 1.24997 7.6997 1.24995 8.29448 1.32991C8.92228 1.41432 9.48908 1.59999 9.94455 2.05546C10.4 2.51093 10.5857 3.07773 10.6701 3.70552C10.7501 4.30031 10.75 5.04953 10.75 5.94801V18.052C10.75 18.9505 10.7501 19.6997 10.6701 20.2945C10.5857 20.9223 10.4 21.4891 9.94455 21.9445C9.48908 22.4 8.92228 22.5857 8.29448 22.6701C7.6997 22.7501 6.95048 22.75 6.052 22.75H5.94801C5.04953 22.75 4.30031 22.7501 3.70552 22.6701C3.07773 22.5857 2.51093 22.4 2.05546 21.9445C1.59999 21.4891 1.41432 20.9223 1.32991 20.2945C1.24995 19.6997 1.24997 18.9505 1.25 18.052V5.948C1.24997 5.04952 1.24995 4.3003 1.32991 3.70552C1.41432 3.07773 1.59999 2.51093 2.05546 2.05546C2.51093 1.59999 3.07773 1.41432 3.70552 1.32991C4.3003 1.24995 5.04952 1.24997 5.948 1.25ZM3.90539 2.81654C3.44393 2.87858 3.24644 2.9858 3.11612 3.11612C2.9858 3.24644 2.87858 3.44393 2.81654 3.90539C2.7516 4.38843 2.75 5.03599 2.75 6V18C2.75 18.964 2.7516 19.6116 2.81654 20.0946C2.87858 20.5561 2.9858 20.7536 3.11612 20.8839C3.24644 21.0142 3.44393 21.1214 3.90539 21.1835C4.38843 21.2484 5.03599 21.25 6 21.25C6.96401 21.25 7.61157 21.2484 8.09461 21.1835C8.55607 21.1214 8.75357 21.0142 8.88389 20.8839C9.0142 20.7536 9.12143 20.5561 9.18347 20.0946C9.24841 19.6116 9.25 18.964 9.25 18V6C9.25 5.03599 9.24841 4.38843 9.18347 3.90539C9.12143 3.44393 9.0142 3.24644 8.88389 3.11612C8.75357 2.9858 8.55607 2.87858 8.09461 2.81654C7.61157 2.7516 6.96401 2.75 6 2.75C5.03599 2.75 4.38843 2.7516 3.90539 2.81654ZM17.948 1.25H18.052C18.9505 1.24997 19.6997 1.24995 20.2945 1.32991C20.9223 1.41432 21.4891 1.59999 21.9445 2.05546C22.4 2.51093 22.5857 3.07773 22.6701 3.70552C22.7501 4.30031 22.75 5.04953 22.75 5.94801V18.052C22.75 18.9505 22.7501 19.6997 22.6701 20.2945C22.5857 20.9223 22.4 21.4891 21.9445 21.9445C21.4891 22.4 20.9223 22.5857 20.2945 22.6701C19.6997 22.7501 18.9505 22.75 18.052 22.75H17.948C17.0495 22.75 16.3003 22.7501 15.7055 22.6701C15.0777 22.5857 14.5109 22.4 14.0555 21.9445C13.6 21.4891 13.4143 20.9223 13.3299 20.2945C13.2499 19.6997 13.25 18.9505 13.25 18.052V5.94801C13.25 5.04953 13.2499 4.30031 13.3299 3.70552C13.4143 3.07773 13.6 2.51093 14.0555 2.05546C14.5109 1.59999 15.0777 1.41432 15.7055 1.32991C16.3003 1.24995 17.0495 1.24997 17.948 1.25ZM15.9054 2.81654C15.4439 2.87858 15.2464 2.9858 15.1161 3.11612C14.9858 3.24644 14.8786 3.44393 14.8165 3.90539C14.7516 4.38843 14.75 5.03599 14.75 6V18C14.75 18.964 14.7516 19.6116 14.8165 20.0946C14.8786 20.5561 14.9858 20.7536 15.1161 20.8839C15.2464 21.0142 15.4439 21.1214 15.9054 21.1835C16.3884 21.2484 17.036 21.25 18 21.25C18.964 21.25 19.6116 21.2484 20.0946 21.1835C20.5561 21.1214 20.7536 21.0142 20.8839 20.8839C21.0142 20.7536 21.1214 20.5561 21.1835 20.0946C21.2484 19.6116 21.25 18.964 21.25 18V6C21.25 5.03599 21.2484 4.38843 21.1835 3.90539C21.1214 3.44393 21.0142 3.24644 20.8839 3.11612C20.7536 2.9858 20.5561 2.87858 20.0946 2.81654C19.6116 2.7516 18.964 2.75 18 2.75C17.036 2.75 16.3884 2.7516 15.9054 2.81654Z"/></svg>`,
  restart: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M18.2577 3.50828C18.538 3.62437 18.7207 3.89785 18.7207 4.20119V8.44383C18.7207 8.85805 18.3849 9.19383 17.9707 9.19383H13.728C13.4247 9.19383 13.1512 9.0111 13.0351 8.73085C12.9191 8.45059 12.9832 8.128 13.1977 7.9135L14.8007 6.3105C12.1674 5.20912 9.01606 5.7309 6.87348 7.87348C4.04217 10.7048 4.04217 15.2952 6.87348 18.1265C9.70478 20.9578 14.2952 20.9578 17.1265 18.1265C18.7727 16.4803 19.4622 14.2401 19.1935 12.0937C19.142 11.6827 19.4335 11.3078 19.8445 11.2563C20.2555 11.2049 20.6304 11.4963 20.6819 11.9073C21.0057 14.4934 20.1746 17.1997 18.1872 19.1872C14.7701 22.6043 9.2299 22.6043 5.81282 19.1872C2.39573 15.7701 2.39573 10.2299 5.81282 6.81282C8.55119 4.07444 12.6515 3.5312 15.9309 5.18028L17.4404 3.67086C17.6549 3.45637 17.9774 3.3922 18.2577 3.50828Z"/></svg>`,
  sync: `<svg viewBox="-3 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="M9.427 5.01281L10.7071 6.29289C11.0976 6.68342 11.0976 7.31658 10.7071 7.70711C10.3166 8.09763 9.6834 8.09763 9.2929 7.70711L6.29289 4.70711C5.90237 4.31658 5.90237 3.68342 6.29289 3.29289L9.2929 0.292893C9.6834 -0.0976311 10.3166 -0.0976311 10.7071 0.292893C11.0976 0.683418 11.0976 1.31658 10.7071 1.70711L9.4053 3.00896C14.1877 3.22089 18 7.16525 18 12C18 14.3981 17.0565 16.6496 15.4053 18.3224C15.0173 18.7154 14.3841 18.7195 13.9911 18.3315C13.598 17.9436 13.5939 17.3104 13.9819 16.9174C15.2673 15.6152 16 13.8668 16 12C16 8.2774 13.0942 5.23349 9.427 5.01281zM8.5947 20.991C3.81226 20.7791 0 16.8348 0 12C0 9.59706 0.94734 7.34135 2.60451 5.66773C2.9931 5.27528 3.62625 5.27215 4.0187 5.66074C4.41115 6.04933 4.41428 6.68249 4.02569 7.07494C2.73567 8.37777 2 10.1295 2 12C2 15.7226 4.90584 18.7665 8.573 18.9872L7.2929 17.7071C6.90237 17.3166 6.90237 16.6834 7.2929 16.2929C7.6834 15.9024 8.3166 15.9024 8.7071 16.2929L11.7071 19.2929C12.0976 19.6834 12.0976 20.3166 11.7071 20.7071L8.7071 23.7071C8.3166 24.0976 7.6834 24.0976 7.2929 23.7071C6.90237 23.3166 6.90237 22.6834 7.2929 22.2929L8.5947 20.991z"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 15C3 17.8284 3 19.2426 3.87868 20.1213C4.75736 21 6.17157 21 9 21H15C17.8284 21 19.2426 21 20.1213 20.1213C21 19.2426 21 17.8284 21 15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 3V16M12 16L16 11.625M12 16L8 11.625" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="M12 1.25C12.2189 1.25 12.427 1.34567 12.5694 1.51191L15.5694 5.01191C15.839 5.3264 15.8026 5.79988 15.4881 6.06944C15.1736 6.33901 14.7001 6.30259 14.4306 5.98809L12.75 4.02744L12.75 15C12.75 15.4142 12.4142 15.75 12 15.75C11.5858 15.75 11.25 15.4142 11.25 15L11.25 4.02744L9.56944 5.98809C9.29988 6.30259 8.8264 6.33901 8.51191 6.06944C8.19741 5.79988 8.16099 5.3264 8.43056 5.01191L11.4306 1.51191C11.573 1.34567 11.7811 1.25 12 1.25ZM6.99583 8.25196C7.41003 8.24966 7.74768 8.58357 7.74999 8.99778C7.7523 9.41198 7.41838 9.74963 7.00418 9.75194C5.91068 9.75803 5.1356 9.78642 4.54735 9.89448C3.98054 9.99859 3.65246 10.1658 3.40901 10.4092C3.13225 10.686 2.9518 11.0746 2.85315 11.8083C2.75159 12.5637 2.75 13.5648 2.75 15.0002V16.0002C2.75 17.4356 2.75159 18.4367 2.85315 19.1921C2.9518 19.9259 3.13225 20.3144 3.40901 20.5912C3.68577 20.868 4.07434 21.0484 4.80812 21.1471C5.56347 21.2486 6.56458 21.2502 8 21.2502H16C17.4354 21.2502 18.4365 21.2486 19.1919 21.1471C19.9257 21.0484 20.3142 20.868 20.591 20.5912C20.8678 20.3144 21.0482 19.9259 21.1469 19.1921C21.2484 18.4367 21.25 17.4356 21.25 16.0002V15.0002C21.25 13.5648 21.2484 12.5637 21.1469 11.8083C21.0482 11.0746 20.8678 10.686 20.591 10.4092C20.3475 10.1658 20.0195 9.99859 19.4527 9.89448C18.8644 9.78642 18.0893 9.75803 16.9958 9.75194C16.5816 9.74963 16.2477 9.41198 16.25 8.99778C16.2523 8.58357 16.59 8.24966 17.0042 8.25196C18.0857 8.25798 18.9871 8.28387 19.7236 8.41916C20.4816 8.55839 21.1267 8.82363 21.6517 9.34856C22.2536 9.95048 22.5125 10.7084 22.6335 11.6085C22.75 12.4754 22.75 13.5778 22.75 14.9453V16.0551C22.75 17.4227 22.75 18.525 22.6335 19.392C22.5125 20.2921 22.2536 21.0499 21.6517 21.6519C21.0497 22.2538 20.2919 22.5127 19.3918 22.6337C18.5248 22.7503 17.4225 22.7502 16.0549 22.7502H7.94513C6.57754 22.7502 5.47522 22.7503 4.60825 22.6337C3.70814 22.5127 2.95027 22.2538 2.34835 21.6519C1.74643 21.0499 1.48754 20.2921 1.36652 19.392C1.24996 18.525 1.24998 17.4227 1.25 16.0551V14.9453C1.24998 13.5777 1.24996 12.4754 1.36652 11.6085C1.48754 10.7084 1.74643 9.95048 2.34835 9.34856C2.87328 8.82363 3.51835 8.55839 4.27635 8.41916C5.01291 8.28386 5.9143 8.25798 6.99583 8.25196Z"/></svg>`,
  stop: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  volume: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 9v6h4l5 4V5l-5 4H5zM17 8.5a4 4 0 0 1 0 7M20 5.5a8 8 0 0 1 0 13"/></svg>`,
  mute: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 9v6h4l5 4V5l-5 4H5zM17 9l5 6M22 9l-5 6"/></svg>`,
};

function icon(name, sizeClass = "w-4 h-4", extraClass = "") {
  if (!ICONS[name]) return null;
  const wrap = document.createElement("div");
  wrap.innerHTML = ICONS[name].trim();
  const svg = wrap.firstElementChild;
  if (svg) {
    svg.setAttribute("class", `${sizeClass} inline-block shrink-0 ${extraClass}`.trim());
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
  }
  return svg;
}

// ---------- tiny helpers ----------
const $ = (s) => document.querySelector(s);
function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "html") e.innerHTML = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2).toLowerCase(), v);
    else e.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}
function svgEl(svgString) {
  const div = document.createElement("div");
  div.innerHTML = svgString.trim();
  return div.firstChild;
}
const fmtTime = (s) => {
  if (!isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, "0")}`;
};
const uuid = () =>
  (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36))
    .replace(/-/g, "").slice(0, 12);

// ---------- persistent identity ----------
const LS_SESSION = "mediasync.session.v2";
const LS_NAME = "mediasync.name";
const LS_DEVID = "mediasync.deviceId";

// iOS Safari private mode and some content-blockers make localStorage throw.
// Fall back to an in-memory map so the app stays alive.
const _memStore = Object.create(null);
function lsGet(k) {
  try { const v = localStorage.getItem(k); if (v !== null) return v; } catch {}
  return _memStore[k] ?? null;
}
function lsSet(k, v) {
  try { localStorage.setItem(k, v); } catch {}
  _memStore[k] = v;
}
function lsRemove(k) {
  try { localStorage.removeItem(k); } catch {}
  delete _memStore[k];
}

function ensureDeviceId() {
  let id = lsGet(LS_DEVID);
  if (!id) { id = uuid(); lsSet(LS_DEVID, id); }
  return id;
}

// ---------- state ----------
const state = {
  view: "landing",
  room: null,
  deviceId: ensureDeviceId(),
  role: null,
  channel: 0,
  devices: [],
  library: [],
  cache: { files: 0, size_bytes: 0 },
  playback: { filename: null, paused: true, duration: 0, offset: 0, start_at: null },
  timeOffset: 0,
  rtt: 0,
  ws: null,
  wsReady: false,
  wsAttempts: 0,
  wsLastOpenedAt: 0,
  connecting: false,
  audioUnlocked: false,
  audioEnabled: false,    // gate for play() calls. Defaults OFF on every page
                          // load so a refreshed iOS tab can't be denied autoplay
                          // mid-resume. Flipped ON by the Create/Join button
                          // (which is a fresh user gesture) or by tapping the
                          // Audio banner.
  audioCtx: null,
  playerCurrent: 0,
  toast: null,
  prefillCode: null,        // from ?join=CODE
  scannerOpen: false,
  qrOpen: false,
};

function saveSession() {
  if (!state.room) { lsRemove(LS_SESSION); return; }
  lsSet(LS_SESSION, JSON.stringify({
    room: state.room, deviceId: state.deviceId, channel: state.channel,
  }));
}
function loadSession() {
  try { return JSON.parse(lsGet(LS_SESSION) || "null"); } catch { return null; }
}

// ---------- REST ----------
async function api(path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (state.room?.code) headers["X-Room"] = state.room.code;
  if (state.room?.owner_token) headers["X-Owner-Token"] = state.room.owner_token;
  if (opts.body && !(opts.body instanceof FormData) && typeof opts.body !== "string") {
    headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(opts.body);
  }
  const res = await fetch(API + path, { ...opts, headers });
  if (!res.ok) {
    let msg = res.statusText;
    try { const j = await res.json(); msg = j.detail || msg; } catch {}
    throw new Error(`${res.status} ${msg}`);
  }
  const ct = res.headers.get("content-type") || "";
  return ct.includes("json") ? res.json() : res;
}

// ---------- clock sync ----------
// `syncClock` is the heavy 7-probe handshake used at join time.
// `quickClockSync` is a fast 4-probe refresh that runs in parallel with audio
// buffering on every `play` event, so each scheduled start uses a freshly
// measured server↔client offset (eliminates drift that built up since join).
async function probeOnce() {
  const t0 = performance.now();
  const { t } = await fetch(API + "/api/time", { cache: "no-store" }).then((r) => r.json());
  const t1 = performance.now();
  const rtt = (t1 - t0) / 1000;
  return { offset: t + rtt / 2 - Date.now() / 1000, rtt };
}

function digestSamples(samples) {
  if (!samples.length) return null;
  // Cronos-style: keep the lowest-RTT half (least asymmetry), then take median.
  samples.sort((a, b) => a.rtt - b.rtt);
  const keep = samples.slice(0, Math.max(2, Math.ceil(samples.length / 2)));
  keep.sort((a, b) => a.offset - b.offset);
  return keep[Math.floor(keep.length / 2)];
}

async function syncClock() {
  const samples = [];
  for (let i = 0; i < 7; i++) {
    try { samples.push(await probeOnce()); } catch {}
    await new Promise((r) => setTimeout(r, 60));
  }
  const best = digestSamples(samples);
  if (best) { state.timeOffset = best.offset; state.rtt = best.rtt; }
}

async function quickClockSync() {
  const samples = [];
  for (let i = 0; i < 4; i++) {
    try { samples.push(await probeOnce()); } catch {}
    await new Promise((r) => setTimeout(r, 40));
  }
  const best = digestSamples(samples);
  if (!best) return;
  // Heavier weight than the passive ping/pong EWMA — this fires when accuracy
  // matters most (right before scheduling a play).
  state.timeOffset = state.timeOffset * 0.2 + best.offset * 0.8;
  state.rtt = best.rtt;
}

const serverNow = () => Date.now() / 1000 + state.timeOffset;

// ---------- audio unlock (iOS / Safari autoplay) ----------
// MUST be fully synchronous from the user-gesture's perspective. iOS Safari
// returns a Promise from AudioContext.resume() and <audio>.play() that
// occasionally never settles — `await`ing either of them deadlocks the whole
// onclick handler and the Create/Join fetch is never sent. So: kick off both
// calls inside the gesture, then return immediately. Fire-and-forget.
function unlockAudio() {
  if (state.audioUnlocked) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!state.audioCtx && Ctx) state.audioCtx = new Ctx();
    try { state.audioCtx?.resume?.()?.catch(() => {}); } catch {}
    const p = $("#player");
    if (p) {
      p.muted = true;
      p.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=";
      const pp = p.play();
      if (pp && typeof pp.then === "function") {
        pp.then(() => { try { p.pause(); p.removeAttribute("src"); p.load(); p.muted = false; } catch {} },
                () => { try { p.muted = false; p.removeAttribute("src"); p.load(); } catch {} });
      }
    }
    state.audioUnlocked = true;
  } catch (e) {
    console.warn("audio unlock failed", e);
  }
}

// ---------- scheduled playback ----------
const player = () => $("#player");
let playToken = 0;

// Always rebuild the URL with a cache-buster so every `play` event forces a
// fresh load — this is what the original backend.py-paired frontend did, and
// it eliminates the "owner starts immediately from cached element, others
// have to load" desync on Restart / replay.
// Encode each path segment so subfolder paths like "sample/song3.wav"
// survive the trip to the server intact — encodeURIComponent on the whole
// string would turn the "/" into "%2F", which some hosts treat as suspect.
function encodePath(p) {
  return String(p).split("/").map(encodeURIComponent).join("/");
}

function streamUrl(filename, channel) {
  return `${API}/api/media/stream/${encodePath(filename)}?channel=${channel}&_t=${Date.now()}`;
}

async function loadTrack(filename, channel) {
  const p = player();
  // Pause + reset first so an already-playing element doesn't keep emitting
  // audio while we re-point its src and seek.
  try { p.pause(); } catch {}
  p.src = streamUrl(filename, channel);
  p.preload = "auto";
  p.load();
  await new Promise((resolve) => {
    const ok = () => { cleanup(); resolve(); };
    const cleanup = () => {
      p.removeEventListener("canplay", ok);
      p.removeEventListener("error", ok);
    };
    // canplay fires when readyState >= 3 (HAVE_FUTURE_DATA) — same threshold
    // the original implementation polled for.
    p.addEventListener("canplay", ok, { once: true });
    p.addEventListener("error", ok, { once: true });
    setTimeout(ok, 8000);  // hard fallback so we never deadlock
  });
}

async function handlePlay(msg) {
  const myToken = ++playToken;
  const { filename, channel, start_at, offset, paused } = msg;
  if (!filename) return;

  await loadTrack(filename, channel);
  if (myToken !== playToken) return;

  // Seek AFTER the pause+load in loadTrack so the element is paused when we
  // change currentTime — prevents the "instant play from cache" bug where
  // setting currentTime on an already-playing element seeks and keeps going.
  try { player().currentTime = Math.max(0, offset || 0); } catch {}

  if (paused || start_at == null) return;
  // Audio explicitly disabled by user (or fresh page load before re-tap).
  // Track state silently; the toggle will re-trigger handlePlay when armed.
  if (!state.audioEnabled) return;

  const delaySec = Math.max(0, start_at - serverNow());
  const target = performance.now() + delaySec * 1000;

  // Same waiter shape the original used: coarse setTimeout until close, then
  // requestAnimationFrame for the final tail.
  const tick = () => {
    if (myToken !== playToken) return;
    const diff = target - performance.now();
    if (diff <= 0) {
      const pp = player().play();
      if (pp && typeof pp.then === "function") {
        pp.catch(() => {
          // iOS denied autoplay (rare after a successful unlock, but happens
          // on backgrounded tabs). Flip the toggle so the user can recover.
          state.audioEnabled = false;
          toast("Tap “Enable audio” to allow playback");
          render();
        });
      }
      return;
    }
    if (diff > 50) setTimeout(tick, 10);
    else requestAnimationFrame(tick);
  };
  tick();
}

function handlePause() { playToken++; player().pause(); }
function handleStop() { playToken++; player().pause(); player().removeAttribute("src"); player().load(); }

// User-facing toggle. The OFF state is what a refreshed iOS tab lands in
// (no gesture yet → autoplay denied), and the ON tap is the gesture that
// unlocks audio AND re-runs handlePlay so we catch up to the live position.
function toggleAudio() {
  if (state.audioEnabled) {
    state.audioEnabled = false;
    try { player().pause(); } catch {}
    render();
    return;
  }
  // This call IS the user gesture iOS needs.
  unlockAudio();
  state.audioEnabled = true;
  const p = state.playback;
  if (p && !p.paused && p.filename && p.start_at) {
    handlePlay({
      filename: p.filename,
      channel: state.channel,
      start_at: p.start_at,
      offset: p.offset,
      duration: p.duration,
      paused: false,
    });
  }
  render();
}

// ---------- WS ----------
function connectWS() {
  if (!state.room) return;
  if (state.connecting) return;
  if (state.ws && (state.ws.readyState === 0 || state.ws.readyState === 1)) return;

  state.connecting = true;

  const proto = location.protocol === "https:" ? "wss" : "ws";
  const params = new URLSearchParams({
    room: state.room.code,
    name: lsGet(LS_NAME) || "Device",
    device_id: state.deviceId,
  });
  if (state.room.owner_token) params.set("owner_token", state.room.owner_token);

  const ws = new WebSocket(`${proto}://${location.host}/ws?${params}`);
  state.ws = ws;
  state.wsReady = false;
  state.wsLastOpenedAt = performance.now();

  ws.onopen = () => {
    state.wsReady = true;
    state.wsAttempts = 0;
    state.connecting = false;
    render();
  };
  ws.onerror = () => {};
  ws.onclose = (ev) => {
    const wasReady = state.wsReady;
    state.wsReady = false;
    state.connecting = false;
    state.ws = null;
    if (ev.code === 4404) { leaveRoom(); toast("Room not found"); return; }
    if (ev.code === 4403) { leaveRoom(); toast("Removed by owner"); return; }
    if (!state.room) return;
    if (ev.code === 4000) return; // replaced by newer socket
    const base = wasReady ? 400 : 1200;
    const delay = Math.min(15000, base * 2 ** state.wsAttempts++);
    setTimeout(connectWS, delay);
    render();
  };
  ws.onmessage = (e) => {
    let msg;
    try { msg = JSON.parse(e.data); } catch { return; }
    handleWSMessage(msg);
  };
}

function handleWSMessage(msg) {
  switch (msg.type) {
    case "welcome":
      state.deviceId = msg.device_id;
      state.role = msg.role;
      state.channel = msg.channel ?? 0;
      // Clear stale owner token if the server didn't accept us as owner.
      if (msg.role !== "owner" && state.room?.owner_token) {
        delete state.room.owner_token;
      }
      saveSession();
      render();
      break;
    case "room_update": {
      const r = msg.room || {};
      state.devices = r.devices || [];
      state.playback = r.playback || state.playback;
      const me = state.devices.find((d) => d.device_id === state.deviceId);
      if (me) state.channel = me.channel;
      render();
      break;
    }
    case "ownership_granted":
      if (!state.room) break;
      state.room.owner_token = msg.owner_token;
      state.role = "owner";
      saveSession();
      toast("You are now the room owner");
      refreshLibrary();
      render();
      break;
    case "play":
      state.playback = {
        filename: msg.filename,
        start_at: msg.start_at,
        offset: msg.offset || 0,
        duration: msg.duration || state.playback.duration || 0,
        paused: !!msg.paused,
      };
      handlePlay(msg);
      render();
      break;
    case "pause":
      state.playback = { ...state.playback, paused: true, paused_at: msg.at };
      handlePause();
      render();
      break;
    case "stop":
      state.playback = { filename: null, paused: true, duration: 0, offset: 0, start_at: null };
      handleStop();
      render();
      break;
    case "pong":
      // Passive measurement only — does not touch active playback.
      if (msg.t_client && msg.t_server) {
        const rtt = Date.now() / 1000 - msg.t_client;
        const offset = msg.t_server + rtt / 2 - Date.now() / 1000;
        state.timeOffset = state.timeOffset * 0.9 + offset * 0.1;
      }
      break;
    case "kicked":
      toast(msg.reason || "Removed by owner");
      setTimeout(() => leaveRoom(), 800);
      break;
    case "error":
      toast(msg.message || "error");
      break;
  }
}

// Heartbeat: pings, progress-bar tick. NO automatic drift snapping.
setInterval(() => {
  if (state.ws?.readyState === 1) {
    state.ws.send(JSON.stringify({ type: "ping", t: Date.now() / 1000 }));
  }
  if (state.view === "room" && state.playback.filename && !state.playback.paused) {
    updateProgress();
  }
}, 3000);

// ---------- toast ----------
function toast(text, ms = 2400) {
  state.toast = text;
  render();
  setTimeout(() => { if (state.toast === text) { state.toast = null; render(); } }, ms);
}

// ---------- views ----------
function render() {
  const root = $("#app");
  root.innerHTML = "";
  root.appendChild(state.view === "room" ? Room() : Landing());
  if (state.qrOpen) root.appendChild(QRModal());
  if (state.scannerOpen) root.appendChild(ScannerModal());
  if (state.toast) root.appendChild(Toast(state.toast));
}

function Toast(text) {
  return el("div", {
    class: "fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-800 border border-slate-700 px-4 py-2 rounded-full text-sm shadow-lg z-50",
  }, text);
}

// ---- Landing ----
function Landing() {
  return el("div", {
    class: "min-h-screen flex items-center justify-center p-4 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),1rem)]",
  },
    el("div", { class: "w-full max-w-md space-y-5" },
      el("div", { class: "text-center space-y-1 mb-2" },
        el("h1", { class: "text-3xl md:text-4xl font-bold tracking-tight bg-gradient-to-r from-cyan-300 to-emerald-300 bg-clip-text text-transparent" }, "Media Sync"),
        el("p", { class: "text-slate-400 text-sm" }, "Synchronized multi-device audio"),
      ),
      el("div", { class: "bg-slate-900 rounded-2xl p-5 space-y-3 border border-slate-800 shadow-xl" },
        el("h2", { class: "font-semibold" }, "Create a room"),
        el("input", {
          id: "create-name", placeholder: "Room name (e.g. Living Room)", maxlength: "64",
          class: "w-full bg-slate-800 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 ring-cyan-500 border border-slate-700",
        }),
        el("button", {
          id: "btn-create",
          class: "w-full bg-cyan-500 hover:bg-cyan-400 active:scale-[.98] text-slate-950 font-semibold rounded-lg py-2.5 transition disabled:opacity-50 disabled:pointer-events-none",
          onclick: onCreate,
        }, "Create room"),
      ),
      el("div", { class: "bg-slate-900 rounded-2xl p-5 space-y-3 border border-slate-800 shadow-xl" },
        el("h2", { class: "font-semibold flex items-center justify-between" },
          "Join a room",
          el("button", {
            class: "text-xs px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 hover:border-emerald-500/60 text-emerald-300 inline-flex items-center gap-1.5",
            onclick: openScanner,
          },
            (() => {
              // Tiny QR/viewfinder mark — four L-shaped corners.
              const w = document.createElement("div");
              w.innerHTML = `<svg viewBox="0 0 24 24" fill="none" class="w-3.5 h-3.5 inline-block shrink-0"><path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3"/></svg>`;
              return w.firstElementChild;
            })(),
            el("span", {}, "Scan QR"),
          ),
        ),
        el("input", {
          id: "join-code", placeholder: "ROOM CODE", maxlength: "6", autocapitalize: "characters",
          value: state.prefillCode || "",
          class: "w-full bg-slate-800 rounded-lg px-3 py-2.5 text-center uppercase tracking-[.4em] font-mono outline-none focus:ring-2 ring-emerald-500 border border-slate-700",
        }),
        el("input", {
          id: "join-name", placeholder: "Your device name", maxlength: "64",
          value: lsGet(LS_NAME) || "",
          class: "w-full bg-slate-800 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 ring-emerald-500 border border-slate-700",
        }),
        el("button", {
          id: "btn-join",
          class: "w-full bg-emerald-500 hover:bg-emerald-400 active:scale-[.98] text-slate-950 font-semibold rounded-lg py-2.5 transition disabled:opacity-50 disabled:pointer-events-none",
          onclick: onJoin,
        }, "Join room"),
      ),
    ));
}

async function onCreate() {
  if (state.connecting) return;
  const btn = document.getElementById("btn-create");
  if (btn) btn.disabled = true;
  const name = $("#create-name")?.value.trim() || "My Room";
  unlockAudio(); // synchronous, never await
  state.audioEnabled = true;
  try {
    const res = await fetch(API + "/api/rooms", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    }).then((r) => r.json());
    state.room = { code: res.code, name: res.name, owner_token: res.owner_token };
    lsSet(LS_NAME, "Owner");
    state.view = "room";
    saveSession();
    await syncClock();
    connectWS();
    refreshLibrary();
    render();
  } catch (e) {
    toast("Create failed: " + e.message);
    if (btn) btn.disabled = false;
  }
}

async function onJoin() {
  if (state.connecting) return;
  const btn = document.getElementById("btn-join");
  if (btn) btn.disabled = true;
  const code = $("#join-code")?.value.trim().toUpperCase() || "";
  const name = $("#join-name")?.value.trim() || "Device";
  if (!/^[A-Z0-9]{4,8}$/.test(code)) {
    if (btn) btn.disabled = false;
    return toast("Enter a valid code");
  }
  unlockAudio(); // synchronous, never await
  state.audioEnabled = true;
  try {
    const r = await fetch(API + "/api/rooms/" + encodeURIComponent(code))
      .then((res) => (res.ok ? res.json() : null));
    if (!r) { if (btn) btn.disabled = false; return toast("Room not found"); }
    state.room = { code: r.code, name: r.name };
    lsSet(LS_NAME, name);
    state.view = "room";
    state.prefillCode = null;
    saveSession();
    await syncClock();
    connectWS();
    refreshLibrary();
    render();
  } catch (e) {
    toast("Join failed: " + e.message);
    if (btn) btn.disabled = false;
  }
}

// ---- Room (bento) ----
function Room() {
  const isOwner = state.role === "owner";
  return el("div", {
    class:
      "min-h-screen w-full mx-auto max-w-[1500px] " +
      "px-3 md:px-6 lg:px-8 " +
      "pt-[max(env(safe-area-inset-top),0.75rem)] " +
      "pb-[max(env(safe-area-inset-bottom),0.75rem)] " +
      "space-y-3 md:space-y-4",
  },
    Header(),
    AudioBanner(),
    el("div", {
      class: "grid gap-3 md:gap-4 grid-cols-1 md:grid-cols-6 lg:grid-cols-12 auto-rows-min",
    },
      Card({ span: "md:col-span-4 lg:col-span-8" }, NowPlayingBody()),
      Card({ span: "md:col-span-2 lg:col-span-4", title: "Your channel" }, ChannelPickerBody()),
      isOwner ? Card({ span: "md:col-span-6 lg:col-span-8", title: "Controls" }, ControlsBody()) : null,
      Card({
        span: isOwner ? "md:col-span-6 lg:col-span-4" : "md:col-span-6 lg:col-span-12",
        title: `Devices (${state.devices.length})`,
      }, DevicesBody()),
      isOwner ? Card({
        span: "md:col-span-6 lg:col-span-8",
        title: `Library (${state.library.length})`,
        action: el("button", { class: "text-xs text-cyan-400 hover:text-cyan-300", onclick: refreshLibrary }, "Refresh"),
      }, LibraryBody()) : null,
      isOwner ? Card({
        span: "md:col-span-6 lg:col-span-4",
        title: "Invite",
        action: el("button", { class: "text-xs text-cyan-400 hover:text-cyan-300", onclick: () => { state.qrOpen = true; render(); } }, "Enlarge"),
      }, InviteBody()) : null,
      isOwner ? Card({ span: "md:col-span-6 lg:col-span-8", title: "Upload" }, UploadBody()) : null,
      isOwner ? Card({
        span: "md:col-span-6 lg:col-span-4",
        title: `Storage (${state.cache?.files || 0} files)`,
        action: el("button", {
          class: "text-xs text-cyan-400 hover:text-cyan-300",
          onclick: refreshCacheStats,
        }, "Refresh"),
      }, StorageBody()) : null,
    ),
  );
}

function StorageBody() {
  const c = state.cache || {};
  return el("div", { class: "space-y-3" },
    el("div", { class: "flex items-baseline gap-2" },
      el("div", {
        class: "text-3xl font-bold bg-gradient-to-r from-cyan-300 to-emerald-300 bg-clip-text text-transparent [filter:drop-shadow(0_0_8px_rgba(34,211,238,0.25))]",
      }, fmtSize(c.size_bytes)),
      el("div", { class: "text-xs text-slate-500" }, "channel cache"),
    ),
    el("p", { class: "text-xs text-slate-400 leading-relaxed" },
      "Per-channel WAVs are generated on first play and kept on disk so subsequent plays start instantly. Safe to clear any time — files regenerate on the next play."),
    el("button", {
      class: "inline-flex items-center justify-center gap-2 w-full bg-rose-600/90 hover:bg-rose-600 text-white font-semibold rounded-lg py-2.5 transition active:scale-[.98] " +
             ((c.size_bytes || 0) > 0 ? "" : "opacity-50 pointer-events-none"),
      onclick: clearCacheStreams,
    }, icon("close", "w-4 h-4"), el("span", {}, "Clear cache streams")),
  );
}

function Card({ span = "", title = "", action = null }, ...children) {
  return el("section", {
    class: `bg-slate-900 border border-slate-800 rounded-2xl p-4 md:p-5 ${span}`,
  },
    title || action
      ? el("div", { class: "flex items-center justify-between mb-3" },
          title ? el("div", { class: "text-[10px] uppercase tracking-widest text-slate-500" }, title) : el("div"),
          action,
        )
      : null,
    ...children,
  );
}

function AudioBanner() {
  const on = state.audioEnabled;
  if (on) {
    // Quiet status row when audio is healthy. Still tappable so the user can
    // mute their own device without leaving the room.
    return el("button", {
      class: "w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/60 text-emerald-300 text-xs ring-1 ring-emerald-500/20 hover:bg-slate-900 transition",
      onclick: toggleAudio,
      title: "Audio enabled — tap to mute this device",
    }, icon("volume", "w-4 h-4"), el("span", {}, "Audio enabled · tap to mute"));
  }
  // OFF state — prominent, attention-grabbing, the obvious next tap.
  return el("button", {
    class: "w-full inline-flex items-center justify-center gap-3 px-4 py-3 rounded-2xl bg-amber-500 text-slate-950 font-semibold ring-1 ring-amber-400/70 shadow-[0_0_24px_rgba(251,191,36,0.5)] animate-pulse active:scale-[.99] transition",
    onclick: toggleAudio,
    title: "Tap to enable audio playback",
  }, icon("mute", "w-5 h-5"), el("span", {}, "Tap to enable audio playback"));
}

function Header() {
  const dot = state.wsReady ? "bg-emerald-400 animate-pulse" : "bg-amber-400";
  return el("header", { class: "flex items-center justify-between gap-3" },
    el("div", { class: "min-w-0" },
      el("div", { class: "text-[10px] uppercase tracking-widest text-slate-500" }, "Room"),
      el("div", { class: "font-mono text-2xl md:text-3xl font-bold tracking-[.3em] bg-gradient-to-r from-cyan-300 to-emerald-300 bg-clip-text text-transparent" }, state.room?.code || "----"),
      el("div", { class: "text-sm text-slate-300 truncate" }, state.room?.name || ""),
    ),
    el("div", { class: "flex items-center gap-2 shrink-0" },
      el("div", { class: `w-2.5 h-2.5 rounded-full ${dot}`, title: state.wsReady ? "online" : "reconnecting…" }),
      el("span", {
        class: `px-2.5 py-1 text-xs rounded-full font-medium ${
          state.role === "owner" ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40" : "bg-slate-700/60 text-slate-300"
        }`,
      }, state.role || "…"),
      el("button", {
        class: "text-sm text-slate-400 hover:text-rose-300 px-2 py-1",
        onclick: leaveRoom,
      }, "Leave"),
    ),
  );
}

// ---- Now Playing ----
function NowPlayingBody() {
  const p = state.playback || {};
  const playing = p.filename && !p.paused;
  const duration = p.duration || 0;
  const current = state.playerCurrent || 0;
  const pct = duration ? Math.min(100, (current / duration) * 100) : 0;
  return el("div", { class: "flex flex-col gap-4" },
    el("div", { class: "flex items-center gap-3" },
      el("div", { class: `w-3 h-3 rounded-full ${playing ? "bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.7)]" : "bg-slate-600"}` }),
      el("div", { class: "flex-1 min-w-0" },
        el("div", { class: "text-[10px] uppercase tracking-widest text-slate-500" }, "Now playing"),
        el("div", { class: "font-medium text-lg md:text-xl truncate" }, p.filename || "Nothing playing"),
      ),
      el("div", { class: "text-xs text-slate-400" },
        p.filename ? (p.paused ? "Paused" : "Live") : ""),
    ),
    el("div", {},
      el("div", { class: "h-1.5 bg-slate-800 rounded-full overflow-hidden" },
        el("div", { id: "progress-bar", class: "h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all", style: `width:${pct}%` }),
      ),
      el("div", { class: "flex justify-between text-[11px] text-slate-500 mt-1 font-mono" },
        el("span", { id: "progress-cur" }, fmtTime(current)),
        el("span", {}, fmtTime(duration)),
      ),
    ),
  );
}

function updateProgress() {
  const bar = document.getElementById("progress-bar");
  const cur = document.getElementById("progress-cur");
  if (!bar || !cur) return;
  const p = state.playback || {};
  const t = player().currentTime || 0;
  state.playerCurrent = t;
  if (p.duration) bar.style.width = Math.min(100, (t / p.duration) * 100) + "%";
  cur.textContent = fmtTime(t);
}

// ---- Channel picker ----
function ChannelPickerBody() {
  return el("div", { class: "grid grid-cols-4 sm:grid-cols-7 md:grid-cols-2 lg:grid-cols-4 gap-2" },
    CHANNELS.map((c, i) =>
      el("button", {
        class: `py-2.5 rounded-lg text-sm font-semibold transition active:scale-[.97] ${
          state.channel === i
            ? "bg-cyan-500 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.55)]"
            : "bg-slate-800 hover:bg-slate-700 text-slate-200"
        }`,
        onclick: () => setChannel(i),
      }, c)
    ),
  );
}

function setChannel(i) {
  state.channel = i;
  saveSession();
  if (state.ws?.readyState === 1) {
    state.ws.send(JSON.stringify({ type: "assign_channel", channel: i }));
  }
  render();
}

// ---- Controls ----
function ControlsBody() {
  const p = state.playback || {};
  const hasTrack = !!p.filename;
  const Btn = (iconName, label, color, onclick) =>
    el("button", {
      class: `inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg font-semibold text-sm active:scale-[.97] transition ${color} ${
        !hasTrack ? "opacity-40 pointer-events-none" : ""
      }`,
      onclick,
    }, icon(iconName, "w-4 h-4"), el("span", {}, label));
  return el("div", { class: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2" },
    p.paused
      ? Btn("play", "Play",
          "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_14px_rgba(52,211,153,0.45)]",
          () => api("/api/playback/resume", { method: "POST" }).catch((e) => toast(e.message)))
      : Btn("pause", "Pause",
          "bg-amber-400 hover:bg-amber-300 text-slate-950",
          () => api("/api/playback/pause",  { method: "POST" }).catch((e) => toast(e.message))),
    Btn("restart", "Restart",
        "bg-slate-800 hover:bg-slate-700 text-cyan-200 ring-1 ring-cyan-500/20",
        () => api("/api/playback/restart", { method: "POST" }).catch((e) => toast(e.message))),
    Btn("stop", "Stop",
        "bg-rose-600 hover:bg-rose-500 text-slate-50",
        () => api("/api/playback/stop", { method: "POST" }).catch((e) => toast(e.message))),
    el("div", { class: "hidden lg:flex items-center justify-center text-[10px] text-slate-500 font-mono" },
      `RTT ${(state.rtt * 1000).toFixed(0)}ms · Pause+Play to resync`),
  );
}

// ---- Library ----
function FormatBadge(fmt) {
  if (!fmt || fmt === "stereo" || fmt === "mono" || fmt === "unknown") return null;

  if (fmt === "atmos") {
    const wrap = el("span", {
      class: "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md font-bold tracking-[0.18em] text-[10px] uppercase " +
             "bg-violet-500/10 text-violet-200 ring-1 ring-violet-400/50 " +
             "[filter:drop-shadow(0_0_8px_rgba(167,139,250,0.55))]",
      title: "Dolby Atmos",
    });
    wrap.appendChild(svgEl(DOLBY_GLYPH));
    wrap.appendChild(el("span", {}, "Atmos"));
    return wrap;
  }

  if (fmt === "lossless") {
    // Themed: cyan→emerald gradient text, soft pulsing glow. Uses the
    // `lossless` wordmark glyph and matches the app's accent gradient.
    const wrap = el("span", {
      class: "relative inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md font-bold tracking-[0.18em] text-[10px] uppercase " +
             "bg-slate-900/60 ring-1 ring-cyan-400/50 " +
             "text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-emerald-300 " +
             "[filter:drop-shadow(0_0_8px_rgba(34,211,238,0.55))] " +
             "before:absolute before:inset-0 before:rounded-md before:bg-gradient-to-r before:from-cyan-400/10 before:to-emerald-400/10 before:-z-10",
      title: "Lossless audio",
    });
    // The SVG inherits currentColor — wrap it in a span that holds the gradient
    // text color so the glyph picks up the same theme tint.
    const glyphWrap = el("span", {
      class: "text-cyan-300 [filter:drop-shadow(0_0_6px_rgba(34,211,238,0.65))]",
    });
    glyphWrap.appendChild(svgEl(LOSSLESS_GLYPH));
    wrap.appendChild(glyphWrap);
    wrap.appendChild(el("span", { class: "bg-gradient-to-r from-cyan-300 to-emerald-300 bg-clip-text" }, "Lossless"));
    return wrap;
  }

  if (fmt === "surround") {
    return el("span", {
      class: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold tracking-[0.18em] text-[10px] uppercase " +
             "bg-cyan-500/10 text-cyan-200 ring-1 ring-cyan-400/40",
    }, "Surround");
  }
  return null;
}

function LibraryBody() {
  if (state.library.length === 0)
    return el("div", { class: "text-sm text-slate-500 py-6 text-center" }, "No media yet — upload below");
  return el("div", { class: "space-y-1 max-h-[60vh] lg:max-h-[55vh] overflow-y-auto -mx-1 px-1" },
    state.library.map(LibraryRow),
  );
}

function LibraryRow(item) {
  const isPlaying = state.playback.filename === item.filename && !state.playback.paused;
  const sizeMB = (item.size / 1024 / 1024).toFixed(1);
  const ch = item.channels ? `${item.channels}ch` : "";
  return el("div", {
    class: `flex items-center gap-2 px-2 py-2 rounded-lg ${
      isPlaying ? "bg-cyan-500/10 ring-1 ring-cyan-500/30" : "hover:bg-slate-800/60"
    }`,
  },
    el("div", { class: "flex-1 min-w-0" },
      el("div", { class: "flex items-center gap-2 flex-wrap" },
        el("span", { class: "truncate text-sm" }, item.filename),
        FormatBadge(item.format),
      ),
      el("div", { class: "text-[10px] text-slate-500 mt-0.5" },
        [sizeMB + " MB", ch, item.codec].filter(Boolean).join(" · ")),
    ),
    el("button", {
      class: "inline-flex items-center justify-center gap-1.5 text-xs px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded font-semibold",
      onclick: () => playTrack(item.filename),
      title: isPlaying ? "Playing" : "Play",
    }, icon("play", "w-3.5 h-3.5"), el("span", {}, isPlaying ? "Playing" : "Play")),
    el("a", {
      class: "inline-flex items-center justify-center px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-cyan-300 hover:text-cyan-200 ring-1 ring-cyan-500/20",
      href: `/api/media/download/${encodePath(item.filename)}`,
      download: item.filename.split("/").pop(), title: "Download",
    }, icon("download", "w-4 h-4")),
    el("button", {
      class: "inline-flex items-center justify-center px-2.5 py-1.5 bg-slate-800 hover:bg-rose-600 rounded text-rose-300 hover:text-white transition",
      onclick: () => deleteTrack(item.filename), title: "Delete",
    }, icon("close", "w-3.5 h-3.5")),
  );
}

async function refreshLibrary() {
  try { state.library = await api("/api/media"); }
  catch (e) { toast("Library load failed"); }
  refreshCacheStats();
}

async function refreshCacheStats() {
  try { state.cache = await api("/api/media/cache/stats"); render(); } catch {}
}

async function clearCacheStreams() {
  const c = state.cache || {};
  const mb = (c.size_bytes || 0) / 1024 / 1024;
  if (!confirm(`Clear ${mb.toFixed(1)} MB of cached channel streams?\n(Currently-playing track is preserved.)`)) return;
  try {
    const res = await api("/api/media/cache/clear", { method: "POST" });
    const freedMB = (res.freed_bytes / 1024 / 1024).toFixed(1);
    toast(`Cleared ${res.removed} files · freed ${freedMB} MB`);
    refreshCacheStats();
  } catch (e) { toast("Clear failed: " + e.message); }
}

function fmtSize(bytes) {
  const mb = (bytes || 0) / 1024 / 1024;
  return mb >= 1024 ? (mb / 1024).toFixed(2) + " GB" : mb.toFixed(1) + " MB";
}

async function playTrack(filename) {
  try { await api("/api/playback/play", { method: "POST", body: { filename, offset: 0 } }); }
  catch (e) { toast("Play failed: " + e.message); }
}

async function deleteTrack(filename) {
  if (!confirm("Delete " + filename + "?")) return;
  try {
    await api("/api/media/" + encodePath(filename), { method: "DELETE" });
    await refreshLibrary();
  } catch (e) { toast("Delete failed: " + e.message); }
}

// ---- Upload ----
function UploadBody() {
  // No `accept` attribute on the input. iOS Safari aggressively greys out
  // files when its internal MIME db disagrees with the filter — FLAC, M4A,
  // E-AC3, etc. routinely get rejected even though they *are* audio. The
  // backend's ALLOWED_EXT does the real validation, so we let the picker
  // show everything and check on the server.
  return el("div", { class: "space-y-3" },
    el("input", {
      type: "file", id: "upload-file",
      multiple: "",
      class: "block w-full text-sm text-slate-300 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-cyan-500 file:text-slate-950 file:font-semibold file:cursor-pointer",
    }),
    el("p", { class: "text-[11px] text-slate-500 leading-snug" },
      "Accepted: mp3, flac, wav, m4a, aac, ogg, opus, ac3, eac3, mp4, mkv, webm. " +
      "On iPhone/iPad, files must already be in the Files app (iCloud / On My iPhone). " +
      "Apple Music tracks are DRM-locked and can't be uploaded."),
    el("div", { class: "h-1.5 bg-slate-800 rounded-full overflow-hidden" },
      el("div", { id: "upload-bar", class: "h-full bg-gradient-to-r from-cyan-400 to-emerald-400 w-0 transition-all" }),
    ),
    el("button", {
      class: "inline-flex items-center justify-center gap-2 w-full bg-cyan-500 hover:bg-cyan-400 active:scale-[.98] text-slate-950 font-semibold rounded-lg py-2.5 transition shadow-[0_0_14px_rgba(34,211,238,0.35)]",
      onclick: doUpload,
    }, icon("upload", "w-5 h-5"), el("span", {}, "Upload")),
  );
}

async function doUpload() {
  const input = $("#upload-file");
  const files = Array.from(input?.files || []);
  if (!files.length) return toast("Pick a file first");

  const bar = document.getElementById("upload-bar");
  let failed = 0;
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    try {
      await uploadOne(f, (loaded, total) => {
        // Aggregate progress: completed files + current file fraction.
        const fileFrac = total > 0 ? loaded / total : 0;
        const overall = ((i + fileFrac) / files.length) * 100;
        if (bar) bar.style.width = overall.toFixed(1) + "%";
      });
    } catch (e) {
      failed++;
      toast(`${f.name}: ${e.message}`, 3200);
    }
  }
  if (bar) bar.style.width = "0";
  if (input) input.value = "";  // let the user reselect the same file
  refreshLibrary();
  refreshCacheStats();
  if (failed === 0) toast(`Uploaded ${files.length} file${files.length > 1 ? "s" : ""}`);
}

function uploadOne(file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", API + "/api/media/upload");
    xhr.setRequestHeader("X-Room", state.room.code);
    xhr.setRequestHeader("X-Owner-Token", state.room.owner_token);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded, e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      try { reject(new Error(JSON.parse(xhr.responseText).detail || xhr.statusText)); }
      catch { reject(new Error(xhr.statusText || "upload failed")); }
    };
    xhr.onerror = () => reject(new Error("network error"));
    const fd = new FormData(); fd.append("file", file);
    xhr.send(fd);
  });
}

// ---- Devices ----
function DevicesBody() {
  if (state.devices.length === 0)
    return el("div", { class: "text-sm text-slate-500 py-3 text-center" }, "Waiting…");
  return el("div", { class: "space-y-1 max-h-[40vh] overflow-y-auto -mx-1 px-1" },
    state.devices.map(DeviceRow),
  );
}

function DeviceRow(d) {
  const isMe = d.device_id === state.deviceId;
  const canRemove = state.role === "owner" && !isMe && d.role !== "owner";
  return el("div", {
    class: `flex items-center gap-3 px-2 py-2 rounded-lg ${isMe ? "bg-slate-800/80" : "bg-slate-800/30"}`,
  },
    el("div", { class: `w-2.5 h-2.5 rounded-full ${d.connected ? "bg-emerald-400" : "bg-slate-600"}` }),
    el("div", { class: "flex-1 min-w-0" },
      el("div", { class: "truncate text-sm" }, d.name + (isMe ? " (you)" : "")),
      el("div", { class: "text-[10px] text-slate-500 font-mono" }, d.device_id.slice(0, 8)),
    ),
    el("div", { class: "text-xs text-slate-400 font-mono" }, CHANNELS[d.channel] || "?"),
    d.role === "owner"
      ? el("span", { class: "text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-semibold tracking-wider ring-1 ring-cyan-400/40" }, "OWNER")
      : null,
    canRemove
      ? el("button", {
          class: "inline-flex items-center justify-center w-7 h-7 rounded-md text-rose-300 hover:text-white hover:bg-rose-600 transition",
          onclick: () => removeDevice(d),
          title: "Remove from room",
        }, icon("close", "w-3.5 h-3.5"))
      : null,
  );
}

async function removeDevice(d) {
  if (!confirm(`Remove "${d.name}" from the room?`)) return;
  try {
    await api(
      `/api/rooms/${encodeURIComponent(state.room.code)}/devices/${encodeURIComponent(d.device_id)}`,
      { method: "DELETE" },
    );
    toast(`${d.name} removed`);
  } catch (e) {
    toast("Remove failed: " + e.message);
  }
}

// ---- Invite / QR ----
function joinDeepLink() {
  if (!state.room?.code) return location.origin;
  return `${location.origin}/?join=${encodeURIComponent(state.room.code)}`;
}

function makeQRSvgElement(text, size) {
  if (typeof window.qrcode !== "function") {
    return el("div", { class: "text-xs text-rose-400" }, "QR library failed to load");
  }
  const qr = window.qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const wrap = el("div");
  // 4-pixel-per-module cell, white bg for camera contrast.
  wrap.innerHTML = qr.createSvgTag({ scalable: true, margin: 1 });
  const svg = wrap.querySelector("svg");
  if (svg) {
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    svg.setAttribute("class", "w-full h-auto");
    svg.style.background = "white";
    svg.style.borderRadius = "12px";
    svg.style.padding = "10px";
  }
  return wrap;
}

function InviteBody() {
  const link = joinDeepLink();
  return el("div", { class: "space-y-3" },
    el("div", { class: "flex items-center gap-3" },
      el("div", { class: "shrink-0 w-28 h-28 [filter:drop-shadow(0_0_18px_rgba(34,211,238,0.35))]" }, makeQRSvgElement(link, 128)),
      el("div", { class: "flex-1 min-w-0 space-y-2" },
        el("div", { class: "text-xs text-slate-400" }, "Anyone on this network can scan to join."),
        el("div", { class: "font-mono text-xs bg-slate-800 rounded p-2 break-all" }, link),
        el("button", {
          class: "text-xs px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600",
          onclick: async () => {
            try { await navigator.clipboard.writeText(link); toast("Link copied"); }
            catch { toast("Copy failed"); }
          },
        }, "Copy link"),
      ),
    ),
  );
}

function QRModal() {
  const link = joinDeepLink();
  return el("div", {
    class: "fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4",
    onclick: (e) => { if (e.target === e.currentTarget) { state.qrOpen = false; render(); } },
  },
    el("div", { class: "bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full space-y-4" },
      el("div", { class: "flex items-center justify-between" },
        el("h3", { class: "font-semibold" }, "Invite to room"),
        el("button", {
          class: "inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-400 hover:text-white hover:bg-slate-800",
          onclick: () => { state.qrOpen = false; render(); },
          title: "Close",
        }, icon("close", "w-4 h-4")),
      ),
      el("div", { class: "[filter:drop-shadow(0_0_24px_rgba(34,211,238,0.35))]" }, makeQRSvgElement(link, 320)),
      el("div", { class: "font-mono text-sm text-center bg-slate-800 rounded-lg p-2 break-all" }, link),
      el("div", { class: "font-mono text-3xl text-center tracking-[.4em] bg-gradient-to-r from-cyan-300 to-emerald-300 bg-clip-text text-transparent" }, state.room.code),
    ),
  );
}

// ---- Scanner (BarcodeDetector with native-camera fallback message) ----
let _scannerStop = null;

async function openScanner() {
  if (state.scannerOpen) return;
  if (!("BarcodeDetector" in window)) {
    toast("In-app scan unsupported — open your phone's camera app and scan the QR");
    return;
  }
  state.scannerOpen = true;
  render();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" }, audio: false,
    });
    const video = document.getElementById("scan-video");
    if (!video) { stream.getTracks().forEach((t) => t.stop()); return; }
    video.srcObject = stream;
    await video.play().catch(() => {});
    const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
    let stopped = false;
    _scannerStop = () => {
      stopped = true;
      stream.getTracks().forEach((t) => t.stop());
    };
    const loop = async () => {
      if (stopped || !state.scannerOpen) return;
      try {
        const codes = await detector.detect(video);
        if (codes && codes.length) {
          const raw = codes[0].rawValue || "";
          const code = extractCodeFromScan(raw);
          if (code) {
            closeScanner();
            const inp = document.getElementById("join-code");
            if (inp) inp.value = code;
            state.prefillCode = code;
            toast("Scanned " + code);
            render();
            return;
          }
        }
      } catch {}
      requestAnimationFrame(loop);
    };
    loop();
  } catch (e) {
    toast("Camera unavailable: " + e.message);
    state.scannerOpen = false;
    render();
  }
}

function closeScanner() {
  if (_scannerStop) { try { _scannerStop(); } catch {} _scannerStop = null; }
  state.scannerOpen = false;
  render();
}

function extractCodeFromScan(text) {
  if (!text) return null;
  try {
    const u = new URL(text);
    const c = u.searchParams.get("join");
    if (c) return c.toUpperCase();
  } catch {}
  const m = text.trim().toUpperCase().match(/^[A-Z0-9]{4,8}$/);
  return m ? m[0] : null;
}

function ScannerModal() {
  return el("div", {
    class: "fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4",
  },
    el("div", { class: "bg-slate-900 border border-slate-800 rounded-2xl p-4 max-w-md w-full space-y-3" },
      el("div", { class: "flex items-center justify-between" },
        el("h3", { class: "font-semibold" }, "Scan QR code"),
        el("button", {
          class: "inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-400 hover:text-white hover:bg-slate-800",
          onclick: closeScanner,
          title: "Close",
        }, icon("close", "w-4 h-4")),
      ),
      el("div", { class: "aspect-square w-full rounded-xl overflow-hidden bg-black ring-1 ring-emerald-500/40 [filter:drop-shadow(0_0_18px_rgba(52,211,153,0.35))]" },
        el("video", { id: "scan-video", class: "w-full h-full object-cover", playsinline: "", muted: "" }),
      ),
      el("p", { class: "text-xs text-slate-400 text-center" }, "Aim at the owner's QR code"),
    ),
  );
}

// ---- exit ----
async function leaveRoom() {
  if (state.ws) { try { state.ws.close(); } catch {} }
  state.ws = null;
  state.room = null;
  state.role = null;
  state.devices = [];
  state.library = [];
  state.playback = { filename: null, paused: true, duration: 0, offset: 0, start_at: null };
  state.view = "landing";
  state.wsAttempts = 0;
  state.connecting = false;
  handleStop();
  saveSession();
  render();
}

// ---- bootstrap ----
function readDeepLink() {
  const params = new URLSearchParams(location.search);
  const c = params.get("join");
  if (c && /^[A-Z0-9]{4,8}$/i.test(c)) {
    state.prefillCode = c.toUpperCase();
    // Strip from URL so a refresh doesn't trigger again.
    try {
      const clean = new URL(location.href);
      clean.searchParams.delete("join");
      history.replaceState({}, "", clean.toString());
    } catch {}
  }
}

async function boot() {
  readDeepLink();
  const saved = loadSession();
  if (saved?.room?.code) {
    state.room = saved.room;
    if (saved.deviceId) state.deviceId = saved.deviceId;
    state.channel = saved.channel ?? 0;
    state.view = "room";
    await syncClock();
    connectWS();
    refreshLibrary();
  }
  render();
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state.room) {
    if (state.ws?.readyState !== 1) connectWS();
  }
});

boot();
