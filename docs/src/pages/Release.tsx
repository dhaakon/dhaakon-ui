import { Link } from 'react-router-dom';
import { COMPONENTS, byLayer } from '../lib/registry';
import { DarkFills, MeterLevels, NativeControls, RightToLeft } from '../release/ThemeExhibits';
import { AlertDialogs, ControlledOverlays, DialogOverlays, ToastTiming } from '../release/OverlayExhibits';
import {
  ChartScale, FieldVocabulary, LocalisedNames, NamesAndLandmarks, PaginationShape, SegmentedRoles, TreeState,
} from '../release/ContractExhibits';
import '../release/release.css';

/** Measured on the release branch; see CHANGELOG.md for how each was taken. */
const facts: [string, string, string][] = [
  ['Automated tests', '148 in 20 files', '538 in 61 files'],
  ['Defects reproduced and fixed', 'not applicable', '90 across forms, overlays, collections and composites, plus the base stylesheet and tokens, and those of a second audit before the release'],
  ['Package tarball', '971 kB packed, 1,497 kB unpacked (293 kB of source maps)', '963 kB packed, 1,388 kB unpacked, no source maps'],
  ['A page that only uses Badge', '29 kB of the kit, gzipped, without React', '14 kB'],
  ['React Server Components', 'the build fails', 'every entry can be imported from a server component'],
  ['Export conditions', 'types, import', 'types, default; package.json exported'],
  ['Dark theme', 'native controls stayed light; fills, borders and selected states in raw ink', 'color-scheme follows the theme; every state uses theme tokens'],
  ['Forced colours', 'selected and filled states vanished', 'system colours for every selected, filled and focused state'],
  ['tokens.ts and Tailwind theme', 'font stacks and theme values had drifted', 'checked against the stylesheet, value for value, by a test'],
  ['Registry', 'installs pinned to a private registry', 'public npm only'],
  ['Continuous integration', 'none', 'a workflow for the check, the React 18 and 19 peer matrix and the docs browser gate (not yet run on a hosted runner)'],
];

const migration: [string, string, string][] = [
  ['Field', 'hint, error, required', 'description, errorMessage, isRequired'],
  ['Input, Textarea', 'invalid', 'isInvalid'],
  ['useField()', 'hintId, invalid, required', 'descriptionId, isInvalid, isRequired'],
  ['DropZone', 'hint', 'description'],
  ['Select, ComboBox', 'selectedKey, defaultSelectedKey, onSelectionChange', 'value, defaultValue, onChange'],
  ['Dialog', 'open, onClose, dismissOnBackdrop', 'isOpen, onOpenChange, isDismissable'],
  ['Menu', 'triggerProps={{ isOpen, onOpenChange, trigger }}', 'isOpen, onOpenChange, openOn'],
  ['AccordionItem, SectionHeader', 'level', 'headingLevel'],
  ['Tabs, Segmented', 'onValueChange', 'onChange'],
  ['Tab', 'disabled', 'isDisabled'],
  ['TabList', 'label', 'aria-label'],
  ['Table', 'empty', 'emptyText'],
  ['DataGrid', '<DataGrid>', '<DataView> (it never was a grid)'],
  ['Types', 'Notification, ColumnProps, RowProps, CellProps', 'NotificationItem, DataColumnProps, DataRowProps, DataCellProps'],
  ['DhaakonProvider without a locale', 'follows the visitor’s browser', 'follows <html lang>'],
  ['Dialog content', 'mounted while closed', 'mounted while open, fresh each time'],
  ['InlineCTA, OfferCard, ProgramCard, ProcessStep', 'title in a <div>', 'title in an <h3>; headingLevel changes it'],
  ['Modal', 'ignores a press outside', 'closes on it; isDismissable={false} keeps it open'],
  ['Segmented', 'role="tablist"', 'role="radiogroup"'],
  ['Breadcrumbs', 'root element is the <ol>', '<nav> wraps the <ol>; className stays on the <ol>'],
  ['Package', 'no engines range, "import" condition, source maps shipped', 'Node 20 or newer, "default" condition, no source maps'],
];

