import { EditorService } from './editor';
import { Refresh } from '../shared/refresh';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '../core/store';
import { Icon } from '../shared/icon';
@Component({ imports: [RouterLink, Icon, Refresh], templateUrl: 'dashboard.html' })
export class Dashboard {
  editor = inject(EditorService);
  s = inject(Store);
  t = this.s.t;
  top = computed(() =>
    this.s
      .items()
      .slice()
      .sort((a, b) => b.price * b.quantity - a.price * a.quantity)
      .slice(0, 5),
  );
  available = computed(() => this.s.items().filter((i) => i.quantity > 0).length);
  stats = computed(
    () =>
      [
        ['box', this.t('Produkty', 'Products'), this.s.items().length],
        ['warehouse', this.t('Liczba sztuk', 'Total units'), this.s.sum().units],
        [
          'money',
          this.t('Wartość magazynu', 'Stock value'),
          this.s.money(this.s.sum().cents / 100),
        ],
        ['layers', this.t('Widoczne partie', 'Visible batches'), this.s.batches().length],
      ] as const,
  );
}
