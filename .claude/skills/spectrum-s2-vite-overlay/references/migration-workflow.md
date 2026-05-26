# Migration Workflow: React Spectrum v3 to Spectrum 2

Step-by-step guide for converting v3 code to S2. For the complete per-component changelog, see `migrating.md`.

## Automated Codemod

Run Adobe's upgrade assistant first — it handles many mechanical changes:

```bash
# Install and run on entire project
npx @react-spectrum/codemods s1-to-s2

# Preview changes without modifying files
npx @react-spectrum/codemods s1-to-s2 --dry

# Target specific components only
npx @react-spectrum/codemods s1-to-s2 --components=Button,TextField,Picker

# Target a specific directory
npx @react-spectrum/codemods s1-to-s2 --path=src/components
```

The codemod handles import rewrites, basic prop renames, and `Item` → specific component renames. It does NOT handle style prop conversion, layout component removal, or dialog restructuring. Run `--dry` first to review scope.

## Manual Migration Order

After the codemod, work through these steps in order:

### 1. Update dependencies

```bash
pnpm add @react-spectrum/s2
pnpm remove @adobe/react-spectrum @react-spectrum/button @react-spectrum/textfield  # etc.
```

Remove individual `@react-spectrum/*` packages as you migrate each component.

### 2. Rewrite imports

All imports consolidate to one package:

```tsx
// BEFORE (v3)
import {Button} from '@adobe/react-spectrum';
import {TextField} from '@react-spectrum/textfield';
import {Flex, View} from '@adobe/react-spectrum';

// AFTER (S2)
import {Button, TextField} from '@react-spectrum/s2';
// Flex, View, Grid, Well are removed — use <div> with style macro
```

### 3. Remove layout components (Flex, Grid, View, Well)

These components no longer exist in S2. Replace with `<div>` + style macro:

```tsx
// BEFORE
<Flex direction="column" gap="size-200" alignItems="center">
  <View padding="size-300" backgroundColor="gray-100">

// AFTER
<div className={style({display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center'})}>
  <div className={style({padding: 24, backgroundColor: 'gray-100'})}>
```

For `Well`, use this specific style:
```tsx
<div className={style({
  display: 'block',
  textAlign: 'start',
  padding: 16,
  minWidth: 160,
  marginTop: 4,
  borderWidth: 1,
  borderRadius: 'sm',
  borderStyle: 'solid',
  borderColor: 'transparent-black-75',
  font: 'body-sm'
})} />
```

### 4. Rename collection items

`Item` is replaced with context-specific components:

| Parent component | v3 child | S2 child |
|-----------------|----------|----------|
| `Menu` | `Item` | `MenuItem` |
| `ActionMenu` | `Item` | `MenuItem` |
| `TagGroup` | `Item` | `Tag` |
| `Breadcrumbs` | `Item` | `Breadcrumb` |
| `Picker` | `Item` | `PickerItem` |
| `ComboBox` | `Item` | `ComboBoxItem` |
| `ListBox` | `Item` | `ListBoxItem` |
| `TabList` | `Item` | `Tab` |
| `TabPanels` | `Item` | `TabPanel` (remove surrounding `TabPanels`) |
| `Accordion` | `Item` | `Disclosure` (with `DisclosureTitle` + `DisclosurePanel` children) |

Also rename `Section`:

| Parent | v3 child | S2 child |
|--------|----------|----------|
| `Menu` | `Section` | `MenuSection` |
| `Picker` | `Section` | `PickerSection` |

And update `key` to `id` on all collection items (keep `key` if inside `array.map`).

### 5. Convert removed/renamed props

#### Props to delete

| Prop | Affected components |
|------|-------------------|
| `isQuiet` | Button, TextField, TextArea, NumberField, SearchField, ComboBox, Picker, DateField, DatePicker, DateRangePicker, TimeField, ColorField, Tabs, Form |
| `showValueLabel` | ColorSlider, Slider, RangeSlider |
| `showErrorIcon` | CheckboxGroup, RadioGroup |
| `isDisabled` | Avatar, StatusLight (only these two — others still support it) |
| `variant` | Tooltip |
| `showIcon` | Tooltip |
| `isFilled` | Slider |
| `trackGradient` | Slider |
| `elementType` | Button |
| `isEmphasized` | Tabs |
| `isReadOnly` | Form |
| `validationBehavior` | Form |

