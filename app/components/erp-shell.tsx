"use client";

import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Filter,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { ChangeEvent, useMemo, useRef, useState } from "react";
import {
  AttendanceRecord,
  Client,
  ClientStage,
  importFields,
  ImportModule,
  initialAttendance,
  initialClients,
  initialInvoices,
  Invoice,
  roles,
  sampleSheets,
  stageOptions,
} from "../data/mock-data";

type ViewId = "overview" | "pipeline" | "attendance" | "import" | "bridge" | "finance";
type ImportRow = Record<string, string>;
type ViewInfo = { id: ViewId; label: string; icon: typeof LayoutDashboard; group: string };

const navigation: ViewInfo[] = [
  { id: "overview", label: "Executive Overview", icon: LayoutDashboard, group: "WORKSPACE" },
  { id: "pipeline", label: "Client Lifecycle", icon: BriefcaseBusiness, group: "WORKSPACE" },
  { id: "attendance", label: "HR & Attendance", icon: Users, group: "PEOPLE" },
  { id: "import", label: "Data Importer", icon: FileSpreadsheet, group: "PEOPLE" },
  { id: "bridge", label: "Sales & Compliance", icon: ShieldCheck, group: "OPERATIONS" },
  { id: "finance", label: "Finance & Payroll", icon: Wallet, group: "OPERATIONS" },
];

const viewCopy: Record<ViewId, { title: string; eyebrow: string; subtitle: string }> = {
  overview: { title: "Executive Overview", eyebrow: "WEDNESDAY, 25 NOVEMBER 2026", subtitle: "A clear view of your business, today." },
  pipeline: { title: "Client Lifecycle", eyebrow: "CUSTOMER SUCCESS & AUDIT TRACKER", subtitle: "Track every client from handover to renewal." },
  attendance: { title: "HR & Attendance", eyebrow: "PEOPLE OPERATIONS", subtitle: "Salam attendance and team policy management." },
  import: { title: "Smart Data Importer", eyebrow: "LEGACY DATA MIGRATION", subtitle: "Bring your spreadsheets into BizGrow with confidence." },
  bridge: { title: "Sales & Compliance", eyebrow: "CONNECTED OPERATIONS", subtitle: "A joined-up view from first conversation to certification." },
  finance: { title: "Finance & Payroll", eyebrow: "FINANCIAL OPERATIONS", subtitle: "Client billing and an attendance-linked payroll preview." },
};

const money = (value: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(value);
const DEMO_NOW = Date.parse("2026-11-25T10:22:00Z");
const daysUntil = (date: string) => Math.max(0, Math.ceil((new Date(date).getTime() - DEMO_NOW) / 86400000));

function parseDateValue(value: string) {
  const trimmed = value.trim();
  const britishDate = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const date = britishDate ? new Date(Number(britishDate[3]), Number(britishDate[2]) - 1, Number(britishDate[1])) : new Date(trimmed);
  if (britishDate && (date.getDate() !== Number(britishDate[1]) || date.getMonth() + 1 !== Number(britishDate[2]))) return null;
  return Number.isNaN(date.getTime()) ? null : date;
}

function toIsoDate(value: string) {
  const date = parseDateValue(value);
  if (!date) return value;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function initialsFrom(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase();
}

function parseCsv(text: string): { headers: string[]; rows: ImportRow[] } {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return { headers: [], rows: [] };
  const splitLine = (line: string) => {
    const cells: string[] = [];
    let cell = "";
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const character = line[index];
      if (character === '"' && line[index + 1] === '"' && quoted) {
        cell += '"';
        index += 1;
      } else if (character === '"') {
        quoted = !quoted;
      } else if (character === "," && !quoted) {
        cells.push(cell.trim());
        cell = "";
      } else {
        cell += character;
      }
    }
    cells.push(cell.trim());
    return cells;
  };
  const headers = splitLine(lines[0]).map((header) => header.replace(/^﻿/, ""));
  return {
    headers,
    rows: lines.slice(1).filter((line) => line.trim()).map((line) => {
      const cells = splitLine(line);
      return Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ""]));
    }),
  };
}

function defaultMapping(module: ImportModule, headers: string[]) {
  const mapping: Record<string, string> = {};
  const aliases: Record<ImportModule, Record<string, string[]>> = {
    "Clients & Audits": {
      company: ["client", "company", "name"],
      stage: ["stage", "status"],
      auditDate: ["audit", "date"],
      annualValue: ["annual", "value", "revenue"],
    },
    "HR Staff/Attendance": {
      name: ["employee", "staff", "name"],
      role: ["position", "role", "title"],
      checkIn: ["check-in", "check in", "checkin"],
      date: ["shift date", "date"],
    },
    "Finance Invoices": {
      invoice: ["invoice", "number", "no."],
      client: ["client", "customer"],
      amount: ["amount", "gbp", "value"],
      dueDate: ["due", "date"],
    },
  };
  for (const field of importFields[module]) {
    const candidates = aliases[module][field.key] ?? [];
    const header = headers.find((item) => candidates.some((candidate) => item.toLowerCase().includes(candidate)));
    mapping[field.key] = header ?? "";
  }
  return mapping;
}

function Avatar({ initials, tone = "mint" }: { initials: string; tone?: "mint" | "blue" | "amber" | "rose" }) {
  return <span className={`avatar avatar-${tone}`}>{initials}</span>;
}

function StatusPill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "green" | "amber" | "red" | "blue" }) {
  return <span className={`status-pill status-${tone}`}><span className="status-dot" />{children}</span>;
}

function SectionHeading({ title, detail, action }: { title: string; detail?: string; action?: React.ReactNode }) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {detail && <p>{detail}</p>}
      </div>
      {action}
    </div>
  );
}

