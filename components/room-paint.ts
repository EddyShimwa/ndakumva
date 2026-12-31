import type { CSSProperties } from 'react';
import { PAINT, type Paint } from '@/lib/people';
export const paint = (p: Paint) => {
  const c = PAINT[p];
  return { '--wall': c.wall, '--dado': c.dado, '--floor': c.floor, '--line': c.line, '--door': c.door, '--door-dark': c.doorDark } as CSSProperties;
};
