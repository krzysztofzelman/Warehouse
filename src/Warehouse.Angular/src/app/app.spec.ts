import { describe, it, expect } from 'vitest';
import { totals } from './core/models';
describe('Stock totals', () => {
  it('handles empty inventory', () => expect(totals([])).toEqual({ units: 0, cents: 0 }));
  it('sums products in grosze', () =>
    expect(
      totals([
        { id: 1, name: 'A', price: 1.12, quantity: 3 },
        { id: 2, name: 'B', price: 0.1, quantity: 2 },
      ]),
    ).toEqual({ units: 5, cents: 356 }));
});