export default function ErpShell() {
  const [activeView, setActiveView] = useState<ViewId>("overview");
  const [role, setRole] = useState(roles[0]);
  const [clients, setClients] = useState(initialClients);
  const [attendance, setAttendance] = useState(initialAttendance);
  const [invoices, setInvoices] = useState(initialInvoices);
  const [stageFilter, setStageFilter] = useState("All clients");
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [attendanceTab, setAttendanceTab] = useState<"attendance" | "policies">("attendance");
  const [lateModal, setLateModal] = useState<AttendanceRecord | null>(null);
  const [lateReason, setLateReason] = useState("");
  const [toast, setToast] = useState("");
  const [importModule, setImportModule] = useState<ImportModule>("Clients & Audits");
  const [sheetName, setSheetName] = useState(sampleSheets["Clients & Audits"].name);
  const [headers, setHeaders] = useState(sampleSheets["Clients & Audits"].headers);
  const [importRows, setImportRows] = useState<ImportRow[]>(
    sampleSheets["Clients & Audits"].rows.map((row) => Object.fromEntries(sampleSheets["Clients & Audits"].headers.map((header, index) => [header, row[index] ?? ""]))),
  );
  const [mapping, setMapping] = useState(defaultMapping("Clients & Audits", sampleSheets["Clients & Audits"].headers));
  const [importedCount, setImportedCount] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const filteredClients = useMemo(() => clients.filter((client) => {
    const matchesStage = stageFilter === "All clients" || client.stage === stageFilter;
    const query = clientSearch.trim().toLowerCase();
    return matchesStage && (!query || `${client.company} ${client.location} ${client.contact}`.toLowerCase().includes(query));
  }), [clients, stageFilter, clientSearch]);

  const importFieldList = importFields[importModule];
  const importIssues = useMemo(() => {
    const seen = new Set<string>();
    return importRows.map((row) => {
      const mapped = Object.fromEntries(importFieldList.map((field) => [field.key, row[mapping[field.key] ?? ""] ?? ""]));
      const keyField = importModule === "Finance Invoices" ? "invoice" : importModule === "HR Staff/Attendance" ? "name" : "company";
      const dateField = importModule === "Clients & Audits" ? "auditDate" : importModule === "HR Staff/Attendance" ? "date" : "dueDate";
      const identity = (mapped[keyField] ?? "").trim().toLowerCase();
      const existing = importModule === "Clients & Audits"
        ? clients.some((client) => client.company.toLowerCase() === identity)
        : importModule === "Finance Invoices"
          ? invoices.some((invoice) => invoice.id.toLowerCase() === identity)
          : attendance.some((record) => record.name.toLowerCase() === identity);
      if (identity && (seen.has(identity) || existing)) return { mapped, issue: "Duplicate" as const };
      if (identity) seen.add(identity);
      if (!parseDateValue(mapped[dateField] ?? "")) return { mapped, issue: "Missing date" as const };
      if (!identity) return { mapped, issue: "Missing details" as const };
      return { mapped, issue: "Valid" as const };
    });
  }, [importRows, mapping, importFieldList, importModule, clients, invoices, attendance]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }

  function loadSample(module = importModule) {
    const sample = sampleSheets[module];
    setImportModule(module);
    setSheetName(sample.name);
    setHeaders(sample.headers);
    setImportRows(sample.rows.map((row) => Object.fromEntries(sample.headers.map((header, index) => [header, row[index] ?? ""]))));
    setMapping(defaultMapping(module, sample.headers));
    setImportedCount(0);
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      notify("Please choose a CSV file. Excel workbooks can be exported as CSV.");
      event.target.value = "";
      return;
    }
    const content = await file.text();
    const parsed = parseCsv(content);
    if (!parsed.headers.length || !parsed.rows.length) {
      notify("This file is empty or does not contain a header and data row.");
      return;
    }
    setSheetName(file.name);
    setHeaders(parsed.headers);
    setImportRows(parsed.rows);
    setMapping(defaultMapping(importModule, parsed.headers));
    setImportedCount(0);
  }

  function importValidRows() {
    const valid = importIssues.filter((row) => row.issue === "Valid").map((row) => row.mapped);
    if (valid.length === 0) {
      notify("No valid rows to import. Resolve the validation issues first.");
      return;
    }
    if (importModule === "Clients & Audits") {
      const newClients: Client[] = valid.map((row, index) => {
        const stage = stageOptions.includes(row.stage as ClientStage) ? row.stage as ClientStage : "Sales Handover";
        const company = row.company.trim();
        return {
          id: `BG-${1100 + clients.length + index}`,
          company,
          initials: initialsFrom(company),
          location: "United Kingdom",
          contact: "Imported contact",
          email: "Not provided",
          stage,
          auditDate: toIsoDate(row.auditDate),
          annualValue: Number(row.annualValue) || 0,
          service: "SIA ACS",
        };
      });
      setClients((current) => [...newClients, ...current]);
    } else if (importModule === "HR Staff/Attendance") {
      const newRecords: AttendanceRecord[] = valid.map((row, index) => {
        const [hourPart = "10", minutePart = "00"] = row.checkIn.replace(/[^\d:]/g, "").split(":");
        const lateMinutes = Math.max(0, (Number(hourPart) % 12) * 60 + Number(minutePart) - 600);
        const name = row.name.trim();
        return { id: `ST-${50 + index}`, name, initials: initialsFrom(name), role: row.role || "Staff member", site: "Imported · UK", checkIn: row.checkIn || "10:00 AM", lateMinutes, excused: false };
      });
      setAttendance((current) => [...newRecords, ...current]);
    } else {
      const newInvoices: Invoice[] = valid.map((row) => ({
        id: row.invoice.trim(),
        client: row.client.trim(),
        amount: Number(row.amount.replace(/[£,\s]/g, "")) || 0,
        issueDate: "25 Nov 2026",
        dueDate: parseDateValue(row.dueDate)!.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
        status: "Pending",
      }));
      setInvoices((current) => [...newInvoices, ...current]);
    }
    setImportedCount(valid.length);
    notify(`${valid.length} ${valid.length === 1 ? "record" : "records"} imported to ${importModule}.`);
  }

  function submitLateReason() {
    if (!lateModal || lateReason.trim().length < 5) {
      notify("Please enter a little more detail about your late arrival.");
      return;
    }
    setAttendance((current) => current.map((record) => record.id === lateModal.id ? { ...record, reason: lateReason.trim() } : record));
    setLateModal(null);
    setLateReason("");
    notify("Late reason submitted to HR for review.");
  }

  const copy = viewCopy[activeView];

  return (
    <div className="erp-app">
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><ShieldCheck size={21} strokeWidth={2.25} /></div>
          <div><strong>BizGrow</strong><span>HOLDINGS</span></div>
          <button className="icon-btn sidebar-close" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)}><X size={18} /></button>
        </div>
        <div className="workspace-switch"><span className="workspace-icon">B</span><span><strong>BizGrow Holdings</strong><small>United Kingdom · HQ</small></span><ChevronDown size={14} /></div>
        <nav className="side-nav">
          {(["WORKSPACE", "PEOPLE", "OPERATIONS"] as const).map((group) => (
            <div className="nav-group" key={group}>
              <span className="nav-label">{group}</span>
              {navigation.filter((item) => item.group === group).map(({ id, label, icon: Icon }) => (
                <button key={id} className={`nav-item ${activeView === id ? "nav-item-active" : ""}`} onClick={() => { setActiveView(id); setMobileNavOpen(false); }}>
                  <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
                  {id === "attendance" && <span className="nav-badge">2</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><div><strong>Need a hand?</strong><span>Visit the help centre</span></div><ArrowRight size={14} /></div>
          <button className="profile-button"><Avatar initials="SJ" tone="blue" /><span><strong>Sir Javed</strong><small>Executive Admin</small></span><MoreHorizontal size={18} /></button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-btn mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={20} /></button><div className="breadcrumb">BizGrow Holdings <ChevronRight size={13} /><span>{copy.title}</span></div></div>
          <div className="topbar-actions">
            <label className="role-select-wrap"><span>Viewing as</span><select value={role} onChange={(event) => setRole(event.target.value)} aria-label="Switch role">{roles.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label>
            <button className="icon-btn header-search" aria-label="Search"><Search size={18} /></button>
            <button className="icon-btn notification-btn" aria-label="Notifications" onClick={() => setActiveView("overview")}><Bell size={18} /><i /></button>
            <Avatar initials="SJ" tone="blue" />
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div><div className="eyebrow">{copy.eyebrow}</div><h1>{copy.title}</h1><p>{copy.subtitle}</p></div>
            <div className="page-heading-actions">
              <div className="live-indicator"><span />Live · Salam synced</div>
              <button className="button button-outline" onClick={() => notify("Your report is being prepared for download.")}><Download size={15} />Export report</button>
            </div>
          </div>

          {activeView === "overview" && <OverviewView clients={clients} attendance={attendance} onOpenClients={() => setActiveView("pipeline")} onOpenAttendance={() => setActiveView("attendance")} />}
          {activeView === "pipeline" && <PipelineView clients={filteredClients} stageFilter={stageFilter} setStageFilter={setStageFilter} search={clientSearch} setSearch={setClientSearch} onSelect={setSelectedClient} onAdd={() => notify("New client intake form is ready for your team.")} />}
          {activeView === "attendance" && <AttendanceView attendance={attendance} activeTab={attendanceTab} setActiveTab={setAttendanceTab} onLateReason={setLateModal} onToggleExcused={(id) => setAttendance((current) => current.map((record) => record.id === id ? { ...record, excused: !record.excused } : record))} />}
          {activeView === "import" && <ImporterView module={importModule} setModule={loadSample} sheetName={sheetName} headers={headers} rows={importRows} setRows={setImportRows} mapping={mapping} setMapping={setMapping} issues={importIssues} importedCount={importedCount} onFile={() => fileInput.current?.click()} fileInput={fileInput} onFileChange={handleFileChange} onImport={importValidRows} />}
          {activeView === "bridge" && <BridgeView onOpenPipeline={() => setActiveView("pipeline")} />}
          {activeView === "finance" && <FinanceView invoices={invoices} attendance={attendance} />}
        </div>
      </main>

      {selectedClient && <ClientDrawer client={selectedClient} onClose={() => setSelectedClient(null)} />}
      {lateModal && <LateReasonModal record={lateModal} reason={lateReason} setReason={setLateReason} onClose={() => { setLateModal(null); setLateReason(""); }} onSubmit={submitLateReason} />}
      {toast && <div className="toast"><CheckCircle2 size={17} />{toast}</div>}
    </div>
  );
}

function OverviewView({ clients, attendance, onOpenClients, onOpenAttendance }: { clients: Client[]; attendance: AttendanceRecord[]; onOpenClients: () => void; onOpenAttendance: () => void }) {
  const auditsSoon = clients.filter((client) => client.auditDate && (new Date(client.auditDate).getTime() - DEMO_NOW) / 86400000 < 30);
  const renewalWindow = clients.filter((client) => client.renewalDays !== undefined && client.renewalDays >= 60 && client.renewalDays <= 90);
  const lateStaff = attendance.filter((person) => person.lateMinutes > 0 && !person.excused);
  const dueCount = 8;
  return (
    <>
      <div className="kpi-grid">
        <KpiCard label="Active UK clients" value={`${clients.length}`} delta="+3 this month" icon={BriefcaseBusiness} tone="green" foot="Across 6 UK regions" />
        <KpiCard label="Monthly revenue" value="£84,250" delta="+12.8% vs last month" icon={Wallet} tone="blue" foot="November 2026 · invoiced" />
        <KpiCard label="Audits in next 30 days" value={`${auditsSoon.length}`} delta="2 require readiness" icon={CalendarDays} tone="amber" foot="Next audit · 3 Dec" />
        <KpiCard label="Renewals in 60–90 days" value={`${renewalWindow.length}`} delta={`${money(renewalWindow.reduce((sum, client) => sum + client.annualValue, 0))} contract value`} icon={Activity} tone="violet" foot="Start renewal conversations" />
        <KpiCard label="On-time vs late today" value={`${attendance.length - lateStaff.length} / ${lateStaff.length}`} delta={`${Math.round(((attendance.length - lateStaff.length) / attendance.length) * 100)}% on time`} icon={Clock3} tone="teal" foot="Shift starts at 10:00 AM" />
      </div>

      <div className="overview-grid">
        <section className="panel revenue-panel">
          <SectionHeading title="Revenue & renewals" detail="Monthly revenue and upcoming contract value" action={<button className="select-button">Last 6 months <ChevronDown size={14} /></button>} />
          <div className="chart-legend"><span><i className="legend-revenue" />Revenue</span><span><i className="legend-renewal" />Renewals due</span><strong>£84,250 <small>November</small></strong></div>
          <RevenueChart />
          <div className="chart-footer"><span><b>£491,300</b> revenue YTD</span><span className="positive"><ArrowUpRight size={13} /> 12.8% vs previous period</span></div>
        </section>
        <section className="panel alert-panel">
          <SectionHeading title="Needs your attention" detail="Urgent items across your business" action={<button className="text-button">View all <ArrowRight size={14} /></button>} />
          <div className="alert-list">
            {auditsSoon.slice(0, 2).map((client) => <AlertItem key={client.id} tone="amber" icon={CalendarDays} title="Upcoming ACS audit" text={`${client.company} · ${client.auditDate ? new Date(client.auditDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "Date pending"}`} tag={client.auditDate ? `${daysUntil(client.auditDate)} days` : "Upcoming"} onClick={onOpenClients} />)}
            <AlertItem tone="rose" icon={ArrowUpRight} title="Renewal action needed" text="Westbridge Security · renewal due soon" tag="12 days" onClick={onOpenClients} />
            {lateStaff.slice(0, 1).map((person) => <AlertItem key={person.id} tone="blue" icon={Clock3} title="Late arrival · review pending" text={`${person.name} checked in ${person.lateMinutes} minutes late`} tag="Today" onClick={onOpenAttendance} />)}
          </div>
          <button className="alert-footer" onClick={onOpenClients}>Open action centre <ArrowRight size={14} /></button>
        </section>
      </div>

      <div className="lower-grid">
        <section className="panel clients-panel">
          <SectionHeading title="Client pipeline" detail="Latest client activity" action={<button className="text-button" onClick={onOpenClients}>Full pipeline <ArrowRight size={14} /></button>} />
          <div className="compact-client-list">
            {clients.slice(0, 4).map((client, index) => <div className="compact-client" key={client.id}><Avatar initials={client.initials} tone={["mint", "blue", "amber", "rose"][index] as "mint" | "blue" | "amber" | "rose"} /><div className="compact-client-name"><strong>{client.company}</strong><span>{client.location} · {client.service.split(" · ")[0]}</span></div><StatusPill tone={stageTone(client.stage)}>{client.stage}</StatusPill><span className="client-value">{money(client.annualValue)}<small>annual</small></span></div>)}
          </div>
        </section>
        <section className="panel attendance-summary">
          <SectionHeading title="Today’s attendance" detail="Wednesday, 25 November" action={<button className="icon-btn subtle" aria-label="More attendance options"><MoreHorizontal size={17} /></button>} />
          <div className="attendance-ring-wrap"><div className="attendance-ring"><div><strong>{attendance.length}</strong><span>of {attendance.length} staff</span></div></div><div className="ring-legend"><span><i className="ring-on-time" />On time <strong>{attendance.length - attendance.filter((record) => record.lateMinutes > 0).length}</strong></span><span><i className="ring-late" />Late <strong>{attendance.filter((record) => record.lateMinutes > 0).length}</strong></span><span><i className="ring-missing" />Not checked in <strong>0</strong></span></div></div>
          <button className="attendance-link" onClick={onOpenAttendance}>View attendance log <ArrowRight size={14} /></button>
        </section>
      </div>
      <div className="overview-bottom-note"><Sparkles size={15} /><span><strong>BizGrow insight</strong> — Renewals account for 18% of next quarter’s forecast. Start with Westbridge and Pinnacle this week.</span><button onClick={onOpenClients}>View renewals <ArrowRight size={13} /></button></div>
      <span className="sr-only">{dueCount} audit records tracked</span>
    </>
  );
}

function KpiCard({ label, value, delta, icon: Icon, tone, foot }: { label: string; value: string; delta: string; icon: typeof BriefcaseBusiness; tone: string; foot: string }) {
  return <div className="kpi-card"><div className="kpi-top"><span>{label}</span><span className={`kpi-icon kpi-${tone}`}><Icon size={17} /></span></div><div className="kpi-value">{value}</div><div className="kpi-delta"><ArrowUpRight size={13} />{delta}</div><div className="kpi-foot">{foot}</div></div>;
}

function RevenueChart() {
  const months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  const revenue = [54, 66, 60, 74, 69, 84];
  const renewals = [28, 35, 40, 31, 48, 57];
  return <div className="chart-area"><div className="chart-y-labels"><span>£100k</span><span>£75k</span><span>£50k</span><span>£25k</span><span>£0</span></div><div className="chart-plot"><div className="chart-grid-lines"><i /><i /><i /><i /><i /></div><div className="bars">{months.map((month, index) => <div className="bar-group" key={month}><div className="bar-pair"><span className="bar revenue-bar" style={{ height: `${revenue[index]}%` }} title={`Revenue £${revenue[index]}k`} /><span className="bar renewal-bar" style={{ height: `${renewals[index]}%` }} title={`Renewals £${renewals[index]}k`} /></div><small>{month}</small></div>)}</div><svg className="chart-line" viewBox="0 0 600 185" preserveAspectRatio="none" aria-label="Revenue trend line"><polyline points="22,124 132,105 242,117 352,82 462,95 572,48" fill="none" stroke="#159879" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />{["22,124", "132,105", "242,117", "352,82", "462,95", "572,48"].map((point) => { const [cx, cy] = point.split(","); return <circle key={point} cx={cx} cy={cy} r="4" fill="white" stroke="#159879" strokeWidth="2.5" />; })}</svg></div></div>;
}

function AlertItem({ tone, icon: Icon, title, text, tag, onClick }: { tone: string; icon: typeof CalendarDays; title: string; text: string; tag: string; onClick: () => void }) {
  return <button className="alert-item" onClick={onClick}><span className={`alert-icon alert-${tone}`}><Icon size={16} /></span><span className="alert-copy"><strong>{title}</strong><small>{text}</small></span><span className={`alert-tag alert-tag-${tone}`}>{tag}</span><ChevronRight size={15} className="alert-chevron" /></button>;
}

function stageTone(stage: ClientStage): "green" | "amber" | "blue" | "neutral" {
  if (stage === "Certified") return "green";
  if (stage === "Annual Renewal" || stage === "Audit Scheduled") return "amber";
  if (stage === "Surveillance") return "blue";
  return "neutral";
}

function PipelineView({ clients, stageFilter, setStageFilter, search, setSearch, onSelect, onAdd }: { clients: Client[]; stageFilter: string; setStageFilter: (stage: string) => void; search: string; setSearch: (query: string) => void; onSelect: (client: Client) => void; onAdd: () => void }) {
  const stageCounts = stageOptions.map((stage) => ({ stage, count: clients.filter((client) => client.stage === stage).length }));
  return (
    <>
      <div className="pipeline-summary">
        <div className="pipeline-summary-intro"><span className="mini-kicker">LIFECYCLE SNAPSHOT</span><strong>{clients.length} active client relationships</strong><span>Stay ahead of every milestone, audit and renewal.</span></div>
        {stageOptions.slice(0, 4).map((stage, index) => <button key={stage} className={`stage-snapshot ${stageFilter === stage ? "stage-snapshot-active" : ""}`} onClick={() => setStageFilter(stageFilter === stage ? "All clients" : stage)}><span className={`stage-number stage-number-${index}`}>{stageCounts.find((item) => item.stage === stage)?.count ?? 0}</span><span>{stage}</span></button>)}
      </div>
      <div className="pipeline-flow"><span>Sales Handover</span><ArrowRight size={14} /><span>Documentation & Prep</span><ArrowRight size={14} /><span>Audit Scheduled</span><ArrowRight size={14} /><span>Certified</span><ArrowRight size={14} /><span>Renewal / Surveillance</span></div>
      <section className="panel data-panel">
        <div className="table-toolbar"><div><h2>Client tracker</h2><p>{clients.length} clients shown · updated just now</p></div><div className="toolbar-actions"><label className="search-field"><Search size={15} /><input placeholder="Search clients..." value={search} onChange={(event) => setSearch(event.target.value)} /></label><label className="filter-select"><Filter size={14} /><select value={stageFilter} onChange={(event) => setStageFilter(event.target.value)}><option>All clients</option>{stageOptions.map((stage) => <option key={stage}>{stage}</option>)}</select><ChevronDown size={13} /></label><button className="button button-primary button-small" onClick={onAdd}><Plus size={15} />Add client</button></div></div>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>CLIENT</th><th>SERVICE</th><th>LIFECYCLE STAGE</th><th>NEXT MILESTONE</th><th>ANNUAL VALUE</th><th /></tr></thead><tbody>
          {clients.map((client, index) => <tr key={client.id} onClick={() => onSelect(client)} className="clickable-row"><td><div className="table-person"><Avatar initials={client.initials} tone={["mint", "blue", "amber", "rose"][index % 4] as "mint" | "blue" | "amber" | "rose"} /><span><strong>{client.company}</strong><small>{client.location} · {client.id}</small></span></div></td><td><span className="service-label">{client.service}</span></td><td><StatusPill tone={stageTone(client.stage)}>{client.stage}</StatusPill></td><td>{client.auditDate ? <span className="milestone"><CalendarDays size={14} />{new Date(client.auditDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}<em>{daysUntil(client.auditDate)} days</em></span> : client.renewalDays !== undefined ? <span className={`milestone ${client.renewalDays <= 30 ? "milestone-urgent" : ""}`}><Clock3 size={14} />{client.renewalDays} days<em>renewal alert</em></span> : <span className="muted-cell">Awaiting schedule</span>}</td><td className="value-cell">{money(client.annualValue)}<small>per year</small></td><td><button className="icon-btn row-more" aria-label={`Open ${client.company}`}><MoreHorizontal size={17} /></button></td></tr>)}
          {clients.length === 0 && <tr><td colSpan={6} className="empty-table">No clients match this stage or search.</td></tr>}
        </tbody></table></div>
        <div className="table-pagination"><span>Showing <strong>{clients.length ? 1 : 0}–{clients.length}</strong> of {clients.length} clients</span><div><button className="icon-btn" aria-label="Previous page"><ChevronLeft size={16} /></button><button className="page-current">1</button><button className="icon-btn" aria-label="Next page"><ChevronRight size={16} /></button></div></div>
      </section>
      <div className="pipeline-footer-cards"><div className="mini-insight"><span className="mini-insight-icon amber-bg"><CalendarDays size={17} /></span><div><strong>{clients.filter((client) => client.auditDate).length} audits scheduled</strong><span>Make sure documentation is audit-ready</span></div><ArrowRight size={15} /></div><div className="mini-insight"><span className="mini-insight-icon green-bg"><Activity size={17} /></span><div><strong>{clients.filter((client) => client.renewalDays !== undefined && client.renewalDays <= 60).length} renewals in next 60 days</strong><span>Proactive outreach protects recurring revenue</span></div><ArrowRight size={15} /></div></div>
    </>
  );
}

function AttendanceView({ attendance, activeTab, setActiveTab, onLateReason, onToggleExcused }: { attendance: AttendanceRecord[]; activeTab: "attendance" | "policies"; setActiveTab: (tab: "attendance" | "policies") => void; onLateReason: (record: AttendanceRecord) => void; onToggleExcused: (id: string) => void }) {
  const lateCount = attendance.filter((record) => record.lateMinutes > 0).length;
  return (
    <>
      <div className="attendance-top-cards"><div className="salām-card"><div className="salam-brand"><span className="salam-mark"><Activity size={16} /></span><span><strong>Salam</strong><small>ATTENDANCE SYNC</small></span><StatusPill tone="green">Connected</StatusPill></div><div className="sync-meta"><span><i />Last sync at 10:22 AM</span><span>Auto-sync every 5 minutes</span></div></div><div className="attendance-stat"><span className="stat-icon green-bg"><Check size={17} /></span><span><small>Checked in</small><strong>{attendance.length} <em>of {attendance.length}</em></strong></span><span className="stat-change">+1 vs yesterday</span></div><div className="attendance-stat"><span className="stat-icon amber-bg"><Clock3 size={17} /></span><span><small>Late arrivals</small><strong>{lateCount} <em>today</em></strong></span><span className="stat-change stat-alert">Review required</span></div></div>
      <div className="tab-bar"><button className={activeTab === "attendance" ? "tab-active" : ""} onClick={() => setActiveTab("attendance")}>Attendance log <span>{attendance.length}</span></button><button className={activeTab === "policies" ? "tab-active" : ""} onClick={() => setActiveTab("policies")}>HR Policies <span>4</span></button></div>
      {activeTab === "attendance" ? <section className="panel data-panel"><div className="table-toolbar"><div><h2>Today’s attendance</h2><p>Wednesday, 25 November 2026 · Shift start 10:00 AM</p></div><div className="toolbar-actions"><button className="button button-outline button-small"><CalendarDays size={14} />Today <ChevronDown size={13} /></button><button className="button button-outline button-small"><Download size={14} />Export</button></div></div><div className="table-scroll"><table className="data-table attendance-table"><thead><tr><th>EMPLOYEE</th><th>TEAM / SITE</th><th>SHIFT START</th><th>CHECK-IN</th><th>MINUTES LATE</th><th>REASON / ACTION</th></tr></thead><tbody>{attendance.map((person, index) => <tr key={person.id}><td><div className="table-person"><Avatar initials={person.initials} tone={["mint", "blue", "amber", "rose"][index % 4] as "mint" | "blue" | "amber" | "rose"} /><span><strong>{person.name}</strong><small>{person.id}</small></span></div></td><td><span className="team-cell">{person.role}<small>{person.site}</small></span></td><td><span className="shift-time">10:00 AM</span></td><td><span className={`checkin-time ${person.lateMinutes > 0 ? "late-time" : ""}`}><i />{person.checkIn}</span></td><td>{person.lateMinutes ? <span className={`late-badge ${person.excused ? "late-excused" : ""}`}>{person.excused ? "Excused" : `+${person.lateMinutes} min`}</span> : <span className="on-time-text">On time</span>}</td><td>{person.lateMinutes ? person.reason ? <div className="reason-review"><span title={person.reason}>{person.reason}</span><button className={`approve-toggle ${person.excused ? "approved" : ""}`} onClick={() => onToggleExcused(person.id)}>{person.excused ? <><Check size={12} />Excused</> : "Approve / Excuse"}</button></div> : <button className="button button-soft button-tiny" onClick={() => onLateReason(person)}>Submit late reason</button> : <span className="muted-cell">—</span>}</td></tr>)}</tbody></table></div><div className="table-pagination"><span><span className="sync-dot" /> Live from Salam desktop app</span><div><span className="last-synced">Last synced 10:22 AM</span></div></div></section> : <PolicyView />}
      <div className="policy-note"><ShieldCheck size={16} /><span><strong>Policy reminder</strong> — All team members should submit any late arrival reason before the end of their shift. Managers are notified automatically.</span><button onClick={() => setActiveTab("policies")}>View handbook <ArrowRight size={13} /></button></div>
    </>
  );
}

function PolicyView() {
  const [expanded, setExpanded] = useState("Attendance & punctuality");
  const policies = [
    { title: "Attendance & punctuality", description: "Core working hours begin at 10:00 AM UK time. Staff should notify their line manager as soon as possible if delayed. Late arrival reasons should be submitted through the Salam attendance portal before the end of the working day.", updated: "Updated 04 Nov 2026" },
    { title: "Annual leave & absence", description: "Annual leave requests should be submitted at least two weeks in advance. Unplanned absence should be reported to your manager by 9:30 AM on the first day.", updated: "Updated 15 Oct 2026" },
    { title: "Vetting & right to work", description: "All colleagues must maintain current right-to-work documentation. Roles involving client site access require in-date SIA credentials and enhanced screening.", updated: "Updated 08 Sep 2026" },
    { title: "Information security", description: "Client records and personnel data must be handled in accordance with company security policies and applicable UK data protection requirements.", updated: "Updated 22 Aug 2026" },
  ];
  return <section className="panel policy-panel"><div className="table-toolbar"><div><h2>HR Policies & handbook</h2><p>Company policies for BizGrow Holdings UK team members.</p></div><button className="button button-outline button-small"><Download size={14} />Download handbook</button></div><div className="policy-list">{policies.map((policy, index) => <div className={`policy-item ${expanded === policy.title ? "policy-item-open" : ""}`} key={policy.title}><button className="policy-toggle" onClick={() => setExpanded(expanded === policy.title ? "" : policy.title)}><span className="policy-index">0{index + 1}</span><span><strong>{policy.title}</strong><small>{policy.updated}</small></span><ChevronDown size={17} /></button>{expanded === policy.title && <p>{policy.description}</p>}</div>)}</div></section>;
}

function ImporterView({ module, setModule, sheetName, headers, rows, setRows, mapping, setMapping, issues, importedCount, onFile, fileInput, onFileChange, onImport }: { module: ImportModule; setModule: (module: ImportModule) => void; sheetName: string; headers: string[]; rows: ImportRow[]; setRows: (rows: ImportRow[]) => void; mapping: Record<string, string>; setMapping: (mapping: Record<string, string>) => void; issues: { mapped: Record<string, string>; issue: "Valid" | "Missing date" | "Duplicate" | "Missing details" }[]; importedCount: number; onFile: () => void; fileInput: React.RefObject<HTMLInputElement | null>; onFileChange: (event: ChangeEvent<HTMLInputElement>) => void; onImport: () => void }) {
  const importFieldList = importFields[module];
  const validCount = issues.filter((item) => item.issue === "Valid").length;
  const invalidCount = issues.length - validCount;
  function updateCell(rowIndex: number, header: string, value: string) {
    setRows(rows.map((row, index) => index === rowIndex ? { ...row, [header]: value } : row));
  }
  return (
    <>
      <div className="import-stepper"><div className="step step-done"><span><Check size={14} /></span><small>1. Choose data</small></div><i /><div className="step step-current"><span>2</span><small>2. Map columns</small></div><i /><div className="step"><span>3</span><small>3. Review & import</small></div></div>
      <div className="import-layout">
        <div className="import-main">
          <section className="panel importer-panel">
            <div className="import-heading"><div><span className="section-icon purple-icon"><FileSpreadsheet size={18} /></span><div><h2>Choose your dataset</h2><p>Start with a sample migration sheet or upload a CSV from your drive.</p></div></div><button className="button button-outline button-small" onClick={onFile}><Upload size={14} />Upload CSV</button><input ref={fileInput} type="file" accept=".csv,text/csv" className="sr-only" onChange={onFileChange} /></div>
            <div className="import-controls"><label>IMPORT INTO<select value={module} onChange={(event) => setModule(event.target.value as ImportModule)}><option>Clients & Audits</option><option>HR Staff/Attendance</option><option>Finance Invoices</option></select></label><div className="loaded-file"><span className="file-icon"><FileText size={17} /></span><span><strong>{sheetName}</strong><small>CSV · {rows.length} records · {headers.length} columns</small></span><span className="file-ready"><Check size={13} />Ready</span><button className="icon-btn" aria-label="Load sample dataset" onClick={() => setModule(module)}><ChevronDown size={15} /></button></div></div>
            <div className="sample-datasets"><span>TRY A SAMPLE</span>{Object.keys(sampleSheets).map((item) => <button key={item} className={module === item ? "sample-active" : ""} onClick={() => setModule(item as ImportModule)}>{item}</button>)}</div>
          </section>

          <section className="panel mapping-panel">
            <div className="table-toolbar"><div><h2>Map your columns</h2><p>We’ve matched likely columns automatically. Review before continuing.</p></div><span className="auto-map"><Sparkles size={13} />Auto-mapped</span></div>
            <div className="mapping-list">{importFieldList.map((field) => <div className="mapping-row" key={field.key}><span className="mapping-source"><FileSpreadsheet size={15} />{mapping[field.key] || "Select a column"}</span><ArrowRight size={15} className="mapping-arrow" /><span className="mapping-target"><span className="target-dot" />{field.label}</span><select aria-label={`Map ${field.label}`} value={mapping[field.key] ?? ""} onChange={(event) => setMapping({ ...mapping, [field.key]: event.target.value })}><option value="">Not mapped</option>{headers.map((header) => <option key={header}>{header}</option>)}</select></div>)}</div>
            <div className="mapping-foot"><CheckCircle2 size={15} />{Object.values(mapping).filter(Boolean).length} of {importFieldList.length} fields mapped <span>•</span> You can adjust any match above</div>
          </section>
        </div>
        <aside className="import-aside"><div className="validation-card"><div className="validation-top"><span className="validation-icon"><CheckCircle2 size={18} /></span><div><strong>Validation preview</strong><small>Review data quality before import</small></div><button className="icon-btn" aria-label="Validation information"><CircleHelp size={16} /></button></div><div className="validation-counts"><div><strong className="valid-number">{validCount}</strong><span>Ready to import</span></div><div><strong className="invalid-number">{invalidCount}</strong><span>Needs attention</span></div></div><div className="validation-progress"><span style={{ width: `${issues.length ? (validCount / issues.length) * 100 : 0}%` }} /></div><ul className="validation-checks"><li><CheckCircle2 size={14} />Required fields mapped</li><li><CheckCircle2 size={14} />Date format checked</li><li><CheckCircle2 size={14} />Duplicate records checked</li></ul></div><div className="import-help"><span className="help-icon"><ShieldCheck size={16} /></span><div><strong>Your original data stays safe</strong><p>Imports add to your workspace. Existing records are never overwritten.</p><button>Learn about importing <ArrowRight size={13} /></button></div></div><div className="import-mini-stat"><span>Import destination</span><strong><span className="destination-dot" />{module}</strong><small>BizGrow Holdings · UK Workspace</small></div></aside>
      </div>
      <section className="panel preview-panel"><div className="table-toolbar"><div><h2>Preview records</h2><p>{rows.length} rows from <strong>{sheetName}</strong> · Edit source cells before importing.</p></div><div className="preview-status"><span className="status-dot" />{validCount} valid <span className="preview-warn-dot" />{invalidCount} flagged</div></div><div className="table-scroll"><table className="data-table preview-table"><thead><tr>{importFieldList.map((field) => <th key={field.key}>{field.label.toUpperCase()}</th>)}<th>VALIDATION</th></tr></thead><tbody>{rows.map((row, index) => { const item = issues[index]; return <tr key={`${index}-${sheetName}`} className={item.issue === "Valid" ? "" : "invalid-row"}>{importFieldList.map((field) => <td key={field.key}><input aria-label={`${field.label}, row ${index + 1}`} className={item.issue === "Valid" ? "" : "invalid-cell"} value={row[mapping[field.key] ?? ""] ?? ""} onChange={(event) => mapping[field.key] && updateCell(index, mapping[field.key], event.target.value)} disabled={!mapping[field.key]} /></td>)}<td>{item.issue === "Valid" ? <StatusPill tone="green">Valid</StatusPill> : <StatusPill tone={item.issue === "Duplicate" ? "red" : "amber"}>{item.issue}</StatusPill>}</td></tr>; })}</tbody></table></div><div className="import-footer"><span>{validCount} records will be added to your <strong>{module}</strong> workspace{importedCount > 0 ? ` · ${importedCount} imported in this session` : ""}</span><button className="button button-primary" disabled={validCount === 0} onClick={onImport}><Upload size={15} />Import {validCount} records</button></div></section>
    </>
  );
}

function BridgeView({ onOpenPipeline }: { onOpenPipeline: () => void }) {
  const [period, setPeriod] = useState("This quarter");
  const deals = [
    { company: "Northgate Protection Ltd", owner: "Amelia Brooks", value: 18400, date: "21 Nov 2026", stage: "Handed to CS", initials: "NP" },
    { company: "Crown Shield Security", owner: "Liam Carter", value: 12600, date: "18 Nov 2026", stage: "Handed to CS", initials: "CS" },
    { company: "Bluehaven Risk & Security", owner: "Amelia Brooks", value: 11400, date: "14 Nov 2026", stage: "Kick-off booked", initials: "BR" },
  ];
  const milestones = [
    { title: "Sales qualification complete", detail: "Deal and client requirements recorded", status: "Complete", tone: "green" },
    { title: "Client Success handover", detail: "Scope, contacts and timeline shared with CS", status: "Complete", tone: "green" },
    { title: "Documentation & evidence", detail: "QMS evidence pack and policies in preparation", status: "In progress", tone: "amber" },
    { title: "Internal readiness review", detail: "Document control and audit readiness check", status: "Upcoming", tone: "neutral" },
    { title: "External audit & certification", detail: "Approved certification body milestone", status: "Upcoming", tone: "neutral" },
  ];
  return (
    <>
      <div className="bridge-hero"><div className="bridge-hero-copy"><span className="mini-kicker"><span className="bridge-live-dot" />CONNECTED WORKFLOW</span><h2>From first conversation<br />to certified client.</h2><p>Sales handovers flow straight into Client Success. Compliance milestones give every team a shared view of the journey.</p><button className="button button-white" onClick={onOpenPipeline}>Explore client lifecycle <ArrowRight size={15} /></button></div><div className="bridge-flow-visual"><div className="bridge-node"><span className="bridge-node-icon sales-node"><BriefcaseBusiness size={19} /></span><strong>Sales</strong><small>Qualified deal</small></div><span className="bridge-connector"><i /></span><div className="bridge-node bridge-node-current"><span className="bridge-node-icon cs-node"><Users size={19} /></span><strong>Client Success</strong><small>Handover complete</small></div><span className="bridge-connector"><i /></span><div className="bridge-node"><span className="bridge-node-icon qms-node"><ShieldCheck size={19} /></span><strong>Compliance</strong><small>QMS milestones</small></div></div></div>
      <div className="bridge-stats"><div><span className="bridge-stat-icon purple-icon"><ArrowRight size={17} /></span><span><small>Deals converted to CS</small><strong>18 <em>this quarter</em></strong><i>+22% vs last quarter</i></span></div><div><span className="bridge-stat-icon green-bg"><Users size={17} /></span><span><small>Handover completion</small><strong>96% <em>within 48 hrs</em></strong><i>Team target: 90%</i></span></div><div><span className="bridge-stat-icon amber-bg"><FileCheck2 size={17} /></span><span><small>Active QMS journeys</small><strong>12 <em>in progress</em></strong><i>4 milestones due this month</i></span></div><label className="period-picker"><span>Period</span><select value={period} onChange={(event) => setPeriod(event.target.value)}><option>This quarter</option><option>Last quarter</option><option>This year</option></select><ChevronDown size={13} /></label></div>
      <div className="bridge-content-grid"><section className="panel data-panel"><div className="table-toolbar"><div><h2>Recent sales handovers</h2><p>Converted opportunities shared with Client Success</p></div><button className="text-button">Sales dashboard <ArrowRight size={14} /></button></div><div className="table-scroll"><table className="data-table"><thead><tr><th>CLIENT</th><th>DEAL OWNER</th><th>CONTRACT VALUE</th><th>CONVERTED</th><th>HANDOVER</th></tr></thead><tbody>{deals.map((deal, index) => <tr key={deal.company}><td><div className="table-person"><Avatar initials={deal.initials} tone={["mint", "blue", "amber"][index] as "mint" | "blue" | "amber"} /><span><strong>{deal.company}</strong><small>New ACS engagement</small></span></div></td><td>{deal.owner}</td><td className="value-cell">{money(deal.value)}<small>annual</small></td><td>{deal.date}</td><td><StatusPill tone={index === 2 ? "blue" : "green"}>{deal.stage}</StatusPill></td></tr>)}</tbody></table></div></section><section className="panel qms-panel"><div className="qms-title"><div><span className="section-icon green-bg"><ShieldCheck size={18} /></span><span><h2>Compliance · QMS status</h2><p>Read-only milestone tracker</p></span></div><span className="read-only-badge">READ ONLY</span></div><div className="qms-progress"><span>Overall readiness</span><strong>68%</strong><div><i /></div></div><div className="milestone-list">{milestones.map((milestone, index) => <div className="qms-milestone" key={milestone.title}><span className={`milestone-check milestone-${milestone.tone}`}>{milestone.tone === "green" ? <Check size={12} /> : index + 1}</span><span><strong>{milestone.title}</strong><small>{milestone.detail}</small></span><StatusPill tone={milestone.tone as "green" | "amber" | "neutral"}>{milestone.status}</StatusPill></div>)}</div><div className="qms-footer"><ShieldCheck size={14} />QMS records are maintained by your Compliance team.</div></section></div>
    </>
  );
}

function FinanceView({ invoices, attendance }: { invoices: Invoice[]; attendance: AttendanceRecord[] }) {
  const [filter, setFilter] = useState("All invoices");
  const filteredInvoices = invoices.filter((invoice) => filter === "All invoices" || invoice.status === filter);
  const statusTone = (status: Invoice["status"]): "green" | "amber" | "red" => status === "Paid" ? "green" : status === "Pending" ? "amber" : "red";
  return (
    <>
      <div className="finance-kpis"><div className="finance-kpi"><span className="finance-kpi-icon green-bg"><Wallet size={17} /></span><span><small>Revenue collected · Nov</small><strong>£84,250</strong><em><ArrowUpRight size={13} />12.8% from October</em></span></div><div className="finance-kpi"><span className="finance-kpi-icon amber-bg"><Clock3 size={17} /></span><span><small>Outstanding invoices</small><strong>{money(invoices.filter((invoice) => invoice.status !== "Paid").reduce((sum, invoice) => sum + invoice.amount, 0))}</strong><em className="finance-muted">{invoices.filter((invoice) => invoice.status !== "Paid").length} invoices to follow up</em></span></div><div className="finance-kpi"><span className="finance-kpi-icon rose-bg"><ArrowDownRight size={17} /></span><span><small>Overdue</small><strong>{money(invoices.filter((invoice) => invoice.status === "Overdue").reduce((sum, invoice) => sum + invoice.amount, 0))}</strong><em className="finance-alert">1 invoice · 6 days overdue</em></span></div><div className="finance-kpi"><span className="finance-kpi-icon blue-bg"><Users size={17} /></span><span><small>Payroll preview · Nov</small><strong>£31,460</strong><em className="finance-muted">Based on {attendance.length} staff records</em></span></div></div>
      <section className="panel data-panel"><div className="table-toolbar"><div><h2>Client invoices</h2><p>Billing currency: GBP (£) · November 2026</p></div><div className="toolbar-actions"><label className="filter-select"><Filter size={14} /><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>All invoices</option><option>Paid</option><option>Pending</option><option>Overdue</option></select><ChevronDown size={13} /></label><button className="button button-primary button-small"><Plus size={14} />New invoice</button></div></div><div className="table-scroll"><table className="data-table invoices-table"><thead><tr><th>INVOICE</th><th>CLIENT</th><th>ISSUE DATE</th><th>DUE DATE</th><th>AMOUNT (GBP)</th><th>STATUS</th><th /></tr></thead><tbody>{filteredInvoices.map((invoice, index) => <tr key={invoice.id}><td><strong className="invoice-number">{invoice.id}</strong></td><td><div className="table-person compact"><Avatar initials={initialsFrom(invoice.client)} tone={["mint", "blue", "amber", "rose"][index % 4] as "mint" | "blue" | "amber" | "rose"} /><span><strong>{invoice.client}</strong></span></div></td><td>{invoice.issueDate}</td><td className={invoice.status === "Overdue" ? "late-time" : ""}>{invoice.dueDate}</td><td className="amount-cell">{money(invoice.amount)}</td><td><StatusPill tone={statusTone(invoice.status)}>{invoice.status}</StatusPill></td><td><button className="icon-btn row-more" aria-label={`Options for ${invoice.id}`}><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table>{filteredInvoices.length === 0 && <div className="empty-table">No invoices in this category.</div>}</div><div className="table-pagination"><span>Showing {filteredInvoices.length} of {invoices.length} invoices</span><div><button className="icon-btn" aria-label="Previous page"><ChevronLeft size={16} /></button><button className="page-current">1</button><button className="icon-btn" aria-label="Next page"><ChevronRight size={16} /></button></div></div></section>
      <section className="panel payroll-panel"><div className="payroll-header"><div><span className="section-icon blue-bg"><Users size={17} /></span><div><h2>Monthly payroll preview</h2><p>Attendance-linked estimate · November 2026</p></div></div><button className="button button-outline button-small"><Download size={14} />Export payroll</button></div><div className="payroll-overview"><div><span>Base payroll</span><strong>£32,100.00</strong></div><div><span>Attendance adjustments</span><strong className="deduction">− £640.00</strong></div><div><span>Estimated payroll total</span><strong className="payroll-total">£31,460.00</strong></div><div className="payroll-caption"><Clock3 size={14} />2 late arrivals pending HR review</div></div><div className="payroll-disclaimer"><CircleHelp size={14} />Preview only — final payroll should be confirmed by Finance before processing.</div></section>
    </>
  );
}

function ClientDrawer({ client, onClose }: { client: Client; onClose: () => void }) {
  return <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><aside className="client-drawer"><div className="drawer-header"><span className="eyebrow">CLIENT RECORD · {client.id}</span><button className="icon-btn" aria-label="Close client details" onClick={onClose}><X size={19} /></button></div><div className="drawer-client-heading"><Avatar initials={client.initials} tone="mint" /><div><h2>{client.company}</h2><span>{client.location} · United Kingdom</span></div><StatusPill tone={stageTone(client.stage)}>{client.stage}</StatusPill></div><div className="drawer-value"><span>Annual contract value</span><strong>{money(client.annualValue)}</strong><small>Recurring · GBP</small></div><div className="drawer-section"><h3>Lifecycle progress</h3><div className="drawer-timeline">{stageOptions.slice(0, 4).map((stage, index) => <div className={`timeline-step ${stage === client.stage ? "timeline-current" : index < stageOptions.indexOf(client.stage) ? "timeline-complete" : ""}`} key={stage}><span>{index < stageOptions.indexOf(client.stage) ? <Check size={11} /> : index + 1}</span><div><strong>{stage}</strong>{stage === client.stage && <small>Current stage</small>}</div></div>)}</div></div><div className="drawer-section"><h3>Next milestone</h3><div className="drawer-milestone"><CalendarDays size={17} /><div><strong>{client.auditDate ? "ACS audit" : "Renewal / surveillance check"}</strong><span>{client.auditDate ? new Date(client.auditDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : `${client.renewalDays ?? "To be confirmed"} days`}</span></div><StatusPill tone="amber">{client.auditDate ? `${daysUntil(client.auditDate)} days` : "Upcoming"}</StatusPill></div></div><div className="drawer-section"><h3>Primary contact</h3><div className="drawer-contact"><Avatar initials={initialsFrom(client.contact)} tone="blue" /><div><strong>{client.contact}</strong><a href={`mailto:${client.email}`}>{client.email}</a></div></div></div><div className="drawer-section"><h3>Services in scope</h3><div className="drawer-service">{client.service.split(" · ").map((service) => <span key={service}><ShieldCheck size={14} />{service}</span>)}</div></div><div className="drawer-footer"><button className="button button-outline" onClick={onClose}>Close</button><button className="button button-primary" onClick={() => window.alert(`Client record for ${client.company} is ready to edit.`)}>Open full record <ArrowRight size={14} /></button></div></aside></div>;
}

function LateReasonModal({ record, reason, setReason, onClose, onSubmit }: { record: AttendanceRecord; reason: string; setReason: (reason: string) => void; onClose: () => void; onSubmit: () => void }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="late-modal" role="dialog" aria-modal="true" aria-labelledby="late-modal-title"><button className="icon-btn modal-close" aria-label="Close" onClick={onClose}><X size={18} /></button><div className="modal-icon amber-bg"><Clock3 size={20} /></div><span className="eyebrow">SALAM ATTENDANCE</span><h2 id="late-modal-title">Submit a late reason</h2><p>Let HR know why you checked in after the 10:00 AM shift start.</p><div className="modal-record"><Avatar initials={record.initials} tone="blue" /><span><strong>{record.name}</strong><small>Checked in at {record.checkIn} · {record.lateMinutes} minutes late</small></span></div><label className="reason-label">Reason for late arrival<textarea autoFocus value={reason} onChange={(event) => setReason(event.target.value)} placeholder="For example, train delay on the Northern line..." rows={4} /></label><div className="modal-actions"><button className="button button-outline" onClick={onClose}>Cancel</button><button className="button button-primary" onClick={onSubmit}><Check size={15} />Submit to HR</button></div><div className="modal-privacy"><ShieldCheck size={14} />Only your HR team and line manager can view this reason.</div></section></div>;
}
