import { Component } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { RouterLink, RouterOutlet } from '@angular/router';
import { NzTagComponent } from 'ng-zorro-antd/tag';

@Component({
  selector: 'app-docs',
  templateUrl: './docs.component.html',
  styleUrls: ['./docs.component.scss'],
  imports: [NzMenuModule, NzIconModule, RouterLink, RouterOutlet, NzTagComponent],
})
export class DocsComponent {}
