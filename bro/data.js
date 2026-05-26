// BRO mock data — deterministic generator for realistic scale
// 20 agreements visible in scope, 6 are selected (typical real run),
// yielding ~1,500–3,000 editable rate lines distributed across ~12 benefits.

(function () {
  // ---------- Deterministic RNG ----------
  function mulberry32(seed) {
    return function () {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(42);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const jitter = (base, spread = 0.1) => Math.round((base * (1 + (rand() - 0.5) * spread)) * 100) / 100;

  // ---------- Agreements ----------
  // Real-ish IBEW + adjacent agreement names. Mix of action-required flags
  // so Step 1 has interesting decisions.
  const AGREEMENTS = [
    { id: 'a01', name: 'Local 134 Outside Line Agreement',         union: 'IBEW 134', agreementStart: 'Jun 2019', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a02', name: 'Local 98 Inside Construction CBA',         union: 'IBEW 98',  agreementStart: 'Sep 2020', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a03', name: 'Local 46 Inside Wireman Agreement',        union: 'IBEW 46',  agreementStart: 'May 2021', rsStart: 'Jun 2026', rsEnd: null,        action: null },
    { id: 'a04', name: 'Local 3 Outside Line CBA',                 union: 'IBEW 3',   agreementStart: 'Jun 2022', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: 'payroll-filed' },
    { id: 'a05', name: 'Local 26 Inside Construction',             union: 'IBEW 26',  agreementStart: 'Jan 2023', rsStart: 'May 2026', rsEnd: 'Aug 2026', action: 'mid-schedule' },
    { id: 'a06', name: 'Local 134 Residential Agreement',          union: 'IBEW 134', agreementStart: 'Jun 2024', rsStart: 'Sep 2025', rsEnd: 'Apr 2026', action: 'no-schedule' },
    { id: 'a07', name: 'Local 11 Inside Wireman',                  union: 'IBEW 11',  agreementStart: 'Aug 2020', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a08', name: 'Local 11 Sound & Communication',           union: 'IBEW 11',  agreementStart: 'Aug 2020', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a09', name: 'Local 102 Inside Construction',            union: 'IBEW 102', agreementStart: 'Mar 2021', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a10', name: 'Local 354 Inside CBA',                     union: 'IBEW 354', agreementStart: 'Jul 2019', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a11', name: 'Local 569 Inside Wireman',                 union: 'IBEW 569', agreementStart: 'Feb 2022', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a12', name: 'Local 569 Residential',                    union: 'IBEW 569', agreementStart: 'Feb 2022', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a13', name: 'Local 357 Inside Construction',            union: 'IBEW 357', agreementStart: 'Apr 2018', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a14', name: 'Local 481 Inside Construction',            union: 'IBEW 481', agreementStart: 'Nov 2020', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a15', name: 'Local 481 Telecom Agreement',              union: 'IBEW 481', agreementStart: 'Nov 2020', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a16', name: 'Local 716 Inside Construction',            union: 'IBEW 716', agreementStart: 'May 2019', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a17', name: 'Local 332 Inside CBA',                     union: 'IBEW 332', agreementStart: 'Aug 2021', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a18', name: 'Local 595 Inside Construction',            union: 'IBEW 595', agreementStart: 'Jun 2020', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a19', name: 'Local 222 Residential',                    union: 'IBEW 222', agreementStart: 'Jan 2024', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
    { id: 'a20', name: 'Local 357 Sound & Communication',          union: 'IBEW 357', agreementStart: 'Apr 2018', rsStart: 'Jun 2026', rsEnd: 'May 2027', action: null },
  ];

  const ACTION_MSGS = {
    'payroll-filed': 'Payroll report already filed for this work month',
    'mid-schedule':  'Work month falls inside an existing rate schedule (schedule must start on the selected month)',
    'no-schedule':   'No rate schedule starts on this work month',
  };

  // ---------- Benefits ----------
  // Priority order: Gross Wages, Hours Paid, Working Wages first. Then alpha.
  const BENEFITS = [
    { id: 'gw',    name: 'Gross Wages',         type: 'rate',    calc: 'Rate × Hours Worked', priority: 1 },
    { id: 'hp',    name: 'Hours Paid',          type: 'flat',    calc: 'Flat × Hours Worked', priority: 2 },
    { id: 'ww',    name: 'Working Wages',       type: 'rate',    calc: 'Rate × Hours Worked', priority: 3 },
    { id: 'nebf',  name: 'NEBF',                type: 'percent', calc: '% × Gross Wages',     priority: 99 },
    { id: 'pen',   name: 'Pension Fund',        type: 'rate',    calc: 'Rate × Hours Paid',   priority: 99 },
    { id: 'hw',    name: 'Health & Welfare',    type: 'rate',    calc: 'Rate × Hours Paid',   priority: 99 },
    { id: 'lin',   name: 'LINECO Health Fund',  type: 'rate',    calc: 'Rate × Hours Paid',   priority: 99 },
    { id: 'jatc',  name: 'JATC',                type: 'percent', calc: '% × Gross Wages',     priority: 99 },
    { id: 'neca',  name: 'NECA Service Charge', type: 'percent', calc: '% × Gross Wages',     priority: 99 },
    { id: 'nlmcc', name: 'NLMCC',               type: 'percent', calc: '% × Gross Wages',     priority: 99 },
    { id: 'amf',   name: 'AMF',                 type: 'percent', calc: '% × Gross Wages',     priority: 99 },
    { id: 'wdues', name: 'Working Dues',        type: 'percent', calc: '% × Gross Wages',     priority: 99 },
    { id: 'asses', name: 'Local Assessment',    type: 'rate',    calc: 'Rate × Hours Paid',   priority: 99 },
  ];

  // ---------- Classifications ----------
  const CLASSIFICATIONS = [
    'Journeyman Wireman',
    'Foreman',
    'General Foreman',
    'Apprentice 1',
    'Apprentice 2',
    'Apprentice 3',
    'Apprentice 4',
    'Apprentice 5',
    'CW/CE 1',
    'CW/CE 2',
    'CW/CE 3',
    'Material Handler',
  ];

  const SUBCLASSES = ['Standard', 'Working Owner', 'Non-Bargaining'];

  // Per-benefit "anchor" values + variance hooks
  // Each benefit defines a dominant value plus jitter, with anomalies for
  // Working Owner / Non-Bargaining subclasses so variance patterns surface.
  const BENEFIT_PROFILE = {
    gw:    { value: 32.50,  spread: 0.25, min: null, max: null, byClass: { 'Journeyman Wireman': 32.50, 'Foreman': 35.75, 'General Foreman': 38.50, 'Apprentice 1': 12.30, 'Apprentice 2': 14.80, 'Apprentice 3': 17.20, 'Apprentice 4': 21.50, 'Apprentice 5': 25.40, 'CW/CE 1': 18.50, 'CW/CE 2': 22.00, 'CW/CE 3': 25.50, 'Material Handler': 19.80 } },
    hp:    { value: 1.0,    spread: 0,    min: null, max: null },
    ww:    { value: 30.50,  spread: 0.20, min: null, max: null, byClass: { 'Journeyman Wireman': 30.50, 'Foreman': 33.55, 'General Foreman': 36.10, 'Apprentice 1': 11.50, 'Apprentice 2': 13.90, 'Apprentice 3': 16.20, 'Apprentice 4': 20.30, 'Apprentice 5': 23.90 } },
    nebf:  { value: 3.00,   spread: 0,    min: null, max: null, percent: true },
    pen:   { value: 9.17,   spread: 0.06, min: null, max: null },
    hw:    { value: 11.50,  spread: 0.04, min: null, max: null },
    lin:   { value: 4.85,   spread: 0.05, min: null, max: null },
    jatc:  { value: 1.00,   spread: 0,    min: null, max: null, percent: true },
    neca:  { value: 1.50,   spread: 0,    min: null, max: null, percent: true },
    nlmcc: { value: 0.05,   spread: 0,    min: null, max: null, percent: true },
    amf:   { value: 0.01,   spread: 0,    min: null, max: null, percent: true },
    wdues: { value: 3.50,   spread: 0.15, min: null, max: null, percent: true },
    asses: { value: 2.00,   spread: 0.10, min: null, max: null },
  };

  // ---------- Generate rate lines ----------
  function buildRateLines(selectedAgreementIds) {
    const lines = [];
    let nextId = 1;
    selectedAgreementIds.forEach((agId) => {
      const ag = AGREEMENTS.find((a) => a.id === agId);
      // Each agreement has ~12 classifications; some lack apprentice 5 / handlers
      const agClasses = CLASSIFICATIONS.filter((_, i) => rand() < 0.86);
      BENEFITS.forEach((b) => {
        const profile = BENEFIT_PROFILE[b.id];
        agClasses.forEach((cls) => {
          // Each class gets a Standard sub; some also Working Owner / Non-Bargaining
          const subs = ['Standard'];
          if (cls.startsWith('Journeyman') && rand() < 0.6) subs.push('Working Owner');
          if (cls.startsWith('Journeyman') && rand() < 0.3) subs.push('Non-Bargaining');
          subs.forEach((sub) => {
            const anchor = profile.byClass ? (profile.byClass[cls] || profile.value) : profile.value;
            let value;
            if (profile.spread === 0) {
              value = anchor;
            } else {
              value = jitter(anchor, profile.spread);
            }
            // Subclass tweaks
            if (sub === 'Working Owner' && (b.id === 'wdues' || b.id === 'asses')) {
              value = profile.value * 0.5;
            }
            if (sub === 'Non-Bargaining') {
              if (b.id === 'wdues' || b.id === 'asses' || b.id === 'jatc') value = 0;
            }
            const minVal = null;
            const maxVal = null;
            lines.push({
              id: `r${nextId++}`,
              agreementId: agId,
              agreementName: ag.name,
              union: ag.union,
              benefitId: b.id,
              benefitName: b.name,
              calc: b.calc,
              type: b.type,
              percent: !!profile.percent,
              classification: cls,
              subClass: sub,
              calcMethod: b.calc,
              calcModifier: b.type === 'percent' ? '%' : '$',
              value,
              min: minVal,
              max: maxVal,
              // Edit tracking
              orig: { value, min: minVal, max: maxVal },
            });
          });
        });
      });
    });
    return lines;
  }

  // Variance pattern detection — given lines, group by (calc, value, min, max).
  // The "dominant" pattern is the one with the most rows; smaller patterns are
  // variances. Returns sorted desc by row count.
  function detectPatterns(lines) {
    const groups = new Map();
    lines.forEach((l) => {
      const key = `${l.calc}|${l.value.toFixed(4)}|${l.min ?? '-'}|${l.max ?? '-'}`;
      if (!groups.has(key)) {
        groups.set(key, { key, value: l.value, min: l.min, max: l.max, calc: l.calc, percent: l.percent, rows: [] });
      }
      groups.get(key).rows.push(l);
    });
    return Array.from(groups.values()).sort((a, b) => b.rows.length - a.rows.length);
  }

  // ---------- Default selections (typical run) ----------
  const DEFAULT_SELECTED = ['a01', 'a02', 'a03', 'a07', 'a09', 'a13']; // 6 agreements

  window.BRO_DATA = {
    AGREEMENTS,
    BENEFITS,
    CLASSIFICATIONS,
    SUBCLASSES,
    ACTION_MSGS,
    DEFAULT_SELECTED,
    buildRateLines,
    detectPatterns,
  };
})();
