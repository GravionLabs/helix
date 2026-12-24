import { dirname, join, resolve } from 'node:path';
import ts from 'typescript';
import { beforeAll, describe, expect, it } from 'vitest';

// Everything helix-shell exports has its new place (ADR 0041, #1738). A new export of the shell needs a line here.
const ROOT = resolve(__dirname, '../..');

type Entry = 'app' | 'web' | 'ui';

/** Old name of helix-shell, then the entry that has it now and its name there. */
const NAMES: readonly (readonly [string, Entry, string])[] = [
  ['AlertItem', 'web', 'HxAlertItem'],
  ['BadgeSeverity', 'ui', 'HxTagSeverity'],
  ['CustomEnvironment', 'ui', 'HxCustomEnvironment'],
  ['Environment', 'ui', 'HxEnvironment'],
  ['EnvironmentValue', 'ui', 'HxEnvironmentValue'],
  ['HELIX_BREADCRUMB', 'web', 'HX_BREADCRUMB'],
  ['HELIX_DEFAULT_TOPBAR_ACTIONS', 'web', 'HX_DEFAULT_TOPBAR_ACTIONS'],
  ['HelixAccess', 'web', 'HxAccess'],
  ['HelixAlertAction', 'web', 'HxAlertAction'],
  ['HelixAppLayout', 'web', 'HxWebLayout'],
  ['HelixBadge', 'ui', 'HxTag'],
  ['HelixBreadcrumb', 'web', 'HxBreadcrumb'],
  ['HelixConfigurator', 'web', 'HxConfigurator'],
  ['HelixConfiguratorAction', 'web', 'HxConfiguratorAction'],
  ['HelixDarkModeAction', 'web', 'HxDarkModeAction'],
  ['HelixEmpty', 'web', 'HxEmpty'],
  ['HelixEmptyState', 'ui', 'HxEmptyState'],
  ['HelixEmptyStateSize', 'ui', 'HxEmptyStateSize'],
  ['HelixEnvironmentBadge', 'ui', 'HxEnvironmentBadge'],
  ['HelixError', 'web', 'HxError'],
  ['HelixFeature', 'web', 'HxFeature'],
  ['HelixFeaturesWidget', 'web', 'HxFeaturesWidget'],
  ['HelixFloatingConfigurator', 'web', 'HxFloatingConfigurator'],
  ['HelixFooter', 'web', 'HxFooter'],
  ['HelixFooterColumn', 'web', 'HxFooterColumn'],
  ['HelixFooterLink', 'web', 'HxFooterLink'],
  ['HelixFooterWidget', 'web', 'HxFooterWidget'],
  ['HelixFormField', 'ui', 'HxField'],
  ['HelixHeroWidget', 'web', 'HxHeroWidget'],
  ['HelixHighlight', 'web', 'HxHighlight'],
  ['HelixHighlightsWidget', 'web', 'HxHighlightsWidget'],
  ['HelixLanding', 'web', 'HxLanding'],
  ['HelixLogin', 'web', 'HxLogin'],
  ['HelixLoginCredentials', 'web', 'HxLoginCredentials'],
  ['HelixMobileMenuAction', 'web', 'HxMobileMenuAction'],
  ['HelixNavGroup', 'web', 'HxNavGroup'],
  ['HelixNavLink', 'web', 'HxNavLink'],
  ['HelixNavRail', 'web', 'HxNavRail'],
  ['HelixNavRailItem', 'web', 'HxNavRailItem'],
  ['HelixNavStyle', 'web', 'HxNavStyle'],
  ['HelixNotfound', 'web', 'HxNotfound'],
  ['HelixNotfoundSuggestion', 'web', 'HxNotfoundSuggestion'],
  ['HelixPageHeader', 'ui', 'HxPageHeader'],
  ['HelixPricingPlan', 'web', 'HxPricingPlan'],
  ['HelixPricingWidget', 'web', 'HxPricingWidget'],
  ['HelixRouteMenuItem', 'web', 'HxRouteMenuItem'],
  ['HelixSearchAction', 'web', 'HxSearchAction'],
  ['HelixSelect', 'ui', 'HxSelect'],
  ['HelixStatCard', 'ui', 'HxStatCard'],
  ['HelixStatSeverity', 'ui', 'HxStatSeverity'],
  ['HelixStatusBar', 'app', 'HxStatusBar'],
  ['HelixStatusBarTone', 'app', 'HxStatusBarTone'],
  ['HelixStatusBarVersion', 'web', 'HxStatusBarVersion'],
  ['HelixTestimonial', 'web', 'HxTestimonial'],
  ['HelixTopbar', 'web', 'HxTopbar'],
  ['HelixTopbarActionConfig', 'web', 'HxTopbarActionConfig'],
  ['HelixTopbarActionPosition', 'web', 'HxTopbarActionPosition'],
  ['HelixTopbarBuiltInAction', 'web', 'HxTopbarBuiltInAction'],
  ['HelixTopbarCustomAction', 'web', 'HxTopbarCustomAction'],
  ['HelixTopbarWidget', 'web', 'HxTopbarWidget'],
  // The store is split: what is remembered is `HxLayoutState`, the theme `HxTheme`, the rest the service of /web.
  ['LayoutConfig', 'web', 'HxMenuMode'],
  ['LayoutState', 'web', 'HxNavigationState'],
  ['LayoutStore', 'web', 'HxNavigationState'],
  ['MenuMode', 'web', 'HxMenuMode'],
  ['authRoutes', 'web', 'hxAuthRoutes'],
  ['defineTopbarActions', 'web', 'defineTopbarActions'],
  ['helixBreadcrumbsFromRoutes', 'web', 'hxBreadcrumbsFromRoutes'],
  ['helixMenuLinksFrom', 'web', 'hxMenuLinksFrom'],
  ['helixNavGroupsFromMenu', 'web', 'hxNavGroupsFromMenu'],
  ['helixRoutesFrom', 'web', 'hxRoutesFrom'],
];

