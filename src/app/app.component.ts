import { Component } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import libraryPackage from '../../packages/jsonforms-zorro-wrapper/package.json';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  imports: [NzIconModule, RouterOutlet, RouterLink, RouterLinkActive],
})
export class AppComponent {
  readonly version = libraryPackage.version;
}
