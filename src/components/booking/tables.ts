// Illustrative floor plan. Change these to match the real restaurant.
export type Table = { id: number; x: number; z: number; seats: 2 | 4 | 6; area: string };

export const tables: Table[] = [
  { id: 1, x: -4.5, z: 6, seats: 2, area: "Garden" },
  { id: 2, x: 4.5, z: 6, seats: 2, area: "Garden" },
  { id: 3, x: -5.5, z: 1, seats: 4, area: "Garden" },
  { id: 4, x: 5.5, z: 1, seats: 4, area: "Garden" },
  { id: 5, x: -6, z: -6, seats: 4, area: "Pavilion" },
  { id: 6, x: -2, z: -7.5, seats: 6, area: "Pavilion" },
  { id: 7, x: 2, z: -7.5, seats: 6, area: "Pavilion" },
  { id: 8, x: 6, z: -6, seats: 4, area: "Pavilion" },
];

export const tableRadius = (seats: number) => (seats === 2 ? 0.6 : seats === 4 ? 0.8 : 1);
