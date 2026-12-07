# Changelog

All notable changes to this project are documented here. Generated with
[git-cliff](https://github.com/orhun/git-cliff) from [Conventional Commits](https://www.conventionalcommits.org/).

The 22.0.0 section holds all earlier history. Migration notes: [inset shell](https://github.com/GravionLabs/helix/blob/main/docs/MIGRATION-inset-shell.md), [helix-app](https://github.com/GravionLabs/helix/blob/main/docs/MIGRATION-helix-app.md).

## [Unreleased]

### Documentation

- Pages for helix-zod and helix-ag-grid, landing cards for every package (#1363) (#1583)
- Getting-started guide for ui, shell, font and icons (#1362) (#1584)
- Add CONTRIBUTING, SECURITY and the versioning policy (#1366)
## [23.0.0] - 2026-12-07

### Added

- Pick list with a search field (hx-quick-pick) (#1448) (#1513)
- Hx-view-outlet renders the content of a view per platform (#1445) (#1518)
- Binding from a keyboard event and its canonical form (#1455) (#1522)
- Hx-tab-bar shows a tab icon and a note, and names an unread tab (#1475) (#1525)
- Shortcut recorder as a form control (hx-shortcut-recorder) (#1456) (#1526)
- The all-tabs menu of hx-tab-bar marks the active and the unread tab and shows the icon (#1476) (#1527)
- Helix-lint checks the CSP and the minimum window size of a Tauri config (#1498) (#1529)
- The Tauri config check merges the given config variants (#1499) (#1530)
- An app turns off one rule of the Tauri config check with a reason (#1500) (#1531)
- HxCommandRegistry (register, execute, enabled condition) (#1450) (#1520)
- One view list drives the desktop and the mobile frame (#1446) (#1521)
- Command palette bound to the registry (hx-command-palette) (#1451) (#1534)
- Hx-tab-bar shares the strip between the tabs before it scrolls (#1477) (#1535)
- Palette modes by prefix that an app adds (#1452) (#1536)
- Recently used commands rank first in the palette (#1453) (#1537)
- Split tree of the editor area as pure functions (#1479) (#1538)
- HxEditorTabs opens, pins, moves and closes the tabs of a group (#1480) (#1540)
- HxEditorTabs splits into groups and moves tabs between them (#1481) (#1542)
- HxShortcutRegistry with effective bindings, user overrides and conflicts (#1457) (#1541)
- Key events run the bound command (provideHxShortcuts) (#1458) (#1543)
- Settings item kind shortcut for HxSettingsView (#1459) (#1544)
- The command palette shows the effective binding of a command (#1460) (#1545)
- The editor area state serialises and restores (#1482) (#1546)
- Hx-editor-area renders the split tree with a tab bar per group (#1483) (#1547)
- Hx-editor-area offers close and split entries in the tab menu (#1484) (#1548)
- The update service and the app info move to the main entry, their status items to /frame (#1433) (#1550)
- Rust crate tauri-plugin-helix with init() and a Cargo workspace at the repository root (#1437) (#1551)
- A script writes the release version into the Cargo workspace (#1439) (#1552)
- Storage backend interface with localStorage and memory backends (#1461) (#1553)
- **[breaking]** The package @gravionlabs/helix-tauri holds the Tauri code, helix-app has no /tauri entry (#1434) (#1554)
- HxAppShell right panel with open state, width and a splitter (#1468) (#1557)
- Injection tokens for invoke, listen and channels with one command error type (#1486) (#1560)
- Typed settings store with defaults, sanitize and ordered writes (#1462) (#1561)
- Serialisable command error in tauri-plugin-helix (#1487) (#1562)
- Adapter from the settings store to the Appearance page (#1463) (#1563)
- EventSignal turns an event into a signal (#1488) (#1564)
- Layout state service that remembers sidebar, active view and panels (#1467) (#1565)
- Test mock for the IPC tokens (#1489) (#1566)
- Sample backend for the browser, chosen by provideHxIpc (#1490) (#1567)
- HxLayoutState binds HxAppShell to the remembered layout (#1469) (#1568)
- Page that runs helix-tauri on the sample backend (#1491) (#1569)
- Zoom service with a backend interface, CSS zoom and Ctrl/Cmd keys (#1470) (#1570)
- Update_check and update_install in tauri-plugin-helix (#1493) (#1571)
- Zoom commands in the command registry and HxStatusZoom on the zoom service (#1471) (#1572)
- Zoom backend on the webview zoom (#1472) (#1573)
- Update service honours an auto-check value and reads the app info on use (#1492) (#1574)
- Updates settings page registered with one call (#1496) (#1576)
- Update backend of helix-tauri on the crate commands (#1494) (#1575)
- ProvideTauriAppInfo reads version and channel from the app (#1495) (#1578)
- Restart after an update on macOS without a second Dock icon (#1497) (#1579)
- Commands for an atomic JSON document in the app config directory (#1464) (#1580)
- File storage backend on the plugin commands (#1465) (#1581)
- An edit of the settings file from outside reaches the store (#1466) (#1582)

### Documentation

- Docs page and demo for the pick list and the fuzzy matching (#1449) (#1519)
- The Tauri config check in the lint docs and in the Tauri section of Helix Desktop (#1501) (#1532)
- ADR editor area tab model, its persisted state and the hx-tab-bar additions (#1474) (#1533)
- Demo page and docs for the command registry and the palette (#1454) (#1539)
- Demo page and guide for the editor area (#1485) (#1549)
- Helix-tauri page, crate as Git dependency, and the Tauri part of the migration note (#1441) (#1559)
- Recipe for restoring window size and position with tauri-plugin-window-state (#1473) (#1577)
- Update CHANGELOG.md for v23.0.0 [skip ci]

### Fixed

- Hx-tab-bar keeps the scroll position on tab updates and reveals a tab opened in the background (#1478) (#1528)
## [22.20.0] - 2026-12-06

### Added

- The frames move to the entry @gravionlabs/helix-app/frame (#1427) (#1504)
- Frame.css holds the CSS of the frame, styles.css none of it (#1428) (#1505)

### Changed

- Projects/desktop becomes projects/app and the package @gravionlabs/helix-app (#1424) (#1502)
- The Desktop section of the demo becomes App (#1430) (#1507)

### Documentation

- ADR 0036 helix-app, its split with helix-ui, and Tauri in helix-tauri (#1409) (#1422)
- Docs, site and Design System name helix-app, with a migration note (#1431) (#1508)
## [22.19.0] - 2026-12-06

### Added

- HxAppShell ignores showView and selectView for a view not on the platform (#1444)
- HxAppShell ignores showView and selectView for a view not on the platform (#1444) (#1514)
## [22.18.0] - 2026-12-06

### Added

- HxMobileShell builds the bottom bar and the drawer from the views (#1443)
- HxMobileShell builds the bottom bar and the drawer from the views (#1443) (#1512)
## [22.17.0] - 2026-12-06

### Added

- Fuzzy matching as a pure function (hxFuzzyMatch, hxFuzzyRank) (#1447)
- Fuzzy matching as a pure function (hxFuzzyMatch, hxFuzzyRank) (#1447) (#1510)
- HelixView with platforms, mobile placement and content per platform (#1442)
- HelixView with platforms, mobile placement and content per platform (#1442) (#1511)
## [22.16.0] - 2026-12-05

### Added

- Splitter with a grip as in VS Code (#1406) (#1407)
## [22.15.0] - 2026-12-05

### Added

- Hx-activity-bar gets `side` and `size`, hx-app-shell gets a right activity slot (#1400) (#1403)

### Fixed

- Issues runs on pull_request instead of pull_request_target (#1401) (#1402)
## [22.14.0] - 2026-11-30

### Added

- H1 double strand as the default mark of the nav rail (#1375) (#1389)

### Other

- Next (#1390)
## [22.13.0] - 2026-11-30

### Added

- Carrier for the platform modifier key (Ctrl or Cmd) (#1245) (#1327)
- Hx-field wires the single-input composite controls (#1249) (#1330)
- Carrier for a second action on a list row (#1256) (#1332)
- Font family tokens for apps without helix-shell (#1247) (#1328)
- Shortcut on a menu item, shown as hx-kbd (#1259) (#1333)
- The stylelint preset forbids raw control type selectors (#1273) (#1334)
- Hx-dialog asks before it discards unsaved changes (#1253) (#1331)
- Carrier for the minimum window width without horizontal scroll (#1244) (#1326)
- Testing entry point source with HxFieldHarness (#1313) (#1324)
- HxSelectHarness in helix-ui/testing (#1314) (#1335)
- Option template and tooltips in hx-select-button (#1306) (#1336)
- HxSwitchHarness and HxCheckboxHarness in helix-ui/testing (#1315) (#1337)
- HxDialogHarness and HxMessageHarness in helix-ui/testing (#1317) (#1338)
- Button, select-button and toggle-button harnesses in helix-ui/testing (#1316) (#1339)
- HxListHarness and HxListRowHarness in helix-ui/testing (#1318) (#1340)
- Carrier for a readable line length (#1243) (#1341)
- Carrier for a minimum interactive target size (#1246) (#1342)
- Footer and size for dialogs of HxDialogService (#1254) (#1343)
- Scrollbar look on WebKitGTK and WebView2 (#1260) (#1344)
- Carrier to separate a destructive action in the dialog footer (#1255) (#1345)
- Hx-field wires hx-multi-select and hx-date-time-range-picker (#1321) (#1346)
- Hx-field group mode for radio groups, hx-slider and hx-select-button (#1322) (#1347)
- Hx-field wires the input of hx-input-group (#1323) (#1348)
- Carrier to show field errors only after the first submit (#1250) (#1351)

### Documentation

- Root README lists all seven packages and the current scripts (#1354) (#1379)
- Package READMEs of code, desktop, shell, ui, zod and tokens are current (#1355) (#1380)
- HELIX-SHELL without helix-core names, with the exported parts it misses (#1356) (#1381)
- Brand book for the rebuilt Helix, double strand (H1) as the mark (#1371) (#1377)
- HELIX-UI, THEMING and the landing page carry current counts, sizes and lists (#1357) (#1382)
- ROADMAP shows the current state and the next steps (#1358) (#1383)
- RELEASING and file-structure conventions match the practice (#1359) (#1384)
- Every published page is in the sidebar; stubs and dead references are gone (#1360) (#1385)
- Demo spec and app guide on the testing harnesses (#1319) (#1387)

### Other

- Next (#1329)
## [22.12.0] - 2026-11-29

### Added

- Settings registry, item kinds and search (#1278) (#1299)
- System color mode in HxTheme (#1277) (#1298)
- Hx-settings-view frame with search, group tree and breadcrumb (#1279) (#1300)
- Setting item rows and section forms (#1280) (#1307)
- Shared Appearance & Behavior and General settings groups (#1281) (#1308)

### Documentation

- Settings view in helix-desktop (#1276) (#1297)
- Settings view demo page and README (#1282) (#1310)

### Fixed

- The active item marker of the activity bar bends around the corners (#1288) (#1289)
- CSS build tests leave temp directories behind (#1301) (#1302)
- The overlay nav rail below 992px keeps the inset style and shows a strip when closed (#1272) (#1303)
- The popover of an hx-status-item at the start of the bar opens past the window edge (#1283) (#1309)

### Other

- Next (#1287)
## [22.11.0] - 2026-11-27

### Added

- A content slot in HxConfirmation for an option in the question (#1269) (#1270)
## [22.10.1] - 2026-11-27

### Documentation

- Accept ADR 0013 size classes for hx-dialog (#1266) (#1267)
## [22.10.0] - 2026-11-26

### Added

- Template check helix/no-raw-control (#1213) (#1225)
- Stylelint preset of helix-lint (#1212) (#1239)
- Helix uses the lint preset and publishes it (#1214) (#1240)
- Size classes for hx-dialog (size input) (#1230) (#1252)
- Ship the style guide at node_modules/@gravionlabs/helix-ui/styleguide (#1236) (#1263)
- Form-patterns demo page and Form patterns page on the site (#1237) (#1265)

### Documentation

- Accept ADR 0008 with amendments and ADR 0004 (#1227) (#1241)
- Core of the base UX style guide in docs/styleguide, UX rules moved into it (#1228) (#1248)
- Forms deep dive of the style guide (#1229) (#1251)
- Components deep dive (button hierarchy, which primitive for which job) (#1232) (#1257)
- Color roles deep dive of the style guide (#1233) (#1258)
- Platform deep dive (Ctrl/Cmd, WebKitGTK, WebView2) (#1234) (#1261)
- UX review rubric with the fixed code-review output (#1235) (#1262)
- Dialogs deep dive of the style guide (#1231) (#1264)
## [22.9.0] - 2026-11-26

### Added

- Type scale --h-font-size-* and spacing --h-space-* tokens (#1209) (#1218)
- Form field hx-field (#1210) (#1219)
- List row primitive hx-list and hx-list-row (#1211) (#1220)

### Documentation

- UX style guide, a Helix base guide that app guides extend (#1208) (#1207)
- ADR type scale, spacing, form field, list row and lint preset (#1215) (#1217)
## [22.8.0] - 2026-11-22

### Added

- Code area in the demo app and helix-code guide (#1142) (#1179)
- Helix theme and syntax highlighting for CodeMirror (#1140) (#1180)
- Language loading by file name (#1141) (#1181)
- Code editor host component hx-code-editor (#1143) (#1182)
- Diff view hx-diff-view, split and unified (#1144) (#1183)
- Change navigation and layout by width in the diff view (#1145) (#1184)
- Changed-files list hx-changed-files (#1146) (#1185)
- Line comments on the diff view (#1147) (#1186)
- Finding marks on the diff view (#1148) (#1187)
- Comment threads with replies and resolved state (#1149) (#1188)
- Accept and reject of single changes in the unified diff view (#1150) (#1189)
- Line diff and merge functions (#1151) (#1190)
- Conflict markers in the editor with accept actions (#1152) (#1191)
- Two-version merge picker hx-conflict-merge (#1153) (#1192)
- Lane assignment for the commit graph (#1154) (#1193)
- Commit graph component hx-commit-graph (#1155) (#1194)
- Virtual scrolling and paging in the commit graph (#1156) (#1195)

### Dependencies

- Update Angular to 22.3 (#1175) (#1196)

### Documentation

- ADR helix-code package and CodeMirror dependency (#1138) (#1176)

### Other

- Next (#1177)
## [22.7.0] - 2026-11-22

### Added

- Update hook before the install, progress and manual check (#1166) (#1170)

### Dependencies

- Update all dependencies (#1160) (#1169)

### Documentation

- The Tauri CSP setting Helix apps need for their styles (#1161) (#1162)

### Fixed

- Issues and Issue events workflows both run, one Project Needs check is cancelled (#1173) (#1174)

### Other

- Next (#1159)
## [22.6.0] - 2026-11-20

### Added

- Action button on a toast message (#1112) (#1120)
- Key-cap component and a shortcut in the tooltip (#1113) (#1122)
- Show the tooltip only when the text is cut off (#1114) (#1124)
- HxStatusItem emits an output when a button item is pressed (#1099) (#1126)
- Bottom panel slot in HxAppShell (#1100) (#1127)
- Conditional status items without the ngProjectAs workaround (#1101) (#1128)
- HxAppShell shows a sidebar view without toggling it (#1102) (#1129)
- Unsaved and missing-file marks on a tab (#1123) (#1131)

### Changed

- Inline component templates move to .html files (#1116)

### Documentation

- UX rules for desktop apps on helix (#1115) (#1125)

### Fixed

- The code merged from release/next follows the oxlint rules (#1116)

### Other

- Next (#1121)
## [22.5.1] - 2026-11-19

### Fixed

- Pass the CI app secrets to the release-branch workflow (#1109)
## [22.5.0] - 2026-11-19

### Added

- Source tabs for the pages of the desktop group (#1095)
- Desktop Overview in the style of poimen, components on their own page (#1095)
- Inset panels in HxAppShell as in poimen and helix-shell (#1103) (#1104)

### Fixed

- Load the helix-desktop stylesheet in the demo (#1096)
- The desktop overview shows poimen instead of herdr (#1105) (#1106)
## [22.4.0] - 2026-11-18

### Added

- HxActivityBar, the icon rail for views and actions (#1075) (#1090)
- HxStatusBar with status items, zoom and version (#1076) (#1091)
- HxAppShell and HxAppToolbar with one resizable sidebar (#1077) (#1092)
- Mobile shell with bottom bar and drawer (#1078) (#1093)

### Documentation

- Helix-desktop package, entry points and view contract (#1073) (#1082)
## [22.3.5] - 2026-11-18

### Fixed

- Renovate opens its pull requests against the default branch (#1086)
## [22.3.2] - 2026-11-18

### Fixed

- 7-day minimum release age (#1070)
## [22.3.1] - 2026-11-06

### Fixed

- Show the page header panels above the content (#1065) (#1066)
## [22.3.0] - 2026-11-06

### Added

- Compact chrome controls (#1025) (#1037)
- Frame ground and inset panels (#1031) (#1038)
- Page header inside the content panel (#1023) (#1040)
- Flat compact status bar on the frame (#1024) (#1041)
- Hx-tab-bar editor-style tab strip with overflow, ported from poimen (#1020) (#1043)
- Configurable topbar actions with start, center and end zones (#1044) (#1045)
- Surface roles for frame, panel, card and overlay (#1028) (#1048)
- Density option comfortable and compact (#1049) (#1050)
- Named theme presets in the configurator (#1029) (#1051)

### Documentation

- Document the inset layout (#1026) (#1042)
- Document the inset layout (#1026) (#1046)
- Theme audit and mockups against poimen and VitePress (#1027) (#1047)
- Accept ADR 0003 and reference it in the changelog (#1059) (#1061)

### Fixed

- Keep the tab context menu open after the right click release (#1054) (#1056)
- Match the gap below the page header to the gap beside the nav rail (#1055) (#1057)
- Dark hover shows a step on cards and overlays (#1060) (#1062)
- Make biome pass on release/next (#1063) (#1064)
## [22.2.17] - 2026-11-01

### Fixed

- Recreate release/next after the release (#1016) (#1017)
## [22.2.16] - 2026-11-01

### Fixed

- Fix today in the date picker specs (#1018) (#1019)
## [22.2.14] - 2026-10-30

### Added

- Let the helixTopbarEnd slot use the free topbar width (#977)
- Separate the Data table and Native table demo pages (#973)
## [22.2.9] - 2026-10-16

### Added

- Add built-in range presets and a preset select to the range picker (#980)
- Let the This week preset follow firstDayOfWeek (#980)
- Add a date math parser for relative ranges (#980)
- Add a Kibana-style quick select to the range picker (#980)
- Explain a refused quick select submit and keep recent ranges in memory (#980)
- Add range presets and a preset select to the date picker (#980)
- Summarise one quick select side in a line (#985)
- Add hx-date-range-quick-select with compact view (#985)
- Open a side editor from the quick select summary (#985)

### Changed

- Move the range presets to their own folder (#980)
- Share the preset list of the range pickers (#980)
- Move quick select logic to shared internal files (#985)
- Remove quick select from the date time range picker (#985)

### Documentation

- Document and demo the preset select and quick select (#980)
- Export and document the date range quick select (#985)

### Fixed

- Use the Helix icon as favicon of the demo app (#975)
- Address review round 1 of the range picker presets and quick select (#980)
- Clarify the quick select docs and compute the demo expression (#980)
- Refuse out-of-range date picker presets with a message (#980)
- Refuse an emptied relative amount in the quick select (#980)
- Move the date math parser to internal/date-math (#985)
- Show the resolved quick select expression in the demo again (#985)
- Commit a typed side date once on Enter (#985)
- Keep an emptied quick select amount empty (#985)
- Focus the side tabs and buttons through the view (#985)
- Close the quick select the same way when its overlay detaches (#985)
- Swap reversed ends in the side editor like Apply does (#985)
- Keep a persisted expression when ngModel writes its range (#985)
- Close the quick select popup when the control becomes disabled (#985)
- Validate stored recent ranges and show the resolved date on the Absolute tab (#985)
## [22.2.8] - 2026-10-15

### Added

- Render helixTopbarEnd content outside the topbar menu (#945)
- Add filterDisplay menu to hx-data-table header (#957)
- Add header filter menu card to the Data table demo (#958)

### Documentation

- Demo and docs for the app-layout topbar slot (#945)
- Describe the topbar slot wrapper and shorten the slot table (#945)

### Fixed

- Show the topbar menu at the shell breakpoint instead of Tailwind lg (#945)
- Bound the topbar slot and keep the action buttons rigid (#945)
- Address review round 1 of the AG Grid demo group (#953)
- Vertically center AG Grid action cell buttons (#953)
- Use let-value="value" in hxCell examples (#954)
- Address review round 1 of the Data section split (#955)
- Address review round 1 of the Charts split (#956)
- Address review round 1 of the filter menu (#957)
- Address review round 1 of the filter menu card (#958)
## [22.2.7] - 2026-10-14

### Added

- Custom label and severity for EnvironmentBadge and StatusBar (#920)
- StatusBar end slot and TemplateRef note, forwarded by app-layout (#919)
- DataTable column header title and template (#921)
- DataTable row class, empty value, show-all paging and first sort order (#922)
- Add presets to date time range picker (#923)
- Add typed input to date time range picker (#923)
- **[breaking]** Move HxChart to @gravionlabs/helix-ui/chart (#924)

### Documentation

- Document and demo StatusBar end slot and note template (#919)
- Document component-only CSS, dark mode ownership and role mapping (#925)

### Fixed

- Address review findings (#920)
- Address review findings (#919)
- Expose the column title only through the title attribute (#921)
- Address review findings (#921)
- Address review findings (#922)
- Address review findings (#923)
- Render top border of date time range picker popup (#923)
- Address review findings (#924)
- Address review findings (#925)
- Align biome schema version with CLI and format shell styles
## [22.2.6] - 2026-10-13

### Added

- DatePicker time selection (showTime, timeOnly) (#898) (#899)
- DateTimeRangePicker from/to date-time control (#903) (#905)
- TimePicker component, styles, docs and demo (#908) (#913)

### Changed

- Extract the calendar and the time row from DatePicker (#907) (#912)
- Remove the time inputs from DatePicker (#910) (#915)
- DateTimeRangePicker builds on inline TimePicker (#911) (#916)

### Fixed

- DateTimeRangePicker shows refused times again, tests and naming (#911) (#917)
- Push the date and time popups into the viewport on narrow screens (#906) (#918)
## [22.2.3] - 2026-10-10

### Added

- Select filter (#886)
## [22.2.2] - 2026-10-10

### Added

- Carousel (#874, #877)
- Galleria (#875, #878)
- Image (#876, #879)

### Fixed

- Source tab panels without inset, cards line up with the page gap
- Source tabs load under the Pages base href, Docs tab links the component pages
## [22.2.1] - 2026-10-10

### Added

- Source tabs on the remaining UI kit pages (#858, #859)
- HelixPageHeader (#860, #863)
- HelixStatCard (#861, #864)
- HelixEmptyState (#862, #865)

### Fixed

- Churn stat card shows 1.8 % instead of 180 %
## [22.2.0] - 2026-10-10

### Added

- Paginator (#630, #708)
- Data table: rendering and column model (#641, #719)
- Data table: sorting and paging (#642, #720)
- Data table: selection, filtering, row expansion (#643, #721)
- Paginator and Data table for helix-ui +semver: minor

### Documentation

- Component count, Paginator and Data table no longer deferred
## [22.1.30] - 2026-10-10

### Added

- Remove projects/core and its build wiring (#671, #749)
- Nav rail: active state, primary colour, search, collapsible sections (#843, #844)
- CI and publishing without helix-core (#672, #750)
- Wording, attribution and ADR 0002 (#674, #752)

### Fixed

- No rule lines beside topbar and status bar; space between fieldset label and input
- Nav rail collapse button right-aligned, icon only with tooltip
- Breadcrumb takes the topbar background
## [22.1.29] - 2026-10-10

### Added

- Helix-zod: validators from helix-ui (#653, #731)
- Helix-zod: widgets with helix-ui controls (#654, #732)
- Helix-shell without helix-core: HxMenuItem, validators and peer dependency (also #656, #734) (#655, #733)
- Demo: dashboard on helix-ui (#657, #735)
- Demo: CRUD page on helix-ui (#658, #736)
- Demo: input, form layout and form pages on helix-ui (#659, #737)
- Demo: button pages on helix-ui (#660, #738)
- Demo: table page as an AG Grid showcase (#661, #739)
- Demo: list page on helix-ui, media page removed (#662, #740)
- Demo: menu page on helix-ui (#663, #741)
- Demo: message, file and overlay pages on helix-ui (#664, #742)
- Demo: misc, timeline and panel pages on helix-ui (#665, #743)
- Demo: tree and charts pages on helix-ui (#666, #744)
- Demo: dynamic forms, source tabs, and the Helix UI pages merged (#667, #745)
- Demo: app without the styling engine (#668, #746)
- Component docs for helix-ui (#669, #747)
- Feat(ds): Design System generator on helix-ui (#670, #748)

### Fixed

- Drop the demo link of the removed media page (#662)
- Import HxInputIcon where hx-input-icon is used
- Softer contrast button; date-picker test independent of today
- Helix preset gets the softer contrast button
## [22.1.28] - 2026-10-09

### Added

- InputNumber hx-input-number (#606, #680)
- IconField and InputIcon (#607, #681)
- InputGroup and addon (#608, #682)
- FloatLabel hx-float-label (#609, #683)
- Textarea autoResize on hx-input (#610, #684)
- ToggleButton hx-toggle-button (#611, #685)
- Slider hx-slider (#612, #686)
- Rating hx-rating (#613, #687)
- Listbox hx-listbox (#614, #688)
- MultiSelect hx-multi-select (#615, #689)
- AutoComplete hx-auto-complete (#616, #690)
- DatePicker calendar hx-date-picker (#617, #691)
- DatePicker input and popup (#618, #692)
- FileUpload hx-file-upload (#619, #693)
- Card hx-card (#620, #694)
- Panel hx-panel (#621, #695)
- Fieldset hx-fieldset (#622, #696)
- Accordion hx-accordion (#623, #697)
- Toolbar hx-toolbar (#624, #698)
- Message hx-message (#626, #704)
- Toast hx-toast and HxMessageService (#625, #703)
- Tabs hx-tabs (#627, #705)
- Menu hx-menu (#628, #706)
- Menubar hx-menubar (#629, #707)
- Stepper hx-stepper (#631, #709)
- SplitButton hx-split-button (#632, #710)
- Badge hx-badge and hx-overlay-badge (#633, #711)
- Tag hx-tag (#634, #712)
- Chip hx-chip (#635, #713)
- Avatar hx-avatar and hx-avatar-group (#636, #714)
- Skeleton hx-skeleton (#637, #715)
- ProgressBar and ProgressSpinner (#638, #716)
- ButtonGroup hx-button-group (#639, #717)
- Timeline hx-timeline (#640, #718)
- Tree hx-tree (#644, #722)
- Chart hx-chart (#645, #723)
- Dialog hx-dialog and HxDialogService (#754, #699)
- Drawer hx-drawer (#755, #700)
- Popover hx-popover (#756, #701)
- Confirm hx-confirm-dialog, hx-confirm-popup and HxConfirmationService (#757, #702)
- Table styles table[hx-table] (#759, #761)
- Data grids with helix-ag-grid: Helix theme, recipes, demo (#760, #762)
## [22.1.27] - 2026-10-09

### Added

- Internal icon set as a Sass partial (#605, #679)
## [22.1.26] - 2026-10-09

### Added

- Validators entry point @gravionlabs/helix-ui/validators (#604, #678)
## [22.1.25] - 2026-10-09

### Added

- HxMenuItem model (#603, #677)

### Changed

- Shared option and id internals (#602, #676)

### Documentation

- Theming without the styling engine (#652, #730)
- No link to a file outside the docs folder in THEMING.md (#652)
## [22.1.24] - 2026-10-09

### Fixed

- Select panel as wide as the field
## [22.1.23] - 2026-10-09

### Added

- Configurator and layout store on HxTheme (#651, #729)
## [22.1.22] - 2026-10-09

### Added

- Theme service HxTheme and provideHxTheme (#650, #728)
## [22.1.21] - 2026-10-09

### Added

- Token pipeline on the resolver, no dist/core needed (#649, #727)
## [22.1.20] - 2026-10-09

### Added

- Token resolver of our own (#648, #726)
## [22.1.19] - 2026-10-09

### Added

- Token data in projects/tokens (#647, #725)
## [22.1.16] - 2026-10-08

### Added

- Replace ripple and styleclass with a disclosure directive (#573, #574)
## [22.1.15] - 2026-10-08

### Added

- Password, select button, breadcrumb, divider, tooltip from helix-ui (#571, #572)
## [22.1.14] - 2026-10-08

### Added

- Button, checkbox and input text from helix-ui (#569, #570)
## [22.1.13] - 2026-10-08

### Added

- Divider, Tooltip, Breadcrumb, Password, SelectButton (#558, #560, #562, #564, #566)

### Changed

- **[breaking]** Kebab-case directive selectors, button[hx-button] instead of hxButton (#549)
## [22.1.12] - 2026-10-08

### Added

- Select on the Angular CDK (#550, #551, #552)

### Changed

- Component styles in SCSS, compiled to plain CSS (#549)
## [22.1.11] - 2026-10-07

### Added

- Form controls — InputText, Textarea, Checkbox, RadioButton, ToggleSwitch (#545, #546, #547)
## [22.1.10] - 2026-10-07

### Added

- @gravionlabs/helix-ui foundation and Button (#540, #541, #542)
## [22.1.9] - 2026-10-07

### Fixed

- Charts follow the primary colour, the configurator marks it (#537)
## [22.1.8] - 2026-10-07

### Added

- Sibling-site surface scale and roles (#533)
## [22.1.7] - 2026-10-07

### Fixed

- Open the demo from the landing page without the 404 flash (#535)
## [22.1.6] - 2026-10-07

### Added

- HelixPreset entry point, static token export and ADR 0001 (#520)
- Helix preset values, font stacks, demo on helixPreset (#521)
- VitePress theme on the Helix tokens, theming guide (#521)
- Muted primary and severity palettes for helixPreset (#521)
- Helix palettes at 55 % chroma (#521)
- Geist and Geist Mono as Helix type (#521)
- Inter and the system monospace as Helix type (#521)
- Resolve helixPreset to the Design System's tokens.json (#527)
- Static component previews and bundle.css for the Design System (#528)

### Changed

- Semantic headings for card and section titles (#525)

### Documentation

- Helix brand book, cover, fonts and the design-system:build folder (#529)
## [22.1.5] - 2026-10-07

### Added

- VitePress documentation site reading docs/ (#459)
- Rewrite repo links to GitHub and fail on dead links (#460)
- Demo under /demo/ with deep-link fallback and assemble script (#461)
- "Open in the demo" links on component pages (#463)
## [22.1.4] - 2026-10-07

### Documentation

- Require the full Epic > Feature > PBI > Task chain and the Helix project
## [22.1.3] - 2026-10-06

### Added

- **[breaking]** Sectioned nav rail with navStyle input (#454)
- Polished tree style for the nav rail (#455)
- One collapse control, hamburger only on mobile (#456)
- Tooltips and section flyouts in the collapsed nav rail (#457)
- Sectioned demo menu with a navStyle switch (#458)

### Dependencies

- Update Angular to 22.2.1 and other dev dependencies

### Fixed

- Position and align the collapsed-rail flyout (#457)
- No page scrollbars with the expanded rail, footer level with status bar (#452)
## [22.1.2] - 2026-10-06

### Fixed

- Render optional and nullish fields in dynamic form (#450)
- Render optional and nullish fields in dynamic form (#450) (#516)
## [22.1.1] - 2026-09-23

### Documentation

- Link the live demo site (#449)
## [22.1.0] - 2026-09-22

### Fixed

- Bump GitVersion next-version to 22.1.0 (#448)
## [22.0.0] - 2026-09-21

### Added

- Add GvFloatingConfigurator to library (closes #1)
- Migrate auth pages and notfound into library (#2)
- Migrate GvEmpty into library (#3)
- Migrate landing page and widgets to sakai-ui library (closes #4)
- Parameterize library pages with signal inputs/outputs
- Parameterize GvFooter, GvTopbar, GvMenu, GvAppLayout (closes #6)
- Parameterize GvTopbarWidget, GvFooterWidget, GvHeroWidget (closes #7)
- Parameterize complex landing widgets (closes #8)
- Unified route-menu model — GvRouteMenuItem + gvRoutesFrom (#10)
- Eliminate sub-menu duplication with metadata files + gvMenuLinksFrom
- Use sakai-ui source path; switch CI to angular-ci workflow
- Add HelixValidatorKey enum and validator internals (#21)
- Add HelixValidators with required, email, pattern, date (#22)
- Add HelixValidators with required, email, pattern, date (#22)
- Add HelixValidators number, integer, min, max (#23)
- Add HelixValidators number, integer, min, max (#23)
- Add HelixValidators minLength, maxLength, oneOf, allOf (#24)
- Add HelixValidators minLength, maxLength, oneOf, allOf (#24)
- Add HelixFirstErrorPipe — implementation + tests (#26)
- Add HelixFirstErrorPipe — implementation + tests (#26)
- Add helixFormErrorMap utility (#27)
- Add helixFormErrorMap utility (#27)
- Add HelixFormArrayWithFactory (#28)
- Add HelixFormArrayWithFactory (#28)
- Add HelixFormField component class with computed signals (#29)
- Add HelixFormField component class with computed signals (#29)
- Create HelixBreadcrumb type + HELIX_BREADCRUMB injection token (#40) (#70)
- Add data.breadcrumb support to HelixRouteMenuItem (#46) (#71)
- Create helixBreadcrumbsFromRoutes utility (#44) (#72)
- Integrate p-breadcrumb into HelixTopbar (#45) (#73)
- Create HelixBadge base component (#41) (#74)
- Create HelixEnvironmentBadge component (#42) (#75)
- Create HelixAlertBadge component (#49) (#76)
- Integrate HelixEnvironmentBadge and HelixAlertBadge into HelixTopbar (#50) (#77)
- Add sidebarCollapsed state to LayoutStore (#51) (#78)
- Add brand header to HelixSidebar (#52) (#79)
- Update HelixMenuItem for collapsed mode (#53) (#80)
- Add collapse toggle button to HelixSidebar (#54) (#81)
- Add collapsed sidebar SCSS styles (#55) (#82)
- Update HelixAppLayout container classes for collapsed mode (#56) (#83)
- Integrate new controls into demo app
- Badge consolidation, sidebar accordion, menu item fixes
- Uniform 0.5rem spacing, cursor fixes, form field gap alignment
- Remove HELIX_MENU_MODEL fallback from HelixSidebar, move to HelixAppLayout (#129)
- Remove HELIX_MENU_MODEL fallback from HelixSidebar, move to HelixAppLayout (#129)
- Remove HELIX_MENU_MODEL fallback, prioritize route data for menu resolution
- Implement initial dashboard with widgets
- Items/topbarActions/brandIcon inputs for HelixAppLayout + HelixNavRail (#166) +semver: minor
- Use dist/helix/styles.css instead of local tailwind.css (#168)
- Add @gravionlabs/helix-zod Zod v4 → HelixValidatorKe… (#169)
- Create @gravionlabs/helix-ag-grid library (#170) (#171)
- Add HelixSelect - reliable native select wrapper for OnPush forms (#173)
- Restructure CI workflow to include version determination, build, test, and publish steps
- Update package-manager-version to 11.6.0 in publish steps
- Update package-manager-version to 11.9.0 in CI workflow
- Add advanced/JSON dynamic form demos with source-tabs viewer
- Vendor PrimeNG 21.1.9 as @gravionlabs/helix with h- selectors
- Vendor @primeuix/utils into helix-core (uix/utils) (#433)
- Vendor @primeuix/motion into helix-core (uix/motion) (#434)
- Vendor @primeuix/styled into helix-core (uix/styled) (#435)
- Vendor @primeuix/styles component CSS into helix-core (#436)
- Vendor @primeuix/themes engine + aura/lara/nora presets (#437)
- Migrate off @primeuix/themes, remove all @primeuix/* deps (#438)
- **[breaking]** Rename .p-*/--p-*/data-p-* to .h-*/--h-*/data-h-* (#439)
- Publish readiness — reachable styles.css, CI publish/release, licenses, changelog (#441)
- Publish readiness — styles.css export, CI publish/release, licenses, changelog (#447)

### Changed

- Move layout styles into component-level SCSS
- Use GravionLabs/ci/angular-package.yml reusable workflow
- Use GravionLabs/ci/angular-package.yml reusable workflow
- Remove sidebar logo/brand section
- Rename library project projects/helix to projects/helix-shell (#207) (#222)
- Migrate all consumers to @gravionlabs/helix-shell (#223)
- Migrate helix-shell and helix-demo from primeng to @gravionlabs/helix
- Migrate to signals — slider–terminal (batch 8) (#319) (#349)
- Migrate to signals — textarea–treetable (batch 9) (#320) (#350)
- Migrate to signals — directives & infrastructure (batch 10) (#321) (#351)
- Migrate to signals — table & treetable (batch 11) (#322) (#352)
- Migrate to signals — large components (batch 12) (#323) (#354)
- Migrate remaining small-component decorators to signals (#360) (#388)
- Migrate remaining directive decorator leftovers to signals (#361) (#389)
- Migrate scroller and overlay decorator leftovers to signals (#362) (#390)
- Migrate table decorator leftovers to signals (#363) (#391)
- Migrate treeselect decorator leftovers to signals (#392)
- Migrate treetable decorator leftovers to signals (#393)
- Migrate multiselect decorator leftovers to signals (#394)
- Migrate datepicker decorator leftovers to signals (#395)
- Migrate picklist decorator leftovers to signals (#371) (#399)
- Migrate select decorator leftovers to signals (#366) (#396)
- Migrate tree decorator leftovers to signals (#369) (#397)
- Migrate autocomplete decorator leftovers to signals (#370) (#398)
- Migrate galleria decorator leftovers to signals (#372) (#400)
- Rename PrimeIcons class to HelixIcons (#402)
- Rename PrimeTemplate to HelixTemplate (#403)
- Rename PrimeNG config class and providePrimeNG to HelixConfig/provideHelix (#404)
- Move validators from helix-shell to helix and drop the Helix prefix (#405)
- Move form utils and first-error pipe from helix-shell to helix (#406)
- Migrate remaining directive decorator leftovers to signals (#361) (#408)
- Migrate scroller and overlay decorator leftovers to signals (#362) (#409)
- Port signals migration work to release (#410)
- Rename packages to @helix/core, @helix/shell, @helix/zod, @helix/ag-grid (#384) (#415)
- Rename packages to @gravionlabs/helix-core, helix-shell, helix-zod, helix-ag-grid (#419)

### Documentation

- Add ROADMAP.md for Phase 3 planning
- Add Copilot instructions, translate ROADMAP to English
- Add COMPONENTS.md API reference (closes #9)
- Update README for project rename to helix
- Add Forms section to COMPONENTS.md (#20) (#68)
- Close out signal migration epic — update audit doc (#324) (#355)
- Close out signal migration epic — update audit doc (#324) (#407)
- Documentation refresh (generator, manual docs, GH Pages demo) (#416)

### Fixed

- Add missing layout SCSS styles
- Fix menu styles using :host() to cross ViewEncapsulation boundary
- Fix menu indentation and overflow scoping
- Ensure sakai-ui is built before demo; add dev watch script
- Add permissions block to ci.yml for reusable workflow
- Raise contents from read to write for release job
- Correct double-replace typo in ROADMAP.md
- Rename gv-form-field selector to helix-form-field
- Rename gv-form-field selector to helix-form-field
- Standardize spacing and fix Dashboard navigation (#84)
- Remove biome from HTML lint-staged command — biome ignores *.html, returns non-zero exit
- Remove biome from HTML lint-staged command
- Remove biome from HTML lint-staged command — biome ignores *.html and returns non-zero exit
- Remove biome from HTML lint-staged command — biome ignores *.html, returns non-zero exit
- Ship prebuilt Tailwind CSS for library components (#165)
- Remove alertCount from demo app-shell
- Access protected isInlineSvg via cast in nav-rail spec
- Match nav rail active path on segment boundaries
- Repair signal-migration spec breakage (batch 1/3: fileupload, scroller, toggleswitch, inputmask, treetable, carousel, selectbutton, slider, toast) (#411)
- Repair signal-migration spec breakage (batch 2/3: password, skeleton, listbox, panel, speeddial, paginator, select, scrolltop, cascadeselect, splitter, metergroup, menubar, inputnumber, orderlist, editor, scrollpanel, dataview) (#412)
- Repair signal-migration spec breakage (batch 3/3: menus, dialogs, small components) (#413)
- Remove stray () from data-h-icon/aria-label attribute bindings (#445)
- DatePicker crashes on init when value is a range/multiple array (#446)

### Other

- 22.0.0 — Angular 22 upgrade & signals-first modernization (#233) (#291)

