// VARIANT 6 — Copilot Stream
// Grid on the left, a streaming assistant rail on the right. The copilot
// proactively analyses the rate set and emits actionable "cards" the admin
// can apply with one click. The admin can also type natural-language
// requests; the input parses into a structured action that previews
// before applying. Includes a benefit pill scope strip above the grid
// so the conversation feels grounded.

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
const fmt = (...a) => window.fmt(...a);
const MiniInput = (...a) => window.MiniInput(...a);

function VariantCopilotStream({ lines, onUpdateLines }) {
  const { BENEFITS, detectPatterns } = window.BRO_DATA;

  const benefitsWithLines = React.useMemo(() => {
    const cnt = {};
    lines.forEach((l) => { cnt[l.benefitId] = (cnt[l.benefitId] || 0) + 1; });
    return BENEFITS.filter((b) => cnt[b.id]);
  }, [lines]);
  const [scope, setScope] = React.useState('all');

  const gridLines = scope === 'all' ? lines : lines.filter((l) => l.benefitId === scope);

  // ---- Build proactive insight feed ----
  const insights = React.useMemo(() => buildInsights(lines, BENEFITS, detectPatterns), [lines]);

  const [appliedIds, setAppliedIds] = React.useState(new Set());
  const [dismissedIds, setDismissedIds] = React.useState(new Set());
  const [chat, setChat] = React.useState([]);
  const [draft, setDraft] = React.useState('');

  const applyInsight = (ins) => {
    const updates = {};
    ins.rows.forEach((r) => {
      const next = { ...r };
      if (ins.action.value !== undefined) next.value = ins.action.value;
      if (ins.action.min   !== undefined) next.min   = ins.action.min;
      if (ins.action.max   !== undefined) next.max   = ins.action.max;
      updates[r.id] = next;
    });
    onUpdateLines(updates);
    setAppliedIds((s) => new Set([...s, ins.id]));
    setChat((c) => [...c, { kind: 'system', text: `Applied "${ins.title}" to ${ins.rows.length} rows.` }]);
  };

  const dismiss = (id) => setDismissedIds((s) => new Set([...s, id]));

  const submitChat = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setChat((c) => [...c, { kind: 'user', text: draft }]);
    // Cheap synthetic parser: respond with a confirmation card
    const m = draft.match(/(set|bulk).*?(\$|\b)([\d.]+)/i);
    const m2 = draft.match(/(nebf|pension|wages|h&w|jatc|neca)/i);
    const value = m ? parseFloat(m[3]) : null;
    const benefitMatch = m2 ? BENEFITS.find((b) => b.name.toLowerCase().includes(m2[1].toLowerCase())) : null;
    setTimeout(() => {
      if (!value || !benefitMatch) {
        setChat((c) => [...c, { kind: 'assistant', text: `I couldn't fully parse that. Try: "Set ${BENEFITS[3].name} value to 3.25 for journeyman rows."` }]);
      } else {
        const targetRows = lines.filter((l) => l.benefitId === benefitMatch.id);
        setChat((c) => [...c, { kind: 'assistant', card: {
          id: `chat-${Date.now()}`,
          tone: 'informative',
          title: `Set ${benefitMatch.name} value to ${fmt(value, { percent: benefitMatch.type === 'percent' })}`,
          subtitle: `Will overwrite ${targetRows.length} rows in scope.`,
          rows: targetRows,
          action: { value },
        } }]);
      }
    }, 350);
    setDraft('');
  };

  const visibleInsights = insights.filter((i) => !dismissedIds.has(i.id) && !appliedIds.has(i.id));

  return (
    <div className="bro-grow bro-flex" style={{ gap: 12, minHeight: 0 }}>
      {/* Grid panel */}
      <div className="bro-card bro-grow bro-flex-col" style={{ overflow: 'hidden', minWidth: 0 }}>
        <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--epr-border-subtle)', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button className={`bro-benefit-pill ${scope === 'all' ? 'active' : ''}`} onClick={() => setScope('all')}>All ({lines.length.toLocaleString()})</button>
          {benefitsWithLines.map((b) => {
            const cnt = lines.filter((l) => l.benefitId === b.id).length;
            return <button key={b.id} className={`bro-benefit-pill ${scope === b.id ? 'active' : ''}`} onClick={() => setScope(b.id)}>{b.name} <span style={{ opacity: 0.6, marginLeft: 4 }}>({cnt})</span></button>;
          })}
        </div>
        <CopilotGrid lines={gridLines} onUpdateLines={onUpdateLines} />
      </div>

      {/* Copilot rail */}
      <div className="bro-card bro-flex-col" style={{ width: 380, flexShrink: 0, overflow: 'hidden', borderLeft: '3px solid var(--epr-accent-800)' }}>
        <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--epr-border-subtle)' }}>
          <div className="bro-row" style={{ gap: 6 }}>
            <span style={{ color: 'var(--epr-accent-800)' }}><Icon.Sparkle /></span>
            <span style={{ font: 'var(--epr-font-heading-xs)' }}>Rate Copilot</span>
            <Badge solid>BETA</Badge>
          </div>
          <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)', marginTop: 2 }}>
            I'm scanning {lines.length.toLocaleString()} rate lines across {benefitsWithLines.length} benefits.
          </div>
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: 12 }}>
          {visibleInsights.length > 0 ? (
            <>
              <div style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--epr-text-tertiary)', fontWeight: 700, marginBottom: 8 }}>
                {visibleInsights.length} suggestion{visibleInsights.length === 1 ? '' : 's'}
              </div>
              {visibleInsights.map((ins) => (
                <InsightCard key={ins.id} ins={ins} onApply={() => applyInsight(ins)} onDismiss={() => dismiss(ins.id)} />
              ))}
            </>
          ) : (
            <div style={{ font: 'var(--epr-font-ui-sm)', color: 'var(--epr-text-tertiary)', textAlign: 'center', padding: 24 }}>
              No more proactive suggestions. Ask me anything below.
            </div>
          )}

          {chat.map((m, i) => (
            <ChatBubble key={i} message={m} onApply={(card) => {
              applyInsight(card);
              setChat((c) => c.map((x) => x === m ? { ...x, card: undefined, text: `Applied "${card.title}" to ${card.rows.length} rows.` } : x));
            }} />
          ))}
        </div>

        <form onSubmit={submitChat} style={{ padding: 10, borderTop: '1px solid var(--epr-border-subtle)', background: 'var(--epr-gray-50)' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <input className="bro-input" placeholder="Ask anything…  e.g. set NEBF to 3.25" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <Btn variant="accent" size="sm" type="submit"><Icon.ArrowRight /></Btn>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
            {['Find biggest variances', 'Round all values to nearest cent', 'Add 3% to wages'].map((q) => (
              <button key={q} type="button" onClick={() => setDraft(q)} style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-accent)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>{q}</button>
            ))}
          </div>
        </form>
      </div>
    </div>
  );
}

