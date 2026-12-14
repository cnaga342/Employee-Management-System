import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  CircleHelp,
  Clock3,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";

const API = "/api";
let csrfToken = "";
const emptyEmployee = {
  fullName: "",
  email: "",
  jobTitle: "",
  department: "",
  location: "",
  employmentType: "Full-time",
  status: "ACTIVE",
  dateJoined: new Date().toISOString().slice(0, 10),
};

async function request(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  if (["POST", "PUT", "DELETE"].includes(method)) {
    const csrfResponse = await fetch(`${API}/auth/csrf`, { credentials: "include" });
    if (!csrfResponse.ok) throw new Error("Could not establish a secure session.");
    csrfToken = (await csrfResponse.json()).token;
  }
  const response = await fetch(`${API}${path}`, {
    credentials: "include",
    ...options,
    headers: {
      ...(csrfToken && ["POST", "PUT", "DELETE"].includes(method)
        ? { "X-XSRF-TOKEN": csrfToken }
        : {}),
      ...(options.body instanceof URLSearchParams
        ? { "Content-Type": "application/x-www-form-urlencoded" }
        : options.body
          ? { "Content-Type": "application/json" }
          : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    let message = await response.text();
    try {
      message = JSON.parse(message).message || message;
    } catch {
      // Keep plain-text server errors readable.
    }
    throw new Error(message || `Request failed (${response.status})`);
  }
  if (response.status === 204) return null;
  return response.json();
}

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

function formatStatus(status) {
  return (
    {
      ACTIVE: "Active",
      ONBOARDING: "Onboarding",
      ON_LEAVE: "On leave",
      RESIGNED: "Resigned",
    }[status] ?? status
  );
}

function Avatar({ name, color = "purple", small = false }) {
  return (
    <span className={`avatar avatar-${color}${small ? " avatar-small" : ""}`}>
      {initials(name)}
    </span>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [selectedPage, setSelectedPage] = useState("Dashboard");
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("All departments");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState("");

  const loadEmployees = useCallback(async () => {
    setLoadError("");
    try {
      const data = await request("/employees");
      setEmployees(data);
    } catch (error) {
      setLoadError(error.message);
    }
  }, []);

  useEffect(() => {
    request("/auth/me")
      .then(async (profile) => {
        setUser(profile);
        if (profile.role === "ADMIN") await loadEmployees();
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [loadEmployees]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const departments = useMemo(
    () => [...new Set(employees.map((employee) => employee.department).filter(Boolean))].sort(),
    [employees],
  );
  const filteredEmployees = useMemo(() => {
    const term = query.trim().toLowerCase();
    return employees.filter((employee) => {
      const matchesSearch =
        !term ||
        [employee.fullName, employee.email, employee.jobTitle, employee.department]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term));
      const matchesDepartment =
        department === "All departments" || employee.department === department;
      const matchesStatus =
        statusFilter === "All statuses" || formatStatus(employee.status) === statusFilter;
      return matchesSearch && matchesDepartment && matchesStatus;
    });
  }, [department, employees, query, statusFilter]);

  const activeCount = employees.filter((person) => person.status === "ACTIVE").length;
  const newThisMonth = employees.filter((person) => {
    if (!person.dateJoined) return false;
    const joined = new Date(`${person.dateJoined}T00:00:00`);
    const now = new Date();
    return joined.getMonth() === now.getMonth() && joined.getFullYear() === now.getFullYear();
  }).length;
  const onLeaveCount = employees.filter((person) => person.status === "ON_LEAVE").length;
  const onboardingCount = employees.filter((person) => person.status === "ONBOARDING").length;

  async function handleLogin(values) {
    const body = new URLSearchParams({ email: values.email, password: values.password });
    await request("/auth/login", { method: "POST", body });
    const profile = await request("/auth/me");
    setUser(profile);
    if (profile.role === "ADMIN") await loadEmployees();
    else setEmployees([]);
  }

  async function handleRegister(values) {
    await request("/auth/register", {
      method: "POST",
      body: JSON.stringify(values),
    });
    await handleLogin(values);
  }

  async function handleLogout() {
    try {
      await request("/auth/logout", { method: "POST" });
    } finally {
      csrfToken = "";
      setUser(null);
      setEmployees([]);
    }
  }

  async function saveEmployee(values) {
    const editing = modal?.employee;
    const path = editing ? `/employees/${editing.id}` : "/employees";
    await request(path, {
      method: editing ? "PUT" : "POST",
      body: JSON.stringify(values),
    });
    await loadEmployees();
    setModal(null);
    setToast(editing ? "Employee details updated" : "Employee added to your team");
  }

  async function removeEmployee(employee) {
    if (!window.confirm(`Remove ${employee.fullName} from the team?`)) return;
    try {
      await request(`/employees/${employee.id}`, { method: "DELETE" });
      setEmployees((current) => current.filter((person) => person.id !== employee.id));
      setToast(`${employee.fullName} was removed`);
    } catch (error) {
      setToast(error.message);
    }
  }

  if (loading) {
    return (
      <main className="loading-screen">
        <span className="brand-mark">✦</span>
        <span>Getting your workspace ready…</span>
      </main>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        mode={authMode}
        onModeChange={setAuthMode}
        onLogin={handleLogin}
        onRegister={handleRegister}
      />
    );
  }

  const isAdmin = user.role === "ADMIN";

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="mobile-backdrop" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar${sidebarOpen ? " sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark">✦</span>
          <span>Innowise</span>
          <button className="icon-button sidebar-close" aria-label="Close menu" onClick={() => setSidebarOpen(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="profile-block">
          <div className="profile-avatar-wrap">
            <Avatar name={user.fullName} />
            <span className="online-dot" />
          </div>
          <div className="profile-name">Hello, {user.fullName.split(" ")[0]}</div>
          <div className="profile-email">{user.email}</div>
        </div>
        <nav className="nav-list" aria-label="Main navigation">
          <span className="nav-label">WORKSPACE</span>
          <NavItem icon={<LayoutDashboard />} label="Dashboard" active={selectedPage === "Dashboard"} onClick={() => setSelectedPage("Dashboard")} />
          <NavItem icon={<ChartNoAxesCombined />} label="Statistics" active={selectedPage === "Statistics"} onClick={() => setSelectedPage("Statistics")} />
          <NavItem icon={<UsersRound />} label="Employees" active={selectedPage === "Employees"} onClick={() => setSelectedPage("Employees")} />
          <NavItem icon={<BriefcaseBusiness />} label="Payroll" active={selectedPage === "Payroll"} onClick={() => setSelectedPage("Payroll")} />
          <NavItem icon={<CalendarDays />} label="Calendar" active={selectedPage === "Calendar"} onClick={() => setSelectedPage("Calendar")} />
          <NavItem icon={<FileText />} label="Reports" active={selectedPage === "Reports"} onClick={() => setSelectedPage("Reports")} />
        </nav>
        <div className="sidebar-bottom">
          <NavItem icon={<CircleHelp />} label="Help & support" onClick={() => setToast("Contact your workspace administrator for help")} />
          <NavItem icon={<Settings />} label="Settings" onClick={() => setToast("Workspace settings are coming soon")} />
          <button className="nav-item signout-link" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-button" aria-label="Open menu" onClick={() => setSidebarOpen(true)}>
              <Menu size={20} />
            </button>
            <div className="breadcrumb">Workspace <span>/</span> <b>{selectedPage}</b></div>
          </div>
          <div className="topbar-actions">
            <span className="today-label">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</span>
            <button className="icon-button" aria-label="Search employees" onClick={() => document.getElementById("employee-search")?.focus()}><Search size={19} /></button>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setToast("You're all caught up")}><Bell size={19} /><i /></button>
            <Avatar name={user.fullName} small />
          </div>
        </header>

        <div className="content">
          <section className="page-heading">
            <div>
              <div className="eyebrow">PEOPLE OVERVIEW</div>
              <h1>{selectedPage === "Dashboard" ? "Your team, at a glance" : selectedPage}</h1>
              <p>A little more insight into the people who make it all happen.</p>
            </div>
            <div className="heading-actions">
              <button className="button button-quiet" onClick={() => setToast("Your report is being prepared")}>
                <FileText size={16} /> Export report
              </button>
              {isAdmin && (
                <button className="button button-primary" onClick={() => setModal({ employee: null })}>
                  <Plus size={17} /> Add employee
                </button>
              )}
            </div>
          </section>

          {!isAdmin ? (
            <section className="employee-self-card">
              <div className="self-card-icon"><UserRound size={22} /></div>
              <div>
                <h2>Welcome to your workspace</h2>
                <p>You’re signed in as an employee. Your profile is ready, and your administrator manages the team directory.</p>
                <span className="role-tag">EMPLOYEE ACCOUNT</span>
              </div>
            </section>
          ) : (
            <>
              {loadError && <div className="error-banner" role="alert">{loadError} <button onClick={loadEmployees}>Try again</button></div>}
              <section className="stats-grid" aria-label="Employee statistics">
                <StatCard label="Total employees" value={employees.length} change="+8.2%" icon={<UsersRound />} color="violet" note="vs last month" />
                <StatCard label="New this month" value={newThisMonth} change="+2.4%" icon={<UserRound />} color="teal" note="welcome aboard" />
                <StatCard label="On leave" value={onLeaveCount} change={onboardingCount ? `${onboardingCount} joining` : "All accounted for"} icon={<CalendarDays />} color="coral" note="team availability" />
                <div className="stat-card stat-card-highlight">
                  <div className="stat-top"><span className="stat-label">Active team members</span><MoreHorizontal size={19} /></div>
                  <div className="stat-value">{activeCount}<span className="stat-unit"> people</span></div>
                  <div className="mini-progress"><span style={{ width: `${employees.length ? (activeCount / employees.length) * 100 : 0}%` }} /></div>
                  <div className="stat-foot"><span>{employees.length ? Math.round((activeCount / employees.length) * 100) : 0}% of your team is active</span><span className="positive">Looking good</span></div>
                </div>
              </section>

              <section className="dashboard-grid">
                <div className="panel trend-panel">
                  <div className="panel-heading">
                    <div><div className="eyebrow">PEOPLE & CULTURE</div><h2>Team growth</h2></div>
                    <button className="select-button" onClick={() => setToast("Showing this year")} >This year <ChevronDown size={14} /></button>
                  </div>
                  <div className="chart-legend">
                    <span><i className="legend-dot violet-dot" /> Team size <b>{employees.length}</b></span>
                    <span><i className="legend-dot teal-dot" /> Active <b>{activeCount}</b></span>
                  </div>
                  <div className="chart-wrap" role="img" aria-label="Team size and active employees chart">
                    <div className="chart-y-labels"><span>20</span><span>15</span><span>10</span><span>5</span><span>0</span></div>
                    <svg className="line-chart" viewBox="0 0 760 205" preserveAspectRatio="none" aria-hidden="true">
                      <defs>
                        <linearGradient id="growthFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#8870f7" stopOpacity=".18" /><stop offset="100%" stopColor="#8870f7" stopOpacity="0" /></linearGradient>
                      </defs>
                      {[15, 55, 95, 135, 175].map((y) => <line key={y} x1="0" x2="760" y1={y} y2={y} className="chart-gridline" />)}
                      <path d="M0 148 C45 132 55 142 91 127 S154 118 188 130 S250 88 286 106 S348 115 380 92 S445 100 475 77 S536 85 570 67 S635 81 665 53 S726 60 760 35 L760 190 L0 190 Z" fill="url(#growthFill)" />
                      <path d="M0 148 C45 132 55 142 91 127 S154 118 188 130 S250 88 286 106 S348 115 380 92 S445 100 475 77 S536 85 570 67 S635 81 665 53 S726 60 760 35" className="chart-line chart-line-violet" />
                      <path d="M0 166 C48 158 57 170 95 158 S148 151 190 161 S245 137 286 148 S342 157 380 133 S440 146 475 128 S532 137 570 115 S635 132 665 105 S725 118 760 88" className="chart-line chart-line-teal" />
                      {[0, 126, 253, 380, 506, 633, 760].map((x, i) => <text key={x} x={x} y="203" className="chart-x-label">{["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"][i]}</text>)}
                      <circle cx="380" cy="92" r="5" className="chart-point-violet" /><circle cx="380" cy="133" r="4" className="chart-point-teal" />
                    </svg>
                  </div>
                  <div className="chart-footer"><span><span className="tiny-trend"><ArrowUpRight size={13} /></span> Steady growth over the last 6 months</span><span className="chart-footnote">Updated just now</span></div>
                </div>

                <div className="panel culture-panel">
                  <div className="panel-heading"><div><div className="eyebrow">A HEALTHY BALANCE</div><h2>Team composition</h2></div><button className="icon-button subtle-icon" aria-label="More team composition options" onClick={() => setToast("Team composition details")}><MoreHorizontal size={19} /></button></div>
                  <div className="satisfaction-highlight">
                    <span className="satisfaction-icon"><Clock3 size={17} /></span>
                    <div><strong>{activeCount}</strong><span>active colleagues</span></div>
                    <span className="satisfaction-pill"><ArrowUpRight size={13} /> {employees.length ? Math.round((activeCount / employees.length) * 100) : 0}%</span>
                  </div>
                  <div className="composition-title">By employment type</div>
                  <div className="composition-bar">
                    {employmentShare(employees, "Full-time") > 0 && <span className="bar-violet" style={{ width: `${employmentShare(employees, "Full-time")}%` }} />}
                    {employmentShare(employees, "Part-time") > 0 && <span className="bar-teal" style={{ width: `${employmentShare(employees, "Part-time")}%` }} />}
                    {employmentShare(employees, "Contract") > 0 && <span className="bar-coral" style={{ width: `${employmentShare(employees, "Contract")}%` }} />}
                    {employees.length === 0 && <span className="bar-empty" />}
                  </div>
                  <div className="composition-legend">
                    <span><i className="legend-dot violet-dot" /> Full-time <b>{employees.filter((item) => item.employmentType === "Full-time").length}</b></span>
                    <span><i className="legend-dot teal-dot" /> Part-time <b>{employees.filter((item) => item.employmentType === "Part-time").length}</b></span>
                    <span><i className="legend-dot coral-dot" /> Contract <b>{employees.filter((item) => item.employmentType === "Contract").length}</b></span>
                  </div>
                  <div className="culture-note"><span className="note-spark">✦</span> A diverse team is a stronger team.</div>
                </div>
              </section>

              <section className="directory-panel panel">
                <div className="directory-heading">
                  <div>
                    <div className="eyebrow">YOUR PEOPLE</div>
                    <h2>Employee directory <span className="count-badge">{employees.length}</span></h2>
                  </div>
                  <div className="directory-tools">
                    <div className="search-field">
                      <Search size={16} />
                      <input id="employee-search" type="search" placeholder="Search people…" value={query} onChange={(event) => setQuery(event.target.value)} />
                      {query && <button aria-label="Clear search" onClick={() => setQuery("")}><X size={14} /></button>}
                    </div>
                    <div className="filter-wrap">
                      <button className={`button button-filter${filtersOpen ? " is-active" : ""}`} onClick={() => setFiltersOpen(!filtersOpen)}>
                        <SlidersHorizontal size={15} /> Filters {(department !== "All departments" || statusFilter !== "All statuses") && <i className="filter-indicator" />}
                      </button>
                      {filtersOpen && (
                        <div className="filter-popover">
                          <label>Department<select value={department} onChange={(event) => setDepartment(event.target.value)}><option>All departments</option>{departments.map((item) => <option key={item}>{item}</option>)}</select></label>
                          <label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All statuses</option>{["Active", "Onboarding", "On leave", "Resigned"].map((item) => <option key={item}>{item}</option>)}</select></label>
                          <button className="clear-filters" onClick={() => { setDepartment("All departments"); setStatusFilter("All statuses"); }}>Clear filters</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead><tr><th>EMPLOYEE</th><th>ROLE</th><th>DEPARTMENT</th><th>LOCATION</th><th>STATUS</th><th><span className="sr-only">Actions</span></th></tr></thead>
                    <tbody>
                      {filteredEmployees.map((employee, index) => (
                        <tr key={employee.id}>
                          <td><div className="employee-cell"><Avatar name={employee.fullName} color={["purple", "teal", "coral", "blue", "green"][index % 5]} small /><div><strong>{employee.fullName}</strong><span>{employee.email}</span></div></div></td>
                          <td><span className="role-cell">{employee.jobTitle || "—"}</span><span className="mobile-meta">{employee.department}</span></td>
                          <td>{employee.department || "—"}</td>
                          <td>{employee.location || "—"}</td>
                          <td><StatusBadge status={employee.status} /></td>
                          <td><div className="row-actions"><button className="icon-button row-action" aria-label={`Edit ${employee.fullName}`} onClick={() => setModal({ employee })}><Settings size={15} /></button><button className="icon-button row-action delete-action" aria-label={`Remove ${employee.fullName}`} onClick={() => removeEmployee(employee)}><X size={16} /></button></div></td>
                        </tr>
                      ))}
                      {filteredEmployees.length === 0 && <tr><td className="empty-table" colSpan="6"><div className="empty-icon"><UsersRound size={20} /></div><strong>{employees.length ? "No people match those filters" : "Your directory is ready for its first teammate"}</strong><span>{employees.length ? "Try a different search or clear the filters." : "Add a team member to get started."}</span>{!employees.length && <button className="button button-primary" onClick={() => setModal({ employee: null })}><Plus size={16} /> Add first employee</button>}</td></tr>}
                    </tbody>
                  </table>
                </div>
                <div className="directory-footer"><span>Showing <b>{filteredEmployees.length}</b> of <b>{employees.length}</b> team members</span><span className="privacy-note"><span className="privacy-dot" /> Team data is private to your workspace</span></div>
              </section>
              <div className="page-footer"><span>Made for teams that care about people.</span><span>Innowise People <span className="footer-dot">·</span> {new Date().getFullYear()}</span></div>
            </>
          )}
        </div>
      </main>
      {modal && <EmployeeModal employee={modal.employee} onClose={() => setModal(null)} onSave={saveEmployee} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function employmentShare(employees, type) {
  return employees.length
    ? (employees.filter((person) => person.employmentType === type).length / employees.length) * 100
    : 0;
}

function NavItem({ icon, label, active = false, onClick }) {
  return <button className={`nav-item${active ? " nav-item-active" : ""}`} onClick={onClick}>{icon}<span>{label}</span>{active && <i className="nav-indicator" />}</button>;
}

function StatCard({ label, value, change, icon, color, note }) {
  const positive = change.startsWith("+");
  return (
    <div className="stat-card">
      <div className="stat-top"><span className={`stat-icon icon-${color}`}>{icon}</span><span className="stat-label">{label}</span><MoreHorizontal className="stat-more" size={18} /></div>
      <div className="stat-value">{value.toLocaleString()}</div>
      <div className="stat-foot"><span className={positive ? "positive" : "stat-note"}>{positive ? <ArrowUpRight size={13} /> : null}{change}</span><span className="stat-note">{note}</span></div>
    </div>
  );
}

function StatusBadge({ status }) {
  return <span className={`status-badge status-${(status || "").toLowerCase().replace("_", "-")}`}><i />{formatStatus(status)}</span>;
}

function AuthScreen({ mode, onModeChange, onLogin, onRegister }) {
  const [values, setValues] = useState({ fullName: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isRegister = mode === "register";

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isRegister) await onRegister(values);
      else await onLogin(values);
    } catch (requestError) {
      setError(requestError.message.includes("401") ? "That email and password don’t match." : requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <div className="auth-brand"><span className="brand-mark">✦</span> Innowise</div>
        <div className="showcase-copy">
          <div className="eyebrow">PEOPLE MAKE THE DIFFERENCE</div>
          <h1>A better day at work starts with knowing your people.</h1>
          <p>One calm, considered place to bring your team together.</p>
        </div>
        <div className="showcase-card">
          <div className="showcase-card-top"><span className="showcase-icon"><UsersRound size={18} /></span><span>This month</span><ArrowUpRight size={16} /></div>
          <strong>Good things grow together.</strong>
          <div className="showcase-bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
          <div className="showcase-caption"><span>Your team's story</span><span>Growing steadily</span></div>
        </div>
        <div className="auth-orbit orbit-one" /><div className="auth-orbit orbit-two" />
        <span className="auth-caption">A little more human, by design.</span>
      </section>
      <section className="auth-form-side">
        <div className="auth-mobile-brand"><span className="brand-mark">✦</span> Innowise</div>
        <div className="auth-form-card">
          <span className="auth-overline">{isRegister ? "A PLACE FOR YOUR PEOPLE" : "WELCOME BACK"}</span>
          <h2>{isRegister ? "Let’s get to know you." : "Good to see you."}</h2>
          <p className="auth-subtitle">{isRegister ? "Create your employee account to join the workspace." : "Sign in to pick up where your team left off."}</p>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <form onSubmit={submit}>
            {isRegister && <label className="form-label">Full name<div className="input-wrap"><UserRound size={17} /><input autoComplete="name" required value={values.fullName} onChange={(event) => setValues({ ...values, fullName: event.target.value })} placeholder="Alex Morgan" /></div></label>}
            <label className="form-label">Work email<div className="input-wrap"><span className="input-at">@</span><input type="email" autoComplete="email" required value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} placeholder="you@company.com" /></div></label>
            <label className="form-label">Password<div className="input-wrap"><span className="password-dot">●</span><input type="password" autoComplete={isRegister ? "new-password" : "current-password"} minLength={8} required value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} placeholder="At least 8 characters" /></div></label>
            {!isRegister && <div className="auth-form-meta"><label className="remember-check"><input type="checkbox" /> Keep me signed in</label><span>Secure workspace</span></div>}
            <button className="button button-primary auth-submit" disabled={submitting}>{submitting ? "One moment…" : isRegister ? "Create my account" : "Sign in to workspace"}<ArrowUpRight size={17} /></button>
          </form>
          <div className="auth-switch">{isRegister ? "Already part of the team?" : "New to the workspace?"} <button onClick={() => { setError(""); onModeChange(isRegister ? "login" : "register"); }}>{isRegister ? "Sign in" : "Create an account"}</button></div>
          <div className="auth-privacy"><span>🔒</span> Your information stays within your workspace.</div>
        </div>
        <div className="auth-footer"><span>© {new Date().getFullYear()} Innowise People</span><span>Thoughtful tools for thoughtful teams</span></div>
      </section>
    </main>
  );
}

function EmployeeModal({ employee, onClose, onSave }) {
  const [values, setValues] = useState(employee ? { ...employee } : { ...emptyEmployee, password: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const editing = Boolean(employee);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(values);
    } catch (requestError) {
      setError(requestError.message || "We couldn’t save those changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="employee-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header"><div><span className="eyebrow">{editing ? "TEAM DIRECTORY" : "GROW YOUR TEAM"}</span><h2 id="modal-title">{editing ? "A little update" : "Add a teammate"}</h2><p>{editing ? "Keep their details current." : "Start with the details everyone needs."}</p></div><button className="icon-button modal-close" aria-label="Close" onClick={onClose}><X size={19} /></button></div>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <form className="employee-form" onSubmit={submit}>
          <label className="form-label">Full name<input required value={values.fullName} onChange={(event) => setValues({ ...values, fullName: event.target.value })} placeholder="Alex Morgan" /></label>
          <label className="form-label">Work email<input type="email" required disabled={editing} value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} placeholder="alex@company.com" /></label>
          {!editing && <label className="form-label">Temporary password<input type="password" minLength={8} required value={values.password || ""} onChange={(event) => setValues({ ...values, password: event.target.value })} placeholder="At least 8 characters" /></label>}
          <div className="form-row">
            <label className="form-label">Job title<input value={values.jobTitle || ""} onChange={(event) => setValues({ ...values, jobTitle: event.target.value })} placeholder="Product designer" /></label>
            <label className="form-label">Department<input value={values.department || ""} onChange={(event) => setValues({ ...values, department: event.target.value })} placeholder="Design" /></label>
          </div>
          <div className="form-row">
            <label className="form-label">Location<input value={values.location || ""} onChange={(event) => setValues({ ...values, location: event.target.value })} placeholder="New York, USA" /></label>
            <label className="form-label">Employment type<select value={values.employmentType || "Full-time"} onChange={(event) => setValues({ ...values, employmentType: event.target.value })}><option>Full-time</option><option>Part-time</option><option>Contract</option></select></label>
          </div>
          <div className="form-row">
            <label className="form-label">Start date<input type="date" value={values.dateJoined || ""} onChange={(event) => setValues({ ...values, dateJoined: event.target.value })} /></label>
            <label className="form-label">Status<select value={values.status || "ACTIVE"} onChange={(event) => setValues({ ...values, status: event.target.value })}><option value="ACTIVE">Active</option><option value="ONBOARDING">Onboarding</option><option value="ON_LEAVE">On leave</option><option value="RESIGNED">Resigned</option></select></label>
          </div>
          <div className="modal-footer"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : <><Plus size={16} /> Add teammate</>}</button></div>
        </form>
      </section>
    </div>
  );
}

export default App;