const tour: [string, string, string][] = [
  ['/components', 'Component atlas', 'Every component with a live demo, its source and its contract.'],
  ['/workbench', 'Research workbench', 'A whole screen: run a fixture, filter results, inspect the manifest.'],
  ['/accessibility', 'Interaction contracts', 'Nested themes, density, locale and right-to-left, with portalled overlays.'],
  ['/foundations', 'Foundations', 'Tokens for colour, type, space, shape and motion.'],
  ['/editorial', 'Editorial practice', 'The site layer: display type, field notes, numbered lists.'],
  ['/showcase', 'Motion composition', 'The kit driven by @dhaakon/motion.'],
  ['/agent-skill', 'Agent integration skill', 'How a coding agent is told to use the kit.'],
  ['/install', 'Installation', 'Entry points, styles, fonts and the Tailwind theme.'],
];

export function Release() {
  return (
    <>
      <div className="doc-kicker">Release / 1.0.0 preview</div>
      <h1 className="doc-h1">What changed in 1.0</h1>
      <p className="doc-lede">
        1.0 is a correctness-and-contract release. It adds few components. It fixes what two audits could reproduce,
        and settles the names the kit will keep. Each exhibit below runs the 1.0 code on this page; where the 0.5 result
        can be shown honestly it sits beside it, marked as a reconstruction.
      </p>
      <p className="doc-note">
        This is a preview of an unpublished branch. The published package is still 0.5.1.
      </p>

      <h2 className="doc-h2" id="rel-facts">The release in numbers</h2>
      <div className="rel-table-wrap">
        <table className="rel-table" aria-labelledby="rel-facts">
          <thead>
            <tr><th scope="col">Measure</th><th scope="col">0.5</th><th scope="col">1.0</th></tr>
          </thead>
          <tbody>
            {facts.map(([measure, before, after]) => (
              <tr key={measure}><th scope="row">{measure}</th><td>{before}</td><td>{after}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="doc-h2">Themes and reading direction</h2>
      <DarkFills />
      <NativeControls />
      <MeterLevels />
      <RightToLeft />

      <h2 className="doc-h2">Overlays</h2>
      <DialogOverlays />
      <ToastTiming />
      <ControlledOverlays />
      <AlertDialogs />

      <h2 className="doc-h2">Names and contracts</h2>
      <FieldVocabulary />
      <LocalisedNames />
      <SegmentedRoles />
      <NamesAndLandmarks />

      <h2 className="doc-h2">Composites at scale</h2>
      <ChartScale />
      <TreeState />
      <PaginationShape />

      <h2 className="doc-h2" id="rel-migration">Migrating from 0.5</h2>
      <p className="doc-p">
        The deprecated names are removed, not aliased: the type checker points at every call site. The full list, with
        behaviour changes that need no code edit, is in CHANGELOG.md.
      </p>
      <div className="rel-table-wrap">
        <table className="rel-table rel-table--code" aria-labelledby="rel-migration">
          <thead>
            <tr><th scope="col">Where</th><th scope="col">0.5</th><th scope="col">1.0</th></tr>
          </thead>
          <tbody>
            {migration.map(([where, before, after]) => (
              <tr key={where}><th scope="row">{where}</th><td>{before}</td><td>{after}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="doc-h2">The rest of the kit</h2>
      <p className="doc-p">
        {COMPONENTS.length} documented pieces: {byLayer('core').length} components, {byLayer('app').length} application
        composites, {byLayer('site').length} editorial pieces and {byLayer('motion').length} motion bindings.
      </p>
      <ul className="rel-tour">
        {tour.map(([to, name, summary]) => (
          <li key={to}>
            <Link to={to}>
              <span className="rel-tour__name">{name}</span>
              <span className="rel-tour__sum">{summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
