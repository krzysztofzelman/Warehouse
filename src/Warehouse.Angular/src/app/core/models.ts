export interface Item {
  id: number;
  name: string;
  quantity: number;
  price: number;
}
export interface Batch extends Item {
  itemId: number;
  batchNumber: string;
  date: string | null;
  status: string | null;
}
export function totals(rows: Item[]) {
  return rows.reduce(
    (acc, r) => ({
      units: acc.units + r.quantity,
      cents: acc.cents + Math.round(r.price * 100 * r.quantity),
    }),
    { units: 0, cents: 0 },
  );
}
