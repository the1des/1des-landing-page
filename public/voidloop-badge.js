/* <voidloop-badge>: voidloop's signature for every site we build (Bahman, 2026-12-08).
   The Hive Loop mark (two honeycomb cells, one line) and the wordmark, kept minimal: "by voidloop".
   Motion: when the badge first comes into view the bee draws the line, each cell fills with honey as the bee closes it,
   and the wordmark rises letter by letter. On hover or focus the bee flies the whole loop again with a short trail.
   Reduced motion: the finished mark, no movement.
   Use:  <voidloop-badge><a href="https://voidloop.team/">Site built by voidloop</a></voidloop-badge>
         <script src="/voidloop-badge.js" defer></script>
   Options: theme="light" for light backgrounds; label="by" changes the small word; --vl-font sets the wordmark font.
   One self-contained file, no dependencies. The light-DOM link is the fallback when scripts are off. */
(function () {
  'use strict';

  // the line, in the logo's 100x100 box: from the touching point round the left cell, then round the right cell
  const LEFT = 'M50,50 L38.75,30.51 L16.25,30.51 L5,50 L16.25,69.49 L38.75,69.49 L50,50';
  const RIGHT = 'M50,50 L61.25,69.49 L83.75,69.49 L95,50 L83.75,30.51 L61.25,30.51 L50,50';
  const REST = 0.08; // where the bee sits, as a share of the whole line

  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => 1 - Math.pow(1 - clamp(x), 3);

  // The first drawing, k from 0 to 1: how much of each cell's line is drawn, where the bee is, how full each cell is.
  function intro(k) {
    const d = ease(k / 0.85); // the line is drawn in the first 85%, the bee then glides back to rest
    const back = clamp((k - 0.85) / 0.15);
    return {
      left: clamp(d * 2), right: clamp(d * 2 - 1),
      bee: d < 1 ? d : 1 + REST * ease(back), // past 1 the bee starts a second lap and stops at REST
      fillL: clamp((d - 0.5) * 8), fillR: clamp((d - 0.98) * 50),
    };
  }

  // A flight on hover, k from 0 to 1: the bee goes round once from rest, each cell dims and fills again when closed.
  function flight(k) {
    const t = REST + ease(k);
    const p = t % 1;
    return {
      left: 1, right: 1, bee: t,
      fillL: k < 1 && p < 0.5 && t < 1 ? 0.2 : 1,
      fillR: k < 1 && t < 1 ? 0.2 : 1,
      trail: k < 1 ? Math.sin(Math.PI * k) : 0,
    };
  }

  const api = { intro, flight, REST };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof customElements === 'undefined' || customElements.get('voidloop-badge')) return;

  const NS = 'http://www.w3.org/2000/svg';
  const css = `
    :host { display: inline-block; --honey: #f2a93b; --sage: #7cc4a4; --bee: #f6efe4; --ink: #f6efe4; --mute: rgba(246, 239, 228, .55); }
    :host([theme="light"]) { --honey: #e0901f; --sage: #3f9a76; --bee: #22180f; --ink: #22180f; --mute: rgba(34, 24, 15, .55); }
    a { display: inline-flex; align-items: center; gap: .4em; padding: .3em 0; color: var(--ink); text-decoration: none; font-size: 1em; line-height: 1; outline-offset: 4px; }
    .by { font: 400 .78em/1 var(--vl-sans, system-ui, sans-serif); color: var(--mute); letter-spacing: .02em; transition: color .3s; }
    svg { width: 2.1em; height: auto; overflow: visible; }
    .word { font: 500 1.02em/1 var(--vl-font, Fraunces, Georgia, serif); letter-spacing: -.01em; display: inline-flex; }
    .word span { display: inline-block; transition: transform .35s cubic-bezier(.2,.8,.2,1), opacity .35s; }
    :host(.pre) .word span { opacity: 0; transform: translateY(.35em); }
    a:hover .by, a:focus-visible .by { color: var(--ink); }
    .fill { transition: opacity .35s; }
    .bee { filter: drop-shadow(0 0 2px var(--bee)); }
    .trail { stroke: var(--bee); stroke-width: 6; stroke-linecap: round; fill: none; opacity: 0; }
  `;

  class VoidloopBadge extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const src = this.querySelector('a');
      const href = (src && src.getAttribute('href')) || 'https://voidloop.team/';
      const word = 'voidloop', by = this.getAttribute('label') || 'by';
      const s = this.attachShadow({ mode: 'open' });
      s.innerHTML = `<style>${css}</style><a href="${href}" aria-label="Site built by voidloop"><span class="by" aria-hidden="true"></span>
        <svg viewBox="0 26 100 48" aria-hidden="true">
          <polygon class="fill fl" points="50,50 38.75,69.49 16.25,69.49 5,50 16.25,30.51 38.75,30.51" style="fill:var(--honey);fill-opacity:.28"/>
          <polygon class="fill fr" points="95,50 83.75,69.49 61.25,69.49 50,50 61.25,30.51 83.75,30.51" style="fill:var(--sage);fill-opacity:.2"/>
          <path class="pl" d="${LEFT}" style="stroke:var(--honey)" fill="none" stroke-width="7.5" stroke-linejoin="round" stroke-linecap="round"/>
          <path class="pr" d="${RIGHT}" style="stroke:var(--sage)" fill="none" stroke-width="7.5" stroke-linejoin="round" stroke-linecap="round"/>
          <path class="trail" d="${LEFT} ${RIGHT.replace('M', 'L')} ${LEFT.replace('M', 'L')}"/>
          <circle class="bee" r="4.6" style="fill:var(--bee)"/>
        </svg><span class="word" aria-hidden="true"></span></a>`;
      s.querySelector('.by').textContent = by;
      const w = s.querySelector('.word');
      [...word].forEach((ch, i) => { const sp = document.createElement('span'); sp.textContent = ch; sp.style.transitionDelay = (i * 45) + 'ms'; w.append(sp); });

      const q = c => s.querySelector(c);
      const pl = q('.pl'), pr = q('.pr'), fl = q('.fl'), fr = q('.fr'), bee = q('.bee'), trail = q('.trail');
      const guide = document.createElementNS(NS, 'path');
      guide.setAttribute('d', LEFT + ' ' + RIGHT.replace('M', 'L'));
      q('svg').append(guide); guide.setAttribute('fill', 'none');
      const L = guide.getTotalLength(), Ll = pl.getTotalLength(), Lr = pr.getTotalLength();
      const paint = f => {
        pl.style.strokeDasharray = Ll; pl.style.strokeDashoffset = Ll * (1 - f.left);
        pr.style.strokeDasharray = Lr; pr.style.strokeDashoffset = Lr * (1 - f.right);
        fl.style.opacity = f.fillL; fr.style.opacity = f.fillR;
        const p = guide.getPointAtLength((f.bee % 1) * L);
        bee.setAttribute('cx', p.x.toFixed(2)); bee.setAttribute('cy', p.y.toFixed(2));
        const seg = 34, pos = f.bee * L; // the trail runs on a path a lap and a half long, so it never wraps
        trail.style.strokeDasharray = `${seg} ${L * 3}`; trail.style.strokeDashoffset = -(pos - seg);
        trail.style.opacity = (f.trail || 0) * .45;
      };
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      paint(flight(1));
      if (reduce) return;

      let busy = false;
      const play = (fn, dur) => {
        if (busy) return; busy = true;
        const t0 = performance.now();
        const step = now => { const k = Math.min(1, (now - t0) / dur); paint(fn(k)); if (k < 1) requestAnimationFrame(step); else busy = false; };
        requestAnimationFrame(step);
      };
      paint(intro(0)); this.classList.add('pre');
      const io = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return;
        io.disconnect();
        play(intro, 2200);
        setTimeout(() => this.classList.remove('pre'), 700);
      }, { threshold: 0.6 });
      io.observe(this);
      const a = q('a');
      a.addEventListener('mouseenter', () => play(flight, 1500));
      a.addEventListener('focus', () => play(flight, 1500));
    }
  }
  customElements.define('voidloop-badge', VoidloopBadge);
})();
