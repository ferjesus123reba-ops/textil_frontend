import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Ui } from './components/ui/ui';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Ui],
  template: `<router-outlet /><app-ui />`,
})
export class App {}
