/* CRACKER POOL, the four kinds of round cracker: 0 the cue (an oyster cracker), 1 plain, 2 burnt, 3 seeded. Each is about 40 across, centred */
import {PIECE} from './four.js?v=2';
const rim = (n, a, b) => {let d = ''; for (let i = 0; i <= n; i++) {const t = i / n * 6.2832, m = (i - .5) / n * 6.2832; d += i ? `Q${(a * Math.cos(m)).toFixed(1)} ${(a * Math.sin(m)).toFixed(1)} ${(b * Math.cos(t)).toFixed(1)} ${(b * Math.sin(t)).toFixed(1)}` : `M${b} 0`} return d + 'Z'}, R = rim(18, 44, 38), dots = [[0, 0], [0, -18], [0, 18], [-17, -9], [17, -9], [-17, 9], [17, 9]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#a8641f"/>`).join('');
export const ART = [
  `<path d="${rim(6, 47, 40)}" fill="#c9bfa6"/><path d="${rim(6, 43, 37)}" fill="#fffdf4"/><path d="${rim(6, 26, 22)}" fill="none" stroke="#e2d8bd" stroke-width="4"/>`,
  `<path d="${R}" fill="#d98f35"/><circle r="32" fill="#ffc766"/>${dots}`,
  `<path d="${R}" fill="#0f0b09"/><circle r="32" fill="#2b2320"/><circle r="17" fill="#fff6e0"/><path d="M0-1a5.6 5.2 0 1 1 .1 0zM0-1a6.6 5.8 0 1 0 .1 0z" fill="none" stroke="#1a1210" stroke-width="3.6"/>`,
  PIECE[1].replace(/<path[^>]*translate\(2 3\)[^>]*>/, '').replace('#a2541f', '#6b2f0e').replace('#b8652a', '#8a4318')];
export const kind = i => i === 0 ? 0 : i < 8 ? 1 : i === 8 ? 2 : 3;
export const badge = k => `<svg viewBox="-46 -46 92 92" aria-hidden="true">${ART[k]}</svg>`;
export const tag = (st, seat) => badge(st.grp < 0 ? 0 : (seat ? 1 - st.grp : st.grp) ? 3 : 1);
export const art = `<svg viewBox="-60 -46 120 92" aria-hidden="true"><path d="M-52 38L4-4" stroke="#7a4313" stroke-width="13" stroke-linecap="round"/><path d="M-52 38L4-4" stroke="#e9b468" stroke-width="8" stroke-linecap="round"/><g transform="translate(14 -10) scale(.46)">${ART[0]}</g><g transform="translate(40 -26) scale(.46)">${ART[2]}</g><g transform="translate(36 18) scale(.46)">${ART[3]}</g><g transform="translate(-22 -20) scale(.46)">${ART[1]}</g></svg>`;
