// ─────────────────────────────────────────────────────────────
//  fintrack — Personal Finance Dashboard
//  Stack: React, Recharts
//  To run: drop this file into src/App.jsx in a Vite React project
//  Install deps: npm install recharts
// ─────────────────────────────────────────────────────────────

import { useState, useMemo, useEffect } from "react";
import {
  AreaChart, Area,
  PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip,
  ResponsiveContainer
} from "recharts";

// ─── FONTS ───────────────────────────────────────────────────
// Sora = UI text, DM Mono = numbers (fintech terminal feel)
const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&family=DM+Mono:wght@300;400;500&display=swap');`;

// ─── DESIGN TOKENS ───────────────────────────────────────────
const C = {
  bg:           "#0f1117",   // page background
  surface:      "#161b27",   // card background
  surfaceHover: "#1c2333",   // card hover state
  border:       "#232b3e",   // card borders
  accent:       "#00e5a0",   // green — income / positive
  accentDim:    "#00e5a015", // green tint for selected states
  amber:        "#f5a623",   // warning — near budget limit
  red:          "#ff4f6d",   // danger — over budget / expense
  blue:         "#4f9eff",   // info / neutral stat
  textPrimary:  "#eef2ff",
  textSecondary:"#8892a4",
  textDim:      "#4a5568",
};

// ─── CATEGORY CONFIG ─────────────────────────────────────────
// Each category has a display colour and emoji icon
const CATEGORIES = {
  Food:          { color: "#00e5a0", icon: "🥗" },
  Transport:     { color: "#4f9eff", icon: "🚌" },
  Housing:       { color: "#9b6dff", icon: "🏠" },
  Entertainment: { color: "#f5a623", icon: "🎬" },
  Health:        { color: "#ff4f6d", icon: "💊" },
  Shopping:      { color: "#ff8c42", icon: "🛍️" },
  Utilities:     { color: "#38bdf8", icon: "⚡" },
  Income:        { color: "#00e5a0", icon: "💰" },
};

// ─── MOCK DATA ───────────────────────────────────────────────
// Replace these with useEffect + fetch() calls to your Java API
const INITIAL_TRANSACTIONS = [
  { id: 1,  date: "2026-03-01", desc: "Salary",           category: "Income",        amount:  4200,  type: "income"  },
  { id: 2,  date: "2026-03-02", desc: "Rent",             category: "Housing",       amount: -1100,  type: "expense" },
  { id: 3,  date: "2026-03-03", desc: "Lidl Grocery",     category: "Food",          amount:  -67.4, type: "expense" },
  { id: 4,  date: "2026-03-04", desc: "Bus Pass",         category: "Transport",     amount:  -30,   type: "expense" },
  { id: 5,  date: "2026-03-05", desc: "Netflix",          category: "Entertainment", amount:  -15.99,type: "expense" },
  { id: 6,  date: "2026-03-06", desc: "Pharmacy",         category: "Health",        amount:  -22.5, type: "expense" },
  { id: 7,  date: "2026-03-07", desc: "Electricity",      category: "Utilities",     amount:  -89,   type: "expense" },
  { id: 8,  date: "2026-03-08", desc: "ASOS Order",       category: "Shopping",      amount:  -54.99,type: "expense" },
  { id: 9,  date: "2026-03-09", desc: "Freelance Payment",category: "Income",        amount:  650,   type: "income"  },
  { id: 10, date: "2026-03-10", desc: "SuperValu",        category: "Food",          amount:  -43.2, type: "expense" },
  { id: 11, date: "2026-03-11", desc: "Spotify",          category: "Entertainment", amount:  -9.99, type: "expense" },
  { id: 12, date: "2026-03-12", desc: "Taxi",             category: "Transport",     amount:  -18.5, type: "expense" },
  { id: 13, date: "2026-03-13", desc: "Gym",              category: "Health",        amount:  -45,   type: "expense" },
  { id: 14, date: "2026-03-14", desc: "Amazon",           category: "Shopping",      amount:  -32.99,type: "expense" },
  { id: 15, date: "2026-03-15", desc: "The Bean Tree",    category: "Food",          amount:  -12.5, type: "expense" },
];

