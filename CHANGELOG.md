# Changelog

## 1.0.0 - Correctness and contract - unreleased

1.0 adds few components. It fixes what two audits could reproduce and settles the names the kit keeps. Every fix below has a regression test or a browser-gate check; the measurements quoted were taken in headless Chrome. `0.5.2` was tagged but never published to a registry, so its Slider fix first ships here.

### Migrating from 0.5

Deprecated names are removed, not aliased, so the type checker points at each call site. Names follow one rule now. A value is `value`, `defaultValue` and `onChange`; a state is `isOpen`, `isInvalid`, `isRequired` or `isDisabled`. Only the attributes of a native element keep their native names, such as `disabled` on `Input`.

| Where | 0.5 | 1.0 |
|---|---|---|
| `Field` | `hint`, `error`, `required` | `description`, `errorMessage`, `isRequired` |
| `Input`, `Textarea` | `invalid` | `isInvalid` |
| `useField()` | `hintId`, `invalid`, `required` | `descriptionId`, `isInvalid`, `isRequired` |
| `DropZone` | `hint` | `description` |
| `Select`, `ComboBox` | `selectedKey`, `defaultSelectedKey`, `onSelectionChange` | `value`, `defaultValue`, `onChange` |
| `Dialog` | `open`, `onClose`, `dismissOnBackdrop` | `isOpen`, `onOpenChange`, `isDismissable` |
| `Menu` | `triggerProps={{ isOpen, onOpenChange, trigger: 'longPress' }}` | `isOpen`, `onOpenChange`, `openOn="longPress"` |
| `AccordionItem`, `SectionHeader` | `level` | `headingLevel` |
| `Tabs`, `Segmented` | `onValueChange` | `onChange` |
| `Tab` | `disabled` | `isDisabled` |
| `TabList` | `label` | `aria-label` |
| `Table` | `empty` | `emptyText` |
| `@dhaakon/ui/app` | `DataGrid`, `DataGridProps` | `DataView`, `DataViewProps` (it never was a grid) |
| Types | `Notification`, `ColumnProps`, `RowProps`, `CellProps` | `NotificationItem`, `DataColumnProps`, `DataRowProps`, `DataCellProps` |
| Package | `"import"` export condition, source maps in the tarball, no `engines` | `"default"` condition, no source maps, Node 20 or newer |

Behaviour that changes without a code edit:

- `DhaakonProvider` without a `locale` follows `<html lang>`. It followed the visitor's browser: an English page was laid out right to left for a reader whose browser is set to Arabic, with Arabic dates. Pass `locale` to set another. A page with no `lang` counts as English.
- `Dialog` renders its content while it is open, as `Modal` does. Fields inside start from their `defaultValue` each time, and `autoFocus` works.
- `Input`, `Select`, `ComboBox`, `NumberField`, `SearchField` and the date fields are as high as their token, 36 px or 32 px compact, like a `Button` of the same size. They were 36 to 39 px.
- The titles of `InlineCTA`, `OfferCard`, `ProgramCard` and `ProcessStep` are headings, of level 3 unless `headingLevel` says otherwise. They were a `div`.
- `Modal` closes on a press outside it. Pass `isDismissable={false}` to keep the old behaviour. `ConfirmDialog` does, and is now `role="alertdialog"`.
- `Segmented` is a `radiogroup` of `radio`s with one tab stop. It was a `tablist` that controlled no panels.
- `Breadcrumbs` renders `<nav>` around its `<ol>` (`className` stays on the `<ol>`), marks the last crumb `aria-current`, and drops the trailing separator.
- `Avatar` is `role="img"` named "{name}, {status}"; its image has `alt=""`.
- Names that were hard-coded English now come from React Aria in the provider's locale: tag removal, calendar navigation, the search clear button, the date picker button, an empty `Select`. Each has a prop for your own wording.
- `Drawer`'s close button is named "Close" (`closeLabel`), a toast's is "Dismiss {title}".
- `Pagination` no longer calls `onPageChange` for the current page; zero pages reads "Page 1 of 1". Previous and Next are `aria-disabled` at either end, not `disabled`, so the keyboard keeps its place there. `PaginationBar` asks for page 1 after a new page size only when another page was showing.
- `Segmented` calls `onChange` only when the choice changes.
- `SidebarNav` is sticky only inside `AppShell`. `AppShell` renders a skip link and collapses its sidebar on narrow screens.
- `TreeView` tracks selection itself unless `selectedId` is passed. `PageHeader` renders its badge outside the `h1`. `FieldNote` is `role="note"`. A `<time>` rendered by a composite needs a `dateTime`.
- `DateField` and `TimeField` render one element instead of two; `Switch` exposes `data-label-position`; `ToolbarSeparator` reports its orientation.
- `LogoMarquee` has new markup. `TelemetryChart`'s inspection slider, data table and number formatting follow the locale.

