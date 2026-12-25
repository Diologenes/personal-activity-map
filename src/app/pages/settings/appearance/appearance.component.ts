import { Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SectionHeaderComponent } from '../../../components/section-header/section-header.component';
import { LanguageComponent } from './language/language.component';
import { MapThemeComponent } from './map-theme/map-theme.component';
import { AppThemeComponent } from './app-theme/app-theme.component';

@Component({
  selector: 'app-appearance',
  imports: [TranslocoPipe, SectionHeaderComponent, MapThemeComponent, LanguageComponent, AppThemeComponent],
  templateUrl: './appearance.component.html',
})
export class AppearanceComponent {}
