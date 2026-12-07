# Changelog

All notable changes to this project are documented here. Generated with
[git-cliff](https://github.com/orhun/git-cliff) from [Conventional Commits](https://www.conventionalcommits.org/).

## [23.0.0] - 2026-12-07

### Added

- Pick list with a search field (hx-quick-pick) (#1448) (#1513) ([#1513](https://github.com/GravionLabs/helix/pull/1513))
- Hx-view-outlet renders the content of a view per platform (#1445) (#1518) ([#1518](https://github.com/GravionLabs/helix/pull/1518))
- Binding from a keyboard event and its canonical form (#1455) (#1522) ([#1522](https://github.com/GravionLabs/helix/pull/1522))
- Hx-tab-bar shows a tab icon and a note, and names an unread tab (#1475) (#1525) ([#1525](https://github.com/GravionLabs/helix/pull/1525))
- Shortcut recorder as a form control (hx-shortcut-recorder) (#1456) (#1526) ([#1526](https://github.com/GravionLabs/helix/pull/1526))
- The all-tabs menu of hx-tab-bar marks the active and the unread tab and shows the icon (#1476) (#1527) ([#1527](https://github.com/GravionLabs/helix/pull/1527))
- Helix-lint checks the CSP and the minimum window size of a Tauri config (#1498) (#1529) ([#1529](https://github.com/GravionLabs/helix/pull/1529))
- The Tauri config check merges the given config variants (#1499) (#1530) ([#1530](https://github.com/GravionLabs/helix/pull/1530))
- An app turns off one rule of the Tauri config check with a reason (#1500) (#1531) ([#1531](https://github.com/GravionLabs/helix/pull/1531))
- HxCommandRegistry (register, execute, enabled condition) (#1450) (#1520) ([#1520](https://github.com/GravionLabs/helix/pull/1520))
- One view list drives the desktop and the mobile frame (#1446) (#1521) ([#1521](https://github.com/GravionLabs/helix/pull/1521))
- Command palette bound to the registry (hx-command-palette) (#1451) (#1534) ([#1534](https://github.com/GravionLabs/helix/pull/1534))
- Hx-tab-bar shares the strip between the tabs before it scrolls (#1477) (#1535) ([#1535](https://github.com/GravionLabs/helix/pull/1535))
- Palette modes by prefix that an app adds (#1452) (#1536) ([#1536](https://github.com/GravionLabs/helix/pull/1536))
- Recently used commands rank first in the palette (#1453) (#1537) ([#1537](https://github.com/GravionLabs/helix/pull/1537))
- Split tree of the editor area as pure functions (#1479) (#1538) ([#1538](https://github.com/GravionLabs/helix/pull/1538))
- HxEditorTabs opens, pins, moves and closes the tabs of a group (#1480) (#1540) ([#1540](https://github.com/GravionLabs/helix/pull/1540))
- HxEditorTabs splits into groups and moves tabs between them (#1481) (#1542) ([#1542](https://github.com/GravionLabs/helix/pull/1542))
- HxShortcutRegistry with effective bindings, user overrides and conflicts (#1457) (#1541) ([#1541](https://github.com/GravionLabs/helix/pull/1541))
- Key events run the bound command (provideHxShortcuts) (#1458) (#1543) ([#1543](https://github.com/GravionLabs/helix/pull/1543))
- Settings item kind shortcut for HxSettingsView (#1459) (#1544) ([#1544](https://github.com/GravionLabs/helix/pull/1544))
- The command palette shows the effective binding of a command (#1460) (#1545) ([#1545](https://github.com/GravionLabs/helix/pull/1545))
- The editor area state serialises and restores (#1482) (#1546) ([#1546](https://github.com/GravionLabs/helix/pull/1546))
- Hx-editor-area renders the split tree with a tab bar per group (#1483) (#1547) ([#1547](https://github.com/GravionLabs/helix/pull/1547))
- Hx-editor-area offers close and split entries in the tab menu (#1484) (#1548) ([#1548](https://github.com/GravionLabs/helix/pull/1548))
- The update service and the app info move to the main entry, their status items to /frame (#1433) (#1550) ([#1550](https://github.com/GravionLabs/helix/pull/1550))
- Rust crate tauri-plugin-helix with init() and a Cargo workspace at the repository root (#1437) (#1551) ([#1551](https://github.com/GravionLabs/helix/pull/1551))
- A script writes the release version into the Cargo workspace (#1439) (#1552) ([#1552](https://github.com/GravionLabs/helix/pull/1552))
- Storage backend interface with localStorage and memory backends (#1461) (#1553) ([#1553](https://github.com/GravionLabs/helix/pull/1553))
- **[breaking]** The package @gravionlabs/helix-tauri holds the Tauri code, helix-app has no /tauri entry (#1434) (#1554) ([#1554](https://github.com/GravionLabs/helix/pull/1554))
- HxAppShell right panel with open state, width and a splitter (#1468) (#1557) ([#1557](https://github.com/GravionLabs/helix/pull/1557))
- Injection tokens for invoke, listen and channels with one command error type (#1486) (#1560) ([#1560](https://github.com/GravionLabs/helix/pull/1560))
- Typed settings store with defaults, sanitize and ordered writes (#1462) (#1561) ([#1561](https://github.com/GravionLabs/helix/pull/1561))
- Serialisable command error in tauri-plugin-helix (#1487) (#1562) ([#1562](https://github.com/GravionLabs/helix/pull/1562))
- Adapter from the settings store to the Appearance page (#1463) (#1563) ([#1563](https://github.com/GravionLabs/helix/pull/1563))
- EventSignal turns an event into a signal (#1488) (#1564) ([#1564](https://github.com/GravionLabs/helix/pull/1564))
- Layout state service that remembers sidebar, active view and panels (#1467) (#1565) ([#1565](https://github.com/GravionLabs/helix/pull/1565))
- Test mock for the IPC tokens (#1489) (#1566) ([#1566](https://github.com/GravionLabs/helix/pull/1566))
- Sample backend for the browser, chosen by provideHxIpc (#1490) (#1567) ([#1567](https://github.com/GravionLabs/helix/pull/1567))
- HxLayoutState binds HxAppShell to the remembered layout (#1469) (#1568) ([#1568](https://github.com/GravionLabs/helix/pull/1568))
- Page that runs helix-tauri on the sample backend (#1491) (#1569) ([#1569](https://github.com/GravionLabs/helix/pull/1569))
- Zoom service with a backend interface, CSS zoom and Ctrl/Cmd keys (#1470) (#1570) ([#1570](https://github.com/GravionLabs/helix/pull/1570))
- Update_check and update_install in tauri-plugin-helix (#1493) (#1571) ([#1571](https://github.com/GravionLabs/helix/pull/1571))
- Zoom commands in the command registry and HxStatusZoom on the zoom service (#1471) (#1572) ([#1572](https://github.com/GravionLabs/helix/pull/1572))
- Zoom backend on the webview zoom (#1472) (#1573) ([#1573](https://github.com/GravionLabs/helix/pull/1573))
- Update service honours an auto-check value and reads the app info on use (#1492) (#1574) ([#1574](https://github.com/GravionLabs/helix/pull/1574))
- Updates settings page registered with one call (#1496) (#1576) ([#1576](https://github.com/GravionLabs/helix/pull/1576))
- Update backend of helix-tauri on the crate commands (#1494) (#1575) ([#1575](https://github.com/GravionLabs/helix/pull/1575))
- ProvideTauriAppInfo reads version and channel from the app (#1495) (#1578) ([#1578](https://github.com/GravionLabs/helix/pull/1578))
- Restart after an update on macOS without a second Dock icon (#1497) (#1579) ([#1579](https://github.com/GravionLabs/helix/pull/1579))
- Commands for an atomic JSON document in the app config directory (#1464) (#1580) ([#1580](https://github.com/GravionLabs/helix/pull/1580))
- File storage backend on the plugin commands (#1465) (#1581) ([#1581](https://github.com/GravionLabs/helix/pull/1581))
- An edit of the settings file from outside reaches the store (#1466) (#1582) ([#1582](https://github.com/GravionLabs/helix/pull/1582))

### Documentation

- Docs page and demo for the pick list and the fuzzy matching (#1449) (#1519) ([#1519](https://github.com/GravionLabs/helix/pull/1519))
- The Tauri config check in the lint docs and in the Tauri section of Helix Desktop (#1501) (#1532) ([#1532](https://github.com/GravionLabs/helix/pull/1532))
- ADR editor area tab model, its persisted state and the hx-tab-bar additions (#1474) (#1533) ([#1533](https://github.com/GravionLabs/helix/pull/1533))
- Demo page and docs for the command registry and the palette (#1454) (#1539) ([#1539](https://github.com/GravionLabs/helix/pull/1539))
- Demo page and guide for the editor area (#1485) (#1549) ([#1549](https://github.com/GravionLabs/helix/pull/1549))
- Helix-tauri page, crate as Git dependency, and the Tauri part of the migration note (#1441) (#1559) ([#1559](https://github.com/GravionLabs/helix/pull/1559))
- Recipe for restoring window size and position with tauri-plugin-window-state (#1473) (#1577) ([#1577](https://github.com/GravionLabs/helix/pull/1577))

### Fixed

- Hx-tab-bar keeps the scroll position on tab updates and reveals a tab opened in the background (#1478) (#1528) ([#1528](https://github.com/GravionLabs/helix/pull/1528))

