// src/fixture.eprlive.jsx
//
// Plan refs:
//   - MODE3_IMPLEMENTATION_PLAN.md §3.2.4 (Phase 0.1 subset fixture)
//   - §4.1 (Phase 1 will expand to full EPRLive surface)
//   - Peer-review Finding 7 (manifest-driven; the fixture MUST render every
//     manifest entry and every declared variant/state so the macro emits the
//     corresponding atomic CSS rules).
//
// This file is the CSS-harvest input for unplugin-parcel-macros. It is NOT
// served at runtime — the build only needs the macro to see every component
// rendered in every variant/size/state listed in supported-components.json.
// The actual visible mount target is hidden (`display: none`).
//
// Dual-edit rule: the components rendered here MUST match the manifest.
// scripts/check-coverage.cjs enforces this.

import {
  Provider,
  Button,
  ActionButton,
  Badge,
  Checkbox,
  MenuTrigger,
  Menu,
  MenuItem,
  Picker,
  PickerItem,
  DialogTrigger,
  Dialog,
  Text,
} from '@react-spectrum/s2';
import HelpCircle from '@react-spectrum/s2/icons/HelpCircle';
import Bell from '@react-spectrum/s2/icons/Bell';

function ButtonMatrix() {
  return (
    <div style={{ display: 'flex', gap: 8, flexDirection: 'column' }}>
      <Button variant="accent">Accent default</Button>
      <Button variant="accent" size="S">Accent S</Button>
      <Button variant="secondary">Secondary default</Button>
      <Button variant="secondary" size="S">Secondary S</Button>
      <Button variant="negative">Negative default</Button>
      <Button variant="negative" size="S">Negative S</Button>
    </div>
  );
}

// ActionButton: default (M) + S sizes. Also render icons inside an
// ActionButton (with <Text>, per the icon+label slot rule) and standalone,
// so the icons' atomic CSS is harvested.
function ActionButtonMatrix() {
  return (
    <div style={{ display: 'flex', gap: 8, flexDirection: 'column' }}>
      <ActionButton>Action default</ActionButton>
      <ActionButton size="S">Action S</ActionButton>
      <ActionButton>
        <HelpCircle />
        <Text>Help</Text>
      </ActionButton>
      <ActionButton aria-label="Notifications">
        <Bell />
      </ActionButton>
    </div>
  );
}

// Standalone icons so their CSS is harvested even outside a button context.
function IconMatrix() {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <HelpCircle aria-label="Help" />
      <Bell aria-label="Bell" />
    </div>
  );
}

// Badge: all 6 EPRLive variants.
function BadgeMatrix() {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <Badge variant="neutral">Neutral</Badge>
      <Badge variant="informative">Informative</Badge>
      <Badge variant="positive">Positive</Badge>
      <Badge variant="notice">Notice</Badge>
      <Badge variant="negative">Negative</Badge>
      <Badge variant="accent">Accent</Badge>
    </div>
  );
}

// Checkbox: unchecked + checked + indeterminate.
function CheckboxMatrix() {
  return (
    <div style={{ display: 'flex', gap: 8, flexDirection: 'column' }}>
      <Checkbox>Unchecked</Checkbox>
      <Checkbox isSelected>Checked</Checkbox>
      <Checkbox isIndeterminate>Indeterminate</Checkbox>
    </div>
  );
}

function MenuExample() {
  return (
    <MenuTrigger>
      <Button>Open menu</Button>
      <Menu>
        <MenuItem id="m1">Item 1</MenuItem>
        <MenuItem id="m2">Item 2</MenuItem>
        <MenuItem id="m3">Item 3</MenuItem>
      </Menu>
    </MenuTrigger>
  );
}

function PickerExample() {
  return (
    <Picker label="Choose an option">
      <PickerItem id="p1">Option 1</PickerItem>
      <PickerItem id="p2">Option 2 with a longer label to exercise overflow</PickerItem>
      <PickerItem id="p3">Option 3</PickerItem>
    </Picker>
  );
}

function DialogExample() {
  return (
    <DialogTrigger>
      <Button>Open dialog</Button>
      <Dialog>
        {({ close }) => (
          <div>
            <p>Hello dialog</p>
            <Button onPress={close}>Close</Button>
          </div>
        )}
      </Dialog>
    </DialogTrigger>
  );
}

// Light-scheme block
function LightSurface() {
  return (
    <Provider colorScheme="light">
      <ButtonMatrix />
      <ActionButtonMatrix />
      <IconMatrix />
      <BadgeMatrix />
      <CheckboxMatrix />
      <MenuExample />
      <PickerExample />
      <DialogExample />
    </Provider>
  );
}

// Dark-scheme block — must render the same surface so atomic dark-mode rules
// get emitted.
function DarkSurface() {
  return (
    <Provider colorScheme="dark">
      <ButtonMatrix />
      <ActionButtonMatrix />
      <IconMatrix />
      <BadgeMatrix />
      <CheckboxMatrix />
      <MenuExample />
      <PickerExample />
      <DialogExample />
    </Provider>
  );
}

export default function Fixture() {
  return (
    // Hidden — the fixture exists only so the macro can harvest CSS.
    <div style={{ display: 'none' }} aria-hidden="true">
      <LightSurface />
      <DarkSurface />
    </div>
  );
}
