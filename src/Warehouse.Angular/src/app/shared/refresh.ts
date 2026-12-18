import { Component, inject } from '@angular/core';
import { Store } from '../core/store';
import { Icon } from './icon';
@Component({
  selector: 'w-refresh',
  imports: [Icon],
  template: `<button
    [disabled]="s.loading() || s.busy()"
    [title]="s.t('Odśwież', 'Refresh')"
    (click)="s.load(); s.success.set(false)"
  >
    <w-icon name="refresh" />
  </button>`,
})
export class Refresh {
  s = inject(Store);
}
