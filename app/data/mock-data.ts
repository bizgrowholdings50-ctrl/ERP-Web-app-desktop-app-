export type ClientStage =
  | "Sales Handover"
  | "Documentation & Prep"
  | "Audit Scheduled"
  | "Certified"
  | "Annual Renewal"
  | "Surveillance";

export type Client = {
  id: string;
  company: string;
  initials: string;
  location: string;
  contact: string;
  email: string;
  stage: ClientStage;
  auditDate?: string;
  renewalDays?: number;
  annualValue: number;
  service: string;
};

export type AttendanceRecord = {
  id: string;
  name: string;
  initials: string;
  role: string;
  site: string;
  checkIn: string;
  lateMinutes: number;
  reason?: string;
  excused: boolean;
};

export type Invoice = {
  id: string;
  client: string;
  amount: number;
  issueDate: string;
  dueDate: string;
  status: "Paid" | "Pending" | "Overdue";
};

export const initialClients: Client[] = [
  { id: "BG-1048", company: "Northgate Protection Ltd", initials: "NP", location: "Manchester", contact: "Aisha Rahman", email: "aisha@northgateprotection.co.uk", stage: "Audit Scheduled", auditDate: "2026-12-03", annualValue: 18400, service: "SIA ACS · ISO 9001" },
  { id: "BG-1047", company: "Crown Shield Security", initials: "CS", location: "London", contact: "Daniel Foster", email: "daniel@crownshield.co.uk", stage: "Documentation & Prep", annualValue: 12600, service: "SIA ACS · Vetting" },
  { id: "BG-1046", company: "Pinnacle Event Services", initials: "PE", location: "Birmingham", contact: "Mariam Hussain", email: "mariam@pinnacleevents.co.uk", stage: "Annual Renewal", renewalDays: 24, annualValue: 21800, service: "SIA ACS · ISO 45001" },
  { id: "BG-1045", company: "Meridian Facilities Group", initials: "MF", location: "Leeds", contact: "Oliver Grant", email: "oliver@meridianfacilities.co.uk", stage: "Certified", renewalDays: 78, annualValue: 15200, service: "SIA ACS · ISO 9001" },
  { id: "BG-1044", company: "Sentinel Concierge Ltd", initials: "SC", location: "Bristol", contact: "Zara Malik", email: "zara@sentinelconcierge.co.uk", stage: "Surveillance", renewalDays: 52, annualValue: 9800, service: "SIA ACS · ISO 14001" },
  { id: "BG-1043", company: "Atlas Security Partners", initials: "AS", location: "Glasgow", contact: "Callum Reid", email: "callum@atlassecurity.co.uk", stage: "Audit Scheduled", auditDate: "2026-12-11", annualValue: 27600, service: "SIA ACS · ISO 9001" },
  { id: "BG-1042", company: "Bluehaven Risk & Security", initials: "BR", location: "Nottingham", contact: "Imran Shah", email: "imran@bluehavenrisk.co.uk", stage: "Sales Handover", annualValue: 11400, service: "SIA ACS" },
  { id: "BG-1041", company: "Westbridge Security Ltd", initials: "WS", location: "Cardiff", contact: "Bethan Price", email: "bethan@westbridge.co.uk", stage: "Annual Renewal", renewalDays: 12, annualValue: 16800, service: "SIA ACS · Vetting" },
  { id: "BG-1040", company: "Oakwell Security Services", initials: "OS", location: "Liverpool", contact: "Peter Osei", email: "peter@oakwellsecurity.co.uk", stage: "Certified", renewalDays: 143, annualValue: 13200, service: "SIA ACS · ISO 9001" },
];

export const initialAttendance: AttendanceRecord[] = [
  { id: "ST-021", name: "Fatima Noor", initials: "FN", role: "Compliance Officer", site: "Manchester Office", checkIn: "09:56 AM", lateMinutes: 0, excused: false },
  { id: "ST-014", name: "James Whitfield", initials: "JW", role: "Lead Auditor", site: "London Office", checkIn: "10:08 AM", lateMinutes: 8, excused: false },
  { id: "ST-033", name: "Sana Iqbal", initials: "SI", role: "HR Coordinator", site: "Manchester Office", checkIn: "09:48 AM", lateMinutes: 0, excused: false },
  { id: "ST-009", name: "Mohammed Khan", initials: "MK", role: "Vetting Analyst", site: "Birmingham Office", checkIn: "10:21 AM", lateMinutes: 21, excused: false },
  { id: "ST-018", name: "Eleanor Price", initials: "EP", role: "Client Success", site: "Remote · Bristol", checkIn: "09:59 AM", lateMinutes: 0, excused: false },
];