#### Props to rename

| v3 prop | S2 prop | Components |
|---------|---------|------------|
| `validationState="invalid"` | `isInvalid` | TextField, TextArea, NumberField, SearchField, ComboBox, Picker, DateField, DatePicker, DateRangePicker, TimeField, ColorField, RadioGroup, TagGroup |
| `validationState="valid"` | *(remove entirely)* | Same as above |
| `variant="cta"` | `variant="accent"` | Button |
| `variant="overBackground"` | `variant="primary" staticColor="white"` | Button |
| `variant="overBackground"` | `staticColor="white"` | Link, ProgressBar, ProgressCircle |
| `variant="info"` | `variant="informative"` | Badge, InlineAlert, StatusLight |
| `style` (on Button) | `fillStyle` | Button |
| `isLoading` | `loadingState` | Picker |
| `selectedKey` / `defaultSelectedKey` | `value` / `defaultValue` | Picker |
| `actionLabel` | `groupActionLabel` | TagGroup |
| `onAction` (root level) | `onPress` (on each child) | ActionGroup, ActionBar |
| `disabledKeys` (root level) | `isDisabled` (on each child) | ActionGroup, ActionBar, Accordion |
| `menuWidth` (DimensionValue) | `menuWidth` (pixel number) | Picker, ComboBox |

#### Button with href

If a `Button` has an `href` prop, convert it to `LinkButton`:
```tsx
// BEFORE
<Button href="/about">About</Button>

// AFTER
<LinkButton href="/about">About</LinkButton>
```

### 6. Restructure dialogs

The dialog system was significantly reorganized:

**Choose the right component:**
- Modal dialog (standard layout) → `Dialog`
- Modal dialog (custom layout) → `CustomDialog`
- Fullscreen dialog → `FullscreenDialog`
- Non-modal popover → `Popover`

**Props moved from `DialogTrigger` to the dialog component:**
- `isDismissable` → `isDismissible` (note spelling change)
- `isKeyboardDismissDisabled`
- `containerPadding`, `crossOffset`, `hideArrow`, `offset`, `placement`, `shouldFlip` → moved to `Popover`

**Render props moved:**
- The `close` function is now a render prop of `Dialog`, not `DialogTrigger`

```tsx
// BEFORE (v3)
<DialogTrigger isDismissable placement="bottom">
  <ActionButton>Open</ActionButton>
  {(close) => (
    <Dialog>
      <Content><Button onPress={close}>Done</Button></Content>
    </Dialog>
  )}
</DialogTrigger>

// AFTER (S2) — modal dialog
<DialogTrigger>
  <ActionButton>Open</ActionButton>
  <Dialog isDismissible>
    {({close}) => (
      <Button onPress={close}>Done</Button>
    )}
  </Dialog>
</DialogTrigger>

// AFTER (S2) — popover
<DialogTrigger>
  <ActionButton>Open</ActionButton>
  <Popover placement="bottom">
    <Button>Done</Button>
  </Popover>
</DialogTrigger>
```

**`DialogContainer`:** Remove `type` and `isDismissable` — these are now on the dialog child component.

### 7. Convert style prop values

#### Dimension tokens → pixel values

Affected props: `width`, `height`, `margin*`, `padding*`, `gap`, `top`, `bottom`, `left`, `right`, `flexBasis`.

Common conversions:

| v3 token | S2 value |
|----------|----------|
| `'size-100'` | `8` |
| `'size-200'` | `16` |
| `'size-250'` | `20` |
| `'size-300'` | `24` |
| `'size-400'` | `32` |
| `'size-500'` | `40` |
| `'size-600'` | `48` |
| `'size-800'` | `64` |
| `'size-1000'` | `80` |
| `'size-1200'` | `96` |
| `'size-2000'` | `160` |
| `'single-line-height'` | `32` |
| `'single-line-width'` | `192` |

`static-size-*` tokens use the same pixel values as their `size-*` equivalents.