### Themes

- `color-scheme` follows the theme through a new `--dhk-color-scheme` token. Under `data-theme="dark"` or an operating-system dark preference it computed `normal`, so native inputs, pickers and scrollbars stayed white.
- Fills, borders and selected states drawn in raw `--dhk-ink` were invisible in dark theme: Progress and ProgressRing, the Spinner arc, the neutral Alert stripe, the current Pagination page, selected Tag and GridList rows, solid FeaturedIcon, the selected tab's underline, interactive Card hover, the toast accent, input hover and focus borders, and checked Checkbox, Radio and Switch states. They use `--dhk-text` and `--dhk-bg` now.
- `Meter` shows warning and critical. `data-level` was written on the track while the stylesheet read it from the root, so every fill stayed green.
- Forced colours: selected, filled and focused states use system colours. Before, Progress and Meter fills went white on white, and selected tags, pages, rows, checkboxes, radios, switches, slider thumbs and calendar days were identical to unselected ones.
- Right to left: the switch thumb, calendar and pagination chevrons, toast accents, the toast region and table cell alignment follow the reading direction.
- `tokens.ts` and the Tailwind `theme.css` had drifted from the stylesheet (font stacks, missing theme values). A test now compares them with the stylesheet value for value.
- `Logo variant="outline"` takes the colour of its surroundings for the lettering too. That stayed ink, invisible on a dark ground.
- Pending buttons look busy, not disabled, and keep pointer events so a tooltip on one still opens. Read-only inputs have their own appearance.

### Overlays

- Kit overlays opened inside a native `Dialog` rendered behind it and were inert (Select, Menu, Tooltip, DatePicker). The dialog now hosts its own overlay layer.
- After one toast was dismissed under the pointer, no later toast timed out: an 800 ms toast was still on screen after 2.5 s. Pauses belong to each toast now.
- Toasts work above `Modal`, `Drawer`, `Popover` and `Dialog`. The region was inert there, and a click on a toast closed a dismissable modal. `ToastProvider` gains `limit` (default 5), `label` and `closeLabel`, also reachable through `DhaakonProvider`'s `toasts` prop; focus returns where it came from after a keyboard dismiss.
- `Dialog`: releasing a text selection over the backdrop no longer closes it, nor does closing another dialog inside it or cancelling a file picker; the page behind no longer scrolls; long content has one scrollbar.
- `Dialog` lost focus to the page when it was rendered on demand, or opened from a menu item or a command. The item is gone by the time the dialog closes, so focus now goes to the button that opened the menu.
- Escape closes one layer at a time: an open `Select` first, then its `Dialog`, then a `Modal` around that. One press used to close the dialog under the list, and a modal along with the dialog in it.
- `Dialog` stays centred under a CSS reset. Tailwind's takes away the margins that centre a `<dialog>`, which left it in the top left corner.
- `Popover` and `Tooltip` can be controlled: `isOpen`, `defaultOpen` and `onOpenChange` reach the trigger. An empty tooltip opens nothing, and one whose content runs out closes; `isDisabled` and `closeDelay` are new.
- `Popover` was documented as leaving the page behind interactive. The page is inert until it closes, and the first press outside only closes it.
- `Menu` draws the check for `selectionMode` and a chevron on submenu triggers. `MenuGroup` renders items given as a function.
- A keyboard-focused menu item or listbox option was marked by a 3% tint. It has an accent bar, a hairline and its own ring now, and `Highlight` in forced colours.
- `Modal` takes `role="alertdialog"`, `aria-labelledby` and `closeLabel`.