const BUDGETS = {
  Food: 300, Transport: 100, Housing: 1200,
  Entertainment: 80, Health: 100, Shopping: 150, Utilities: 120,
};

const MONTHLY_TREND = [
  { month: "Oct", income: 4200, expenses: 2100 },
  { month: "Nov", income: 4200, expenses: 2450 },
  { month: "Dec", income: 4850, expenses: 3100 },
  { month: "Jan", income: 4200, expenses: 1980 },
  { month: "Feb", income: 4200, expenses: 2200 },
  { month: "Mar", income: 4850, expenses: 1540 },
];

// ─── HELPERS ─────────────────────────────────────────────────
const fmt  = (n) => `€${Math.abs(n).toFixed(2)}`;
const fmtK = (n) => n >= 1000 ? `€${(n / 1000).toFixed(1)}k` : `€${n.toFixed(0)}`;

// ─── SHARED STYLES ────────────────────────────────────────────
const S = {
  card: {
    background: C.surface,
    border: `1px solid ${C.border}`,
    borderRadius: "16px",
    padding: "24px",
  },
  label: {
    fontFamily: "'Sora', sans-serif",
    fontSize: "11px", fontWeight: 600,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: C.textSecondary,
  },
  mono: { fontFamily: "'DM Mono', monospace" },
};

// ─────────────────────────────────────────────────────────────
//  SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────

// Summary card at the top of each view
function StatCard({ label, value, sub, color = C.accent, trend }) {
  return (
    <div style={{ ...S.card, position: "relative", overflow: "hidden" }}>
      {/* Coloured top bar */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "2px", background: color, opacity: 0.8 }} />
      <div style={{ ...S.label, marginBottom: "12px" }}>{label}</div>
      <div style={{ ...S.mono, fontSize: "28px", fontWeight: 500, color: C.textPrimary, letterSpacing: "-0.02em" }}>
        {value}
      </div>
      {sub && (
        <div style={{ marginTop: "8px", fontSize: "12px", fontFamily: "'Sora', sans-serif",
          color: trend === "up" ? C.accent : trend === "down" ? C.red : C.textSecondary }}>
          {trend === "up" ? "↑ " : trend === "down" ? "↓ " : ""}{sub}
        </div>
      )}
    </div>
  );
}