For the complete mapping (50+ tokens), see `migrating.md` § "Dimension values".

#### Border width tokens → numbers

| v3 | S2 |
|----|-----|
| `'none'` | `0` |
| `'thin'` | `1` |
| `'thick'` | `2` |
| `'thicker'` | `4` |
| `'thickest'` | `'[8px]'` |

#### Border radius tokens

| v3 | S2 |
|----|-----|
| `'xsmall'` | `'[1px]'` |
| `'small'` | `'sm'` |
| `'regular'` | `'default'` |
| `'medium'` | `'lg'` |
| `'large'` | `'xl'` |

#### Breakpoint keys

| v3 | S2 |
|----|-----|
| `base` | `default` |
| `S` | `sm` |
| `M` | `md` |
| `L` | `lg` |

### 8. Handle pending/unimplemented features

Some v3 features are not yet available in S2. Comment them out with a tracking note:

```tsx
// TODO: S2 pending — buttonLabelBehavior not yet implemented
// buttonLabelBehavior="hide"
```

**Features to comment out (not delete):**

| Feature | Components |
|---------|-----------|
| `buttonLabelBehavior` | ActionBar, ActionGroup |
| `closeOnSelect` | ActionMenu, MenuTrigger |
| `trigger` | ActionMenu |
| `overflowMode` | ActionGroup |
| `summaryIcon` | ActionGroup |
| `showRoot` | Breadcrumbs |
| `isMultiline` | Breadcrumbs |
| `autoFocusCurrent` | Breadcrumbs |
| `labelPosition` | ProgressBar |
| `showValueLabel` | ProgressBar |
| `getValueLabel` | RangeSlider, Slider |
| `orientation` | RangeSlider, Slider |
| `icon` | SearchField, TextField, TextArea |
| `isDisabled` | Avatar |
| `type="tray"` | DialogTrigger |
| `mobileType` | DialogTrigger |
| `UNSTABLE_allowsExpandableRows` | TableView |

### 9. Component-specific migrations

A few components require more than prop changes:

**ActionGroup → ActionButtonGroup or ToggleButtonGroup:**
- No selection → `ActionButtonGroup` with `ActionButton` children
- Selection → `ToggleButtonGroup` with `ToggleButton` children
- Move `onAction` to `onPress` on each child
- Move `disabledKeys` to `isDisabled` on each child
- Convert dynamic collections render function to `items.map`

**Accordion:**
- `Item` becomes `Disclosure` with two required children: `DisclosureTitle` and `DisclosurePanel`
- The `title` prop becomes a child of `DisclosureTitle`
- Previous children become children of `DisclosurePanel`
- Add `allowsMultipleExpanded` to restore v3 default behavior

**Tabs:**
- Move `items` from `Tabs` to `TabList`
- Remove `TabPanels` wrapper — `TabPanel` components go directly as children of `Tabs`

**TableView:**
- Move `loadingState` and `onLoadMore` from `TableBody` to `TableView`
- Pass `columns` prop into `Row` for dynamic tables
- Update dynamic render function to use `column` instead of `columnKey`

**Avatar:** Convert `size="avatar-size-*"` to pixel values.

**ColorArea / ColorWheel:** Remove `size` prop, use `styles={style({size: N})}` instead.

**IllustratedMessage:** Update illustration imports to `@react-spectrum/s2/illustrations`.

## Verification Checklist

After migration, verify in this order:

1. **Type check:** `npx tsc --noEmit` — catches most import and prop errors
2. **Build:** `pnpm build` (uses `tsc -b`) — stricter, catches unused imports
3. **Dev server:** `pnpm dev` — verify components render correctly
4. **Visual spot-check:**
   - Layout hasn't shifted (Flex/Grid/View removal)
   - Dialogs open and close correctly
   - Form validation shows error states
   - Collection components populate correctly (menus, pickers, tables)
   - Icons render (no broken imports)
5. **Search for leftover v3 imports:**
   ```bash
   grep -r "from '@adobe/react-spectrum'" src/
   grep -r "from '@react-spectrum/" src/ | grep -v "@react-spectrum/s2"
   ```
