import { Routes } from '@angular/router';
import { Dashboard } from './features/dashboard';
import { Inventory } from './features/inventory';
export const routes: Routes = [
  { path: 'dashboard', component: Dashboard },
  { path: 'products', component: Inventory },
  { path: 'batches', component: Inventory },
  { path: '**', redirectTo: 'dashboard' },
];
