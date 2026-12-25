import { translate } from '@jsverse/transloco';
import { inject, InjectionToken, type FactoryProvider } from '@angular/core';

export interface HlmPaginationConfig {
  totalItemsLabel: string;
  pagesLabel: string;
  previousLabel: string;
  previousAriaLabel: string;
  nextLabel: string;
  nextAriaLabel: string;
  pageSizeAriaLabel: string;
}

function defaultConfig(): HlmPaginationConfig {
  return {
    totalItemsLabel: translate('ui.totalItems'),
    pagesLabel: translate('ui.pages'),
    nextLabel: translate('ui.next'),
    nextAriaLabel: translate('ui.goToNextPage'),
    previousLabel: translate('ui.previous'),
    previousAriaLabel: translate('ui.goToPreviousPage'),
    pageSizeAriaLabel: translate('ui.itemsPerPage'),
  };
}

const HlmPaginationConfigToken = new InjectionToken<HlmPaginationConfig>('HlmPaginationConfig');

export function provideHlmPaginationConfig(config: Partial<HlmPaginationConfig>): FactoryProvider {
  return { provide: HlmPaginationConfigToken, useFactory: () => ({ ...defaultConfig(), ...config }) };
}

export function injectHlmPaginationConfig(): HlmPaginationConfig {
  return inject(HlmPaginationConfigToken, { optional: true }) ?? defaultConfig();
}
