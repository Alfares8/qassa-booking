import type { BarberId } from '@qassa/core';
import { useEffect, useRef } from 'react';
import { turn } from '../motion.ts';

/** The turning stripes of a barber's pole. Fills its positioned parent. */
export function Stripes({ barber = null }: { readonly barber?: BarberId | null }) {
  const layer = useRef<HTMLElement>(null);
  useEffect(() => (layer.current ? turn(layer.current, barber) : undefined), [barber]);
  return <i ref={layer} />;
}
