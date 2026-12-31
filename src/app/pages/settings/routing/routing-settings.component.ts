import { Component, computed, inject, signal } from '@angular/core';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleCheck, lucideInfo } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlert, HlmAlertDescription, HlmAlertTitle } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue } from '@spartan-ng/helm/select';
import { RoutingProviderSchema, type RoutingProvider } from '../../../../shared/schemas/app-settings.schema';
import { SectionHeaderComponent } from '../../../components/section-header/section-header.component';
import { SettingsService } from '../../../services/settings.service';

@Component({
  selector: 'app-routing-settings',
  imports: [
    SectionHeaderComponent,
    TranslocoPipe,
    NgIcon,
    HlmAlert,
    HlmAlertDescription,
    HlmAlertTitle,
    HlmButton,
    HlmInput,
    HlmSwitch,
    HlmSelect,
    HlmSelectContent,
    HlmSelectItem,
    HlmSelectPortal,
    HlmSelectTrigger,
    HlmSelectValue,
  ],
  providers: [provideIcons({ lucideCircleCheck, lucideInfo })],
  templateUrl: './routing-settings.component.html',
})
export class RoutingSettingsComponent {
  protected readonly routeOptions = ['avoidFerries', 'avoidSteps'] as const;
  protected readonly settings = inject(SettingsService);
  protected readonly provider = computed(() => this.settings.routing().provider);
  protected readonly providers = computed(() => RoutingProviderSchema.options.filter((provider) => provider !== 'demo' || this.settings.remoteConfig().valhallaDemoServer));
  protected readonly label = (provider: RoutingProvider) => translate('settings.routing.' + provider);
  protected readonly saving = signal(false);
  protected readonly key = signal('');
  protected readonly trimmedKey = computed(() => this.key().trim());

  protected async save(provider: RoutingProvider | null | undefined, key?: string) {
    if (!provider || this.saving() || (!key && provider === this.provider())) return;
    this.saving.set(true);
    try {
      await this.settings.saveRouting(provider, key);
      this.key.set('');
      if (key) toast.success(translate('settings.apiKeySaved'));
    } catch (error) {
      toast.error(translate('settings.couldNotSaveSettings'));
      console.error(error);
    } finally {
      this.saving.set(false);
    }
  }
}