const FILES = {
  shell: join(ROOT, 'projects/shell/src/public-api.ts'),
  app: join(ROOT, 'projects/app/src/public-api.ts'),
  web: join(ROOT, 'projects/app/web/public_api.ts'),
  ui: join(ROOT, 'projects/ui/src/public-api.ts'),
};

const exported = {} as Record<keyof typeof FILES, string[]>;

beforeAll(() => {
  const config = ts.getParsedCommandLineOfConfigFile(
    join(ROOT, 'tsconfig.json'),
    {},
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => undefined },
  );
  const program = ts.createProgram(Object.values(FILES), {
    ...config?.options,
    paths: {
      '@gravionlabs/helix-ui': [FILES.ui],
      '@gravionlabs/helix-app': [FILES.app],
      '@gravionlabs/helix-app/web': [FILES.web],
    },
    baseUrl: dirname(FILES.shell),
    noEmit: true,
  });
  const checker = program.getTypeChecker();
  for (const [name, file] of Object.entries(FILES)) {
    const source = program.getSourceFile(file) as ts.SourceFile;
    const symbol = checker.getSymbolAtLocation(source) as ts.Symbol;
    exported[name as keyof typeof FILES] = checker.getExportsOfModule(symbol).map((s) => s.name);
  }
}, 120_000);

describe('the public API of helix-shell', () => {
  it('has a new name for every export, and no line for a name it does not export', () => {
    expect([...exported.shell].sort()).toEqual(NAMES.map(([old]) => old).sort());
  });

  it('has every new name exported by its new entry', () => {
    const missing = NAMES.filter(([, entry, name]) => !exported[entry].includes(name)).map(
      ([old, entry, name]) => `${old} → ${entry}: ${name}`,
    );
    expect(missing).toEqual([]);
  });
});
