// Shared UI primitives: top nav, stepper, badges, icons, buttons.
// Exposed on window so each variant file can use them.
//
// Path B (real React Spectrum 2 via esm.sh):
//   - `Btn`   is a thin wrapper around S2 <Button> / <ActionButton>. It
//             preserves our existing prop API (`variant`, `size`, `icon`,
//             `onClick`, `disabled`, `ariaLabel`, `type`) so the 30+ call
//             sites across the variant editors didn't have to be rewritten.
//             String/number children are auto-wrapped in <Text> per the S2
//             "icon + label" rule.
//   - `Badge` wraps S2 <Badge>. Same prop API (`tone`, `solid`).
//             Mixed icon + text children are also auto-wrapped in <Text>.
//   - TopNav's right cluster uses real S2 <ActionButton> + S2 icons.
//             The three nav dropdowns stay hand-rolled (`NavMenu`) per
//             HANDOFF §8 / §5.4 — S2 Menu/MenuTrigger rely on the
//             collection builder that doesn't work via esm.sh.
//   - The hand-rolled `Icon` object is preserved for use inside variant
//             editors (it supports a numeric `size` prop that the S2
//             icon catalog doesn't expose at runtime without parcel-macros).

import React from "react";
import {Button, Text as ButtonText} from "@react-spectrum/s2/Button";
import {ActionButton, Text as ActionButtonText} from "@react-spectrum/s2/ActionButton";
import {Badge as S2Badge, Text as BadgeText} from "@react-spectrum/s2/Badge";
import HelpCircle from "@react-spectrum/s2/icons/HelpCircle";
import Bell       from "@react-spectrum/s2/icons/Bell";

const Icon = {
  Check: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <path d="M3.5 8.5l3 3 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ChevronDown: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ChevronRight: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ArrowRight: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ArrowLeft: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <path d="M13 8H3M7 4L3 8l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Calendar: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <rect x="2" y="3.5" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2 6.5h12M5 1.5v3M11 1.5v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  Search: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10.5 10.5l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  Filter: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <path d="M2.5 3h11l-4 5v5l-3-1.5V8L2.5 3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  ),
  Sparkle: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <path d="M8 2l1.4 3.6L13 7l-3.6 1.4L8 12l-1.4-3.6L3 7l3.6-1.4L8 2z" fill="currentColor" />
      <circle cx="12.5" cy="12.5" r="1" fill="currentColor" />
    </svg>
  ),
  Warning: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <path d="M8 2L14 13H2L8 2z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" fill="currentColor" fillOpacity="0.15" />
      <path d="M8 6.5v3.5M8 12v.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  Lock: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5 7V5a3 3 0 016 0v2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  ),
  X: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  Download: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <path d="M8 2v8m0 0l-3-3m3 3l3-3M2.5 13.5h11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Plus: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  Wand: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <path d="M3 13l8-8m-1.5-1.5l3 3M5 2l.5 1.5L7 4l-1.5.5L5 6l-.5-1.5L3 4l1.5-.5L5 2zm7 7l.4 1.2L13.6 11l-1.2.4L12 12.6 11.6 11.4 10.4 11l1.2-.4L12 9z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  ),
  Grid: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width={p.size || 14} height={p.size || 14}>
      <rect x="2" y="2" width="5" height="5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="9" y="2" width="5" height="5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="2" y="9" width="5" height="5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="9" y="9" width="5" height="5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  ),
};

function Checkbox({ checked, indeterminate, onChange, disabled, ariaLabel }) {
  let cls = 'bro-check';
  if (indeterminate) cls += ' indeterminate';
  else if (checked) cls += ' checked';
  if (disabled) cls += ' disabled';
  return (
    <span
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : !!checked}
      aria-label={ariaLabel}
      tabIndex={disabled ? -1 : 0}
      className={cls}
      onClick={(e) => { e.stopPropagation(); if (!disabled) onChange?.(!checked); }}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !disabled) { e.preventDefault(); onChange?.(!checked); } }}
    >
      {checked && !indeterminate ? <Icon.Check /> : null}
    </span>
  );
}

