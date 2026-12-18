import {
  Component,
  inject,
  Injectable,
  ElementRef,
  viewChild,
  ChangeDetectorRef,
} from '@angular/core';
import { Subject, forkJoin } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators as V } from '@angular/forms';

import { Store, Item, Batch } from '../core/store';

type Action = 'add' | 'edit' | 'delete' | 'dispatch';
type Row = Item & Partial<Batch>;

@Injectable({ providedIn: 'root' })
export class EditorService {
  requests = new Subject<{ action: Action; batches: boolean; row?: Row }>();
  open(action: Action, batches: boolean, row?: Row) {
    this.requests.next({ action, batches, row });
  }
}
@Component({ selector: 'w-editor', imports: [ReactiveFormsModule], templateUrl: 'editor.html' })
export class Editor {
  s = inject(Store);
  t = this.s.t;
  batches = false;
  get path() {
    return this.batches ? '/api/Batch' : '/api/items';
  }
  cd = inject(ChangeDetectorRef);
  constructor() {
    inject(EditorService)
      .requests.pipe(takeUntilDestroyed())
      .subscribe(({ action, batches, row }) => {
        this.batches = batches;
        this.open(action, row);
      });
  }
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
    this.cd.detectChanges();
    const dialog = this.dialog().nativeElement;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('input,select,footer button')?.focus();
  }
  submit() {
    if (this.s.busy()) return;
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
