// BRO — main orchestrator. Wires the shell, stepper, scope picker, the
// six editing-variant components, and the review/save step.

import React from "react";

// Lazy lookups against window.X. Babel-standalone with multiple
// text/babel data-type="module" scripts may execute their bodies out
// of document order, so we can't destructure at load time — by then
// the producers may not have assigned to window yet. These wrappers
// resolve at render time (when components are actually called), by
// which point tryMount has waited for every window.* to be set.
const Icon = new Proxy({}, { get: (_, k) => window.Icon && window.Icon[k] });
const Btn = (...a) => window.Btn(...a);
const Badge = (...a) => window.Badge(...a);
const TopNav = (...a) => window.TopNav(...a);
const Stepper = (...a) => window.Stepper(...a);
const fmt = (...a) => window.fmt(...a);
const ScopeStep = (...a) => window.ScopeStep(...a);
const ReviewStep = (...a) => window.ReviewStep(...a);
const SuccessStep = (...a) => window.SuccessStep(...a);

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "variant": "pinned-inspector",
  "showCopilotByDefault": true,
  "highlightDiffs": true
}/*EDITMODE-END*/;

const VARIANTS = [
  {
    key: 'pinned-inspector',
    name: 'Pinned Inspector',
    summary: 'Benefits in a left rail, grid in the middle, persistent variance panel on the right. The Smart Bulk Edit modal is gone — affected rows highlight in the grid as you pick a pattern.',
    tags: ['Spectrum-clean', 'No modal', 'Live preview'],
    Component: window.VariantPinnedInspector,
  },
  {
    key: 'stacked-benefits',
    name: 'Stacked Benefits',
    summary: 'Every benefit visible at once as a section. No pill switching, no "review each one" gate. Each section has an inline bulk-apply expander — never leaves the page.',
    tags: ['No pills', 'No gate', 'Inline bulk'],
    Component: window.VariantStackedBenefits,
  },
  {
    key: 'variance-canvas',
    name: 'Variance-First Canvas',
    summary: 'Forget grids first. Lead with cards for every detected variance pattern across every benefit. You\'re editing patterns, not rows. The grid only appears on demand.',
    tags: ['Pattern-first', 'Novel mental model', 'Cards'],
    Component: window.VariantVarianceCanvas,
  },
  {
    key: 'pivot-matrix',
    name: 'Pivot Matrix',
    summary: 'Classifications down, benefits across. Each cell summarises one intersection. Click a cell to focus, or a column header to bulk-edit a whole benefit. Spreadsheet thinking.',
    tags: ['Pivot', 'Column bulk-apply', 'Dense overview'],
    Component: window.VariantPivotMatrix,
  },
  {
    key: 'query-bar',
    name: 'Find & Set',
    summary: 'A sticky structured-query bar plus auto-detected one-click suggestions. The grid below highlights matches live. Powerful when you know exactly what you want.',
    tags: ['Query builder', 'Power-user', 'Suggested applies'],
    Component: window.VariantQueryBar,
  },
  {
    key: 'copilot',
    name: 'Rate Copilot',
    summary: 'A streaming AI assistant rail proactively surfaces actionable cards ("47 NEBF rows differ — unify?"). Ask anything in natural language; suggestions parse into applies.',
    tags: ['Agentic', 'Conversational', 'Proactive cards'],
    Component: window.VariantCopilotStream,
  },
];

function useTweaks(defaults) {
  const [tweaks, setTweaks] = React.useState(defaults);
  const setTweak = React.useCallback((keyOrObj, maybeVal) => {
    setTweaks((prev) => {
      const edits = typeof keyOrObj === 'string' ? { [keyOrObj]: maybeVal } : keyOrObj;
      const next = { ...prev, ...edits };
      try { window.parent.postMessage({ type: '__edit_mode_set_keys', edits }, '*'); } catch (e) {}
      return next;
    });
  }, []);
  return [tweaks, setTweak];
}