### Forms and actions

- Invalid `Select` and `MultiSelect` triggers carry `data-invalid`; `DateField`, `TimeField`, `ComboBox`, `NumberField` and `SearchField` have disabled and invalid styles.
- `Checkbox` and `Radio` keep `description` out of the accessible name. A range `Slider` names each thumb (`thumbLabels`), submits with `name` and `form`, and supports vertical orientation.
- `SelectItem` accepts non-string children; `ComboBox` has `emptyText`; `Calendar` has `visibleDuration`; `SearchField` has a clear button and `errorMessage`; `MultiSelect` has `instructions` and `searchLabel`.
- After a form reset, `Select` and `MultiSelect` showed their default but submitted nothing. They submit what they show, after a reset button, `form.reset()` and a React 19 form action.
- `VerificationCodeInput`: a letter typed over selected digits deleted them, and in Chrome so did a digit, because the field had no size and Chrome found nothing selected in it. Letters are ignored, digits replace, and the code can be copied.
- `Button` no longer swallows key events from its children and respects `tabIndex`. Stray inner focus rings are gone.
- `SearchField`, `NumberField` and `ComboBox` take `inputRef`. `Field` passes `style` and `data-*`.

### Collections and display

- `GridList`: a selected row's action was ink on ink in light theme; `renderEmptyState` was dropped; plain-text rows had no type-to-select.
- `TagGroup`'s label and description are associated with the list, `errorMessage` is new, and the remove target is 24 by 24 px (it was 9 by 9).
- `Tabs`: vertical tabs sit beside their panel, a crowded tab list scrolls instead of overflowing, `TabPanel` has `shouldForceMount`.
- `Table`: numeric headers align with their numbers; `rowHeader` on a column; a column key no longer has to be a data key.
- `Table`: one that is wider than its place scrolls by itself. It is a tab stop then, named by its caption or label, so that the arrow keys reach the rest.
- `Pagination` keeps the same number of slots on every page; `labels` translates it.
- The close buttons of `Alert` and toasts are 24 by 24 px targets. They were 16 by 20 and 26 by 18.
- `Accordion` rows were 118 px tall instead of 57.
- `Avatar` recovers after a failed `src`; `AvatarGroup` ignores `false` children and applies `size` to every avatar.
- Long unbroken text no longer pushes a toast's close button off screen or stretches an Alert or Tooltip.
- `ProgressRing` supports `isIndeterminate`, `style` and a `warning` tone. `Progress` and `FeaturedIcon` gain `info`.

### Application and site composites

- `AppShell` collapses on narrow screens; `HeaderNav` no longer overflows.
- `TreeView` shows the keyboard position, accepts `expandedIds`, `onExpandedChange` and `defaultSelectedId`, and memoises rows: 146 ms a key press became about 20 ms at 5,050 rows.
- `TelemetryChart` draws one path instead of a node per point: 50,068 DOM nodes became 61 for the audit's series, and a slider step fell from 716 ms to about 17 ms.
- `TreeView` and `Segmented` leave key combinations to the browser. Alt+← is "back" there; they took it for a plain arrow.
- `CommandMenu` shows its highlight and shares one shortcut listener. `LogViewer` caches its search and no longer announces every row. `CodeSnippet` falls back when the clipboard API is missing, keeps focus on its button while it copies, and offers "Copy" again after three seconds.
- `ConfirmDialog` resets its phrase each time it opens and waits for the promise `onConfirm` returns. An answer that comes after it was closed does not close the next one.
- Focus moves to a sensible neighbour after a file or filter chip is removed.
- `Sparkline`, `MetricTile`, `PaginationBar` and `FileList` handle empty and single-value data. `VerificationCodeInput` reads its `Field`.
- `FileList` takes `labels` for the wording of its rows.
- Composites with a heading take `headingLevel`. `DhaakonProvider` passes `id`, `style` and `data-*` to its element. Forty-one app and site components forward refs and pass DOM attributes; most primitives that render a plain element do too.

### Package and tooling

