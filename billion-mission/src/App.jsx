import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts';
import {
  Target, TrendingUp, TrendingDown, Clock, DollarSign, Plus, Trash2, Edit2,
  Search, Download, Trophy, Zap, Activity, Rocket, X, Radar, Gauge, Flame,
  CalendarDays, ChevronDown, Check, AlertTriangle, Sparkles
} from 'lucide-react';

/* ============================== CONSTANTS ============================== */

const GOAL = 1_000_000_000;
const DEADLINE = new Date('2030-12-31T23:59:59');
const MISSION_START = new Date('2026-01-01T00:00:00');
const MS_DAY = 86400000;

const CATEGORIES = ['Business', 'Salary', 'Trading', 'Crypto', 'Stocks', 'Investments', 'Real Estate', 'Other'];

const C = {
  bg: '#f5f4f0',
  bgGrad: 'radial-gradient(ellipse 90% 55% at 50% -10%, rgba(49,99,201,0.07), transparent), radial-gradient(ellipse 70% 45% at 100% 100%, rgba(184,135,58,0.09), transparent), #f5f4f0',
  panel: 'rgba(255,255,255,0.66)',
  panelSolid: '#ffffff',
  border: 'rgba(18,22,42,0.10)',
  borderSoft: 'rgba(18,22,42,0.065)',
  gold: '#a3792f',
  goldSoft: 'rgba(163,121,47,0.12)',
  green: '#1c8f5a',
  greenSoft: 'rgba(28,143,90,0.12)',
  red: '#c73e4c',
  redSoft: 'rgba(199,62,76,0.12)',
  blue: '#3059b8',
  blueSoft: 'rgba(48,89,184,0.12)',
  text: '#161a2c',
  muted: '#5c6178',
  faint: '#8b90a3',
};

const CAT_COLORS = {
  Business: '#5ea1f7', Salary: '#8b8f99', Trading: '#39d98a', Crypto: '#cba968',
  Stocks: '#f5566c', Investments: '#a78bfa', 'Real Estate': '#f0a860', Other: '#6b7280',
};

const MILESTONES = [1000, 10000, 100000, 1_000_000, 10_000_000, 100_000_000, 500_000_000, 1_000_000_000];

const SEED_ENTRIES = [
  { id: 'e1', date: '2026-01-05', amount: 15000, currency: 'USD', category: 'Business', source: 'Consulting project', notes: 'First client payout of the year' },
  { id: 'e2', date: '2026-02-12', amount: 8000, currency: 'USD', category: 'Salary', source: 'Day job', notes: '' },
  { id: 'e3', date: '2026-03-20', amount: 22000, currency: 'USD', category: 'Trading', source: 'FX swing trades', notes: 'Strong month on EUR/USD' },
  { id: 'e4', date: '2026-04-15', amount: 5000, currency: 'USD', category: 'Crypto', source: 'BTC partial sale', notes: '' },
  { id: 'e5', date: '2026-05-10', amount: 30000, currency: 'USD', category: 'Investments', source: 'Dividend + stock sale', notes: 'Best single gain so far' },
  { id: 'e6', date: '2026-06-18', amount: 12000, currency: 'USD', category: 'Business', source: 'Client retainer', notes: '' },
  { id: 'e7', date: '2026-07-22', amount: 18000, currency: 'USD', category: 'Real Estate', source: 'Rental income', notes: '' },
  { id: 'e8', date: '2026-08-10', amount: 15000, currency: 'USD', category: 'Stocks', source: 'Portfolio gains', notes: '' },
];

/* ============================== HELPERS ============================== */

