export const PEOPLE = [
  ['big-laugh', 'Big Laugh'], ['early-riser', 'Early Riser'], ['tea-lover', 'Tea Lover'],
  ['slow-dancer', 'Slow Dancer'], ['night-walker', 'Night Walker'], ['bookworm', 'Bookworm'],
  ['good-cook', 'Good Cook'], ['daydreamer', 'Daydreamer'], ['storyteller', 'Storyteller'],
] as const;
export const nameOf = (id: string | null) => PEOPLE.find(([k]) => k === id)?.[1] ?? '';

export type Paint = 'door' | 'job' | 'mother' | 'bills' | 'grief';
export const PAINT: Record<Paint, { wall: string; dado: string; floor: string; line: string; door: string; doorDark: string }> = {
  door: { wall: '#CFE3D4', dado: '#A5362A', floor: '#571C1A', line: '#1F3F93', door: '#2C58A8', doorDark: '#14305F' },
  job: { wall: '#C9DEEC', dado: '#1F3F93', floor: '#13265C', line: '#D8472F', door: '#D8472F', doorDark: '#A93220' },
  mother: { wall: '#F2CFD9', dado: '#1D5B45', floor: '#103629', line: '#F2C230', door: '#E9B21F', doorDark: '#B98508' },
  bills: { wall: '#F3DE8B', dado: '#5C2352', floor: '#391231', line: '#1D5B45', door: '#23795A', doorDark: '#165640' },
  grief: { wall: '#DCD8EA', dado: '#15505F', floor: '#0B313B', line: '#A5362A', door: '#B5432F', doorDark: '#852C1D' },
};
export const paintOf = (slug: string | null): Paint => (slug && slug in PAINT ? (slug as Paint) : 'door');