// ── Badge ───────────────────────────────────────────────────────────────────
// Real S2 <Badge>. We keep our existing `tone`/`solid` API; map to S2's
// `variant`. Mixed icon + text children are auto-wrapped in <Text>.
function wrapBadgeChildren(children) {
  return React.Children.map(children, (c) => {
    if (typeof c === 'string' || typeof c === 'number') {
      return <BadgeText>{c}</BadgeText>;
    }
    return c;
  });
}
const BADGE_TONE_TO_VARIANT = {
  neutral:     'neutral',
  informative: 'informative',
  positive:    'positive',
  notice:      'notice',
  negative:    'negative',
};
function Badge({ tone = 'neutral', children, solid }) {
  const variant = solid ? 'accent' : (BADGE_TONE_TO_VARIANT[tone] || 'neutral');
  return <S2Badge variant={variant} size="S">{wrapBadgeChildren(children)}</S2Badge>;
}

// ── Btn ─────────────────────────────────────────────────────────────────────
// Wrapper that maps our prop API to S2 <Button> / <ActionButton>:
//   variant=accent     → <Button variant="accent">
//   variant=secondary  → <Button variant="secondary" fillStyle="outline">
//   variant=quiet      → <ActionButton>  (S2 has no "quiet" Button variant)
//   variant=positive   → <Button variant="accent">   (S2 has no positive Button)
//   variant=negative   → <Button variant="negative">
// size="sm"            → size="S"
// icon (icon-only)     → <ActionButton aria-label={ariaLabel}>
//
// String/number children are auto-wrapped in <Text> so existing call sites
// like `<Btn>Save <Icon.X /></Btn>` keep working without rewrites.
//
// onClick → onPress. The S2/react-aria PressEvent is NOT a DOM event, so
// `e.stopPropagation()` from existing handlers won't reach the DOM. The
// previous handler signatures still receive a press-event-shaped object;
// the one call site that relied on stopPropagation has been adjusted to
// stop the click at the wrapping element instead (see variant-2-stacked).
function wrapBtnChildren(children, Text) {
  return React.Children.map(children, (c) => {
    if (typeof c === 'string' || typeof c === 'number') {
      return <Text>{c}</Text>;
    }
    return c;
  });
}
function Btn({ variant = 'secondary', children, onClick, disabled, size, icon, ariaLabel, type = 'button' }) {
  const s2Size = size === 'sm' ? 'S' : undefined;
  const onPress = onClick ? (e) => onClick(e) : undefined;

  // Icon-only or `quiet` variant → ActionButton.
  if (icon || variant === 'quiet') {
    return (
      <ActionButton
        type={type}
        isDisabled={disabled}
        onPress={onPress}
        size={s2Size}
        aria-label={ariaLabel}
      >
        {wrapBtnChildren(children, ActionButtonText)}
      </ActionButton>
    );
  }

  let s2Variant = 'secondary';
  let fillStyle;
  if (variant === 'accent')      { s2Variant = 'accent'; }
  else if (variant === 'secondary') { s2Variant = 'secondary'; fillStyle = 'outline'; }
  else if (variant === 'positive')  { s2Variant = 'accent'; }   // no S2 "positive" Button
  else if (variant === 'negative')  { s2Variant = 'negative'; }

  return (
    <Button
      type={type}
      variant={s2Variant}
      fillStyle={fillStyle}
      isDisabled={disabled}
      onPress={onPress}
      size={s2Size}
      aria-label={ariaLabel}
    >
      {wrapBtnChildren(children, ButtonText)}
    </Button>
  );
}

// Top bar — refreshed per EPRLive Spectrum DS migration.
// Single 64px row, larger 32px logo in a 184px brand slot, three grouped
// dropdown menus (Reporting / Funding / Account), no global search.
// Right cluster: Help + Notifications + Avatar.