function buildInsights(lines, BENEFITS, detectPatterns) {
  const out = [];
  BENEFITS.forEach((b) => {
    const blines = lines.filter((l) => l.benefitId === b.id);
    if (!blines.length) return;
    const ps = detectPatterns(blines);
    if (ps.length === 1) return;
    const dominant = ps[0];
    // Suggest unifying the second-most-common pattern to the dominant
    const minor = ps[1];
    if (minor && minor.rows.length >= 2) {
      out.push({
        id: `unify-${b.id}-${minor.key}`,
        tone: 'informative',
        title: `Unify ${b.name}`,
        subtitle: `${minor.rows.length} rows sit at ${fmt(minor.value, { percent: minor.percent })} while ${dominant.rows.length} are at ${fmt(dominant.value, { percent: dominant.percent })}. Match them up?`,
        rows: minor.rows,
        action: { value: dominant.value },
        cta: `Apply ${fmt(dominant.value, { percent: dominant.percent })} to ${minor.rows.length}`,
      });
    }
    // Outliers: any pattern of 1 row
    const singletons = ps.filter((p) => p.rows.length === 1);
    if (singletons.length >= 2) {
      out.push({
        id: `outlier-${b.id}`,
        tone: 'notice',
        title: `${singletons.length} ${b.name} outliers`,
        subtitle: `${singletons.length} rows are each unique. Consider matching them to the dominant ${fmt(dominant.value, { percent: dominant.percent })}.`,
        rows: singletons.flatMap((s) => s.rows),
        action: { value: dominant.value },
        cta: `Normalise ${singletons.length}`,
      });
    }
  });
  return out.slice(0, 6);
}