- React Server Components: the modules that need the browser are marked `'use client'`, and a server component can import from every entry. In 0.5 a Next.js page failed to build unless you wrapped the kit in a client module of your own.
- Every module is its own file, so a bundler keeps only what you import. A page that only uses `Badge` gets 14 kB of the kit instead of 29 kB, and `Table` costs 15 kB instead of 29 kB (gzip, without React).
- With Tailwind v4, import the stylesheet from your CSS into the `components` layer: `@import '@dhaakon/ui/styles.css' layer(components);`. Imported from JavaScript, as the documentation said, the kit's styles win over every utility.
- `import '@dhaakon/ui/styles.css'` type-checks with TypeScript 6 and later, which look for a declaration behind it.
- `lucide-react` is no longer listed as an optional peer; nothing in the kit used it. List props such as `Table`'s `columns` and `data` take `readonly` arrays.
- Exports use `{ types, default }` and include `./package.json`. Source maps are no longer packed: 971 kB packed and 1,497 kB unpacked became 963 kB and 1,388 kB, with a larger kit. The fonts are 836 kB of that.
- New exports: `DataView`, `ToolbarSeparatorProps`, `FieldContextValue`, `TabListProps`, `GridListActionProps`, `ToastApi`, `ToastProviderProps`, `PaginationLabels`, `SettingRowLabelling`, `NumberedListProps`, `FileListLabels`, the `DataTable` part props, and the value types `Key`, `DateValue`, `TimeValue` and `Color`.
- No private registry is needed. The `@dhaakon` registry pins are gone from both `.npmrc` files, and the docs take `@dhaakon/motion` 0.8 from npm.
- `DhaakonProvider` writes portal tokens once a frame and only when they change.
- A GitHub Actions workflow runs the check, the React 18 and 19 peer matrix and the docs browser gate. It has not run on a hosted runner yet.
- The browser gate covers the release page and a 390 px desktop window (mobile emulation hid one overflow), which it also audits with axe. It audits colour only after a theme switch has settled, and checks field heights, close buttons, `Dialog` under a CSS reset, typing over a verification code, and a browser set to another language than the page.
- Lint checks the rules of hooks and accessibility. The package check follows what each entry reaches in a server component, and what is left of the kit in a bundle that only uses `Badge`.
- The link to Storybook works on the documentation pages of the composites and of `DisplayHeading`. On 23 pages it led to an entry Storybook does not have; a test compares the links with the stories now.
- Tests: 148 in 20 files became 539 in 62.

### Known limits