// Budget progress bar — turns amber >75%, red when over
function BudgetBar({ category, spent, budget }) {
  const pct  = Math.min((spent / budget) * 100, 100);
  const over  = spent > budget;
  const color = over ? C.red : pct > 75 ? C.amber : CATEGORIES[category]?.color || C.accent;
  return (
    <div style={{ marginBottom: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span>{CATEGORIES[category]?.icon}</span>
          <span style={{ fontFamily: "'Sora', sans-serif", fontSize: "13px", color: C.textPrimary }}>{category}</span>
        </div>
        <div style={{ ...S.mono, fontSize: "12px", color: over ? C.red : C.textSecondary }}>
          {fmt(spent)} <span style={{ color: C.textDim }}>/ {fmt(budget)}</span>
        </div>
      </div>
      <div style={{ height: "5px", background: C.border, borderRadius: "99px", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: "99px", transition: "width 0.6s ease" }} />
      </div>
    </div>
  );
}

// Single transaction row with hover + delete
function TransactionRow({ tx, onDelete }) {
  const isIncome = tx.type === "income";
  const cat = CATEGORIES[tx.category] || {};
  return (
    <div
      style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px 16px",
        borderRadius: "10px", background: "transparent", transition: "background 0.15s",
        borderBottom: `1px solid ${C.border}` }}
      onMouseEnter={e => e.currentTarget.style.background = C.surfaceHover}
      onMouseLeave={e => e.currentTarget.style.background = "transparent"}
    >
      {/* Category icon badge */}
      <div style={{ width: "36px", height: "36px", borderRadius: "10px", flexShrink: 0,
        background: `${cat.color}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px" }}>
        {cat.icon}
      </div>
      {/* Description + meta */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: "'Sora', sans-serif", fontSize: "13px", fontWeight: 500,
          color: C.textPrimary, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {tx.desc}
        </div>
        <div style={{ fontFamily: "'Sora', sans-serif", fontSize: "11px", color: C.textSecondary, marginTop: "2px" }}>
          {tx.category} · {tx.date}
        </div>
      </div>
      {/* Amount — green for income, white for expense */}
      <div style={{ ...S.mono, fontSize: "14px", fontWeight: 500, flexShrink: 0,
        color: isIncome ? C.accent : C.textPrimary }}>
        {isIncome ? "+" : "−"}{fmt(tx.amount)}
      </div>
      {/* Delete button */}
      <button onClick={() => onDelete(tx.id)}
        style={{ background: "none", border: "none", color: C.textDim, cursor: "pointer", fontSize: "18px", padding: "4px", lineHeight: 1 }}
        onMouseEnter={e => e.currentTarget.style.color = C.red}
        onMouseLeave={e => e.currentTarget.style.color = C.textDim}>
        ×
      </button>
    </div>
  );
}

// Add transaction modal (expense or income)
function AddModal({ onAdd, onClose }) {
  const [form, setForm] = useState({ desc: "", category: "Food", amount: "", type: "expense", date: "2026-03-16" });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = () => {
    if (!form.desc || !form.amount) return;
    onAdd({
      ...form,
      id: Date.now(),
      amount: form.type === "expense" ? -Math.abs(parseFloat(form.amount)) : Math.abs(parseFloat(form.amount)),
    });
    onClose();
  };

  const inputStyle = {
    width: "100%", background: C.bg, border: `1px solid ${C.border}`,
    borderRadius: "8px", padding: "10px 14px", color: C.textPrimary,
    fontFamily: "'Sora', sans-serif", fontSize: "13px", outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
      <div style={{ ...S.card, width: "400px", maxWidth: "90vw" }}>

        {/* Modal header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
          <span style={{ fontFamily: "'Sora', sans-serif", fontSize: "16px", fontWeight: 600, color: C.textPrimary }}>Add Transaction</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: C.textSecondary, cursor: "pointer", fontSize: "20px" }}>×</button>
        </div>

        {/* Expense / Income toggle */}
        <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
          {["expense", "income"].map(t => (
            <button key={t} onClick={() => set("type", t)} style={{
              flex: 1, padding: "8px", borderRadius: "8px", cursor: "pointer",
              border: `1px solid ${form.type === t ? C.accent : C.border}`,
              background: form.type === t ? C.accentDim : "transparent",
              color: form.type === t ? C.accent : C.textSecondary,
              fontFamily: "'Sora', sans-serif", fontSize: "13px", fontWeight: 500, textTransform: "capitalize",
            }}>{t}</button>
          ))}
        </div>

        {/* Form fields */}
        {[
          { label: "Description", key: "desc",   type: "text",   placeholder: "e.g. Supermarket run" },
          { label: "Amount (€)",  key: "amount", type: "number", placeholder: "0.00" },
          { label: "Date",        key: "date",   type: "date" },
        ].map(f => (
          <div key={f.key} style={{ marginBottom: "14px" }}>
            <div style={{ ...S.label, marginBottom: "6px" }}>{f.label}</div>
            <input type={f.type} placeholder={f.placeholder} value={form[f.key]}
              onChange={e => set(f.key, e.target.value)} style={inputStyle} />
          </div>
        ))}

        {/* Category selector */}
        <div style={{ marginBottom: "20px" }}>
          <div style={{ ...S.label, marginBottom: "6px" }}>Category</div>
          <select value={form.category} onChange={e => set("category", e.target.value)} style={inputStyle}>
            {Object.keys(CATEGORIES).filter(c => c !== "Income").map(c => (
              <option key={c} value={c}>{CATEGORIES[c].icon} {c}</option>
            ))}
            {form.type === "income" && <option value="Income">💰 Income</option>}
          </select>
        </div>

        {/* Submit */}
        <button onClick={handleSubmit} style={{
          width: "100%", padding: "12px", borderRadius: "10px", border: "none",
          background: C.accent, color: "#0f1117",
          fontFamily: "'Sora', sans-serif", fontSize: "14px", fontWeight: 600, cursor: "pointer",
        }}>Add Transaction</button>
      </div>
    </div>
  );
}

// Styled tooltip for charts
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: "10px", padding: "12px 16px" }}>
      <div style={{ ...S.label, marginBottom: "8px" }}>{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} style={{ ...S.mono, fontSize: "13px", marginBottom: "4px",
          color: p.dataKey === "income" ? C.accent : C.red }}>
          {p.dataKey === "income" ? "Income" : "Expenses"}: {fmtK(p.value)}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  MAIN DASHBOARD COMPONENT
// ─────────────────────────────────────────────────────────────
export default function FinanceDashboard() {

  // ── State ────────────────────────────────────────────────
  const [transactions, setTransactions] = useState([]);
  useEffect(() => {
    fetch("http://localhost:8080/api/transactions")
      .then(res => res.json())
      .then(data => setTransactions(data))
      .catch(err => console.error("API error:", err));
  }, []);

  const [activeTab,    setActiveTab]    = useState("overview");
  const [showModal,    setShowModal]    = useState(false);
  const [filterCat,    setFilterCat]    = useState("All");

  // ── Derived data (recalculates only when transactions change)
  const totalIncome   = useMemo(() => transactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0), [transactions]);
  const totalExpenses = useMemo(() => transactions.filter(t => t.type === "expense").reduce((s, t) => s + Math.abs(t.amount), 0), [transactions]);
  const balance       = totalIncome - totalExpenses;
  const savingsRate   = totalIncome > 0 ? ((balance / totalIncome) * 100).toFixed(1) : 0;

  // Spend grouped by category for donut chart
  const spendByCategory = useMemo(() => {
    const map = {};
    transactions.filter(t => t.type === "expense").forEach(t => {
      map[t.category] = (map[t.category] || 0) + Math.abs(t.amount);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [transactions]);

  // Filtered transactions list
  const filteredTx = useMemo(() =>
    filterCat === "All"
      ? [...transactions].reverse()
      : [...transactions].filter(t => t.category === filterCat).reverse(),
    [transactions, filterCat]
  );

  // ── Handlers ─────────────────────────────────────────────
  // TODO: replace with API calls — fetch("http://localhost:8080/api/transactions", { method: "POST", ... })
  const addTransaction    = (tx) => setTransactions(prev => [...prev, tx]);
  const deleteTransaction = (id) => setTransactions(prev => prev.filter(t => t.id !== id));

  // ── Render ───────────────────────────────────────────────
  return (
    <>
      <style>{FONTS}</style>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: ${C.bg}; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 99px; }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
        select option { background: ${C.surface}; }
      `}</style>

      <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'Sora', sans-serif" }}>

        {/* ── SIDEBAR ───────────────────────────────────── */}
        <div style={{ position: "fixed", top: 0, left: 0, bottom: 0, width: "220px",
          background: C.surface, borderRight: `1px solid ${C.border}`,
          display: "flex", flexDirection: "column", padding: "24px 0", zIndex: 50 }}>

          {/* Logo */}
          <div style={{ padding: "0 24px 32px" }}>
            <div style={{ fontSize: "18px", fontWeight: 700, color: C.textPrimary, letterSpacing: "-0.02em" }}>
              fin<span style={{ color: C.accent }}>track</span>
            </div>
            <div style={{ fontSize: "11px", color: C.textSecondary, marginTop: "4px" }}>Personal Finance</div>
          </div>

          {/* Nav items */}
          <nav style={{ flex: 1, padding: "0 12px" }}>
            {["overview", "transactions", "budgets"].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{
                display: "flex", alignItems: "center", gap: "10px", width: "100%",
                padding: "10px 12px", borderRadius: "10px", border: "none", marginBottom: "4px",
                background: activeTab === tab ? C.accentDim : "transparent",
                color: activeTab === tab ? C.accent : C.textSecondary,
                fontFamily: "'Sora', sans-serif", fontSize: "13px",
                fontWeight: activeTab === tab ? 600 : 400,
                cursor: "pointer", textAlign: "left", textTransform: "capitalize", transition: "all 0.15s",
              }}>
                <span>{tab === "overview" ? "◈" : tab === "transactions" ? "⇄" : "◎"}</span>
                {tab}
              </button>
            ))}
          </nav>

          {/* Add button */}
          <div style={{ padding: "0 12px" }}>
            <button onClick={() => setShowModal(true)} style={{
              width: "100%", padding: "12px", borderRadius: "10px", border: "none",
              background: C.accent, color: "#0f1117",
              fontFamily: "'Sora', sans-serif", fontSize: "13px", fontWeight: 600,
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
            }}>
              <span style={{ fontSize: "18px", lineHeight: 1 }}>+</span> Add Transaction
            </button>
          </div>
        </div>

        {/* ── MAIN CONTENT ──────────────────────────────── */}
        <div style={{ marginLeft: "220px", padding: "32px", minHeight: "100vh" }}>

          {/* Page heading */}
          <div style={{ marginBottom: "32px" }}>
            <div style={{ fontSize: "22px", fontWeight: 700, color: C.textPrimary,
              letterSpacing: "-0.02em", textTransform: "capitalize" }}>{activeTab}</div>
            <div style={{ fontSize: "13px", color: C.textSecondary, marginTop: "4px" }}>March 2026</div>
          </div>

          {/* ── OVERVIEW TAB ──────────────────────────── */}
          {activeTab === "overview" && (
            <>
              {/* 4 stat cards */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "24px" }}>
                <StatCard label="Net Balance"   value={fmtK(balance)}       sub="this month"       color={balance >= 0 ? C.accent : C.red} trend={balance >= 0 ? "up" : "down"} />
                <StatCard label="Total Income"  value={fmtK(totalIncome)}   sub="Mar 2026"         color={C.accent} trend="up" />
                <StatCard label="Total Expenses"value={fmtK(totalExpenses)} sub="Mar 2026"         color={C.red}    trend="down" />
                <StatCard label="Savings Rate"  value={`${savingsRate}%`}   sub="of income saved"  color={C.blue}   trend="up" />
              </div>

              {/* Charts: area + donut side by side */}
              <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: "16px", marginBottom: "24px" }}>

                {/* 6-month area chart */}
                <div style={S.card}>
                  <div style={{ ...S.label, marginBottom: "20px" }}>Income vs Expenses — 6 Months</div>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={MONTHLY_TREND}>
                      <defs>
                        <linearGradient id="gIncome" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor={C.accent} stopOpacity={0.15} />
                          <stop offset="95%" stopColor={C.accent} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gExpenses" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor={C.red} stopOpacity={0.15} />
                          <stop offset="95%" stopColor={C.red} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: C.textSecondary, fontSize: 11, fontFamily: "DM Mono" }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: C.textSecondary, fontSize: 11, fontFamily: "DM Mono" }} tickFormatter={v => `€${v}`} />
                      <Tooltip content={<ChartTooltip />} />
                      <Area type="monotone" dataKey="income"   stroke={C.accent} strokeWidth={2} fill="url(#gIncome)"   dot={false} />
                      <Area type="monotone" dataKey="expenses" stroke={C.red}    strokeWidth={2} fill="url(#gExpenses)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                  {/* Legend */}
                  <div style={{ display: "flex", gap: "20px", marginTop: "12px" }}>
                    {[["Income", C.accent], ["Expenses", C.red]].map(([l, color]) => (
                      <div key={l} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <div style={{ width: "8px", height: "8px", borderRadius: "2px", background: color }} />
                        <span style={{ fontSize: "11px", color: C.textSecondary }}>{l}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Spend by category donut */}
                <div style={S.card}>
                  <div style={{ ...S.label, marginBottom: "20px" }}>Spend by Category</div>
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart>
                      <Pie data={spendByCategory} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                        {spendByCategory.map((entry, i) => (
                          <Cell key={i} fill={CATEGORIES[entry.name]?.color || C.accent} />
                        ))}
                      </Pie>
                      <Tooltip formatter={v => fmt(v)} contentStyle={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: "8px", fontFamily: "DM Mono", fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px" }}>
                    {spendByCategory.slice(0, 5).map(({ name }) => (
                      <div key={name} style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: CATEGORIES[name]?.color }} />
                        <span style={{ fontSize: "10px", color: C.textSecondary }}>{name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent transactions (last 5) */}
              <div style={S.card}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                  <div style={S.label}>Recent Transactions</div>
                  <button onClick={() => setActiveTab("transactions")}
                    style={{ background: "none", border: "none", color: C.accent, fontSize: "12px", cursor: "pointer", fontFamily: "Sora" }}>
                    View all →
                  </button>
                </div>
                {transactions.slice(-5).reverse().map(tx => (
                  <TransactionRow key={tx.id} tx={tx} onDelete={deleteTransaction} />
                ))}
              </div>
            </>
          )}

          {/* ── TRANSACTIONS TAB ──────────────────────── */}
          {activeTab === "transactions" && (
            <div style={S.card}>
              {/* Filter pills */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
                <div style={S.label}>{filteredTx.length} Transactions</div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {["All", ...Object.keys(CATEGORIES)].map(cat => (
                    <button key={cat} onClick={() => setFilterCat(cat)} style={{
                      padding: "5px 12px", borderRadius: "99px", cursor: "pointer",
                      border: `1px solid ${filterCat === cat ? C.accent : C.border}`,
                      background: filterCat === cat ? C.accentDim : "transparent",
                      color: filterCat === cat ? C.accent : C.textSecondary,
                      fontFamily: "'Sora', sans-serif", fontSize: "11px", fontWeight: 500,
                    }}>{cat}</button>
                  ))}
                </div>
              </div>
              {filteredTx.length === 0
                ? <div style={{ textAlign: "center", padding: "40px", color: C.textDim, fontSize: "14px" }}>No transactions in this category</div>
                : filteredTx.map(tx => <TransactionRow key={tx.id} tx={tx} onDelete={deleteTransaction} />)
              }
            </div>
          )}

          {/* ── BUDGETS TAB ───────────────────────────── */}
          {activeTab === "budgets" && (
            <>
              {/* Budget summary cards */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", marginBottom: "24px" }}>
                {(() => {
                  const totalBudget    = Object.values(BUDGETS).reduce((a, b) => a + b, 0);
                  const totalRemaining = Math.max(0, totalBudget - totalExpenses);
                  return [
                    { label: "Total Budgeted", value: fmtK(totalBudget),    color: C.blue },
                    { label: "Total Spent",     value: fmtK(totalExpenses),  color: totalExpenses > totalBudget ? C.red : C.accent },
                    { label: "Remaining",       value: fmtK(totalRemaining), color: C.accent },
                  ].map(s => <StatCard key={s.label} {...s} />);
                })()}
              </div>

              {/* Per-category budget bars */}
              <div style={S.card}>
                <div style={{ ...S.label, marginBottom: "24px" }}>Budget Tracker — March 2026</div>
                {Object.entries(BUDGETS).map(([cat, budget]) => {
                  const spent = transactions
                    .filter(t => t.category === cat && t.type === "expense")
                    .reduce((s, t) => s + Math.abs(t.amount), 0);
                  return <BudgetBar key={cat} category={cat} spent={spent} budget={budget} />;
                })}
              </div>
            </>
          )}

        </div>{/* end main content */}
      </div>{/* end page */}

      {/* Add transaction modal */}
      {showModal && <AddModal onAdd={addTransaction} onClose={() => setShowModal(false)} />}
    </>
  );
}