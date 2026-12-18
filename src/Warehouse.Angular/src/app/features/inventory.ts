import { Component, inject, signal, computed, ElementRef, viewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators as V } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Store, Item, Batch } from '../core/store';
import { Icon } from '../shared/icon';
type Action = 'add' | 'edit' | 'delete' | 'dispatch';
type Row = Item & Partial<Batch>;
@Component({ imports: [ReactiveFormsModule, Icon], templateUrl: 'inventory.html' })
export class Inventory {
  s = inject(Store);
  t = this.s.t;
  batches = inject(ActivatedRoute).snapshot.routeConfig?.path === 'batches';
  path = this.batches ? '/api/Batch' : '/api/items';
  query = signal('');
  filter = signal('all');
  sort = signal('name');
  asc = signal(true);
  page = signal(1);
  rows = computed(() => {
    const q = this.query().trim().toLowerCase(),
      key = this.sort(),
      dir = this.asc() ? 1 : -1,
      filter = this.filter();
    const source: Row[] = this.batches ? this.s.batches() : this.s.items();
    const value = (r: Row) =>
      key === 'price'
        ? r.price
        : key === 'quantity'
          ? r.quantity
          : key === 'value'
            ? r.quantity * r.price
            : r.name;
    return source
      .filter(
        (r) =>
          (r.name + ' ' + (r.batchNumber ?? '')).toLowerCase().includes(q) &&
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
  action: Action = 'add';
  row?: Row;
  dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  fb = inject(NonNullableFormBuilder);
  text = [V.required, V.pattern(/.*\S.*/)];
  form = this.fb.group({
    name: ['', this.text],
    quantity: [0, [V.required, V.min(0), V.max(2147483647), V.pattern(/^\d+$/)]],
    price: [0, [V.required, V.min(0), V.pattern(/^\d+(\.\d{1,2})?$/)]],
    batchNumber: ['', this.text],
    itemId: [0, V.min(1)],
    date: ['', V.required],
    status: ['', this.text],
  });
  available(id: number) {
    return this.s
      .batches()
      .filter((b) => b.itemId === id && b.quantity > 0)
      .reduce((n, b) => n + b.quantity, 0);
  }
  open(action: Action, row?: Row) {
    this.action = action;
    this.row = row;
    this.s.error.set('');
    this.s.success.set(false);
    this.form.reset({
      name: row?.name ?? '',
      quantity: row?.quantity ?? 0,
      price: row?.price ?? 0,
      batchNumber: row?.batchNumber ?? '',
      itemId: row?.itemId ?? 0,
      date: row?.date ?? '',
      status: row?.status ?? '',
    });
    this.form.enable();
    const c = this.form.controls;
    if (action === 'dispatch') {
      this.form.disable();
      c.quantity.enable();
      c.quantity.setValue(1);
      c.itemId.enable();
    } else if (this.batches) c.name.disable();
    else {
      c.itemId.disable();
      c.batchNumber.disable();
      c.date.disable();
      c.status.disable();
    }
    this.dialog().nativeElement.showModal();
  }
  submit() {
    const id = this.row?.id,
      url = this.path + '/' + id,
      h = this.s.http,
      done = () => this.dialog().nativeElement.close();
    if (this.action === 'delete') return this.s.save(h.delete(url), done);
    const { name, quantity, price, itemId, batchNumber, date, status } = this.form.getRawValue();
    if (this.form.invalid) return;
    if (this.action === 'dispatch') {
      if (quantity < 1 || quantity > this.available(itemId)) return;
      return this.s.save(
        h.post('/api/Batch/wydanie', { itemId, quantity }, { responseType: 'text' }),
        done,
      );
    }
    const body = this.batches
      ? { itemId, batchNumber, quantity, price, date, status }
      : { name, quantity, price };
    if (id) return this.s.save(h.put(url, body), done);
    // Blazor zwiększał ilość każdej pozycji o identycznej nazwie, bez zmiany jej ceny.
    if (!this.batches) {
      const same = this.s.items().filter((i) => i.name === name);
      if (same.length)
        return this.s.save(
          forkJoin(
            same.map((i) =>
              h.put(this.path + '/' + i.id, { ...i, quantity: i.quantity + quantity }),
            ),
          ),
          done,
        );
    }
    this.s.save(h.post(this.path, body), done);
  }
}
