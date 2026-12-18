import { Component, input } from '@angular/core';
const paths = {
  box: 'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10M7 5l9 5',
  home: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  layers: 'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  warehouse: 'M2 21V8l10-5 10 5v13H2 M6 21V11h12v10 M6 14h12 M6 17h12',
  money: 'M3 6h18v12H3z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M6 12h.2M18 12h.2',
  edit: 'M4 16L17 3l4 4L8 20l-5 1z M14 6l4 4',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
  moon: 'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1',
  refresh: 'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
  plus: 'M4 12h16M12 4v16',
  out: 'M3 12h17M14 6l6 6-6 6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
};
@Component({
  selector: 'w-icon',
  template:
    '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="paths[name()]"/></svg>',
})
export class Icon {
  paths = paths;
  name = input.required<keyof typeof paths>();
}
