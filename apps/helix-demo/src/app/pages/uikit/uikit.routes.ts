import type { EnvironmentProviders, Provider, Type } from '@angular/core';
import type { Routes } from '@angular/router';
import { provideHelixDynamicForms } from '@gravionlabs/helix-zod';
import { ButtonDemo } from './button/button-demo';
import { ChipsInputDemo } from './chips-input/chips-input-demo';
import { DataTableDemo } from './data-table/data-table-demo';
import { DynamicFormDemo } from './dynamicform/dynamic-form-demo';
import { advancedErrorResolver } from './dynamicform-advanced/advanced-error-resolver';
import { DynamicFormAdvancedDemo } from './dynamicform-advanced/dynamic-form-advanced-demo';
import { RatingWidget } from './dynamicform-advanced/rating-widget';
import { DynamicFormJsonDemo } from './dynamicform-json/dynamic-form-json-demo';
import { FileDemo } from './file/file-demo';
import { FormPatternsDemo } from './form-patterns/form-patterns-demo';
import { FormLayoutDemo } from './formlayout/form-layout-demo';
import { InputDemo } from './input/input-demo';
import { ListDemo } from './list/list-demo';
import { MediaDemo } from './media/media-demo';
import { MenuDemo } from './menu/menu-demo';
import { MessagesDemo } from './message/messages-demo';
import { MiscDemo } from './misc/misc-demo';
import { OverlayDemo } from './overlay/overlay-demo';
import { PagePartsDemo } from './page-parts/page-parts-demo';
import { PanelsDemo } from './panel/panels-demo';
import { TabBarDemo } from './tab-bar/tab-bar-demo';
import { UikitTableDemo } from './table/table-demo';
import { TimelineDemo } from './timeline/timeline-demo';
import { TopbarDemo } from './topbar/topbar-demo';
import { TreeDemo } from './tree/tree-demo';
import { UIKIT_MENU_ITEMS } from './uikit-menu-items';

const COMPONENTS: Record<string, Type<unknown>> = {
  button: ButtonDemo,
  'chips-input': ChipsInputDemo,
  'data-table': DataTableDemo,
  dynamicform: DynamicFormDemo,
  'dynamicform-advanced': DynamicFormAdvancedDemo,
  'dynamicform-json': DynamicFormJsonDemo,
  file: FileDemo,
  formlayout: FormLayoutDemo,
  'form-patterns': FormPatternsDemo,
  input: InputDemo,
  list: ListDemo,
  media: MediaDemo,
  menu: MenuDemo,
  message: MessagesDemo,
  misc: MiscDemo,
  overlay: OverlayDemo,
  'page-parts': PagePartsDemo,
  panel: PanelsDemo,
  'tab-bar': TabBarDemo,
  table: UikitTableDemo,
  timeline: TimelineDemo,
  topbar: TopbarDemo,
  tree: TreeDemo,
};

// Route-scoped providers — each route gets its own environment injector, so
// the two dynamic-form pages keep isolated widget registries and resolvers.
const PROVIDERS: Record<string, (Provider | EnvironmentProviders)[]> = {
  dynamicform: [provideHelixDynamicForms()],
  'dynamicform-advanced': [
    provideHelixDynamicForms({
      widgets: [{ widget: 'rating', component: RatingWidget }],
      errorMessageResolver: advancedErrorResolver,
    }),
  ],
  'dynamicform-json': [provideHelixDynamicForms()],
};

export default [
  { path: '', redirectTo: 'formlayout', pathMatch: 'full' },
  { path: 'charts', redirectTo: '/charts', pathMatch: 'full' },
  ...UIKIT_MENU_ITEMS.filter((item) => item.path != null && COMPONENTS[item.path]).map((item) => ({
    path: item.path!,
    component: COMPONENTS[item.path!],
    data: { breadcrumb: item.label },
    providers: PROVIDERS[item.path!] ?? [],
  })),
  { path: '**', redirectTo: '/notfound' },
] as Routes;