function BroApp() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [step, setStep] = React.useState(1);
  const [workMonth, setWorkMonth] = React.useState('June 2026');
  const [showMonthPicker, setShowMonthPicker] = React.useState(false);
  const [selected, setSelected] = React.useState(() => new Set(window.BRO_DATA.DEFAULT_SELECTED));
  const [lines, setLines] = React.useState(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [saveResult, setSaveResult] = React.useState(null);

  const variant = VARIANTS.find((v) => v.key === tweaks.variant) || VARIANTS[0];
  const ActiveComponent = variant.Component;

  // Build lines lazily — only when we enter Step 2
  React.useEffect(() => {
    if (step === 2 && lines === null) {
      const built = window.BRO_DATA.buildRateLines(Array.from(selected));
      setLines(built);
    }
  }, [step]); // eslint-disable-line

  const onUpdateLines = (updates) => {
    setLines((prev) => prev.map((l) => updates[l.id] ? { ...l, ...updates[l.id] } : l));
  };

  const goStep1 = () => { if (step >= 2) { /* keep edits */ } setStep(1); };
  const goStep2 = () => setStep(2);
  const goStep3 = () => setStep(3);

  const changedCount = (lines || []).filter((l) => l.value !== l.orig.value || l.min !== l.orig.min || l.max !== l.orig.max).length;

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      const agreementCount = new Set((lines || []).filter((l) => l.value !== l.orig.value).map((l) => l.agreementId)).size;
      const benefitCount = new Set((lines || []).filter((l) => l.value !== l.orig.value).map((l) => l.benefitId)).size;
      setSaveResult({ savedCount: changedCount, agreementCount, benefitCount });
      setIsSaving(false);
      setStep(4);
    }, 900);
  };

  const handleNewRun = () => {
    setStep(1);
    setLines(null);
    setSaveResult(null);
  };

  return (
    <div className="bro-shell">
      <TopNav />
      <div className="bro-page">
        <div className="bro-page-header">
          <div className="bro-breadcrumb">
            <span>Agreements</span>
            <span className="sep">/</span>
            <span style={{ color: 'var(--epr-text-secondary)' }}>Bulk Rate Optimizer</span>
          </div>
          <div className="bro-page-title-row">
            <div>
              <h1 className="bro-page-title">Bulk Rate Optimizer</h1>
              <div className="bro-page-subtitle">Update rates across many agreements at once, one work month at a time.</div>
            </div>
            {step === 2 ? (
              <div className="bro-row" style={{ gap: 12, font: 'var(--epr-font-ui-sm)' }}>
                <span style={{ color: 'var(--epr-text-tertiary)' }}>Variant:</span>
                <select className="bro-input" aria-label="Edit-experience variant" style={{ width: 200 }} value={tweaks.variant} onChange={(e) => setTweak('variant', e.target.value)}>
                  {VARIANTS.map((v) => <option key={v.key} value={v.key}>{v.name}</option>)}
                </select>
              </div>
            ) : null}
          </div>
          <Stepper current={step > 3 ? 3 : step} onStep={(n) => {
            if (n === 1) goStep1();
            if (n === 2 && step >= 2) setStep(2);
            if (n === 3 && step >= 3) setStep(3);
          }} />
          {step === 2 ? (
            <div className="bro-card" style={{ marginBottom: 12, padding: 12, background: 'var(--epr-accent-100)', borderColor: 'var(--epr-accent-300)' }}>
              <div className="bro-row" style={{ gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div className="bro-row" style={{ gap: 8 }}>
                  <span style={{ color: 'var(--epr-accent-900)' }}><Icon.Sparkle /></span>
                  <div>
                    <div style={{ font: 'var(--epr-font-ui-sm)', fontWeight: 700, color: 'var(--epr-accent-1000)' }}>{variant.name}</div>
                    <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-secondary)' }}>{variant.summary}</div>
                  </div>
                </div>
                <div className="bro-row" style={{ gap: 4 }}>
                  {variant.tags.map((t) => <Badge key={t} tone="informative">{t}</Badge>)}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="bro-page-body">
          {step === 1 ? (
            <ScopeStep
              workMonth={workMonth}
              selected={selected}
              onSelected={setSelected}
              onChangeMonth={() => setShowMonthPicker(true)}
              onCancel={() => {/* discard */}}
              onContinue={goStep2}
            />
          ) : step === 2 && lines ? (
            <Step2Wrapper
              lines={lines}
              changedCount={changedCount}
              variantKey={variant.key}
              ActiveComponent={ActiveComponent}
              onUpdateLines={onUpdateLines}
              onBack={() => setStep(1)}
              onContinue={goStep3}
              onCancel={() => setStep(1)}
              selectedCount={selected.size}
              workMonth={workMonth}
            />
          ) : step === 3 ? (
            <ReviewStep
              lines={lines}
              workMonth={workMonth}
              onBack={() => setStep(2)}
              onSave={handleSave}
              isSaving={isSaving}
              onCancel={() => setStep(1)}
            />
          ) : step === 4 && saveResult ? (
            <SuccessStep {...saveResult} workMonth={workMonth} onNewRun={handleNewRun} onExit={handleNewRun} />
          ) : null}
        </div>
      </div>

      {showMonthPicker ? (
        <MonthPickerModal current={workMonth} onPick={(m) => { setWorkMonth(m); setShowMonthPicker(false); setSelected(new Set(window.BRO_DATA.DEFAULT_SELECTED)); }} onClose={() => setShowMonthPicker(false)} />
      ) : null}
    </div>
  );
}

function Step2Wrapper({ lines, changedCount, variantKey, ActiveComponent, onUpdateLines, onBack, onContinue, onCancel, selectedCount, workMonth }) {
  return (
    <>
      <div className="bro-counts" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <SummaryCount label="Agreements" value={selectedCount} sub={workMonth} />
        <SummaryCount label="Rate lines" value={lines.length.toLocaleString()} sub="In scope" />
        <SummaryCount label="Patterns detected" value={countVariancePatterns(lines)} sub="Across all benefits" />
        <SummaryCount label="Pending changes" value={changedCount} sub="Atomic save" tone={changedCount > 0 ? 'positive' : 'neutral'} />
      </div>
      <ActiveComponent key={variantKey} lines={lines} onUpdateLines={onUpdateLines} />
      <div className="bro-row" style={{ justifyContent: 'space-between', marginTop: 16 }}>
        <div className="bro-row" style={{ gap: 8 }}>
          <Btn variant="quiet" onClick={onCancel}>Cancel</Btn>
          <Btn variant="secondary" onClick={onBack}><Icon.ArrowLeft /> Back to scope</Btn>
        </div>
        <Btn variant="accent" onClick={onContinue} disabled={changedCount === 0}>
          Review {changedCount > 0 ? changedCount.toLocaleString() : ''} change{changedCount === 1 ? '' : 's'} <Icon.ArrowRight />
        </Btn>
      </div>
    </>
  );
}

function SummaryCount({ label, value, sub, tone }) {
  return (
    <div className="bro-count-card" style={{ cursor: 'default' }}>
      <div className="bro-count-value" style={{ color: tone === 'positive' && value > 0 ? 'var(--epr-positive-900)' : undefined }}>{value}</div>
      <div className="bro-count-label">{label}</div>
      <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)', marginTop: 2 }}>{sub}</div>
    </div>
  );
}

function countVariancePatterns(lines) {
  const { BENEFITS, detectPatterns } = window.BRO_DATA;
  let total = 0;
  BENEFITS.forEach((b) => {
    const bl = lines.filter((l) => l.benefitId === b.id);
    if (!bl.length) return;
    total += detectPatterns(bl).length;
  });
  return total;
}

function MonthPickerModal({ current, onPick, onClose }) {
  const months = ['May 2026', 'June 2026', 'July 2026', 'August 2026', 'September 2026', 'October 2026', 'November 2026'];
  return (
    <div className="bro-overlay" onClick={onClose}>
      <div className="bro-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <div className="bro-modal-head">
          <div>
            <div style={{ font: 'var(--epr-font-heading-xs)' }}>Change work month</div>
            <div style={{ font: 'var(--epr-font-ui-sm)', color: 'var(--epr-text-tertiary)', marginTop: 2 }}>Editable window: May 2026 – Nov 2026</div>
          </div>
          <Btn variant="quiet" size="sm" icon onClick={onClose} ariaLabel="Close"><Icon.X /></Btn>
        </div>
        <div className="bro-modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {months.map((m) => (
            <button key={m} className={`bro-btn ${m === current ? 'bro-btn-accent' : 'bro-btn-secondary'}`} onClick={() => onPick(m)}>{m}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

window.BroApp = BroApp;
