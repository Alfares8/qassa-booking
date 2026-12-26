import { gsap } from 'gsap';
import type { BarberId } from '@qassa/core';

/** Height of one turn of the stripes in stripes.svg, in pixels. */
const TURN = 48;
const SECONDS_PER_TURN = 5;

export const prefersStillness = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

const turning = new Map<HTMLElement, { readonly barber: BarberId | null; readonly tween: gsap.core.Tween }>();

/** Keeps one piece of stripes turning until the returned function is called. */
export function turn(element: HTMLElement, barber: BarberId | null): () => void {
  if (prefersStillness()) return () => undefined;
  const tween = gsap.fromTo(element, { y: 0 }, { y: TURN, duration: SECONDS_PER_TURN, ease: 'none', repeat: -1 });
  // Same starting point for all pieces, as if one motor drove the pole.
  tween.startTime(0);
  turning.set(element, { barber, tween });
  return () => {
    turning.delete(element);
    tween.kill();
  };
}

/** Spins a pole fast and lets it slow down. Without a barber all poles spin. */
export function whirl(barber?: BarberId): void {
  const tweens = [...turning.values()].filter((piece) => !barber || piece.barber === barber).map(({ tween }) => tween);
  if (tweens.length > 0) gsap.fromTo(tweens, { timeScale: 9 }, { timeScale: 1, duration: 1.8, ease: 'power2.out' });
}

/** Sends a copy of `target` from the pole to its place in the diary. */
export function flyIn(target: HTMLElement, from: DOMRect): void {
  if (prefersStillness()) return;
  const to = target.getBoundingClientRect();
  const strip = target.cloneNode(true) as HTMLElement;
  strip.className = 'stripes strip-in-flight';
  document.body.append(strip);
  target.style.visibility = 'hidden';
  gsap
    .timeline({
      onComplete: () => {
        strip.remove();
        target.style.visibility = '';
      },
    })
    .fromTo(strip, { x: from.left, width: from.width, height: from.height }, { x: to.left, width: to.width, height: to.height, duration: 0.95, ease: 'power3.inOut' }, 0)
    // A different ease for the vertical part bends the path.
    .fromTo(strip, { y: from.top }, { y: to.top, duration: 0.95, ease: 'power2.in' }, 0);
}
