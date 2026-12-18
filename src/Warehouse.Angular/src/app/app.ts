import { Editor, EditorService } from './features/editor';
import { Component, inject, effect } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Store } from './core/store';
import { Icon } from './shared/icon';
@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icon, Editor],
  templateUrl: 'app.html',
})
export class App {
  editor = inject(EditorService);
  s = inject(Store);
  t = this.s.t;
  toggleLanguage() {
    this.s.en.set(!this.s.en());
    localStorage.setItem('language', this.t('pl', 'en'));
  }
  toggleTheme() {
    this.s.dark.set(!this.s.dark());
    localStorage.setItem('theme', this.s.dark() ? 'dark' : 'light');
  }
  constructor() {
    effect(() => {
      document.documentElement.lang = this.t('pl', 'en');
      document.body.classList.toggle('dark', this.s.dark());
    });
    this.s.load();
  }
}