function NavMenu({ label, items, isCurrent, current }) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef(null);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <div className="bro-navmenu" ref={rootRef}>
      <button
        type="button"
        className={`bro-navmenu-trigger ${isCurrent ? 'active' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {label}
        <Icon.ChevronDown size={12} />
      </button>
      {open ? (
        <div role="menu" aria-label={`${label} navigation`} className="bro-navmenu-popover">
          {items.map((it) => (
            <div
              key={it.key}
              role="menuitem"
              aria-current={it.key === current ? 'page' : undefined}
              className={`bro-navmenu-item ${it.key === current ? 'active' : ''}`}
              tabIndex={0}
              onClick={() => setOpen(false)}
            >
              <span className="bro-navmenu-icon">{it.icon}</span>
              <span>{it.label}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function TopNav({ active = 'agreements' }) {
  const groups = [
    {
      label: 'Reporting',
      keys: ['dashboard', 'periods', 'employers', 'agreements'],
      items: [
        { key: 'dashboard',  label: 'Dashboard',  icon: <Icon.Grid /> },
        { key: 'periods',    label: 'Periods',    icon: <Icon.Calendar /> },
        { key: 'employers',  label: 'Employers',  icon: <Icon.Grid /> },
        { key: 'agreements', label: 'Agreements', icon: <Icon.Grid /> },
      ],
    },
    {
      label: 'Funding',
      keys: ['funding', 'payments'],
      items: [
        { key: 'funding',  label: 'Funding roster', icon: <Icon.Grid /> },
        { key: 'payments', label: 'Payments',       icon: <Icon.Grid /> },
      ],
    },
    {
      label: 'Account',
      keys: ['settings'],
      items: [
        { key: 'settings', label: 'Settings', icon: <Icon.Grid /> },
      ],
    },
  ];

  return (
    <header className="bro-topnav" role="banner">
      <div className="bro-topnav-brand">
        <img className="bro-topnav-logo" src="bro/epr_logo_sm.svg" alt="EPRLive" />
      </div>
      <nav className="bro-topnav-items" aria-label="Main navigation">
        {groups.map((g) => (
          <NavMenu
            key={g.label}
            label={g.label}
            items={g.items}
            current={active}
            isCurrent={g.keys.includes(active)}
          />
        ))}
      </nav>
      <div className="bro-grow" />
      {/* Right cluster: real S2 ActionButtons + S2 icons (HelpCircle, Bell).
          The avatar stays a styled <div> with initials — S2 <Avatar> requires
          an image src and isn't designed for text-only initials. The kit's own
          CDN demo took the same approach. */}
      <span className="bro-topnav-iconslot">
        <ActionButton aria-label="Help"><HelpCircle /></ActionButton>
      </span>
      <span className="bro-topnav-iconslot">
        <ActionButton aria-label="Notifications"><Bell /></ActionButton>
      </span>
      <div className="bro-topnav-avatar" aria-label="Account: AB" title="AB">AB</div>
    </header>
  );
}

function Stepper({ current, onStep }) {
  const steps = [
    { num: 1, label: 'STEP 1', title: 'Select scope' },
    { num: 2, label: 'STEP 2', title: 'Update rates' },
    { num: 3, label: 'STEP 3', title: 'Review & save' },
  ];
  return (
    <div className="bro-stepper">
      {steps.map((s, i) => {
        const complete = current > s.num;
        const active = current === s.num;
        let cls = 'bro-step';
        if (complete) cls += ' complete';
        if (active) cls += ' active';
        return (
          <React.Fragment key={s.num}>
            <button
              className={cls}
              disabled={s.num > current}
              onClick={() => onStep?.(s.num)}
            >
              <span className="bro-step-num">{complete ? <Icon.Check /> : s.num}</span>
              <span className="bro-step-text">
                <div className="bro-step-label">{s.label}</div>
                <div className="bro-step-title">{s.title}</div>
              </span>
            </button>
            {i < steps.length - 1 ? <div className="bro-step-sep" /> : null}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function fmt(value, { percent = false, decimals = 2 } = {}) {
  if (value === null || value === undefined || value === '') return '—';
  const n = typeof value === 'number' ? value : parseFloat(value);
  if (isNaN(n)) return '—';
  if (percent) return `${n.toFixed(decimals)}%`;
  return `$${n.toFixed(decimals)}`;
}

Object.assign(window, { Icon, Checkbox, Badge, Btn, TopNav, Stepper, fmt });