function fmtMoney(n, opts = {}) {
  const abs = Math.abs(n);
  const digits = opts.digits ?? (abs >= 1000 ? 0 : 2);
  return (n < 0 ? '-' : '') + '$' + abs.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

function fmtCompact(n) {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return sign + '$' + (abs / 1_000_000_000).toFixed(2) + 'B';
  if (abs >= 1_000_000) return sign + '$' + (abs / 1_000_000).toFixed(2) + 'M';
  if (abs >= 1_000) return sign + '$' + (abs / 1_000).toFixed(1) + 'K';
  return sign + '$' + abs.toFixed(0);
}

function fmtDate(d) {
  const dt = typeof d === 'string' ? new Date(d + 'T00:00:00') : d;
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function daysBetween(a, b) { return (b - a) / MS_DAY; }

function uid() { return 'e' + Math.random().toString(36).slice(2, 10); }

/* ============================== SMALL UI ATOMS ============================== */

function Panel({ children, style, className = '' }) {
  return (
    <div
      className={`rounded-2xl ${className}`}
      style={{ background: C.panel, border: `1px solid ${C.border}`, backdropFilter: 'blur(20px)', boxShadow: '0 1px 2px rgba(18,22,42,0.04), 0 18px 40px -22px rgba(18,22,42,0.22)', ...style }}
    >
      {children}
    </div>
  );
}

function Eyebrow({ children, color = C.muted }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div style={{ width: 6, height: 6, borderRadius: 2, background: color }} />
      <span style={{ color, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.16em', fontWeight: 600 }}>
        {children}
      </span>
    </div>
  );
}

function StatusPill({ status }) {
  const map = {
    ahead: { color: C.green, bg: C.greenSoft, label: 'AHEAD OF SCHEDULE', Icon: TrendingUp },
    ontrack: { color: C.gold, bg: C.goldSoft, label: 'ON TRACK', Icon: Activity },
    behind: { color: C.red, bg: C.redSoft, label: 'BEHIND SCHEDULE', Icon: TrendingDown },
  };
  const s = map[status];
  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full" style={{ background: s.bg, border: `1px solid ${s.color}33` }}>
      <s.Icon size={13} color={s.color} strokeWidth={2.5} />
      <span style={{ color: s.color, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 700, letterSpacing: '0.06em' }}>{s.label}</span>
    </div>
  );
}

/* ============================== APP ============================== */

export default function App() {
  const [entries, setEntries] = useState(SEED_ENTRIES);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(new Date());
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [sortDir, setSortDir] = useState('desc');
  const [toast, setToast] = useState(null);
  const prevWealthRef = useRef(null);

  // ---- persistence (localStorage — this is a standalone site, not a Claude artifact) ----
  useEffect(() => {
    try {
      const raw = localStorage.getItem('bm2026-entries');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) setEntries(parsed);
      }
    } catch (e) {
      // localStorage unavailable (e.g. private browsing) — keep seed data
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem('bm2026-entries', JSON.stringify(entries)); }
    catch (e) { /* storage full or unavailable, continue in-memory */ }
  }, [entries, loaded]);

  // ---- live clock ----
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  /* ---------------- derived data ---------------- */

  const sortedByDate = useMemo(
    () => [...entries].sort((a, b) => new Date(a.date) - new Date(b.date)),
    [entries]
  );

  const currentWealth = useMemo(() => entries.reduce((s, e) => s + Number(e.amount || 0), 0), [entries]);

  useEffect(() => {
    if (prevWealthRef.current === null) { prevWealthRef.current = currentWealth; return; }
    const prev = prevWealthRef.current;
    const hit = MILESTONES.find(m => prev < m && currentWealth >= m);
    if (hit) setToast({ milestone: hit });
    prevWealthRef.current = currentWealth;
  }, [currentWealth]);

  const remaining = Math.max(GOAL - currentWealth, 0);
  const progressPct = Math.min((currentWealth / GOAL) * 100, 100);
  const remainingPct = 100 - progressPct;

  const totalMs = DEADLINE - MISSION_START;
  const elapsedMs = Math.min(Math.max(now - MISSION_START, 0), totalMs);
  const elapsedFraction = elapsedMs / totalMs;
  const remainingMs = Math.max(DEADLINE - now, 0);
  const remainingDays = remainingMs / MS_DAY;
  const remainingHours = remainingMs / 3600000;
  const remainingMinutes = remainingMs / 60000;

  const countdown = useMemo(() => {
    const t = Math.max(DEADLINE - now, 0);
    return {
      d: Math.floor(t / MS_DAY),
      h: Math.floor((t % MS_DAY) / 3600000),
      m: Math.floor((t % 3600000) / 60000),
      s: Math.floor((t % 60000) / 1000),
    };
  }, [now]);

  const requiredPerYear = remaining / Math.max(remainingDays / 365, 0.0001);
  const requiredPerMonth = remaining / Math.max(remainingDays / 30.4368, 0.0001);
  const requiredPerWeek = remaining / Math.max(remainingDays / 7, 0.0001);
  const requiredPerDay = remaining / Math.max(remainingDays, 0.0001);
  const requiredPerHour = remaining / Math.max(remainingHours, 0.0001);
  const requiredPerMinute = remaining / Math.max(remainingMinutes, 0.0001);

  const expectedWealthToday = GOAL * elapsedFraction;
  const paceDiff = currentWealth - expectedWealthToday;
  const paceDiffPct = expectedWealthToday > 0 ? (paceDiff / expectedWealthToday) * 100 : 0;
  const paceStatus = Math.abs(paceDiffPct) < 3 ? 'ontrack' : paceDiff > 0 ? 'ahead' : 'behind';

  const daysSinceStart = Math.max(daysBetween(MISSION_START, now), 1);
  const avgDailyPace = currentWealth / daysSinceStart;
  const requiredAcceleration = avgDailyPace > 0 ? requiredPerDay / avgDailyPace : Infinity;

  // expected vs actual chart (monthly through mission)
  const paceChartData = useMemo(() => {
    const months = [];
    let cursor = new Date(MISSION_START);
    let running = 0;
    const monthlySums = {};
    sortedByDate.forEach(e => {
      const key = e.date.slice(0, 7);
      monthlySums[key] = (monthlySums[key] || 0) + Number(e.amount);
    });
    while (cursor <= DEADLINE) {
      const key = cursor.toISOString().slice(0, 7);
      running += monthlySums[key] || 0;
      const frac = Math.min(Math.max((cursor - MISSION_START) / totalMs, 0), 1);
      months.push({
        month: cursor.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        expected: Math.round(GOAL * frac),
        actual: cursor <= now ? Math.round(running) : null,
      });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    }
    return months;
  }, [sortedByDate, totalMs, now]);

  // growth over time (cumulative, actual entries)
  const growthData = useMemo(() => {
    let running = 0;
    return sortedByDate.map(e => {
      running += Number(e.amount);
      return { date: fmtDate(e.date), value: running };
    });
  }, [sortedByDate]);

  // category breakdown
  const categoryData = useMemo(() => {
    const sums = {};
    entries.forEach(e => { sums[e.category] = (sums[e.category] || 0) + Number(e.amount); });
    return Object.entries(sums).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [entries]);

  // monthly earnings
  const monthlyData = useMemo(() => {
    const sums = {};
    entries.forEach(e => {
      const key = e.date.slice(0, 7);
      sums[key] = (sums[key] || 0) + Number(e.amount);
    });
    return Object.entries(sums).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => ({
      month: new Date(key + '-02').toLocaleDateString('en-US', { month: 'short' }),
      value,
    }));
  }, [entries]);

  // stats
  const stats = useMemo(() => {
    if (!entries.length) return null;
    const largest = entries.reduce((m, e) => Number(e.amount) > m.amount ? { amount: Number(e.amount), e } : m, { amount: -Infinity, e: null });
    const byMonth = {};
    entries.forEach(e => { const k = e.date.slice(0, 7); byMonth[k] = (byMonth[k] || 0) + Number(e.amount); });
    const monthKeys = Object.keys(byMonth).sort();
    const bestMonthKey = Object.entries(byMonth).reduce((a, b) => b[1] > a[1] ? b : a)[0];
    const nowKey = now.toISOString().slice(0, 7);
    const prevKey = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 7);
    return {
      totalEarned: currentWealth,
      largestGain: largest.amount,
      largestSource: largest.e?.source || '—',
      avgDaily: avgDailyPace,
      avgWeekly: avgDailyPace * 7,
      bestMonth: new Date(bestMonthKey + '-02').toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      bestMonthValue: byMonth[bestMonthKey],
      currentMonthEarnings: byMonth[nowKey] || 0,
      previousMonthEarnings: byMonth[prevKey] || 0,
      growthRate: byMonth[prevKey] ? (((byMonth[nowKey] || 0) - byMonth[prevKey]) / byMonth[prevKey]) * 100 : null,
    };
  }, [entries, currentWealth, avgDailyPace, now]);

  // projections
  const projections = useMemo(() => {
    const conservative = currentWealth + avgDailyPace * 0.5 * remainingDays;
    const currentPace = currentWealth + avgDailyPace * remainingDays;
    const aggressive = currentWealth + avgDailyPace * 2 * remainingDays;
    const projectionChart = [0, 0.25, 0.5, 0.75, 1].map(f => {
      const d = remainingDays * f;
      return {
        label: f === 0 ? 'Today' : `+${Math.round(remainingDays * f)}d`,
        Conservative: Math.round(currentWealth + avgDailyPace * 0.5 * d),
        'Current Pace': Math.round(currentWealth + avgDailyPace * d),
        Aggressive: Math.round(currentWealth + avgDailyPace * 2 * d),
        Goal: GOAL,
      };
    });
    let etaDate = null;
    if (avgDailyPace > 0) {
      const daysToGoal = remaining / avgDailyPace;
      etaDate = new Date(now.getTime() + daysToGoal * MS_DAY);
    }
    return { conservative, currentPace, aggressive, chart: projectionChart, etaDate };
  }, [currentWealth, avgDailyPace, remainingDays, remaining, now]);

  // milestones with eta
  const milestoneData = useMemo(() => MILESTONES.map(m => {
    const completed = currentWealth >= m;
    const pct = Math.min((currentWealth / m) * 100, 100);
    let eta = null;
    if (!completed && avgDailyPace > 0) {
      const daysNeeded = (m - currentWealth) / avgDailyPace;
      eta = new Date(now.getTime() + daysNeeded * MS_DAY);
    }
    return { amount: m, completed, pct, remaining: Math.max(m - currentWealth, 0), eta };
  }), [currentWealth, avgDailyPace, now]);

  // today's mission
  const todayKey = now.toISOString().slice(0, 10);
  const todayActual = useMemo(() => entries.filter(e => e.date === todayKey).reduce((s, e) => s + Number(e.amount), 0), [entries, todayKey]);
  const todayStatus = todayActual >= requiredPerDay ? 'Completed' : todayActual > 0 ? 'In Progress' : 'Missed So Far';

  // calendar heatmap (current year within the mission, weeks x days)
  const heatmapYear = now.getFullYear();
  const heatmapWeeks = useMemo(() => {
    const dayMap = {};
    entries.forEach(e => { dayMap[e.date] = (dayMap[e.date] || 0) + Number(e.amount); });
    const start = new Date(heatmapYear, 0, 1);
    const startDow = start.getDay();
    const gridStart = new Date(start);
    gridStart.setDate(start.getDate() - startDow);
    const weeks = [];
    let cursor = new Date(gridStart);
    for (let w = 0; w < 53; w++) {
      const days = [];
      for (let d = 0; d < 7; d++) {
        const key = cursor.toISOString().slice(0, 10);
        const inYear = cursor.getFullYear() === heatmapYear;
        days.push({ date: key, amount: inYear ? (dayMap[key] || 0) : null, inYear });
        cursor = new Date(cursor.getTime() + MS_DAY);
      }
      weeks.push(days);
    }
    return weeks;
  }, [entries, heatmapYear]);

  function intensity(amount) {
    if (amount === null) return 'transparent';
    if (amount <= 0) return 'rgba(18,22,42,0.05)';
    const ratio = amount / Math.max(requiredPerDay, 1);
    if (ratio < 0.25) return 'rgba(57,217,138,0.28)';
    if (ratio < 0.6) return 'rgba(57,217,138,0.5)';
    if (ratio < 1) return 'rgba(57,217,138,0.75)';
    return C.green;
  }

  // completion probability (simple heuristic, clearly labeled as estimate)
  const completionProbability = useMemo(() => {
    if (avgDailyPace <= 0) return 2;
    const paceRatio = avgDailyPace / Math.max(requiredPerDay, 0.0001);
    const raw = 50 + Math.log10(Math.max(paceRatio, 0.001)) * 40;
    return Math.max(1, Math.min(99, Math.round(raw)));
  }, [avgDailyPace, requiredPerDay]);

  const motivation = paceStatus === 'behind'
    ? 'You are behind schedule. The mission is not over, but the required pace has increased.'
    : paceStatus === 'ontrack'
    ? 'You are on track. Maintain the pace — consistency compounds.'
    : 'You are ahead of schedule. Keep building momentum.';

  /* ---------------- entry CRUD ---------------- */

  const [form, setForm] = useState(blankForm());
  function blankForm() {
    return { date: new Date().toISOString().slice(0, 10), amount: '', currency: 'USD', category: 'Business', source: '', notes: '' };
  }

  function openAdd() { setEditingId(null); setForm(blankForm()); setShowForm(true); }
  function openEdit(entry) { setEditingId(entry.id); setForm({ ...entry, amount: String(entry.amount) }); setShowForm(true); }

  function saveEntry() {
    const amt = Number(form.amount);
    if (!form.date || !form.amount || isNaN(amt) || amt === 0) return;
    if (editingId) {
      setEntries(prev => prev.map(e => e.id === editingId ? { ...form, amount: amt, id: editingId } : e));
    } else {
      setEntries(prev => [...prev, { ...form, amount: amt, id: uid() }]);
    }
    setShowForm(false);
  }

  function deleteEntry(id) { setEntries(prev => prev.filter(e => e.id !== id)); }

  function exportCSV() {
    try {
      const header = 'Date,Amount,Currency,Category,Source,Notes\n';
      const rows = sortedByDate.map(e => `${e.date},${e.amount},${e.currency},${e.category},"${(e.source || '').replace(/"/g, '""')}","${(e.notes || '').replace(/"/g, '""')}"`).join('\n');
      const blob = new Blob([header + rows], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'billionaire-mission-2026-2030-entries.csv';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) { /* export unavailable in this environment */ }
  }

  const filteredEntries = useMemo(() => {
    let list = [...entries];
    if (catFilter !== 'All') list = list.filter(e => e.category === catFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(e => (e.source || '').toLowerCase().includes(q) || (e.notes || '').toLowerCase().includes(q) || e.category.toLowerCase().includes(q));
    }
    list.sort((a, b) => sortDir === 'desc' ? new Date(b.date) - new Date(a.date) : new Date(a.date) - new Date(b.date));
    let running = 0;
    const withTotals = {};
    sortedByDate.forEach(e => { running += Number(e.amount); withTotals[e.id] = running; });
    return list.map(e => ({ ...e, totalAfter: withTotals[e.id] }));
  }, [entries, catFilter, search, sortDir, sortedByDate]);

  /* ---------------- goal simulator ---------------- */

  const [simDaily, setSimDaily] = useState(Math.round(requiredPerDay / 100) * 100 || 1000);
  const [simGrowth, setSimGrowth] = useState(2);
  const [simOneTime, setSimOneTime] = useState(0);

  const simResult = useMemo(() => {
    let wealth = currentWealth + Number(simOneTime || 0);
    const days = Math.max(Math.round(remainingDays), 0);
    const dailyGrowthFactor = 1 + (Number(simGrowth) / 100) / 30.4368;
    let dailyIncome = Number(simDaily) || 0;
    for (let i = 0; i < days; i++) {
      wealth += dailyIncome;
      dailyIncome *= dailyGrowthFactor;
    }
    const reaches = wealth >= GOAL;
    let etaDays = null;
    if (!reaches && dailyIncome > 0) {
      // rough forward estimate beyond deadline
      let w = wealth; let inc = dailyIncome; let extra = 0;
      while (w < GOAL && extra < 3650) { w += inc; inc *= dailyGrowthFactor; extra++; }
      etaDays = extra < 3650 ? extra : null;
    }
    return { finalWealth: wealth, reaches, etaDays, diffFromGoal: wealth - GOAL };
  }, [currentWealth, simDaily, simGrowth, simOneTime, remainingDays]);

  if (!loaded) return null;

  /* ============================== RENDER ============================== */

  return (
    <div style={{ background: C.bgGrad, minHeight: '100vh', color: C.text, fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700;800;900&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-thumb { background: rgba(18,22,42,0.16); border-radius: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse-soft { 0%,100% { opacity: 0.5; } 50% { opacity: 1; } }
        @keyframes rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pop { 0% { transform: scale(0.7); opacity: 0; } 60% { transform: scale(1.06); opacity: 1; } 100% { transform: scale(1); } }
        .rise { animation: rise 0.5s ease both; }
        .mono { font-family: 'JetBrains Mono', monospace; }
        input, select, textarea { font-family: 'Inter', sans-serif; }
        input:focus, select:focus, textarea:focus { outline: none; }
        @media (prefers-reduced-motion: reduce) { .spin { animation: none !important; } }
      `}</style>

      {/* TOP BAR */}
      <div className="sticky top-0 z-30 backdrop-blur-xl" style={{ borderBottom: `1px solid ${C.borderSoft}`, background: 'rgba(245,244,240,0.82)' }}>
        <div className="max-w-7xl mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full" style={{ background: C.green, boxShadow: `0 0 10px ${C.green}` }} />
            <span className="mono" style={{ fontSize: 12, letterSpacing: '0.14em', color: C.muted, fontWeight: 600 }}>MISSION CONTROL // BM-2026–30</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="mono hidden sm:inline" style={{ fontSize: 12, color: C.faint }}>
              {now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
            <span className="mono" style={{ fontSize: 12, color: C.gold, fontWeight: 700 }}>
              {now.toLocaleTimeString('en-US', { hour12: false })}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-5 pb-24">

        {/* ============ HERO ============ */}
        <div className="pt-14 pb-10 text-center rise">
          <div className="inline-flex items-center gap-2 mb-5 px-3 py-1.5 rounded-full" style={{ border: `1px solid ${C.border}`, background: C.panel }}>
            <Target size={12} color={C.gold} />
            <span className="mono" style={{ fontSize: 10, letterSpacing: '0.18em', color: C.gold, fontWeight: 700 }}>OPERATION ACTIVE · DEADLINE 31 DEC 2030</span>
          </div>
          <h1 style={{ fontSize: 'clamp(2.4rem, 7vw, 5rem)', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
            MISSION: <span style={{ color: C.gold }}>$1,000,000,000</span>
          </h1>
          <p className="mono mt-4" style={{ color: C.muted, fontSize: 14, letterSpacing: '0.04em' }}>
            The countdown to financial freedom. Every day counts.
          </p>

          {/* ORBITAL COUNTDOWN — signature element */}
          <div className="mt-12 flex justify-center">
            <div className="relative" style={{ width: 300, height: 300 }}>
              <div className="absolute inset-0 rounded-full spin" style={{
                border: `1px dashed ${C.border}`, animation: 'spin-slow 40s linear infinite'
              }} />
              <div className="absolute rounded-full spin" style={{
                inset: 18, border: `1px solid ${C.borderSoft}`, animation: 'spin-slow 60s linear infinite reverse'
              }} />
              <svg width="300" height="300" className="absolute inset-0" style={{ transform: 'rotate(-90deg)' }}>
                <circle cx="150" cy="150" r="128" fill="none" stroke={C.borderSoft} strokeWidth="2" />
                <circle cx="150" cy="150" r="128" fill="none" stroke={C.gold} strokeWidth="2.5"
                  strokeDasharray={2 * Math.PI * 128} strokeDashoffset={2 * Math.PI * 128 * (1 - progressPct / 100)}
                  strokeLinecap="round" style={{ filter: `drop-shadow(0 0 6px ${C.gold}88)`, transition: 'stroke-dashoffset 0.6s ease' }} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                <div className="grid grid-cols-4 gap-2 px-4">
                  {[['d', countdown.d], ['h', countdown.h], ['m', countdown.m], ['s', countdown.s]].map(([label, val]) => (
                    <div key={label} className="flex flex-col items-center">
                      <span className="mono" style={{ fontSize: 26, fontWeight: 800, color: C.text, lineHeight: 1 }}>{String(val).padStart(2, '0')}</span>
                      <span className="mono" style={{ fontSize: 9, color: C.faint, letterSpacing: '0.12em', marginTop: 3 }}>{label.toUpperCase()}</span>
                    </div>
                  ))}
                </div>
                <div className="w-10 h-px" style={{ background: C.border }} />
                <span className="mono" style={{ fontSize: 22, fontWeight: 800, color: C.gold }}>{progressPct.toFixed(4)}%</span>
                <span className="mono" style={{ fontSize: 10, color: C.faint, letterSpacing: '0.1em' }}>OF MISSION COMPLETE</span>
              </div>
            </div>
          </div>
        </div>

        {/* ============ METRIC CARDS ============ */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-14">
          {[
            { label: 'ULTIMATE GOAL', value: fmtCompact(GOAL), icon: Target, color: C.gold },
            { label: 'CURRENT WEALTH', value: fmtCompact(currentWealth), icon: DollarSign, color: C.green },
            { label: 'TOTAL PROGRESS', value: progressPct.toFixed(3) + '%', icon: Gauge, color: C.blue },
            { label: 'REMAINING', value: fmtCompact(remaining), icon: Flame, color: C.red },
            { label: 'TIME REMAINING', value: Math.floor(remainingDays) + ' DAYS', icon: Clock, color: C.text },
          ].map((m, i) => (
            <Panel key={i} style={{ padding: '18px 16px' }}>
              <m.icon size={16} color={m.color} className="mb-3" />
              <div className="mono" style={{ fontSize: 10, color: C.faint, letterSpacing: '0.08em', marginBottom: 6 }}>{m.label}</div>
              <div className="mono" style={{ fontSize: 19, fontWeight: 700, color: C.text }}>{m.value}</div>
            </Panel>
          ))}
        </div>

        {/* ============ REQUIRED PACE ============ */}
        <div className="mb-14">
          <Eyebrow color={C.blue}>REQUIRED FROM TODAY</Eyebrow>
          <p style={{ color: C.muted, fontSize: 14, marginBottom: 20, maxWidth: 560 }}>
            To close the {fmtCompact(remaining)} gap by the deadline, you need to average:
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              ['PER YEAR', requiredPerYear], ['PER MONTH', requiredPerMonth], ['PER WEEK', requiredPerWeek],
              ['PER DAY', requiredPerDay], ['PER HOUR', requiredPerHour], ['PER MINUTE', requiredPerMinute],
            ].map(([label, val]) => (
              <Panel key={label} style={{ padding: '16px 14px' }}>
                <div className="mono" style={{ fontSize: 10, color: C.faint, letterSpacing: '0.08em', marginBottom: 8 }}>{label}</div>
                <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: C.blue }}>{fmtCompact(val)}</div>
              </Panel>
            ))}
          </div>
        </div>

        {/* ============ PACE TRACKER ============ */}
        <div className="mb-14">
          <Eyebrow color={C.gold}>PACE TRACKER — AM I AHEAD OR BEHIND?</Eyebrow>
          <Panel style={{ padding: 24 }}>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <StatusPill status={paceStatus} />
              <div className="flex gap-6">
                <div>
                  <div className="mono" style={{ fontSize: 9, color: C.faint }}>EXPECTED TODAY</div>
                  <div className="mono" style={{ fontSize: 15, fontWeight: 700 }}>{fmtCompact(expectedWealthToday)}</div>
                </div>
                <div>
                  <div className="mono" style={{ fontSize: 9, color: C.faint }}>ACTUAL TODAY</div>
                  <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: C.green }}>{fmtCompact(currentWealth)}</div>
                </div>
                <div>
                  <div className="mono" style={{ fontSize: 9, color: C.faint }}>{paceDiff >= 0 ? 'AHEAD BY' : 'BEHIND BY'}</div>
                  <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: paceDiff >= 0 ? C.green : C.red }}>
                    {fmtCompact(Math.abs(paceDiff))} ({Math.abs(paceDiffPct).toFixed(1)}%)
                  </div>
                </div>
                {paceDiff < 0 && (
                  <div>
                    <div className="mono" style={{ fontSize: 9, color: C.faint }}>ACCELERATION NEEDED</div>
                    <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: C.red }}>
                      {isFinite(requiredAcceleration) ? requiredAcceleration.toFixed(1) + '×' : '∞'}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={paceChartData} margin={{ left: -10, right: 10 }}>
                <CartesianGrid strokeDasharray="2 6" stroke={C.borderSoft} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: C.faint, fontSize: 10 }} axisLine={{ stroke: C.borderSoft }} tickLine={false} />
                <YAxis tickFormatter={fmtCompact} tick={{ fill: C.faint, fontSize: 10 }} axisLine={false} tickLine={false} width={60} />
                <Tooltip contentStyle={{ background: C.panelSolid, border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 12 }}
                  formatter={(v) => v == null ? '—' : fmtCompact(v)} />
                <Line type="monotone" dataKey="expected" stroke={C.faint} strokeWidth={2} strokeDasharray="4 4" dot={false} name="Expected (linear)" />
                <Line type="monotone" dataKey="actual" stroke={C.gold} strokeWidth={2.5} dot={{ r: 2, fill: C.gold }} name="Actual" />
              </LineChart>
            </ResponsiveContainer>
          </Panel>
        </div>

        {/* ============ ADD WEALTH ============ */}
        <div className="mb-14">
          <div className="flex items-center justify-between mb-3">
            <Eyebrow color={C.green}>UPDATE WEALTH</Eyebrow>
          </div>
          <Panel style={{ padding: 20 }}>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <div style={{ fontSize: 14, color: C.muted }}>Log a new gain, sale, or income event to update every calculation instantly.</div>
              </div>
              <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm"
                style={{ background: C.gold, color: '#161200' }}>
                <Plus size={16} /> Add Entry
              </button>
            </div>
          </Panel>
        </div>

        {/* ============ WEALTH HISTORY ============ */}
        <div className="mb-14">
          <Eyebrow color={C.text}>WEALTH HISTORY</Eyebrow>
          <Panel style={{ padding: 20 }}>
            <div className="flex flex-wrap gap-3 mb-4">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg flex-1 min-w-[180px]" style={{ background: 'rgba(18,22,42,0.045)', border: `1px solid ${C.borderSoft}` }}>
                <Search size={14} color={C.faint} />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search source or notes..."
                  style={{ background: 'transparent', color: C.text, fontSize: 13, width: '100%' }} />
              </div>
              <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
                className="px-3 py-2 rounded-lg text-sm" style={{ background: 'rgba(18,22,42,0.045)', border: `1px solid ${C.borderSoft}`, color: C.text }}>
                <option value="All">All categories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <button onClick={() => setSortDir(d => d === 'desc' ? 'asc' : 'desc')}
                className="px-3 py-2 rounded-lg text-sm flex items-center gap-1.5" style={{ background: 'rgba(18,22,42,0.045)', border: `1px solid ${C.borderSoft}`, color: C.muted }}>
                <ChevronDown size={14} style={{ transform: sortDir === 'asc' ? 'rotate(180deg)' : 'none' }} /> Date
              </button>
              <button onClick={exportCSV} className="px-3 py-2 rounded-lg text-sm flex items-center gap-1.5" style={{ background: 'rgba(18,22,42,0.045)', border: `1px solid ${C.borderSoft}`, color: C.muted }}>
                <Download size={14} /> Export
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full" style={{ borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.borderSoft}` }}>
                    {['Date', 'Amount', 'Category', 'Source', 'Total After', ''].map(h => (
                      <th key={h} className="mono text-left py-2 pr-3" style={{ color: C.faint, fontSize: 10, letterSpacing: '0.06em', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredEntries.map(e => (
                    <tr key={e.id} style={{ borderBottom: `1px solid rgba(18,22,42,0.05)` }}>
                      <td className="py-2.5 pr-3 mono" style={{ color: C.muted, whiteSpace: 'nowrap' }}>{fmtDate(e.date)}</td>
                      <td className="py-2.5 pr-3 mono font-semibold" style={{ color: C.green }}>+{fmtMoney(e.amount)}</td>
                      <td className="py-2.5 pr-3">
                        <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: `${CAT_COLORS[e.category]}22`, color: CAT_COLORS[e.category] }}>{e.category}</span>
                      </td>
                      <td className="py-2.5 pr-3" style={{ color: C.muted, maxWidth: 200 }}>{e.source || '—'}</td>
                      <td className="py-2.5 pr-3 mono">{fmtCompact(e.totalAfter)}</td>
                      <td className="py-2.5 pr-1 whitespace-nowrap">
                        <button onClick={() => openEdit(e)} className="p-1.5 rounded-md mr-1" style={{ color: C.faint }}><Edit2 size={13} /></button>
                        <button onClick={() => deleteEntry(e.id)} className="p-1.5 rounded-md" style={{ color: C.faint }}><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                  {filteredEntries.length === 0 && (
                    <tr><td colSpan={6} className="py-8 text-center" style={{ color: C.faint }}>No entries match your filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        {/* ============ ANALYTICS ============ */}
        {stats && (
          <div className="mb-14">
            <Eyebrow color={C.blue}>PERFORMANCE ANALYTICS</Eyebrow>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              {[
                ['TOTAL EARNED', fmtCompact(stats.totalEarned)],
                ['LARGEST GAIN', fmtCompact(stats.largestGain)],
                ['AVG DAILY', fmtCompact(stats.avgDaily)],
                ['AVG WEEKLY', fmtCompact(stats.avgWeekly)],
                ['BEST MONTH', stats.bestMonth.split(' ')[0] + ' — ' + fmtCompact(stats.bestMonthValue)],
                ['THIS MONTH', fmtCompact(stats.currentMonthEarnings)],
                ['LAST MONTH', fmtCompact(stats.previousMonthEarnings)],
                ['MoM GROWTH', stats.growthRate === null ? '—' : (stats.growthRate >= 0 ? '+' : '') + stats.growthRate.toFixed(1) + '%'],
              ].map(([label, val]) => (
                <Panel key={label} style={{ padding: '14px 14px' }}>
                  <div className="mono" style={{ fontSize: 9, color: C.faint, marginBottom: 6 }}>{label}</div>
                  <div className="mono" style={{ fontSize: 15, fontWeight: 700 }}>{val}</div>
                </Panel>
              ))}
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <Panel style={{ padding: 20 }}>
                <div className="mono text-xs mb-3" style={{ color: C.faint }}>NET WORTH GROWTH OVER TIME</div>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={growthData} margin={{ left: -10, right: 10 }}>
                    <defs>
                      <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={C.green} stopOpacity={0.4} />
                        <stop offset="100%" stopColor={C.green} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="2 6" stroke={C.borderSoft} vertical={false} />
                    <XAxis dataKey="date" tick={{ fill: C.faint, fontSize: 9 }} axisLine={{ stroke: C.borderSoft }} tickLine={false} />
                    <YAxis tickFormatter={fmtCompact} tick={{ fill: C.faint, fontSize: 10 }} axisLine={false} tickLine={false} width={55} />
                    <Tooltip contentStyle={{ background: C.panelSolid, border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 12 }} formatter={fmtMoney} />
                    <Area type="monotone" dataKey="value" stroke={C.green} fill="url(#growthFill)" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </Panel>
              <Panel style={{ padding: 20 }}>
                <div className="mono text-xs mb-3" style={{ color: C.faint }}>INCOME BY CATEGORY</div>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                      {categoryData.map((d, i) => <Cell key={i} fill={CAT_COLORS[d.name]} stroke="none" />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: C.panelSolid, border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 12 }} formatter={fmtMoney} />
                    <Legend wrapperStyle={{ fontSize: 11, color: C.muted }} />
                  </PieChart>
                </ResponsiveContainer>
              </Panel>
              <Panel style={{ padding: 20, gridColumn: '1 / -1' }}>
                <div className="mono text-xs mb-3" style={{ color: C.faint }}>MONTHLY EARNINGS</div>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={monthlyData} margin={{ left: -10, right: 10 }}>
                    <CartesianGrid strokeDasharray="2 6" stroke={C.borderSoft} vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: C.faint, fontSize: 10 }} axisLine={{ stroke: C.borderSoft }} tickLine={false} />
                    <YAxis tickFormatter={fmtCompact} tick={{ fill: C.faint, fontSize: 10 }} axisLine={false} tickLine={false} width={55} />
                    <Tooltip contentStyle={{ background: C.panelSolid, border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 12 }} formatter={fmtMoney} />
                    <Bar dataKey="value" fill={C.blue} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Panel>
            </div>
          </div>
        )}

        {/* ============ MILESTONES ============ */}
        <div className="mb-14">
          <Eyebrow color={C.gold}>MILESTONE SYSTEM</Eyebrow>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {milestoneData.map(m => (
              <Panel key={m.amount} style={{ padding: 16, opacity: m.completed ? 1 : 0.92 }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="mono" style={{ fontSize: 13, fontWeight: 700 }}>{fmtCompact(m.amount)}</span>
                  {m.completed ? <Trophy size={14} color={C.gold} /> : <span className="mono" style={{ fontSize: 10, color: C.faint }}>{m.pct.toFixed(1)}%</span>}
                </div>
                <div className="h-1.5 rounded-full overflow-hidden mb-2" style={{ background: 'rgba(18,22,42,0.07)' }}>
                  <div className="h-full rounded-full" style={{ width: `${m.pct}%`, background: m.completed ? C.gold : C.green, transition: 'width 0.6s ease' }} />
                </div>
                <div className="mono" style={{ fontSize: 10, color: C.faint }}>
                  {m.completed ? 'Achieved' : m.eta ? `ETA ${m.eta.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}` : 'Awaiting pace data'}
                </div>
              </Panel>
            ))}
          </div>
        </div>

        {/* ============ PROJECTION ENGINE ============ */}
        <div className="mb-14">
          <Eyebrow color={C.blue}>PROJECTION ENGINE</Eyebrow>
          <div className="grid md:grid-cols-3 gap-3 mb-4">
            {[
              ['CONSERVATIVE', projections.conservative, C.faint, '0.5× current pace'],
              ['CURRENT PACE', projections.currentPace, C.blue, 'Actual historical average'],
              ['AGGRESSIVE', projections.aggressive, C.gold, '2× current pace'],
            ].map(([label, val, color, sub]) => (
              <Panel key={label} style={{ padding: 18 }}>
                <div className="mono" style={{ fontSize: 10, color, letterSpacing: '0.08em', marginBottom: 8 }}>{label}</div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 800 }}>{fmtCompact(val)}</div>
                <div style={{ fontSize: 11, color: C.faint, marginTop: 4 }}>{sub} · by Dec 31, 2030</div>
              </Panel>
            ))}
          </div>
          <Panel style={{ padding: 20 }}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="mono text-xs" style={{ color: C.faint }}>PROJECTED PATH TO DEADLINE</div>
              <div style={{ fontSize: 12, color: C.muted }}>
                Estimated $1B date at current pace: <span className="mono" style={{ color: C.gold, fontWeight: 700 }}>
                  {projections.etaDate ? projections.etaDate.getFullYear() > 2100 ? '100+ years away' : projections.etaDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '—'}
                </span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={projections.chart} margin={{ left: -10, right: 10 }}>
                <CartesianGrid strokeDasharray="2 6" stroke={C.borderSoft} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: C.faint, fontSize: 10 }} axisLine={{ stroke: C.borderSoft }} tickLine={false} />
                <YAxis tickFormatter={fmtCompact} tick={{ fill: C.faint, fontSize: 10 }} axisLine={false} tickLine={false} width={55} />
                <Tooltip contentStyle={{ background: C.panelSolid, border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 12 }} formatter={fmtMoney} />
                <Legend wrapperStyle={{ fontSize: 11, color: C.muted }} />
                <Line dataKey="Conservative" stroke={C.faint} strokeWidth={2} dot={false} />
                <Line dataKey="Current Pace" stroke={C.blue} strokeWidth={2.5} dot={false} />
                <Line dataKey="Aggressive" stroke={C.gold} strokeWidth={2} dot={false} />
                <Line dataKey="Goal" stroke={C.red} strokeWidth={1.5} strokeDasharray="3 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </Panel>
        </div>

        {/* ============ TODAY'S MISSION + MOTIVATION ============ */}
        <div className="grid md:grid-cols-2 gap-4 mb-14">
          <Panel style={{ padding: 22 }}>
            <Eyebrow color={C.green}>TODAY'S MISSION</Eyebrow>
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="mono" style={{ fontSize: 10, color: C.faint }}>REQUIRED</div>
                <div className="mono" style={{ fontSize: 18, fontWeight: 800 }}>+{fmtCompact(requiredPerDay)}</div>
              </div>
              <div>
                <div className="mono" style={{ fontSize: 10, color: C.faint }}>ACTUAL</div>
                <div className="mono" style={{ fontSize: 18, fontWeight: 800, color: C.green }}>+{fmtCompact(todayActual)}</div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold" style={{
                background: todayStatus === 'Completed' ? C.greenSoft : todayStatus === 'In Progress' ? C.blueSoft : C.redSoft,
                color: todayStatus === 'Completed' ? C.green : todayStatus === 'In Progress' ? C.blue : C.red,
              }}>{todayStatus}</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden mb-2" style={{ background: 'rgba(18,22,42,0.07)' }}>
              <div className="h-full rounded-full" style={{ width: `${Math.min((todayActual / Math.max(requiredPerDay, 1)) * 100, 100)}%`, background: C.green, transition: 'width 0.5s ease' }} />
            </div>
            <div style={{ fontSize: 12, color: C.muted }}>If you earn {fmtCompact(Math.max(requiredPerDay - todayActual, 0))} more today, you stay on pace.</div>
          </Panel>

          <Panel style={{ padding: 22 }}>
            <Eyebrow color={C.gold}>MISSION CONTROL — STATUS</Eyebrow>
            <p style={{ fontSize: 15, lineHeight: 1.5, marginBottom: 16 }}>{motivation}</p>
            <div className="flex items-center gap-3">
              <div className="mono" style={{ fontSize: 10, color: C.faint }}>COMPLETION PROBABILITY (ESTIMATE)</div>
            </div>
            <div className="flex items-end gap-2 mt-1">
              <span className="mono" style={{ fontSize: 28, fontWeight: 800, color: C.gold }}>{completionProbability}%</span>
              <span style={{ fontSize: 11, color: C.faint, marginBottom: 6 }}>based on recent pace — not a guarantee</span>
            </div>
          </Panel>
        </div>

        {/* ============ CALENDAR HEATMAP ============ */}
        <div className="mb-14">
          <Eyebrow color={C.green}>CALENDAR HEATMAP — {heatmapYear}</Eyebrow>
          <Panel style={{ padding: 20, overflowX: 'auto' }}>
            <div className="flex gap-[3px]" style={{ minWidth: 760 }}>
              {heatmapWeeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-[3px]">
                  {week.map((day, di) => (
                    <div key={di} title={day.inYear ? `${fmtDate(day.date)} · Earned ${fmtMoney(day.amount || 0)}` : ''}
                      style={{ width: 11, height: 11, borderRadius: 2, background: intensity(day.amount) }} />
                  ))}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 mt-4">
              <span style={{ fontSize: 10, color: C.faint }}>Less</span>
              {['rgba(18,22,42,0.05)', 'rgba(57,217,138,0.28)', 'rgba(57,217,138,0.5)', 'rgba(57,217,138,0.75)', C.green].map((c, i) => (
                <div key={i} style={{ width: 11, height: 11, borderRadius: 2, background: c }} />
              ))}
              <span style={{ fontSize: 10, color: C.faint }}>More</span>
            </div>
          </Panel>
        </div>

        {/* ============ GOAL SIMULATOR ============ */}
        <div className="mb-14">
          <Eyebrow color={C.blue}>GOAL SIMULATOR</Eyebrow>
          <Panel style={{ padding: 22 }}>
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <div className="mb-5">
                  <div className="flex justify-between mb-1.5">
                    <label className="mono" style={{ fontSize: 11, color: C.muted }}>DAILY INCOME</label>
                    <span className="mono" style={{ fontSize: 12, color: C.blue, fontWeight: 700 }}>{fmtMoney(simDaily)}</span>
                  </div>
                  <input type="range" min="0" max={Math.max(requiredPerDay * 3, 5000)} step="100" value={simDaily}
                    onChange={e => setSimDaily(Number(e.target.value))} className="w-full accent-blue-400" />
                </div>
                <div className="mb-5">
                  <div className="flex justify-between mb-1.5">
                    <label className="mono" style={{ fontSize: 11, color: C.muted }}>MONTHLY GROWTH RATE</label>
                    <span className="mono" style={{ fontSize: 12, color: C.blue, fontWeight: 700 }}>{simGrowth}%</span>
                  </div>
                  <input type="range" min="0" max="30" step="0.5" value={simGrowth}
                    onChange={e => setSimGrowth(Number(e.target.value))} className="w-full" />
                </div>
                <div>
                  <div className="flex justify-between mb-1.5">
                    <label className="mono" style={{ fontSize: 11, color: C.muted }}>ONE-TIME INVESTMENT / PROFIT</label>
                    <span className="mono" style={{ fontSize: 12, color: C.blue, fontWeight: 700 }}>{fmtMoney(simOneTime)}</span>
                  </div>
                  <input type="range" min="0" max="10000000" step="10000" value={simOneTime}
                    onChange={e => setSimOneTime(Number(e.target.value))} className="w-full" />
                </div>
              </div>
              <div className="rounded-xl p-5" style={{ background: 'rgba(18,22,42,0.035)', border: `1px solid ${C.borderSoft}` }}>
                <div className="mono" style={{ fontSize: 10, color: C.faint, marginBottom: 6 }}>ESTIMATED WEALTH BY DEC 31, 2030</div>
                <div className="mono" style={{ fontSize: 26, fontWeight: 800, color: simResult.reaches ? C.green : C.text }}>{fmtCompact(simResult.finalWealth)}</div>
                <div className="mt-4 flex items-center gap-2">
                  {simResult.reaches ? <Check size={16} color={C.green} /> : <AlertTriangle size={16} color={C.red} />}
                  <span style={{ fontSize: 13, color: simResult.reaches ? C.green : C.red, fontWeight: 600 }}>
                    {simResult.reaches ? 'Reaches $1B by the deadline' : `Falls short by ${fmtCompact(Math.abs(simResult.diffFromGoal))}`}
                  </span>
                </div>
                {!simResult.reaches && simResult.etaDays && (
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>
                    At this rate, $1B is reached roughly {Math.round(simResult.etaDays)} days after the deadline.
                  </div>
                )}
              </div>
            </div>
          </Panel>
        </div>

        <div className="text-center pt-6" style={{ borderTop: `1px solid ${C.borderSoft}` }}>
          <p className="mono" style={{ fontSize: 11, color: C.faint, letterSpacing: '0.08em' }}>
            $1,000,000,000. ONE DEADLINE. ZERO EXCUSES.
          </p>
        </div>
      </div>

      {/* ============ ADD/EDIT MODAL ============ */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
          <div className="rise" style={{ width: '100%', maxWidth: 460, background: C.panelSolid, border: `1px solid ${C.border}`, borderRadius: 18, padding: 24 }}>
            <div className="flex items-center justify-between mb-5">
              <span style={{ fontSize: 16, fontWeight: 700 }}>{editingId ? 'Edit Entry' : 'Add New Entry'}</span>
              <button onClick={() => setShowForm(false)}><X size={18} color={C.faint} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="mono" style={{ fontSize: 10, color: C.faint }}>DATE</label>
                <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-lg text-sm" style={{ background: 'rgba(18,22,42,0.055)', border: `1px solid ${C.borderSoft}`, color: C.text }} />
              </div>
              <div>
                <label className="mono" style={{ fontSize: 10, color: C.faint }}>AMOUNT (USD)</label>
                <input type="number" placeholder="5000" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-lg text-sm" style={{ background: 'rgba(18,22,42,0.055)', border: `1px solid ${C.borderSoft}`, color: C.text }} />
              </div>
            </div>
            <div className="mb-3">
              <label className="mono" style={{ fontSize: 10, color: C.faint }}>CATEGORY</label>
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                className="w-full mt-1 px-3 py-2 rounded-lg text-sm" style={{ background: 'rgba(18,22,42,0.055)', border: `1px solid ${C.borderSoft}`, color: C.text }}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="mb-3">
              <label className="mono" style={{ fontSize: 10, color: C.faint }}>SOURCE</label>
              <input placeholder="e.g. Trading gains" value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))}
                className="w-full mt-1 px-3 py-2 rounded-lg text-sm" style={{ background: 'rgba(18,22,42,0.055)', border: `1px solid ${C.borderSoft}`, color: C.text }} />
            </div>
            <div className="mb-5">
              <label className="mono" style={{ fontSize: 10, color: C.faint }}>NOTES</label>
              <textarea rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                className="w-full mt-1 px-3 py-2 rounded-lg text-sm" style={{ background: 'rgba(18,22,42,0.055)', border: `1px solid ${C.borderSoft}`, color: C.text, resize: 'none' }} />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2.5 rounded-lg text-sm font-semibold" style={{ background: 'rgba(18,22,42,0.07)', color: C.muted }}>Cancel</button>
              <button onClick={saveEntry} className="flex-1 py-2.5 rounded-lg text-sm font-semibold" style={{ background: C.gold, color: '#161200' }}>
                {editingId ? 'Save Changes' : 'Add Entry'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ MILESTONE TOAST ============ */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50" style={{ animation: 'pop 0.5s ease both' }}>
          <div className="flex items-center gap-3 px-5 py-4 rounded-2xl" style={{ background: C.panelSolid, border: `1px solid ${C.gold}55`, boxShadow: `0 0 30px ${C.gold}33` }}>
            <Trophy size={22} color={C.gold} />
            <div>
              <div className="mono" style={{ fontSize: 10, color: C.gold, letterSpacing: '0.1em', fontWeight: 700 }}>MILESTONE UNLOCKED</div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{fmtCompact(toast.milestone)} ACHIEVED</div>
            </div>
            <button onClick={() => setToast(null)} className="ml-2"><X size={16} color={C.faint} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
