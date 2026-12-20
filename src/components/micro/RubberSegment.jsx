// Adapted from React Bits RubberSegment / David Haz, commit 4dc7b5b7772e1217c8fb8d2a7aa074302180e5b4.
// License: LICENSE.react-bits.md. Local: portfolio tab semantics, external keyboard navigation, shared motion runtime, non-draggable tabs select on press.
'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate, m, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';

import './RubberSegment.css';

const EASE_OUT = [0.23, 1, 0.32, 1];
const SPRING_UI = { type: 'spring', duration: 0.3, bounce: 0 };
const SPRING_MOMENTUM = { type: 'spring', duration: 0.4, bounce: 0.2 };
const SPRING_RELAX = { type: 'spring', duration: 0.16, bounce: 0 };
const DILATE = 0.19;
const HANDOFF = 0.15;
const FLICK = 110;
const MAX_VELOCITY = 2000;
const DEADZONE = 4;
const SLOP = 10;
const RUBBER = 0.55;
const SIZES = {
  sm: { height: 28, font: 12, pad: 10, min: 36 },
  md: { height: 36, font: 13, pad: 14, min: 44 },
  lg: { height: 44, font: 14, pad: 18, min: 48 }
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const rubber = (over, dim) => (over * dim * RUBBER) / (dim + RUBBER * Math.abs(over));
const project = (v, glide) => {
  const d = 1 - 0.1 * Math.pow(0.05, glide / 100);
  return ((v / 1000) * d) / (1 - d);
};
const velocityOf = (hist, now) => {
  const recent = hist.filter(([t]) => now - t <= 100);
  if (recent.length < 2) return 0;
  const [t0, x0] = recent[0];
  const [t1, x1] = recent[recent.length - 1];
  return t1 - t0 >= 8 ? ((x1 - x0) / (t1 - t0)) * 1000 : 0;
};
const nearestSlot = (slots, x) => {
  let best = 0;
  for (let i = 1; i < slots.length; i++) {
    if (Math.abs((slots[i].l + slots[i].r) / 2 - x) < Math.abs((slots[best].l + slots[best].r) / 2 - x)) best = i;
  }
  return best;
};

export default function RubberSegment({
  items,
  value,
  defaultValue,
  onChange,
  trackColor = '#27272a',
  thumbColor = '#fafafa',
  textColor = '#fafafa',
  activeTextColor = '#18181b',
  size = 'md',
  radius = 10,
  inset = 3,
  equalSlots = true,
  stretch = 100,
  squash = 3,
  speed = 1,
  glide = 75,
  draggable = true,
  disabled = false,
  className = '',
  onKeyDown,
  'aria-label': ariaLabel = 'Segmented control'
}) {
  const list = items.map(item => (typeof item === 'string' ? { value: item, label: item } : item));
  const [inner, setInner] = useState(defaultValue ?? list[0]?.value);
  const current = value !== undefined ? value : inner;
  const index = list.findIndex(item => item.value === current);
  const reduce = useReducedMotion();

  const trackRef = useRef(null);
  const itemRefs = useRef([]);
  const slots = useRef([]);
  const box = useRef(null);
  const committed = useRef(index);
  const handoff = useRef(0);
  const drag = useRef(null);
  const gen = useRef(0);

  const edgeL = useMotionValue(0);
  const edgeR = useMotionValue(0);
  const innerW = useMotionValue(0);
  const cross = useMotionValue([0, 0]);
  // edgeL and edgeR run along whichever axis the tabs are laid out on: a side dock stacks them.
  const vertical = useMotionValue(false);
  const thumbRef = useRef(null);
  const thumbRadius = Math.max(0, radius - inset);
  const clipPath = useTransform(() => {
    const before = Math.max(0, edgeL.get());
    const after = Math.max(0, innerW.get() - edgeR.get());
    const [near, far] = cross.get();
    return vertical.get()
      ? `inset(${before}px ${far}px ${after}px ${near}px round ${thumbRadius}px)`
      : `inset(${near}px ${after}px ${far}px ${before}px round ${thumbRadius}px)`;
  });

  const t = seconds => seconds / speed;

  const jumpTo = i => {
    const s = slots.current[i];
    if (!s) return;
    clearTimeout(handoff.current);
    gen.current += 1;
    edgeL.jump(s.l);
    edgeR.jump(s.r);
  };

  const measure = () => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    box.current = rect;
    // Measured against the thumb's own box, so padding and borders can change with the layout.
    const area = thumbRef.current?.getBoundingClientRect() ?? rect;
    const rects = itemRefs.current.slice(0, list.length).map(el => el?.getBoundingClientRect());
    const stacked = rects.length > 1 && Boolean(rects[0] && rects[1]) && rects[1].top >= rects[0].bottom;
    vertical.set(stacked);
    slots.current = rects.map(r => {
      if (!r) return { l: 0, r: 0 };
      return stacked ? { l: r.top - area.top, r: r.bottom - area.top } : { l: r.left - area.left, r: r.right - area.left };
    });
    innerW.set(stacked ? area.height : area.width);
    const first = rects[0];
    if (first) cross.set(stacked ? [first.left - area.left, area.right - first.right] : [first.top - area.top, area.bottom - first.bottom]);
    jumpTo(committed.current);
  };

  const listKey = list.map(item => item.value).join('|');
  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (trackRef.current) observer.observe(trackRef.current);
    if (typeof document !== 'undefined' && document.fonts) document.fonts.ready.then(measure);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey, size, inset, equalSlots]);

  useEffect(
    () => () => {
      clearTimeout(handoff.current);
      edgeL.stop();
      edgeR.stop();
    },
    [edgeL, edgeR]
  );

  // Safe to call twice for one press, and always judged against where the thumb is headed.
  const select = i => {
    const from = committed.current;
    if (disabled || i === from) return;
    committed.current = i;
    if (value === undefined) setInner(list[i].value);
    onChange?.(list[i].value, i);
    if (from < 0) jumpTo(i);
    else travel(from, i);
  };

  const commit = i => {
    committed.current = i;
    if (i === index) return;
    if (value === undefined) setInner(list[i].value);
    onChange?.(list[i].value, i);
  };

  const land = (to, v, flick, withSquash) => {
    const b = slots.current[to];
    if (!b) return;
    const g = ++gen.current;
    const dir = Math.sign((b.l + b.r) / 2 - (edgeL.get() + edgeR.get()) / 2) || 1;
    const [lead, leadTo, trail, trailTo] = dir > 0 ? [edgeR, b.r, edgeL, b.l] : [edgeL, b.l, edgeR, b.r];
    const velocityFor = mv => clamp(v === null ? mv.getVelocity() : v, -MAX_VELOCITY, MAX_VELOCITY);
    animate(lead, leadTo, {
      ...(flick ? SPRING_MOMENTUM : SPRING_UI),
      duration: t(flick ? 0.4 : 0.3),
      velocity: velocityFor(lead)
    });
    const trailVelocity = velocityFor(trail);
    if (!withSquash || squash <= 0) {
      animate(trail, trailTo, { ...SPRING_UI, duration: t(0.3), velocity: trailVelocity });
      return;
    }
    animate(trail, trailTo + dir * squash, { ...SPRING_UI, duration: t(0.3), velocity: trailVelocity }).then(() => {
      if (gen.current === g) animate(trail, trailTo, { ...SPRING_RELAX, duration: t(0.16) });
    });
  };

  const travel = (from, to) => {
    const a = slots.current[from];
    const b = slots.current[to];
    if (!a || !b) { jumpTo(to); return; }
    clearTimeout(handoff.current);
    gen.current += 1;
    if (reduce) {
      edgeL.jump(b.l);
      edgeR.jump(b.r);
      return;
    }
    const u = stretch / 100;
    const tween = { duration: t(DILATE), ease: EASE_OUT };
    animate(edgeL, b.l + (Math.min(a.l, b.l) - b.l) * u, tween);
    animate(edgeR, b.r + (Math.max(a.r, b.r) - b.r) * u, tween);
    handoff.current = setTimeout(() => land(to, null, false, true), t(HANDOFF) * 1000);
  };

  // Declared after travel and jumpTo so it never reads them before they exist.
  // Follows changes from outside only: a press has already moved the thumb, and an unrelated
  // render before the address catches up must not send it back.
  useEffect(() => {
    if (!drag.current && committed.current !== index) {
      const from = committed.current;
      committed.current = index;
      if (from < 0 || index < 0 || reduce) jumpTo(index);
      else travel(from, index);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const localX = e => e.clientX - (box.current ? box.current.left : 0) - inset;

  const handlePointerDown = (e, i) => {
    // Without dragging there is nothing to wait for: a mouse selects the moment it is pressed.
    // Touch and pen wait for the browser's click, which already tells a tap from a scroll.
    if (!draggable) {
      if (e.pointerType === 'mouse' && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey) select(i);
      return;
    }
    if (disabled || drag.current || e.button !== 0) return;
    box.current = trackRef.current.getBoundingClientRect();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch { /* Pointer capture may be unavailable after a route change. */ }
    const x = localX(e);
    const onThumb = draggable && x >= edgeL.get() && x <= edgeR.get();
    drag.current = { id: e.pointerId, x0: x, slot: i, onThumb, live: false, offset: 0, w: 0, hist: [[e.timeStamp, x]] };
    if (onThumb) {
      clearTimeout(handoff.current);
      gen.current += 1;
      edgeL.stop();
      edgeR.stop();
    } else if (!reduce) {
      e.currentTarget.dataset.pressed = '';
    }
  };

  const handlePointerMove = e => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id || !d.onThumb) return;
    const x = localX(e);
    d.hist.push([e.timeStamp, x]);
    if (d.hist.length > 8) d.hist.shift();
    if (!d.live) {
      if (Math.abs(x - d.x0) < DEADZONE) return;
      d.live = true;
      d.offset = x - edgeL.get();
      d.w = edgeR.get() - edgeL.get();
      if (trackRef.current) trackRef.current.dataset.held = '';
    }
    const width = innerW.get();
    const l = x - d.offset;
    const maxL = width - d.w;
    if (reduce) {
      const c = clamp(l, 0, maxL);
      edgeL.set(c);
      edgeR.set(c + d.w);
    } else if (l < 0) {
      edgeL.set(0);
      edgeR.set(d.w - rubber(-l, d.w));
    } else if (l > maxL) {
      edgeR.set(width);
      edgeL.set(maxL + rubber(l - maxL, d.w));
    } else {
      edgeL.set(l);
      edgeR.set(l + d.w);
    }
  };

  const release = () => {
    const d = drag.current;
    drag.current = null;
    if (trackRef.current) delete trackRef.current.dataset.held;
    const el = itemRefs.current[d.slot];
    if (el) delete el.dataset.pressed;
    return d;
  };

  const handlePointerUp = e => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    release();
    const x = localX(e);
    if (!d.live) {
      if (Math.abs(x - d.x0) <= SLOP && d.slot !== committed.current) {
        const from = committed.current;
        commit(d.slot);
        travel(from, d.slot);
      }
      return;
    }
    const v = velocityOf(d.hist, e.timeStamp);
    const flick = Math.abs(v) > FLICK;
    let to = nearestSlot(slots.current, (edgeL.get() + edgeR.get()) / 2 + project(v, glide));
    if (flick && to === committed.current) to = clamp(to + Math.sign(v), 0, list.length - 1);
    commit(to);
    if (reduce) jumpTo(to);
    else land(to, v, flick, flick);
  };

  const handlePointerCancel = e => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    release();
    if (!d.live) return;
    if (reduce) jumpTo(committed.current);
    else land(committed.current, null, false, false);
  };

  const handleKeyDown = e => {
    if (disabled) return;
    const last = list.length - 1;
    let next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = Math.min(last, index + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = Math.max(0, index - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    if (next === null) return;
    e.preventDefault();
    if (next === index) return;
    commit(next);
    jumpTo(next);
    itemRefs.current[next]?.focus();
  };

  const preset = SIZES[size] || SIZES.md;

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      data-empty={index < 0 ? '' : undefined}
      data-equal={equalSlots ? '' : undefined}
      data-draggable={draggable && !disabled ? '' : undefined}
      className={`rubber-segment${className ? ` ${className}` : ''}`}
      style={{
        '--rs-track': trackColor,
        '--rs-thumb': thumbColor,
        '--rs-ink': textColor,
        '--rs-ink-active': activeTextColor,
        '--rs-radius': `${radius}px`,
        '--rs-inset': `${inset}px`,
        '--rs-thumb-radius': `${thumbRadius}px`,
        '--rs-h': `${preset.height}px`,
        '--rs-font': `${preset.font}px`,
        '--rs-pad': `${preset.pad}px`,
        '--rs-min': `${preset.min}px`
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onLostPointerCapture={handlePointerCancel}
    >
      {list.map((item, i) => (
        <button
          key={item.value}
          ref={el => {
            itemRefs.current[i] = el;
          }}
          type="button"
          role="tab"
          id={`tab-${item.value}`}
          aria-selected={i === index}
          aria-controls={i === index ? `panel-${item.value}` : undefined}
          tabIndex={i === index || (index < 0 && i === 0) ? 0 : -1}
          disabled={disabled}
          className="rubber-segment__item"
          onPointerDown={e => handlePointerDown(e, i)}
          onKeyDown={onKeyDown ?? handleKeyDown}
          onClick={event => {
            if (!draggable) select(i);
            else if (event.detail === 0) { const from = committed.current; commit(i); travel(from, i); }
          }}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
      <m.div ref={thumbRef} className="rubber-segment__thumb" aria-hidden="true" style={{ clipPath }} />
    </div>
  );
}
