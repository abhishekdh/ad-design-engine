// In-page probes for the rendered gates. Each function runs inside the page via page.evaluate.

// Installed before any page script runs, so early shifts are counted.
export const CLS_INIT = `(() => {
  window.__cls = 0;
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  } catch {}
})();`;

// Animations currently attached to the document: what moves, for how long, on which properties.
export function motionInventory() {
  // Properties that force layout when animated; color and paint-only properties are not listed.
  const layout = /^(width|height|min-|max-|top|left|right|bottom|inset|margin|padding|font-size|line-height|letter-spacing|flex|grid|gap|border(-(top|right|bottom|left))?-width|border-width)/;
  const path = el => {
    if (!el || el.nodeType !== 1) return '(pseudo)';
    const parts = [];
    for (let e = el; e && e !== document.body && parts.length < 3; e = e.parentElement) {
      parts.unshift(e.id ? `${e.localName}#${e.id}` : e.localName + [...e.classList].slice(0, 2).map(c => `.${c}`).join(''));
      if (e.id) break;
    }
    return parts.join(' > ');
  };
  return document.getAnimations().map(a => {
    const t = a.effect?.getComputedTiming?.() ?? {};
    const frames = a.effect?.getKeyframes?.() ?? [];
    const kebab = k => k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
    const props = [...new Set(frames.flatMap(f => Object.keys(f)).map(kebab))].filter(p => layout.test(p));
    return {
      name: a.animationName ?? a.transitionProperty ?? a.id ?? 'animation',
      kind: a.constructor.name,
      target: path(a.effect?.target),
      duration: typeof t.duration === 'number' ? Math.round(t.duration) : null,
      iterations: t.iterations === Infinity ? 'infinite' : t.iterations,
      easing: a.effect?.getTiming?.().easing,
      scroll: !!a.timeline && a.timeline.constructor.name !== 'DocumentTimeline',
      layoutProps: props,
    };
  });
}

// Number of elements a keyboard user should be able to reach.
export function focusableCount() {
  return [...document.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter(el => el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? true).length;
}

// Called after each Tab press: where focus is, and whether a focus indicator is drawn.
export function focusInfo() {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const parts = [];
  for (let e = el; e && e !== document.body && parts.length < 3; e = e.parentElement) {
    parts.unshift(e.id ? `${e.localName}#${e.id}` : e.localName + [...e.classList].slice(0, 2).map(c => `.${c}`).join(''));
    if (e.id) break;
  }
  const cs = getComputedStyle(el);
  const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 1) || (cs.boxShadow && cs.boxShadow !== 'none');
  const r = el.getBoundingClientRect();
  const onScreen = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const all = [...document.querySelectorAll('*')];
  return { sel: parts.join(' > '), key: all.indexOf(el), ring: !!ring, onScreen };
}
