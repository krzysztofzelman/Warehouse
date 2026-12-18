import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EditorService } from './editor';
import { Refresh } from '../shared/refresh';
import { Store, Item, Batch } from '../core/store';
import { Icon } from '../shared/icon';

type Row = Item & Partial<Batch>;
@Component({ imports: [Icon, Refresh], templateUrl: 'inventory.html' })
export class Inventory {
  editor = inject(EditorService);
  s = inject(Store);
  t = this.s.t;
  batches = inject(ActivatedRoute).snapshot.routeConfig?.path === 'batches';
  query = signal('');
  filter = signal('all');
  sort = signal('name');
  asc = signal(true);
  page = signal(1);
  columns = computed(() => {
    const t = this.t;
    return [
      { key: 'id', label: 'ID', numeric: true },
      ...(this.batches
        ? [
            { key: 'batchNumber', label: t('Numer partii', 'Batch number'), numeric: false },
            { key: 'itemId', label: t('ID produktu', 'Product ID'), numeric: true },
          ]
        : []),
      { key: 'name', label: t('Produkt', 'Product'), numeric: false },
      { key: 'quantity', label: t('Stan (szt.)', 'Stock (pcs)'), numeric: true },
      { key: 'price', label: t('Cena jednostkowa', 'Unit price'), numeric: true },
      ...(this.batches
        ? [
            { key: 'date', label: t('Data', 'Date'), numeric: false },
            { key: 'status', label: 'Status', numeric: false },
          ]
        : [{ key: 'value', label: t('Wartość', 'Value'), numeric: true }]),
    ];
  });
  rows = computed(() => {
    const q = this.query().trim().toLowerCase(),
      key = this.sort(),
      dir = this.asc() ? 1 : -1,
      filter = this.filter();
    const source: Row[] = this.batches ? this.s.batches() : this.s.items();
    const value = (r: Row) => {
      switch (key) {
        case 'id':
        case 'price':
        case 'quantity':
          return r[key];
        case 'itemId':
          return r.itemId ?? 0;
        case 'batchNumber':
        case 'date':
        case 'status':
          return r[key] ?? '';
        case 'value':
          return r.quantity * r.price;
        default:
          return r.name;
      }
    };
    return source
      .filter(
        (r) =>
          (r.name + ' ' + (r.batchNumber ?? '') + ' ' + r.id + ' ' + (r.itemId ?? ''))
            .toLowerCase()
            .includes(q) &&
          (filter === 'all' || r.quantity > 0 === (filter === 'yes')),
      )
      .sort((a, b) => {
        const x = value(a),
          y = value(b);
        return (
          dir *
          (typeof x === 'number' ? x - Number(y) : x.localeCompare(String(y), this.s.locale()))
        );
      });
  });
  pages = computed(() => Math.max(1, Math.ceil(this.rows().length / 10)));
  current = computed(() => Math.min(this.page(), this.pages()));
  visible = computed(() => this.rows().slice((this.current() - 1) * 10, this.current() * 10));

  orderBy(key: string) {
    this.asc.set(this.sort() === key ? !this.asc() : true);
    this.sort.set(key);
    this.page.set(1);
  }
}
