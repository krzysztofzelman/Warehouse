import { inject, Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, Observable } from 'rxjs';
import { Item, Batch, totals } from './models';
export type { Item, Batch } from './models';
@Injectable({ providedIn: 'root' })
export class Store {
  http = inject(HttpClient);
  en = signal(localStorage.getItem('language') === 'en');
  dark = signal(localStorage.getItem('theme') === 'dark');
  t = (pl: string, en: string) => (this.en() ? en : pl);
  locale = () => this.t('pl-PL', 'en-GB');
  money = (n: number) => n.toLocaleString(this.locale(), { style: 'currency', currency: 'PLN' });
  date = (s: string | null) =>
    s && !isNaN(Date.parse(s))
      ? new Date(s).toLocaleDateString(this.locale(), { timeZone: 'UTC' })
      : s || '—';
  items = signal<Item[]>([]);
  batches = signal<Batch[]>([]);
  sum = computed(() => totals(this.items()));
  loading = signal(false);
  offline = signal(false);
  busy = signal(false);
  success = signal(false);
  error = signal<'stock' | 'write' | ''>('');
  load() {
    if (this.loading()) return;
    this.loading.set(true);
    forkJoin({
      items: this.http.get<Item[]>('/api/items', { timeout: 10000 }),
      batches: this.http.get<Batch[]>('/api/Batch', { timeout: 10000 }),
    }).subscribe({
      next: (data) => {
        this.items.set(data.items);
        this.batches.set(data.batches);
        this.offline.set(false);
        this.loading.set(false);
      },
      error: () => {
        this.offline.set(true);
        this.loading.set(false);
      },
    });
  }
  save(request: Observable<unknown>, done: () => void) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.success.set(false);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        done();
        this.success.set(true);
        this.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(e.error === 'Not enough stock in the warehouse' ? 'stock' : 'write');
      },
    });
  }
}
