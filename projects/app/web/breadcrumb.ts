import { InjectionToken } from '@angular/core';

export interface HxBreadcrumb {
  label: string;
  route?: string;
}

export const HX_BREADCRUMB = new InjectionToken<HxBreadcrumb[]>('HX_BREADCRUMB', {
  factory: () => [],
});