function InsightCard({ ins, onApply, onDismiss }) {
  const tone = ins.tone || 'informative';
  return (
    <div className="bro-card" style={{ padding: 12, marginBottom: 8, borderLeft: `3px solid var(--epr-${tone}-800, var(--epr-accent-800))` }}>
      <div className="bro-row" style={{ gap: 6, alignItems: 'flex-start' }}>
        <span style={{ color: `var(--epr-${tone}-800, var(--epr-accent-800))`, marginTop: 2, flexShrink: 0 }}>
          {tone === 'notice' ? <Icon.Warning /> : <Icon.Sparkle />}
        </span>
        <div style={{ flex: 1 }}>
          <div style={{ font: 'var(--epr-font-ui), font-weight: 600', fontWeight: 700, color: 'var(--epr-text-heading)' }}>{ins.title}</div>
          <div style={{ font: 'var(--epr-font-ui-sm)', color: 'var(--epr-text-secondary)', marginTop: 2, lineHeight: 1.4 }}>{ins.subtitle}</div>
        </div>
      </div>
      <div style={{ marginTop: 10, display: 'flex', gap: 6 }}>
        <Btn variant="accent" size="sm" onClick={onApply}>{ins.cta || 'Apply'}</Btn>
        <Btn variant="quiet" size="sm" onClick={onDismiss}>Dismiss</Btn>
      </div>
    </div>
  );
}

function ChatBubble({ message, onApply }) {
  if (message.kind === 'user') {
    return <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
      <div style={{ background: 'var(--epr-accent-800)', color: '#fff', padding: '6px 10px', borderRadius: 10, fontSize: 13, maxWidth: '80%' }}>{message.text}</div>
    </div>;
  }
  if (message.kind === 'system') {
    return <div style={{ background: 'var(--epr-positive-100)', color: 'var(--epr-positive-900)', padding: '6px 10px', borderRadius: 6, fontSize: 12, marginBottom: 8 }}>{message.text}</div>;
  }
  // assistant
  if (message.card) {
    return <InsightCard ins={message.card} onApply={() => onApply(message.card)} onDismiss={() => {}} />;
  }
  return <div style={{ background: 'var(--epr-gray-75)', padding: '6px 10px', borderRadius: 10, fontSize: 13, marginBottom: 8, color: 'var(--epr-text-secondary)' }}>{message.text}</div>;
}

function CopilotGrid({ lines, onUpdateLines }) {
  const CAP = 80;
  const renderRows = lines.slice(0, CAP);
  const editVal = (line, key, str) => {
    const v = str === '' ? null : parseFloat(str);
    if (str !== '' && isNaN(v)) return;
    onUpdateLines({ [line.id]: { ...line, [key]: v } });
  };
  return (
    <div style={{ flex: 1, overflow: 'auto' }}>
      <table className="bro-table">
        <colgroup>
          <col style={{ width: '20%' }} />
          <col style={{ width: '14%' }} />
          <col style={{ width: '18%' }} />
          <col style={{ width: 130 }} />
          <col style={{ width: 100 }} />
          <col style={{ width: 100 }} />
          <col style={{ width: 100 }} />
        </colgroup>
        <thead>
          <tr>
            <th>Agreement</th>
            <th>Benefit</th>
            <th>Classification · Sub</th>
            <th>Calc</th>
            <th className="num">Value</th>
            <th className="num">Min</th>
            <th className="num">Max</th>
          </tr>
        </thead>
        <tbody>
          {renderRows.map((l) => {
            const valueChanged = l.value !== l.orig.value;
            return (
              <tr key={l.id} className={valueChanged ? 'changed' : ''}>
                <td className="bro-clip" title={l.agreementName}>{l.agreementName.replace(/^Local \d+ /, '')}</td>
                <td>{l.benefitName}</td>
                <td className="bro-clip">{l.classification} · <span style={{ color: 'var(--epr-text-tertiary)' }}>{l.subClass}</span></td>
                <td style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)' }}>{l.calc}</td>
                <td className="num"><MiniInput value={l.value} percent={l.percent} onChange={(s) => editVal(l, 'value', s)} /></td>
                <td className="num"><MiniInput value={l.min}   percent={l.percent} onChange={(s) => editVal(l, 'min', s)} /></td>
                <td className="num"><MiniInput value={l.max}   percent={l.percent} onChange={(s) => editVal(l, 'max', s)} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {lines.length > CAP ? <div style={{ padding: 8, textAlign: 'center', color: 'var(--epr-text-tertiary)', font: 'var(--epr-font-ui-xs)', fontStyle: 'italic' }}>{(lines.length - CAP).toLocaleString()} more rows below (virtualised in production)</div> : null}
    </div>
  );
}

window.VariantCopilotStream = VariantCopilotStream;