export const initialInvoices: Invoice[] = [
  { id: "INV-2026-084", client: "Northgate Protection Ltd", amount: 4600, issueDate: "04 Nov 2026", dueDate: "04 Dec 2026", status: "Pending" },
  { id: "INV-2026-083", client: "Crown Shield Security", amount: 3150, issueDate: "01 Nov 2026", dueDate: "01 Dec 2026", status: "Pending" },
  { id: "INV-2026-079", client: "Pinnacle Event Services", amount: 5450, issueDate: "20 Oct 2026", dueDate: "19 Nov 2026", status: "Overdue" },
  { id: "INV-2026-076", client: "Meridian Facilities Group", amount: 3800, issueDate: "14 Oct 2026", dueDate: "13 Nov 2026", status: "Paid" },
];

export const stageOptions: ClientStage[] = [
  "Sales Handover",
  "Documentation & Prep",
  "Audit Scheduled",
  "Certified",
  "Annual Renewal",
  "Surveillance",
];

export const roles = [
  "Sir Javed — Executive Admin",
  "HR Manager",
  "CS Team",
  "Sales",
  "Finance",
];

export type ImportModule = "Clients & Audits" | "HR Staff/Attendance" | "Finance Invoices";

export const sampleSheets: Record<ImportModule, { name: string; headers: string[]; rows: string[][] }> = {
  "Clients & Audits": {
    name: "acs_client_migration.csv",
    headers: ["Client Name", "Current Stage", "Audit Date", "Annual Value"],
    rows: [
      ["Harbour Secure UK Ltd", "Documentation & Prep", "2026-12-18", "14200"],
      ["Redwood Guarding Group", "Audit Scheduled", "2026-12-21", "19600"],
      ["Northgate Protection Ltd", "Certified", "2026-12-02", "18400"],
      ["Keystone Event Security", "Audit Scheduled", "", "11800"],
    ],
  },
  "HR Staff/Attendance": {
    name: "staff_attendance_nov.csv",
    headers: ["Employee Name", "Position", "Check-in", "Shift Date"],
    rows: [
      ["Laila Ahmed", "Vetting Analyst", "10:04 AM", "2026-11-25"],
      ["Tom Bradley", "Auditor", "09:52 AM", "2026-11-25"],
      ["Sana Iqbal", "HR Coordinator", "10:11 AM", ""],
      ["Farah Siddiqui", "Client Success", "09:58 AM", "2026-11-25"],
    ],
  },
  "Finance Invoices": {
    name: "q4_invoices_legacy.csv",
    headers: ["Invoice No.", "Client", "Amount GBP", "Due Date"],
    rows: [
      ["INV-2026-091", "Atlas Security Partners", "6900", "2026-12-05"],
      ["INV-2026-092", "Bluehaven Risk & Security", "2850", "2026-12-12"],
      ["INV-2026-079", "Pinnacle Event Services", "5450", "2026-11-19"],
      ["INV-2026-093", "Westbridge Security Ltd", "4200", ""],
    ],
  },
};

export const importFields: Record<ImportModule, { key: string; label: string }[]> = {
  "Clients & Audits": [
    { key: "company", label: "Client name" },
    { key: "stage", label: "Lifecycle stage" },
    { key: "auditDate", label: "Audit date" },
    { key: "annualValue", label: "Annual value (£)" },
  ],
  "HR Staff/Attendance": [
    { key: "name", label: "Employee name" },
    { key: "role", label: "Job title" },
    { key: "checkIn", label: "Check-in time" },
    { key: "date", label: "Shift date" },
  ],
  "Finance Invoices": [
    { key: "invoice", label: "Invoice number" },
    { key: "client", label: "Client" },
    { key: "amount", label: "Amount (£)" },
    { key: "dueDate", label: "Due date" },
  ],
};