- React Aria wrappers such as `Accordion`, `Tabs` and `Menu` take no typed `ref` yet.
- `LogViewer`, `TelemetryChart`, `CodeSnippet` and `ConfirmDialog` still contain English strings; the kit has no strings mechanism of its own.
- `LogoMarquee` cannot be paused by touch alone.
- While a `ComboBox` list is open, axe reports focusable elements inside `aria-hidden` ones. React Aria hides the rest of the page from screen readers until the list closes, which Tab does. With a `Popover`, `ColorPicker` or `Tooltip` open, axe advises placing their content in a landmark.
- With a `Modal` or `Drawer` open, a scrollbar-width strip at the edge stays undimmed (React Aria's scrollbar gutter).
- An `Alert` announces when a route change inserts it; `role="note" aria-live="off"` opts out.
- Checked in headless Chrome. The docs pages, `Dialog`, forms and toasts were also run in Firefox 161, by hand and not by the gate. No screen reader, Safari or physical device was used.

## 0.5.2 - Slider thumb alignment - 2026-11-13

- Slider thumbs now sit on the centre line of the track. They were drawn half their own height (7.2px at the default size) above it, for single and range sliders alike. Values, keyboard behavior and the rest of the slider's appearance are unchanged.
- The docs browser gate measures thumb alignment on the Slider page, so the offset cannot return unnoticed.

## 0.5.1 - Slider contrast - 2026-09-08

- Slider fills, thumbs and thumb borders now use the semantic text token. This retains the existing light appearance and makes the resting slider visible in dark and nested theme scopes. Hover, focus, disabled and keyboard behavior are unchanged.
- Private network patch release; no public-registry publication or automatic consumer upgrades.

## 0.5.0 — Research system — 2026-09-05

### New capabilities

- Searchable React Aria MultiSelect with controlled/uncontrolled string keys, disabled options, native form data and associated validation.
- Inspector Drawer with logical-side placement, contained scroll and modal focus management.
- TelemetryChart with deterministic SVG, distinguishable series, keyboard sample inspection and exact-value table; missing values remain gaps.
- CodeSnippet with semantic text, line numbers, exact copy and visible failure handling.
- LogViewer with search/level filters, bounded pause snapshots and reversible ordering.
- Provider density and locale controls, independent nested themes and matching body-level portal scopes.

### Repaired interaction foundations

- Button now consumes React Aria trigger context: Modal, ConfirmDialog, Menu, Popover, FileTrigger and Tooltip compositions activate correctly. Native events, refs and form attributes are retained; onPress/isPending are additive.
- Associated labels/descriptions/errors across form families; omitted invalid state preserves native validation. Conditional/blank error nodes are absent, numeric zero remains content, and clearing errors restores descriptions. Field propagates required state and resolves explicit IDs consistently.
- CommandMenu filtering and keyboard collection linkage; enabled-tab navigation and defaults; TreeView active descendant/hierarchy metadata.
- Instance-safe Dialog IDs and description-only headers; Modal accessible names and descriptions; DataTableBody caller empty renderer.
- OTP selection/deletion/paste/autofill; Toast cleanup and hover/focus/visibility pause; Meter and Progress semantics.
- Readable semantic text/action/status colors, solid badges and unstyled links in both themes; forced-colors and reduced-motion treatment.

### Documentation and developer workflow

- Original editorial overview, functioning research workbench, editorial practice and interaction-contract/theme/locale lab routes.
- Workbench run/stop/filter/inspect/export actions produce deterministic local fixtures, never implied live telemetry. Deployment composition has working simulated stages and logs.
- Responsive, searchable navigation, skip link, named landmarks, route focus/titles and explicit not-found behavior.
- Lazy page modules, individual examples and source snippets; the full editorial entry is documented. Initial built overview JS reduced from 1,284,941 to approximately 415,000 decoded bytes.
- Working TypeScript-aware lint, non-masking docs build, component regression tests, real-browser route/source/accessibility/interaction checks, packed-artifact/SSR smoke and isolated React peer verification.
- Contributor workflow, build identity and bundled IBM Plex license notices.
- Vite development access limited to the docs and sibling kit source, restoring actual Plex font rendering without allowing the entire workspace.

### Compatibility and adoption notes

- Existing public entry points remain. Tabs preserves value/defaultValue/onValueChange, but renders React Aria tab elements; use role/state selectors rather than assuming every tab is a native button. Inactive panels follow React Aria mounting behavior.
- VerificationCodeInput retains its digits-string value API; its DOM is now one native OTP input plus visual cells. Update tests/selectors that previously targeted one input per digit.
- Explicit Field.id is authoritative; otherwise a direct child's ID is adopted. Required fields now actually participate in native validation. Applications relying on broken/missing validation should review submission flows.
- AppShell defaults to main. Embedded compositions can use contentAs="section" and contentLabel to avoid nested main landmarks.
- Semantic text shades changed for contrast. Orange action backgrounds now use ink text. Use accent-text for readable orange text and update foreground/background pairs together when customizing themes.
- React Aria and React Aria Components are pinned as a matched pair because portal/locale contexts must be shared. The portal provider adapter currently uses the upstream UNSAFE API and needs review when upgrading the pair.
- Number fields respect the numeral system already entered while supporting locale parsing; changing locale does not discard the user's draft merely to force different digits.
- Publishing the npm package and upgrading consumers are separate, explicit release steps. The docs build identifies its source version; it does not imply the same version is already in the registry.

### Scope

No claim of full commercial template/Figma parity, complete assistive-technology certification, backend observability, rich-text editing, GPU charting or an editable/virtualized spreadsheet engine. These are explicit follow-up areas, not hidden behind component counts.

## 0.4.1 — Baseline

Existing package version at c1d9254. Earlier project history remains on main.
