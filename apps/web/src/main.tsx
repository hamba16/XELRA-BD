import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { AuthenticationProvider, authConfigured, authEnabled, syntheticAuth, useAuthentication } from "./auth";
import { type Lens } from "../../../packages/lab/src/ui/LensSwitcher";
import {
  ApprovalCard,
  type Approval,
} from "../../../packages/lab/src/ui/ApprovalCard";
import { OverviewPanels } from "./design/OverviewPanels";
import { WorkspaceStatus } from "./design/WorkspaceStatus";
import { InboxDashboard } from "./InboxDashboard";
import { CommandPalette, type PaletteCommand } from "./design/CommandPalette";
import { type Command } from "../../../packages/lab/src/ui/commands";
import { Outbox } from "../../../packages/lab/src/lib/offline-queue";
import { BrowserStore } from "./queue";
import {
  configured,
  live,
  liveFileDelivery,
  liveProfileRpc,
  getProfileImageUrl,
  type Backend,
  type Snapshot,
  type Division,
  type Profile,
} from "./data";
import { writeWorkspacePreferences, readWorkspacePreferences, type WorkspacePreferences } from "./workspace-preferences";
import "./style.css";
import { NavigationIcon, type NavigationIdentity } from "./NavigationIcon";
import { isCountryCode, type CountryCode } from "./country";
import { regionBackend } from "./country-backend";
import { CountryClockStrip, RegionControl } from "./CountryControls";
import { CountryContext, formatViewerDate } from "./CountryContext";
import { modules } from "./modules";
import { PageLayout, Workflow, Panel } from "./design/PageParts";
import { GlassProvider } from "./design/GlassProvider";
import { DreniakArcs, SectionScope } from "./design/SectionScope";
import { CountUp, useRailPill } from "./design/Animate";
import { bindPointerLight, morphFrom } from "./design/motion";
import { LiquidSegmented } from "./design/LiquidSegmented";
import { WorkspaceControls } from "./design/WorkspaceControls";
import { useRefraction } from "./design/refraction";
import {
  RevisionOutline,
  SidebarDrafting,
  WorkspaceIcon,
} from "./WorkspaceMotifs";
import { RequestWorkspace, ApprovalHealth } from "./RequestWorkspace";
import { HeroFigures, PageHero, ugxShort, type HeroStat, type HeroTone } from "./design/PageHero";
import { sendFieldJob } from "./field-attachments";
import { LocalFileStore, compressPhoto, fileDigest, type StoredFile } from "./local-files";
const AssetWorkspace = lazy(() => import("./AssetWorkspace"));
const EngineeringWorkspace = lazy(() => import("./EngineeringWorkspace"));
const BusinessWorkspace = lazy(() => import("./BusinessWorkspace"));
const ActionCentre = lazy(() => import('./ActionCentre'));
const FinanceWorkspace = lazy(() => import("./FinanceWorkspace"));
const SettingsWorkspace = lazy(() => import("./WorkspaceSettings"));
const DocumentWorkspace = lazy(() => import("./DocumentWorkspace"));
const RoleExplorer = lazy(() => import("./RoleExplorer"));
const OperationsWorkspace = lazy(() => import("./OperationsWorkspace"));
const FieldReportHistory = lazy(() => import("./FieldReportHistory"));
const FieldFigures = lazy(() => import("./FieldReportHistory").then(m => ({ default: m.FieldFigures })));
const NotificationsCard = lazy(() => import("./BusinessWorkspace").then(m => ({ default: m.NotificationsCard })));
const MorningBoard = lazy(() => import("./BusinessWorkspace").then(m => ({ default: m.MorningBoard })));
const NeedsAttention = lazy(() => import("./BusinessWorkspace").then(m => ({ default: m.NeedsAttention })));
const RequestsOverview = lazy(() => import("./RequestsOverview"));
import MoreSettings, { settingsNav } from "./DirectorSettings";

const money = (n: number) =>
  new Intl.NumberFormat("en-UG", {
    style: "currency",
    currency: "UGX",
    maximumFractionDigits: 0,
  }).format(n);
const label = (s: string) =>
  s.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
const divisions: Record<Division, string> = {
  ENG: "Engineering",
  AMG: "Asset Management",
  COR: "Corporate",
};
function ProjectDivisionSummary({ projects }: { projects: Snapshot["projects"] }) {
  const counts = new Map<Division, number>();
  for (const project of projects)
    counts.set(project.division, (counts.get(project.division) ?? 0) + 1);
  const rows = (["ENG", "AMG", "COR"] as const).flatMap((division) => {
    const count = counts.get(division);
    return count ? [{ division, count }] : [];
  });
  return (
    <section className="matte dashboard-division" aria-labelledby="project-division-heading">
      <h2 id="project-division-heading">Projects by division</h2>
      <p>Authorised projects currently in your view, grouped by division.</p>
      {rows.length ? (
        <ul className="dashboard-division-list">
          {rows.map(({ division, count }) => (
            <li key={division} data-division={division}>
              <span>{divisions[division]}</span>
              <strong>{count}</strong>
              <progress
                value={count}
                max={projects.length}
                aria-label={`${divisions[division]} share of projects in view`}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="dashboard-division-empty">No project records are available in this view.</p>
      )}
    </section>
  );
}
function App() {
  const identity = useAuthentication();
  const devLoginEnabled =
    import.meta.env.DEV && import.meta.env.VITE_DEV_LOGIN === "true";
  const [backend, setBackend] = useState<Backend | null>(null),
    [data, setData] = useState<Snapshot | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  const [lens, setLens] = useState<Lens>("combined"),
    [page, setPage] = useState(location.pathname.split("/")[1] || "inbox");
  const [form, setForm] = useState(""),
    [palette, setPalette] = useState(false),
    [query, setQuery] = useState(""),
    [message, setMessage] = useState(""),
    [theme, setTheme] = useState<"light" | "dark">("dark");
  const [financeChartStyle, setFinanceChartStyle] = useState<WorkspacePreferences["financeChartStyle"]>("columns");
  const [impersonationOpen, setImpersonationOpen] = useState(false);
  const [impersonationReason, setImpersonationReason] = useState("");
  const [impersonationTarget, setImpersonationTarget] = useState("");
  const [impersonationCandidates, setImpersonationCandidates] = useState<Array<{ id: string; full_name: string; principal: string }>>([]);
  const [impersonationStatus, setImpersonationStatus] = useState("");
  const impersonationDialog = useRef<HTMLDialogElement>(null);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarStatus, setAvatarStatus] = useState("");
  const [settingsStatus, setSettingsStatus] = useState("");
  const [planned, setPlanned] = useState(new URLSearchParams(location.search).get("planned") || "");
  const [mobileMenu, setMobileMenu] = useState(false);
  const notificationsDialog = useRef<HTMLDialogElement>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [routeQuery, setRouteQuery] = useState(location.search);
  const [recordSearch, setRecordSearch] = useState<Array<{ id: string; kind: string; label: string; link: string }>>([]);
  const [recordSearchStatus, setRecordSearchStatus] = useState('');
  const [lastDecision, setLastDecision] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  useEffect(() => { if (notificationsOpen) notificationsDialog.current?.showModal(); else notificationsDialog.current?.close(); }, [notificationsOpen]);
  const mobileDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (mobileMenu) mobileDialog.current?.showModal(); else mobileDialog.current?.close(); }, [mobileMenu]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [queueCount, setQueueCount] = useState(0),
    [queueOpen, setQueueOpen] = useState(false),
    [syncing, setSyncing] = useState(false),
    [syncError, setSyncError] = useState("");
  const [capturing, setCapturing] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [passwordResetBusy, setPasswordResetBusy] = useState(false);
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authStatus, setAuthStatus] = useState("");
  const [devProfiles, setDevProfiles] = useState<Profile[]>([]),
    [selectedDevProfile, setSelectedDevProfile] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const topbarRef = useRef<HTMLElement>(null);
  useRefraction(topbarRef);
  const [update, setUpdate] = useState<ServiceWorker | null>(null);
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        if (reg.waiting) setUpdate(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          worker?.addEventListener("statechange", () => {
            if (
              worker.state === "installed" &&
              navigator.serviceWorker.controller
            )
              setUpdate(worker);
          });
        });
      })
      .catch(() => {});
  }, []);
  const sampleMode = backend !== null && backend !== live;
  const requestedRegion = useRef<CountryCode | undefined>(undefined);
  const loadGeneration = useRef(0);
  const hasCountry = Boolean(data?.country);
  const scopedBackend = useMemo(() => backend && hasCountry ? regionBackend(backend, data?.region) : backend, [backend, hasCountry, data?.region]);
  useEffect(() => {
    let current = true; setRecordSearch([]); setRecordSearchStatus('');
    if (!palette || !backend || query.trim().length < 2) return;
    const timer = setTimeout(() => {
      setRecordSearchStatus('Searching authorised records…');
      void backend.rpc('workspace_search', { p_query: query.trim().slice(0,200), p_country: data?.region || null }).then(result => {
        if (current) { setRecordSearch(result as typeof recordSearch); setRecordSearchStatus(''); }
      }).catch((error: Error) => { if (current) setRecordSearchStatus(error.message); });
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [palette, backend, query, data?.region]);
  async function refresh(b = backend, country: CountryCode | null = requestedRegion.current ?? null) {
    if (!b) return;
    const generation = ++loadGeneration.current;
    requestedRegion.current = country ?? undefined;
    setLoading(true);
    try {
      let next = await b.load(country ?? undefined);
      if (country && (!next.country?.can_manage || (data && data.profile.id !== next.profile.id))) {
        next = await b.load();
        if (generation === loadGeneration.current) requestedRegion.current = undefined;
      }
      if (generation !== loadGeneration.current) return;
      setData(next);
      setError("");
    } catch (e) {
      if (generation === loadGeneration.current) setError((e as Error).message);
    } finally {
      if (generation === loadGeneration.current) setLoading(false);
    }
  }
  useEffect(() => {
    if (!authEnabled || !configured || syntheticAuth) return;
    setBackend(identity.isAuthenticated ? live : null);
    if (!identity.isAuthenticated) setData(null);
  }, [identity.isAuthenticated]);
  useEffect(() => {
    if (!devLoginEnabled) return;
    let active = true;
    void import("./dev/profiles")
      .then(({ loadDevProfiles }) => {
        const profiles = loadDevProfiles();
        if (active) {
          setDevProfiles(profiles);
          setSelectedDevProfile(profiles[0]?.id || "");
        }
      })
      .catch((e) => {
        if (active) setError((e as Error).message);
      });
    return () => {
      active = false;
    };
  }, [devLoginEnabled]);
  useEffect(() => {
    if (backend) {
      if (location.pathname.startsWith("/auth/")) {
        history.replaceState({}, "", "/inbox");
        setPage("inbox");
      }
      requestedRegion.current = undefined;
      void refresh(backend, null);
    } else { loadGeneration.current++; requestedRegion.current = undefined; setTheme("dark"); }
  }, [backend]);
  useEffect(() => {
    const pop = () => { setPage(location.pathname.split("/")[1] || "inbox"); setRouteQuery(location.search); setNotificationsOpen(false); setPlanned(new URLSearchParams(location.search).get("planned") || ""); };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    if (!data) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById("main")?.focus({ preventScroll: true });
    });
    // "New field report" lands in the form, ready to type.
    const timer = page === "capture" && new URLSearchParams(location.search).get("new") === "1"
      ? setTimeout(() => {
        const field = document.querySelector<HTMLElement>('.field-page textarea[name="note"]');
        field?.scrollIntoView({ block: "center" });
        field?.focus({ preventScroll: true });
      }, 120)
      : undefined;
    return () => { cancelAnimationFrame(frame); if (timer) clearTimeout(timer); };
  }, [page, data?.profile.id]);
  const can = (p: string) => Boolean(data?.profile.permissions.includes(p));
  const canSee = {
    eng: Boolean(
      data && (data.profile.divisions.includes("ENG") || can("view.combined")),
    ),
    amg: Boolean(
      data && (data.profile.divisions.includes("AMG") || can("view.combined")),
    ),
  };
  useEffect(() => {
    if (!data) return;
    document.getElementById("main")?.focus({ preventScroll: true });
    if (location.pathname === "/") {
      const home = data.profile.principal === "it_admin" ? "admin" : ["client", "contractor", "auditor"].includes(data.profile.principal) ? "projects" : "inbox";
      if (home !== "inbox") { history.replaceState({}, "", `/${home}`); setPage(home); }
    }
    setLens(
      canSee.eng && canSee.amg
        ? "combined"
        : canSee.eng
          ? "eng"
          : canSee.amg
            ? "amg"
            : "combined",
    );
  }, [data?.profile.id]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    if (!data) return;
    try {
      const preferences = readWorkspacePreferences(data.profile.real_person_id || data.profile.id);
      setTheme(preferences.theme);
      setFinanceChartStyle(preferences.financeChartStyle);
      setSettingsStatus("");
    } catch (e) {
      setTheme("dark");
      setFinanceChartStyle("columns");
      setSettingsStatus((e as Error).message);
    }
  }, [data?.profile.id, data?.profile.real_person_id]);
  useEffect(() => {
    let active = true;
    if (!backend || backend !== live || !data?.profile.id) {
      setAvatarUrl("");
      setAvatarStatus("");
      return () => { active = false; };
    }
    void getProfileImageUrl(data.profile.id).then(url => {
      if (active) {
        setAvatarUrl(url || "");
        setAvatarStatus("");
      }
    }).catch(e => {
      if (active) setAvatarStatus(`Profile photo unavailable: ${(e as Error).message}`);
    });
    return () => { active = false; };
  }, [backend, data?.profile.id]);
  const store = useMemo(
    () => (data ? new BrowserStore(data.profile.real_person_id || data.profile.id) : null),
    [data?.profile.id, data?.profile.real_person_id],
  );
  const outbox = useMemo(
    () =>
      store && backend
        ? new Outbox(store, async (job) => {
            const localTransport = backend !== live ? { upload: async (file: StoredFile) => {
              const saved = await new LocalFileStore(data!.profile.real_person_id || data!.profile.id).put(file.id, new File([file.blob], file.name, { type: file.type }));
              return { id: file.id, key: `photos/local/${file.id}`, sha256: saved.sha256 };
            }} : { upload: (file: StoredFile, context: { report: string; project: string }) =>
              liveFileDelivery(data!.profile.real_person_id || data!.profile.id).upload(file, { purpose: "field", record: context.report, project: context.project }) };
            return sendFieldJob(job, localTransport, args => backend === live
              ? liveProfileRpc(data!.profile.real_person_id || data!.profile.id, "sync_field_report", args) : backend.rpc("sync_field_report", args));
          })
        : null,
    [store, backend],
  );
  async function sync() {
    if (!outbox) return;
    if (data?.profile.impersonation?.active) {
      setSyncError("Read-only while viewing as another user.");
      setSyncing(false);
      return;
    }
    setSyncing(true);
    try {
      const result = await outbox.flush();
      setQueueCount(result.pending);
      setSyncError(result.lastError || "");
    } catch (e) {
      setSyncError((e as Error).message);
    } finally {
      setSyncing(false);
    }
  }
  useEffect(() => {
    if (!store) return;
    store
      .all()
      .then((j) => setQueueCount(j.length))
      .catch((e) => setSyncError(e.message));
    void sync();
    const online = () => void sync();
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [store, outbox]);
  useEffect(() => {
    if (!backend || sampleMode) return;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void backend.signOut(), 15 * 60 * 1000);
    };
    reset();
    window.addEventListener("pointerdown", reset);
    window.addEventListener("keydown", reset);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", reset);
      window.removeEventListener("keydown", reset);
    };
  }, [backend]);
  /** Opens a page; query ("library=div-ENG", "view=waiting") lands it on the right filter. */
  function nav(next: string, query = "") {
    setRouteQuery(query ? `?${query}` : '');
    setPlanned("");
    setPage(next);
    setForm("");
    setPalette(false);
    history.pushState({}, "", `/${next}${query ? `?${query}` : ""}`);
    // The Profile shortcut also resets the category when Settings is already open.
    if (next === "settings") window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  function savePreferences(preferences: WorkspacePreferences) {
    if (!data) return;
    try {
      writeWorkspacePreferences(data.profile.real_person_id || data.profile.id, preferences);
      setTheme(preferences.theme);
      setFinanceChartStyle(preferences.financeChartStyle);
      setSettingsStatus("Preferences saved for this profile on this browser.");
    } catch {
      setSettingsStatus("Preferences could not be saved in this browser. Check available storage and try again.");
    }
  }
  // The side menu lists places only, and only the places this person can use.
  // Division pages are ordinary pages; they never change what the rest of the app shows.
  // Division pages in the side menu are the way to focus on one division; there is no separate "Showing" switch.
  const managesPeople = can("people.read") || can("people.manage") || can("hr.manage");
  const managesFinance = can("finance.read") || can("finance.manage") || can("payroll.read");
  const canExploreRoles = data?.profile.principal === "it_admin" && !data.profile.impersonation?.active;
  const canViewAs = (canExploreRoles || data?.profile.can_impersonate) && !data?.profile.impersonation?.active;
  const navItems = modules.filter(m => m.status !== "planned")
    .filter(m => (!m.roles.length || (data && m.roles.includes(data.profile.principal))) &&
      (!m.division || (m.division === "ENG" ? canSee.eng : canSee.amg)) &&
      (!m.permission || can(m.permission) || (m.id === "projects" && Boolean(data?.projects.length))))
    .map(m => [m.id, m.id === "people" && !managesPeople ? "My records" : m.id === "finance" && !managesFinance ? "Pay and claims" : m.label, m.permission || "", m.group]);
  const bothDivisions = canSee.eng && canSee.amg;
  const plannedModule = data?.profile.principal === "it_admin" ? modules.find(module => module.id === planned && module.status === "planned") : undefined;
  useEffect(() => {
    if (!backend || !data?.profile.can_impersonate) {
      setImpersonationCandidates([]);
      return;
    }
    void backend.rpc("impersonation_candidates", {})
      .then((rows) => setImpersonationCandidates(rows as Array<{ id: string; full_name: string; principal: string }>)
      )
      .catch((e) => setImpersonationStatus((e as Error).message));
  }, [backend, data?.profile.id, data?.profile.can_impersonate]);
  function go(id: string) {
    setPlanned(""); setMobileMenu(false);
    nav(id);
  }
  const commands: Command[] = navItems.map(([id, name]) => ({
    id,
    label: name,
    group: "Go to",
    run: () => go(id),
  }));
  if (data?.profile.principal === "staff")
    for (const kind of ["leave", "expense", "requisition"])
      commands.push({
        id: kind,
        label:
          kind === "leave"
            ? "Request leave"
            : kind === "expense"
              ? "Claim an expense"
              : "Raise a requisition",
        group: "Create",
        run: () => {
          nav("inbox");
          setForm(kind);
          setPalette(false);
        },
      });
  if (canViewAs)
    commands.push({
      id: "view-as",
      label: "View as...",
      group: "Admin",
      run: () => setImpersonationOpen(true),
    });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (palette) {
      const panel = dialog.current;
      panel?.showModal();
      const trigger = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
      if (panel && trigger) morphFrom(trigger, panel);
    } else {
      dialog.current?.close();
    }
  }, [palette]);
  async function submitPasswordSignIn() {
    setAuthBusy(true);
    setError("");
    setAuthStatus("");
    try {
      await identity.signInWithPassword(signInEmail.trim(), signInPassword);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAuthBusy(false);
    }
  }
  async function sendPasswordReset() {
    const email = signInEmail.trim();
    if (!email) {
      setError("Enter your email address first.");
      return;
    }
    setAuthBusy(true);
    setError("");
    setAuthStatus("");
    try {
      await identity.requestPasswordReset(email);
      setAuthStatus("If the address belongs to an invited account, you'll receive an email with a secure link to set or reset your password.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAuthBusy(false);
    }
  }
  async function savePassword() {
    setError("");
    setAuthStatus("");
    if (newPassword.length < 12) {
      setError("Choose a password with at least 12 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setAuthBusy(true);
    try {
      await identity.updatePassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      setAuthStatus("Password saved. Loading your workspace…");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAuthBusy(false);
    }
  }
  async function sendSignedInPasswordReset() {
    const email = identity.user?.email?.trim();
    if (!email) {
      setSettingsStatus("Password reset could not be sent because no account email is available.");
      return;
    }
    setPasswordResetBusy(true);
    setSettingsStatus("");
    try {
      await identity.requestPasswordReset(email);
      setSettingsStatus("If the address belongs to an invited account, you'll receive an email with a secure link to set or reset your password.");
    } catch (e) {
      setSettingsStatus(`Password reset could not be sent: ${(e as Error).message}`);
    } finally {
      setPasswordResetBusy(false);
    }
  }
  async function startDevLogin() {
    const profile = devProfiles.find((p) => p.id === selectedDevProfile);
    if (!profile) {
      setError("Choose a development profile first.");
      return;
    }
    setAuthBusy(true);
    setError("");
    try {
      const { createSampleBackend } = await import("./dev/samples");
      setBackend(createSampleBackend(profile));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAuthBusy(false);
    }
  }
  async function signOut() {
    if (backend) {
      await backend.signOut();
      setBackend(null);
      setData(null);
      setMessage("");
    }
  }
  async function beginImpersonation() {
    if (!backend || !impersonationTarget || impersonationReason.trim().length < 10) {
      setImpersonationStatus("Choose a person and enter at least 10 characters.");
      return;
    }
    try {
      await backend.rpc("begin_impersonation", {
        p_target: impersonationTarget,
        p_reason: impersonationReason.trim(),
        p_minutes: 30,
      });
      setImpersonationOpen(false);
      setImpersonationReason("");
      setImpersonationStatus("");
      await refresh();
    } catch (e) {
      setImpersonationStatus((e as Error).message);
    }
  }
  async function endImpersonation() {
    if (!backend) return;
    try {
      await backend.rpc("end_impersonation", {});
      setImpersonationStatus("");
      await refresh();
    } catch (e) {
      setImpersonationStatus((e as Error).message);
    }
  }
  useEffect(() => {
    if (impersonationOpen) {
      if (!impersonationDialog.current?.open) impersonationDialog.current?.showModal();
    } else if (impersonationDialog.current?.open) {
      impersonationDialog.current.close();
    }
  }, [impersonationOpen]);
  useEffect(() => {
    const expiresAt = data?.profile.impersonation?.expires_at;
    if (!expiresAt || !data?.profile.impersonation?.active) return;
    const expires = new Date(expiresAt).getTime();
    const delay = Math.max(0, expires - Date.now());
    const timer = window.setTimeout(() => { void refresh(); }, delay + 250);
    const onFocus = () => { void refresh(); };
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [data?.profile.impersonation?.active, data?.profile.impersonation?.expires_at]);
  // A decision's confirmation shows for one second, then clears.
  useEffect(() => {
    if (message !== "Decision recorded." && message !== "Sent back with your reason.") return;
    const timer = setTimeout(() => setMessage(""), 1000);
    return () => clearTimeout(timer);
  }, [message]);
  const railNav = useRef<HTMLElement | null>(null);
  const railPill = useRailPill(railNav, [page, sidebarCollapsed, navItems.length, data?.profile.id]);
  if (authEnabled && identity.isLoading)
    return <WorkspaceStatus loading title="Checking your session…" description="Please wait while we connect you to XELRA." />;
  if (!backend || identity.isPasswordRecovery)
    return (
      <div className="signin glass-signin">
        <DreniakArcs />
        <div className="brand-panel">
          <p className="signin-lockup">
            <img className="signin-symbol" src="/brand/xelra/symbol-dark.svg" alt="" width="262" height="262" />
            <span className="signin-name" aria-hidden="true">ELRA</span>
            <span className="visually-hidden">XELRA</span>
          </p>
          <p className="signin-endorsement">by <strong>DRENIAK</strong></p>
          <p className="signin-tagline">Live the Future.</p>
          <p className="signin-divisions"><span className="is-eng">Engineering</span><span className="is-amg">Asset Management</span></p>
        </div>
        <section className="signin-form">
          <h1>{identity.isPasswordRecovery ? "Create your password" : "Sign in"}</h1>
          <p className="muted">
            {identity.isPasswordRecovery
              ? "Choose a password to finish setting up or resetting your account."
              : "Use your Dreniak account to continue."}
          </p>
          {identity.isPasswordRecovery ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void savePassword();
              }}
            >
              <label htmlFor="new-password">New password</label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value);
                  setError("");
                }}
                disabled={authBusy}
              />
              <label htmlFor="confirm-password">Confirm new password</label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setError("");
                }}
                disabled={authBusy}
              />
              <button className="primary wide" type="submit" disabled={authBusy}>
                {authBusy ? "Saving…" : "Save password"}
              </button>
            </form>
          ) : devLoginEnabled ? (
            <>
              <p className="notice signin-dev-note">
                Development-only profile switcher. It uses synthetic local data
                and does not authenticate with Supabase or access real records.
              </p>
              <label>
                Development profile
                <select
                  aria-label="Development profile"
                  value={selectedDevProfile}
                  onChange={(e) => setSelectedDevProfile(e.target.value)}
                  disabled={!devProfiles.length}
                >
                  <option value="" disabled>
                    {devProfiles.length
                      ? "Choose a profile"
                      : "Loading profiles…"}
                  </option>
                  {devProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="primary wide"
                disabled={authBusy || !selectedDevProfile}
                onClick={() => void startDevLogin()}
              >
                {authBusy ? "Opening profile…" : "Log in"}
              </button>
            </>
          ) : configured && (authConfigured || syntheticAuth) ? (
            <>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void submitPasswordSignIn();
                }}
              >
                <label htmlFor="signin-email">Email address</label>
                <input
                  id="signin-email"
                  type="email"
                  placeholder="Your work email"
                  autoComplete="email"
                  required
                  value={signInEmail}
                  onChange={(event) => {
                    setSignInEmail(event.target.value);
                    setAuthStatus("");
                    setError("");
                  }}
                  disabled={authBusy || syntheticAuth || identity.isLoading}
                />
                <label htmlFor="signin-password">Password</label>
                <span className="signin-password">
                  <input
                    id="signin-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Your password"
                    autoComplete="current-password"
                    required
                    value={signInPassword}
                    onChange={(event) => {
                      setSignInPassword(event.target.value);
                      setError("");
                    }}
                    disabled={authBusy || syntheticAuth || identity.isLoading}
                  />
                  <button type="button" className="signin-reveal" aria-pressed={showPassword} aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((shown) => !shown)}>
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </span>
                <button className="primary wide" type="submit" disabled={authBusy || syntheticAuth || identity.isLoading}>
                  {authBusy ? "Signing in…" : "Sign in"}
                </button>
                <button className="wide" type="button" onClick={() => void sendPasswordReset()} disabled={authBusy || syntheticAuth || identity.isLoading}>
                  {authBusy ? "Please wait…" : "Set or reset password"}
                </button>
              </form>
              <p className="muted signin-note">Accounts are invitation-only. Ask your administrator if you need access.</p>
              {authStatus && (
                <p className="muted" role="status">{authStatus}</p>
              )}
            </>
          ) : (
            <p className="notice">
              This workspace is awaiting its secure connection. Sign-in will be
              available when your administrator completes setup.
            </p>
          )}
          {(error || (authEnabled && identity.error)) && (
            <p role="alert" className="error">
              {error || "Sign-in could not be completed. Please try again."}
            </p>
          )}
          {identity.isPasswordRecovery && authStatus && (
            <p className="muted" role="status">{authStatus}</p>
          )}
          <footer className="signin-foot">
            <span>XELRA by Dreniak</span><span>Authorised access only</span>
          </footer>
        </section>
      </div>
    );
  if (!data)
    return (
      <WorkspaceStatus
        loading={loading || !error}
        title={loading || !error ? "Opening your workspace…" : "We couldn’t open your workspace"}
        description={loading || !error ? "Getting your projects, records and activity ready." : error}
        actions={<>
          {!loading && error && <button className="primary" onClick={() => void refresh()}>Try again</button>}
          <button onClick={() => void signOut()}>Sign out</button>
        </>}
      />
    );
  const inLens = (r: { division: Division }) =>
    lens === "combined" || r.division === (lens === "eng" ? "ENG" : "AMG");
  const requests = data.requests.filter(inLens),
    projects = data.projects.filter(inLens),
    documents = data.documents.filter(inLens);
  const pending = requests.filter(
    (r) => r.status === "pending" && r.can_decide,
  );
  const viewerZone = data.country?.viewer_time_zone || "Africa/Kampala";
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: viewerZone }).format(new Date()));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const greetingName = sampleMode ? data.profile.name.replace(/^Sample /, "") : data.profile.name.split(" ")[0];
  // Presentation only: exact local fixture IDs, never a live identity or permission source.
  const sampleRemit = import.meta.env.DEV && sampleMode ? ({
    "dev-central-director": page === "assets" || (page !== "engineering" && lens === "amg") ? "Asset Management oversight" : "Both divisions · Asset oversight",
    "dev-engineering-director": "Divisional delivery review",
    "dev-engineering-pro-consultant": "Senior technical adviser",
    "dev-legal-consultant": "Corporate · Planned legal role",
  } as Record<string, string>)[data.profile.id] : undefined;
  const title =
    (
      {
        inbox: `${greeting}, ${greetingName}`,
        requests: "Requests",
        engineering: "Engineering",
        assets: "Asset Management",
        projects: "Projects",
        people: managesPeople ? "People" : "My records",
        documents: "Documents",
        finance: managesFinance ? "Finance" : "Pay and claims",
        settings: "Settings",
        capture: "Field reports",
        help: "Helpdesk",
        admin: "Administration",
      } as Record<string, string>
    )[page] || modules.find(module => module.id === page)?.label || "Page not found";
  const dashboardActions: {
    label: string;
    description: string;
    icon: string;
    run: () => void;
  }[] = [];
  if (data.profile.principal !== "staff") {
    if (projects.length)
      dashboardActions.push({
        label: "View projects",
        description: "Open your project register",
        icon: "projects",
        run: () => nav("projects"),
      });
    if (documents.length)
      dashboardActions.push({
        label: "Open documents",
        description: "Browse released documents",
        icon: "documents",
        run: () => nav("documents"),
      });
    dashboardActions.push({
      label: "Ask IT for help",
      description: "Open the helpdesk",
      icon: "help",
      run: () => nav("help"),
    });
  }
  const requestActions: { label: string; icon: string; kind: string }[] =
    data.profile.principal === "staff"
      ? [
          { label: "Request leave", icon: "clock", kind: "leave" },
          { label: "Claim expense", icon: "finance", kind: "expense" },
          { label: "Raise requisition", icon: "add", kind: "requisition" },
          { label: "Book vehicle or equipment", icon: "projects", kind: "booking" },
          { label: "Site visit", icon: "capture", kind: "site-visit" },
        ]
      : [];
  const canFieldReport = data.profile.principal === "staff" || data.profile.principal === "contractor";
  // The command bar leads with what needs this person, then their projects, then the usual pages and actions.
  const paletteCommands: PaletteCommand[] = [
    ...recordSearch.map(record => ({ id: `search-${record.id}`, group: record.kind, label: record.label, searchMatch: true, run: () => { const target = new URL(record.link, location.origin); if (target.origin === location.origin) nav(target.pathname.slice(1), target.search.slice(1)); setPalette(false); } })),
    ...pending.slice(0, 5).map((r) => ({ id: `decide-${r.id}`, group: "Needs you", label: `Review ${r.payload.title}${r.amount_ugx != null ? ` · UGX ${r.amount_ugx.toLocaleString("en-GB")}` : ""}`, run: () => nav("inbox") })),
    ...data.projects.slice(0, 8).map((p) => ({ id: `project-${p.code}`, group: "Projects", label: `Open ${p.code} · ${p.title}`, run: () => nav("projects", `project=${encodeURIComponent(p.code)}`) })),
    ...(canFieldReport ? [{ id: "new-field-report", group: "Create", label: "New field report", run: () => nav("capture", "new=1") }] : []),
    ...commands,
    { id: "notifications", group: "Go to", label: "Notifications", run: () => { setPalette(false); setNotificationsOpen(true); } },
  ];
  const decide = async (id: string, approve: boolean, comment?: string) => {
    try {
      await backend.rpc("decide_request", { p_id: id, p_approve: approve, p_comment: comment || null });
      setMessage(approve ? "Decision recorded." : "Sent back with your reason.");
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (data?.profile.impersonation?.active) {
      setError("Read-only while viewing as another user.");
      return;
    }
    const node = e.currentTarget;
    const f = new FormData(node);
    setLoading(true);
    setError("");
    try {
      const division = String(f.get("division"));
      if (form === "helpdesk" || form === "register")
        await backend!.rpc("create_record", {
          p_module: form === "helpdesk" ? "helpdesk" : f.get("module"),
          p_division: division,
          p_title: f.get("title"),
          p_data: { description: f.get("description") },
          p_expires: f.get("expires") || null,
        });
      else
        await backend!.rpc("submit_request", {
          p_kind: form,
          p_division: division,
          p_amount: f.get("amount") ? Number(f.get("amount")) : null,
          p_payload: {
            title: f.get("title"),
            description: f.get("description"),
            starts: f.get("starts") || null,
            ends: f.get("ends") || null,
          },
        });
      sessionStorage.removeItem(`xelra-draft-${data!.profile.id}-${form}`);
      setForm("");
      setMessage("Submitted. Your request is recorded.");
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }
  async function capture(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (data?.profile.impersonation?.active) {
      setError("Read-only while viewing as another user.");
      return;
    }
    if (capturing) return;
    const node = e.currentTarget,
      f = new FormData(node);
    setError("");
    setCapturing(true);
    try {
      const id = crypto.randomUUID();
      const files = f.getAll("photos").filter((value): value is File => value instanceof File && value.size > 0);
      if (files.length > 6) throw Error("Choose at most six photos per field report.");
      const photos = [];
      for (const file of files) {
        const compressed = await compressPhoto(file);
        photos.push({ id: crypto.randomUUID(), name: compressed.name, type: compressed.type, size: compressed.size, sha256: await fileDigest(compressed), blob: compressed, createdAt: Date.now() });
      }
      await outbox!.enqueue(
        "field_report",
        {
          p_client: id,
          p_project: f.get("project"),
          p_body: { note: f.get("note") },
          p_captured: new Date().toISOString(),
          local_photos: photos,
        },
        id,
      );
      setQueueCount((await store!.all()).length);
      setMessage("Saved on this phone. Use Sync now to send.");
      node.reset();
      void navigator.storage?.persist();
    } catch (e) {
      setError((e as Error).message);
    } finally { setCapturing(false); }
  }
  const selection = (
    <label>
      Division
      <select name="division" required>
        {data.profile.divisions.map((d) => (
          <option key={d} value={d}>
            {divisions[d]}
          </option>
        ))}
      </select>
    </label>
  );
  const heroTone: HeroTone = page === "engineering" || lens === "eng" ? "engineering" : page === "assets" || lens === "amg" ? "asset" : "company";
  const knownPages = modules.map(module => module.id);
  const lensPages = ["inbox", "requests", "projects", "documents", "people", "finance"];
  const myOpen = requests.filter((r) => r.requester === data.profile.id && r.status === "pending").length;
  const myRequests = requests
    .filter((r) => r.requester === data.profile.id)
    .sort((x, y) => y.created_at.localeCompare(x.created_at))
    .slice(0, 5);
  const budget = projects.reduce((n, p) => n + (p.budget_ugx || 0), 0);
  const spent = projects.reduce((n, p) => n + (p.actual_ugx || 0), 0);
  const heroCopy: Record<string, string> = {
    inbox: pending.length ? `${pending.length} decision${pending.length === 1 ? "" : "s"} waiting on you.` : "Nothing is waiting on you right now.",
    requests: "Everything you have asked for or need to decide, with its full history.",
    projects: "Every project in view, its programme and its spend.",
    people: managesPeople ? "Staff records, leave, contracts and appraisals." : "Your leave, attendance and timesheets.",
    finance: managesFinance ? "Claims, requisitions, budgets and reconciliation." : "Your expense claims and pay records.",
    capture: "Record the work where it happens. Send it when you have signal.",
    help: "Raise an issue with IT and follow it to resolution.",
    admin: "System health, audit integrity and registers.",
    settings: "Make your workspace feel right for the way you work.",
  };
  // Numbers appear once, where they are used. Only Projects keeps a summary row.
  const calmGroup: Record<string, string> = { requests: "Work", projects: "Work", capture: "Work", people: "Company", finance: "Company", help: "Support", settings: "Support" };
  const heroStats: Record<string, HeroStat[]> = {
    inbox: [
      ...(canSee.eng ? [{ label: "Engineering projects", value: projects.filter(p => p.division === "ENG").length }] : []),
      ...(canSee.amg ? [{ label: "Asset projects", value: projects.filter(p => p.division === "AMG").length }] : []),
      { label: "Decisions needing me", value: pending.length },
      { label: "Waiting to sync", value: queueCount },
    ],
    projects: [
      { label: "Projects", value: projects.length },
      { label: "Budget", value: budget ? ugxShort(budget) : "—" },
      { label: "Spent", value: budget ? `${Math.round(spent / budget * 100)}%` : "—" },
      { label: "Average progress", value: projects.length ? `${Math.round(projects.reduce((n, p) => n + p.progress, 0) / projects.length)}%` : "—" },
    ],
  };
  const syncButton = (
    <button
      className={syncError ? "error" : "sync"}
      onClick={() => setQueueOpen((v) => !v)}
    >
      {syncing
        ? "↻ Syncing"
        : syncError
          ? "! Needs attention"
          : queueCount
            ? `◷ ${queueCount} on this phone`
            : "✓ Saved"}
    </button>
  );
  const themeButton = (
    <button
      className="theme-toggle"
      aria-label={`Use ${theme === "light" ? "dark" : "light"} theme`}
      onClick={() => savePreferences({ theme: theme === "light" ? "dark" : "light", financeChartStyle })}
    >
      {theme === "light"
        ? <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" /></svg>
        : <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>}
    </button>
  );
  const navigationIdentity: NavigationIdentity = data.profile.principal === "it_admin" || (!canSee.eng && !canSee.amg) || (lens === "combined" && bothDivisions)
    ? "combined"
    : lens === "amg" || (!canSee.eng && canSee.amg) ? "asset" : "engineering";
  const sectionDivision = page === "engineering" ? "ENG" : page === "assets" ? "AMG" : lens === "eng" ? "ENG" : lens === "amg" ? "AMG" : "COR";
  return (
    <CountryContext.Provider value={{ canManage: data.country?.can_manage ?? false, timeZone: viewerZone, region: data.region }}>
    <SectionScope division={sectionDivision} arcs={bothDivisions}>
    <div className={`app${sidebarCollapsed ? " sidebar-collapsed" : ""}${page === "settings" ? " settings-page" : ""}`}
      data-impersonating={data.profile.impersonation?.active ? "true" : "false"}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      {data.profile.impersonation?.active && (
        <div className="impersonation-banner" role="status" aria-live="polite">
          <strong>Viewing as {data.profile.impersonation.target_name || data.profile.name}</strong>
          <span>
            {data.profile.impersonation.expires_at
              ? `Expires ${new Date(data.profile.impersonation.expires_at).toLocaleTimeString("en-GB", { timeZone: viewerZone, hour: "2-digit", minute: "2-digit" })}`
              : "Read-only session"}
          </span>
          <button type="button" onClick={() => void endImpersonation()}>Exit</button>
        </div>
      )}
      <aside className="rail chrome-rail" aria-label="Workspace sidebar" data-identity={navigationIdentity}>
        <SidebarDrafting />
        <div className="rail-brand-row">
          <button className="brand-link" aria-label="XELRA overview" onClick={() => nav("inbox")}>
            <span className="brand-mark">
              <img src="/brand/xelra/symbol-dark.svg" alt="" width="44" height="44" />
            </span>
            <span className="brand-wordmark">
              <img src="/brand/xelra/wordmark-dark.svg" alt="" width="449" height="99" />
            </span>
          </button>
          <button
            className="rail-toggle"
            type="button"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!sidebarCollapsed}
            aria-controls="primary-navigation"
            onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
          >
            <svg
              className="rail-toggle-icon"
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="m15 5-7 7 7 7" />
            </svg>
          </button>
        </div>
        <button className="rail-search" aria-label={sidebarCollapsed ? "Search Ctrl K" : undefined} title={sidebarCollapsed ? "Search (Ctrl K)" : undefined} onClick={() => setPalette(true)}>
          <NavigationIcon name="search" identity={navigationIdentity} />
          <span className="rail-search-label">Search</span>
          <kbd>Ctrl K</kbd>
        </button>
        <div className="rail-scroll">
        <nav aria-label="Primary navigation" id="primary-navigation" ref={railNav} className={railPill ? `has-pill${railPill.moving ? " is-moving" : ""}` : undefined}>
          {railPill && <span className={`rail-pill is-${railPill.tone}${railPill.moving ? " is-moving" : ""}`} aria-hidden="true" onTransitionEnd={(e) => { if (e.propertyName === "transform") railPill.rest(); }} style={{ transform: `translate(${railPill.left}px, ${railPill.top}px)`, width: railPill.width, height: railPill.height }} />}
          {navItems.map(([id, name, , group], index) => (
            <React.Fragment key={id}>
            {(index === 0 || navItems[index - 1][3] !== group) && <p className="nav-group-label" aria-hidden="true">{group}</p>}
            <button
              aria-current={page === id ? "page" : undefined}
              aria-label={sidebarCollapsed ? name : undefined}
              title={sidebarCollapsed ? name : undefined}
              onClick={() => go(id)}
            >
              <span className="nav-symbol" aria-hidden="true">
                <NavigationIcon name={id} identity={navigationIdentity} />
              </span>
              <span className="nav-label">{name}</span>
              {id === "inbox" && pending.length > 0 && (
                <span className="count" key={pending.length}>{pending.length}</span>
              )}
              {id === "capture" && (queueCount > 0 || syncError) && (
                <span className={`count${syncError ? " is-error" : ""}`} aria-label={syncError ? "Sync needs attention" : `${queueCount} waiting to sync`}>{syncError ? "!" : queueCount}</span>
              )}
              <RevisionOutline />
            </button>
            </React.Fragment>
          ))}
        </nav>
        {data.profile.principal === "it_admin" && modules.some(m => m.status === "planned") && <details><summary>Planned</summary>{modules.filter(m => m.status === "planned").map(m => <button key={m.id} onClick={() => { nav("settings"); history.replaceState({}, "", m.path); setPlanned(m.id); }}>{m.label}</button>)}</details>}
        </div>
        <div className="rail-bottom">
          <div className="rail-profile">
            <span className="avatar" aria-hidden="true">
              {avatarUrl ? <img src={avatarUrl} alt="" /> : <svg
                className="profile-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                focusable="false"
              >
                <circle cx="12" cy="8" r="3.25" />
                <path d="M5 20v-1.25a7 7 0 0 1 14 0V20" />
              </svg>}
            </span>
            <strong className="rail-profile-name">{data.profile.name}</strong>
            <small className="rail-profile-role">{sampleRemit || (bothDivisions ? "Both divisions" : canSee.eng ? "Engineering" : canSee.amg ? "Asset Management" : label(data.profile.principal))}</small>
            
          </div>
          {canViewAs && <button className="rail-view-as" type="button" aria-label={sidebarCollapsed ? "View as Read-only access" : undefined} title={sidebarCollapsed ? "View as another person" : undefined} onClick={() => setImpersonationOpen(true)}><NavigationIcon name="view-as" identity={navigationIdentity} /><span>View as{' '}<span className="rail-action-detail">Read-only access</span></span></button>}
          <div className="rail-account-actions">
            <span className="rail-account-divider" aria-hidden="true" />
            <button
              onClick={() => void signOut()}
              aria-label="Sign out"
              title={sidebarCollapsed ? "Sign out" : undefined}
            >
              <span className="sign-out-label">Sign out</span>
              <NavigationIcon name="sign-out" identity={navigationIdentity} />
            </button>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header ref={topbarRef} className="topbar glass-bar chrome-top">
          <button className="mobile-menu-button" type="button" onClick={() => setMobileMenu(true)} aria-label="Open navigation" title="Navigation"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg></button>
          <p className="top-title"><strong>{modules.find(m => m.id === page)?.label || title}</strong></p>
          <WorkspaceControls page={page} label={`${lens === "combined" ? "Combined" : lens === "eng" ? "Engineering" : "Asset Management"}${data.country?.can_manage ? ` · ${data.region || "All regions"}` : ""}`}>
          <p className="workspace-scope-description">{lens === "combined" ? "Your authorised workspace" : lens === "eng" ? "Engineering scope" : "Asset Management scope"}</p>
          {data.profile.principal === "staff" || data.profile.principal === "it_admin" ? (
            (canSee.eng && canSee.amg) ? (
              <LiquidSegmented
                label="Division"
                value={lens}
                options={[
                  { value: "combined", label: "Combined" },
                  { value: "eng", label: "Engineering" },
                  { value: "amg", label: "Asset Management" },
                ]}
                onChange={setLens}
              />
            ) : (
              <strong>{canSee.eng ? "Engineering" : canSee.amg ? "Asset Management" : "Dreniak"}</strong>
            )
          ) : <strong>{data.profile.principal === "client" ? "Your projects" : data.profile.principal === "contractor" ? "Your engagements" : "Audit workspace"}</strong>}
          {data.country?.can_manage && <RegionControl value={data.region || 'all'} onChange={value => void refresh(backend, isCountryCode(value) ? value : null)} />}
          {data.country?.can_manage && <CountryClockStrip />}
          {canViewAs && <button className="mobile-view-as" type="button" onClick={event => {
            const controls = event.currentTarget.closest("details");
            if (controls) { controls.open = false; controls.querySelector("summary")?.focus(); }
            setImpersonationOpen(true);
          }}>View as…</button>}
          </WorkspaceControls>
          <div className="top-actions">
            <button className="search-command" aria-label="Find Ctrl K" title="Find or do something (Ctrl K)" onClick={() => setPalette(true)}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></svg><span className="top-action-label">Find</span>{" "}<kbd>Ctrl K</kbd>
            </button>
            <button type="button" aria-label="Notifications" title="Notifications" onClick={() => setNotificationsOpen(true)}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg></button>
            <button type="button" aria-label="Profile" title="Profile" onClick={() => nav("settings")}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-2a7 7 0 0 1 14 0v2" /></svg></button>
            {themeButton}
          </div>
        </header>
        <main
          id="main"
          className={page === "inbox" ? "home-page" : undefined}
          tabIndex={-1}
        >
          {data.region && <p className="region-scope-note">Region applies to projects, linked documents, people and business registers. Unassigned records remain visible. Requests, checklists, personal history, payroll and journals cover all regions.</p>}
          <PageLayout key={page} kind={modules.find(m => m.id === page)?.family || "overview"} kpis={page === "inbox" && !bothDivisions ? <HeroFigures stats={heroStats.inbox || []} /> : undefined} heading={<>
          {!["assets", "engineering", "documents", "__style"].includes(page) && (knownPages.includes(page) ? (
            <PageHero
              tone={heroTone}
              eyebrow={page === "inbox" && bothDivisions
                ? `${new Date().toLocaleDateString("en-GB", { timeZone: viewerZone, weekday: "long", day: "numeric", month: "long" })}${sampleMode ? " · Synthetic samples" : ""}`
                : page === "inbox"
                ? `${new Date().toLocaleDateString("en-GB", { timeZone: viewerZone, weekday: "long", day: "numeric", month: "long" })} · ${lens === "combined" ? "Dreniak workspace" : lens === "eng" ? "Engineering" : "Asset Management"}${sampleMode ? " · Synthetic samples" : ""}`
                : calmGroup[page] || (lens === "combined" ? "Dreniak" : lens === "eng" ? "Engineering" : "Asset Management")}
              title={title}
              subtitle={page === "inbox" || calmGroup[page] ? undefined : heroCopy[page]}
              className={page === "inbox" && bothDivisions ? "is-both" : calmGroup[page] ? "is-calm" : undefined}
              stats={page === "inbox" || calmGroup[page] ? [] : heroStats[page] || []}
              onRefresh={page === "inbox" && bothDivisions ? undefined : () => void refresh()}
              refreshing={loading}
            />
          ) : (
            <div className="page-heading">
              <div className="page-heading-copy"><h1>{title}</h1></div>
            </div>
          ))}
          </>}>
          {update && (
            <p className="notice">
              An update is available. Save any open form before reloading.{" "}
              <button
                onClick={() => {
                  navigator.serviceWorker.addEventListener(
                    "controllerchange",
                    () => location.reload(),
                    { once: true },
                  );
                  update.postMessage("ACTIVATE");
                }}
              >
                Reload with update
              </button>
            </p>
          )}
          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="notice" role="status">
              {message}
              <button
                onClick={() => setMessage("")}
                aria-label="Dismiss message"
              >
                ×
              </button>
            </p>
          )}
          {queueOpen && (
            <section className="queue-panel">
              <h2>Saved on this device</h2>
              <p>
                {queueCount} report{queueCount === 1 ? "" : "s"} waiting to
                send. Local copies are removed only after the server confirms
                receipt.
              </p>
              {syncError && <p role="alert">{syncError}</p>}
              <button
                disabled={syncing || queueCount === 0}
                onClick={() => void sync()}
              >
                Sync now
              </button>
            </section>
          )}
          {page === "requests" && requestActions.length > 0 && (
            <nav className="page-actions" aria-label="Start a request">
              {requestActions.map((action) => (
                <button key={action.kind} type="button" className="page-action" aria-pressed={form === action.kind} onClick={() => setForm(action.kind)}>
                  <WorkspaceIcon name={action.icon} />
                  <span>{action.label}</span>
                </button>
              ))}
            </nav>
          )}
          {form && (
            <section className="form-panel">
              <h2>
                {form === "leave"
                  ? "Request leave"
                  : form === "expense"
                    ? "Claim an expense"
                    : form === "helpdesk"
                      ? "Ask IT for help"
                      : form === "register"
                        ? "Add a register entry"
                        : form === "booking"
                          ? "Book a vehicle or equipment"
                          : form === "site-visit"
                            ? "Request a site visit"
                            : "Raise a requisition"}
              </h2>
              <DraftForm
                key={form}
                draftKey={`xelra-draft-${data.profile.real_person_id || data.profile.id}-${form}`}
                onSubmit={submit}
              >
                {selection}
                {form === "register" && (
                  <label>
                    Register
                    <select name="module">
                      {[
                        "certifications",
                        "assets",
                        "suppliers",
                        "benefits",
                        "recruitment",
                        "checklists",
                        "portfolio",
                      ].map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  Title
                  <input name="title" maxLength={200} required />
                </label>
                {["leave", "booking", "site-visit"].includes(form) && (
                  <div className="form-grid">
                    <label>
                      First day
                      <input name="starts" type="date" required />
                    </label>
                    <label>
                      Last day
                      <input name="ends" type="date" required />
                    </label>
                  </div>
                )}
                {["expense", "requisition"].includes(form) && (
                  <label>
                    Amount · UGX
                    <input
                      name="amount"
                      type="number"
                      min="1"
                      step="1"
                      required
                    />
                  </label>
                )}
                <label>
                  Details
                  <textarea
                    name="description"
                    maxLength={8000}
                    rows={3}
                    required
                  />
                </label>
                {form === "register" && (
                  <label>
                    Expiry date, if applicable
                    <input name="expires" type="date" />
                  </label>
                )}
                <div className="actions">
                  <button className="primary" disabled={loading}>
                    Submit
                  </button>
                  <button type="button" onClick={() => setForm("")}>
                    Close draft
                  </button>
                </div>
              </DraftForm>
            </section>
          )}
          {page === "inbox" && (() => {
            const activity = (
              <HomeActivity backend={backend} myRequests={myRequests} myOpen={myOpen} onSeeAll={() => nav("requests")} compact={bothDivisions} />
            );
            const oldest = pending.length ? Math.floor((Date.now() - Math.min(...pending.map((r) => new Date(r.created_at).getTime()))) / 86400000) : null;
            return (
              <InboxDashboard key={data.profile.id}
                context={`${lens === "combined" ? "Combined divisions" : lens === "eng" ? "Engineering" : "Asset Management"} · ${data.region || "All regions"}`}
                pending={pending.length} queueCount={queueCount} refreshing={loading} onRefresh={() => void refresh()}
                actionCentre={<Suspense fallback={<p role="status">Loading actions…</p>}><ActionCentre backend={scopedBackend!} data={data} queueCount={queueCount} /></Suspense>}
                signals={bothDivisions && (
                  <Suspense fallback={<p role="status">Loading…</p>}>
                    <MorningBoard showFinance={managesFinance} showPeople={managesPeople} backend={scopedBackend!} pending={pending.length} oldestDays={oldest} onOpenFinance={() => nav("finance")} />
                  </Suspense>
                )}
                decisions={
                  <section className={`home-card home-focus x-glass${bothDivisions ? pending.length ? " is-deciding" : " is-clear" : ""}`} aria-labelledby="home-waiting">
                    <header className="home-card-head">
                      <h2 id="home-waiting" className={pending.length ? "home-badge" : undefined}>
                        {pending.length ? "Needs your decision" : "Waiting on you"}
                        {pending.length > 1 && <span className="home-count">{pending.length}</span>}
                      </h2>
                      <span className="home-card-tools">
                        <button className="link-button home-link" onClick={() => nav("requests", pending.length ? "view=waiting" : "")}>All requests →</button>
                      </span>
                    </header>
                    <div className="approval-list">
                      {pending.length ? (
                        pending.map((r) => (
                          <ApprovalCard
                            key={r.id}
                            feature={bothDivisions}
                            waitingDays={Math.floor((Date.now() - new Date(r.created_at).getTime()) / 86400000)}
                            a={{
                              id: r.id,
                              kind: r.kind as Approval["kind"],
                              title: r.payload.title,
                              requester: r.requester_name,
                              amountUgx: r.amount_ugx,
                              submittedAt: formatViewerDate(r.created_at, viewerZone, false),
                              step: r.current_step,
                              steps: r.steps,
                              waitingOn: r.waiting_on,
                            }}
                            onDecide={async (id, approve, comment) => {
                              try {
                                await backend.rpc("decide_request", {
                                  p_id: id,
                                  p_approve: approve,
                                  p_comment: comment || null,
                                });
                                setMessage(approve ? "Decision recorded." : "Sent back with your reason.");
                                setLastDecision(approve ? `${r.payload.title} was approved.` : `${r.payload.title} was sent back to ${r.requester_name}.`);
                                await refresh();
                              } catch (e) {
                                setError((e as Error).message);
                              }
                            }}
                          />
                        ))
                      ) : bothDivisions ? (
                        <AllClear detail={lastDecision} onOpen={() => nav("requests")} />
                      ) : (
                        <Empty title="Nothing waiting on you." text="New decisions will appear here when they need your attention." />
                      )}
                    </div>
                  </section>
                }
                attention={bothDivisions
                    ? <Suspense fallback={<p role="status">Loading…</p>}><NeedsAttention backend={backend} onOpenRequests={() => nav("requests")} onOpenRegisters={() => nav("people")} /></Suspense>
                    : undefined}
                overview={<>
                {bothDivisions && lens === "combined" && (
                  <section className="division-panels is-calm" aria-label="Divisions at a glance">
                    {(["ENG", "AMG"] as const).map((division) => {
                      const own = data.projects.filter((p) => p.division === division);
                      const progress = own.length ? Math.round(own.reduce((n, p) => n + p.progress, 0) / own.length) : 0;
                      const budgetTotal = own.reduce((n, p) => n + (p.budget_ugx || 0), 0);
                      const spentTotal = own.reduce((n, p) => n + (p.actual_ugx || 0), 0);
                      const spentPct = budgetTotal ? Math.min(100, Math.round((spentTotal / budgetTotal) * 100)) : 0;
                      const waiting = pending.filter((r) => r.division === division).length;
                      const inReview = data.documents.filter((d) => d.division === division && d.status === "in_review").length;
                      const eng = division === "ENG";
                      const name = eng ? "Engineering" : "Asset Management";
                      const circumference = 2 * Math.PI * 42;
                      return (
                        <button
                          key={division}
                          type="button"
                          className={`division-panel ${eng ? "is-eng" : "is-amg"}`}
                          onClick={() => nav(eng ? "engineering" : "assets")}
                          aria-describedby={`division-${division}-summary`}
                        >
                          <svg className="division-ring" viewBox="0 0 104 104" aria-hidden="true">
                            <circle className="division-ring-track" cx="52" cy="52" r="42" />
                            <circle className="division-ring-fill" cx="52" cy="52" r="42" transform="rotate(-90 52 52)"
                              strokeDasharray={`${(circumference * progress) / 100} ${circumference}`} />
                            <text x="52" y="58" textAnchor="middle"><CountUp value={`${progress}%`} /></text>
                          </svg>
                          <span className="division-panel-body">
                            <span className="division-panel-head">
                              <span className="division-panel-name">{name}</span>
                              <span className="division-panel-open" aria-hidden="true">→</span>
                            </span>
                            <span className="division-panel-project">
                              {own.length === 1 ? `${own[0].code} · ${own[0].title}` : own.length ? `${own.length} live projects` : "No live projects"}
                            </span>
                            {budgetTotal > 0 && (
                              <>
                                <span className="division-spend" aria-hidden="true"><span style={{ width: `${spentPct}%` }} /></span>
                                <span className="division-panel-foot">{ugxShort(spentTotal)} of {ugxShort(budgetTotal).replace(/^UGX /, "")} spent</span>
                              </>
                            )}
                          </span>
                          <span id={`division-${division}-summary`} hidden>
                            {`${own.length} live project${own.length === 1 ? "" : "s"}, average progress ${progress}%, ${waiting} waiting on you, ${inReview} document${inReview === 1 ? "" : "s"} in review.`}
                          </span>
                        </button>
                      );
                    })}
                  </section>
                )}
                {(!bothDivisions || lens !== "combined") && <div className="family-panels">
                  {can("records.read") && <Panel id="overview-upcoming" title="Upcoming">
                    {data.records.filter(r => r.expires_on).length ? <ul className="calm-list">{data.records.filter(r => r.expires_on).sort((a,b) => a.expires_on!.localeCompare(b.expires_on!)).slice(0,5).map(r => <li key={r.id}><strong>{r.title}</strong><p>{r.expires_on} · {label(r.status)}</p></li>)}</ul> : <p>No dated register activities are available. Add a due date in the register workspace.</p>}
                    <button onClick={() => nav("people")}>Open registers</button>
                  </Panel>}
                  {(can("projects.read") || projects.length > 0) && <Panel id="overview-progress" title="Project progress" action={<button onClick={() => nav("projects")}>Open projects</button>}>
                    {projects.length ? <ul className="calm-list">{projects.slice(0,5).map(p => <li key={p.code}><strong>{p.title}</strong><p>{p.progress}% complete · {ugxShort(p.actual_ugx)} spent{p.budget_ugx ? ` of ${ugxShort(p.budget_ugx)}` : " · Budget unavailable"}</p><progress value={p.progress} max={100} aria-label={`${p.title} progress`} /></li>)}</ul> : <p>No authorised projects are available yet.</p>}
                  </Panel>}
                </div>}
                <OverviewPanels data={{ ...data, projects, records: data.records.filter(row => lens === "combined" || row.division === (lens === "eng" ? "ENG" : "AMG")) }} showAssets={canSee.amg && lens !== "eng" && can("records.read")} showFinance={managesFinance} onAssets={() => nav("assets")} onFinance={() => nav("finance")} />
                {!bothDivisions && !can("records.read") && !can("projects.read") && projects.length === 0 && <p className="notice">Your requests and activity are available in this workspace. No project or register records are assigned to this view.</p>}
                </>}
                activity={activity}
                recordCount={projects.length}
                records={(can("projects.read") || projects.length > 0) && <Panel solid id="workbench-projects" title="Projects in view" action={<button onClick={() => nav("projects")}>Open project register</button>}>
                  <p>Loaded projects in the selected division and region.</p>
                  {projects.length ? <ul className="calm-list">{projects.map(project => <li key={project.code}><strong>{project.code} · {project.title}</strong><span>{project.division} · {project.progress}% recorded progress</span><progress value={project.progress} max={100} aria-label={`${project.title} progress`} /><button onClick={() => nav("projects", `project=${encodeURIComponent(project.code)}`)}>Open {project.code}</button></li>)}</ul> : <p>No authorised project records are available in this view.</p>}
                </Panel>}
                documentCount={documents.length}
                evidence={(can("documents.read") || documents.length > 0) && <Panel solid id="workbench-documents" title="Document evidence" action={<button onClick={() => nav("documents")}>Open documents</button>}>
                  <p>Loaded documents in the selected division and region. Document access is checked when opened.</p>
                  {documents.length ? <ul className="calm-list">{documents.map(document => <li key={document.id}><strong>{document.doc_no} · {document.title}</strong><span>{label(document.status)}</span><button onClick={() => nav("documents", `document=${encodeURIComponent(document.id)}`)}>Open {document.doc_no}</button></li>)}</ul> : <p>No authorised documents are available in this view.</p>}
                </Panel>}
                quickActions={!bothDivisions && dashboardActions.length > 0 && (
                  <section className="home-card x-glass" aria-labelledby="quick-actions-heading">
                    <header className="home-card-head"><h2 id="quick-actions-heading">Start something</h2></header>
                    <div className="quick-action-grid">
                      {dashboardActions.map((action) => (
                        <button className="quick-action" key={action.label} title={action.description} onClick={action.run}>
                          <span className="quick-action-icon" aria-hidden="true"><WorkspaceIcon name={action.icon} /></span>
                          <span>{action.label}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              />
            );
          })()}
          {page === "requests" && <Suspense fallback={<p role="status">Loading…</p>}><RequestsOverview backend={backend} data={data} onDecide={decide} /></Suspense>}
          {page === "requests" && (
            <RequestWorkspace
              key={`${data.profile.id}-${lens}:${routeQuery}`}
              backend={backend}
              data={data}
              division={lens === "combined" ? null : lens === "eng" ? "ENG" : "AMG"}
              onChanged={() => refresh()}
            />
          )}
          {page === "projects" && <Suspense fallback={<p>Loading workspace…</p>}><BusinessWorkspace key={`${data.profile.id}:${data.region || "all"}:${routeQuery}`} mode="projects" backend={scopedBackend!} data={data} onChanged={() => void refresh()} /></Suspense>}
          {page === "engineering" && <Suspense fallback={<p>Loading Engineering…</p>}><EngineeringWorkspace key={`${data.profile.id}:${data.region || "all"}`}
            backend={scopedBackend!} data={data} onOpenDocuments={() => nav("documents", "library=div-ENG")} onOpenProjects={() => nav("projects", "division=ENG")}
            onOpenRequests={() => nav("requests", "view=waiting")} onOpenFieldReports={() => nav("capture")}
            onNewFieldReport={() => nav("capture", "new=1")} onOpenTimesheets={() => nav("people")} onDecide={decide} onRefresh={() => void refresh()} /></Suspense>}
          {page === "assets" && <Suspense fallback={<p>Loading Asset Management…</p>}><AssetWorkspace key={`${data.profile.id}:${data.region || "all"}`}
            backend={scopedBackend!} data={data} onOpenDocuments={() => nav("documents", "library=div-AMG")} onOpenProjects={() => nav("projects", "division=AMG")}
            onOpenRequests={() => nav("requests", "view=waiting")} onDecide={decide} onRefresh={() => void refresh()} /></Suspense>}
          {page === "documents" && <Suspense fallback={<p>Loading documents…</p>}><DocumentWorkspace
            key={`${data.profile.id}-${lens}:${data.region || "all"}:${routeQuery}`} backend={scopedBackend!} profile={data.profile}
            division={lens === "combined" ? null : lens === "eng" ? "ENG" : "AMG"}
            sampleMode={sampleMode} onChanged={() => void refresh()} tone={heroTone}
            onNewFieldReport={canFieldReport ? () => nav("capture") : undefined} /></Suspense>}
          {page === "people" && <Suspense fallback={<p>Loading workspace…</p>}><BusinessWorkspace key={`${data.profile.id}:${data.region || "all"}`} mode="people" backend={scopedBackend!} data={data} onChanged={() => void refresh()} /></Suspense>}
          {page === "profiles" && (canExploreRoles ? <Suspense fallback={<p>Loading sample roles…</p>}><RoleExplorer key={data.profile.id} onExit={() => nav("admin")} /></Suspense> : <Empty title="Sample roles are restricted." text="Sign in as IT Admin and end any live View as session to explore reference profiles." />)}
          {(page === "work-orders" || page === "maintenance" || page === "procurement" || page === "inventory") && (navItems.some(([id]) => id === page) ? <Suspense fallback={<p>Loading operations…</p>}><OperationsWorkspace key={`${data.profile.id}:${page}:${data.region || "all"}`} mode={page} backend={scopedBackend!} data={data} onChanged={() => void refresh()} onDocuments={() => nav("documents")} /></Suspense> : <Empty title="This operation is restricted." text="Your current profile does not have this workflow assigned. IT Admin can inspect its role context in Sample roles." />)}
          {page === "real-estate" && (can("registers.manage") ? <Suspense fallback={<p>Loading property portfolio…</p>}><AssetWorkspace key={`${data.profile.id}:${data.region || "all"}`} backend={scopedBackend!} data={data} onOpenDocuments={() => nav("documents")} onOpenProjects={() => nav("projects")} onOpenRequests={() => nav("requests")} onDecide={decide} onRefresh={() => void refresh()} /></Suspense> : <Empty title="The property register is restricted." text="Register management permission is required." />)}
          {page === "capture" && (
            <div className="calm-page field-page">
              <Suspense fallback={<p role="status">Loading…</p>}><FieldFigures key={queueCount} backend={backend} queueCount={queueCount} /></Suspense>
            <section className={`sync-strip x-glass${syncError ? " is-error" : queueCount ? " is-waiting" : ""}`} aria-label="Sync status">
              <span className="sync-strip-icon" aria-hidden="true">{syncError ? "!" : queueCount ? "◷" : "✓"}</span>
              <div className="sync-strip-copy">
                <strong>{syncError ? "Sync needs attention" : queueCount ? `${queueCount} report${queueCount === 1 ? "" : "s"} saved on this device` : "Everything is synced"}</strong>
                <small>{syncError || (queueCount ? "They send when you have signal, or tap Sync now." : "Reports saved offline appear here until the server confirms them.")}</small>
              </div>
              {syncButton}
              <button type="button" className="primary" disabled={!queueCount || syncing} onClick={() => void sync()}>Sync now</button>
            </section>
              <div className="calm-row">
                <Suspense fallback={<p>Loading synced reports…</p>}><FieldReportHistory key={`${data.profile.id}:${queueCount}`} backend={backend} profile={data.profile} sampleMode={sampleMode} divisionOf={(code) => data.projects.find((p) => p.code === code)?.division} /></Suspense>
                <div className="calm-stack">
            <section className="calm-panel is-quiet" aria-labelledby="field-new">
              <h2 id="field-new">New site note</h2>
              {projects.length ? (
                <form onSubmit={capture}>
                  <label>
                    Project
                    <select name="project" required>
                      {projects.map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.code} · {p.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    What happened on site?
                    <textarea name="note" required maxLength={12000} rows={6} />
                  </label>
                  <label>Site photos (optional, up to six)<input name="photos" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" multiple /></label>
                  <small>Photos stay on this device until private storage and report delivery are both confirmed.</small>
                  <div className="actions">
                    <button className="primary" disabled={capturing || Boolean(data.profile.impersonation?.active)}>{capturing ? "Saving photos and report?" : "Save on this device"}</button>
                  </div>
                  <p className="muted">
                    Keep this app installed and sync regularly. Your browser may
                    clear device storage.
                  </p>
                </form>
              ) : (
                <Empty
                  title="No assigned projects."
                  text="Ask your project lead for access before capturing a report."
                />
              )}
            </section>
                </div>
              </div>
            </div>
          )}
          {page === "finance" && <Suspense fallback={<p>Loading finance workspace…</p>}><FinanceWorkspace key={`${data.profile.id}:${data.region || "all"}`} backend={scopedBackend!} data={data} chartStyle={financeChartStyle} /></Suspense>}
          {page === "settings" && plannedModule && <section className="planned-status matte" aria-label="Planned module status"><h2>{plannedModule.label}</h2><p>Planned module</p><p>{plannedModule.exists}</p><p>{plannedModule.missing}</p><button onClick={() => { setPlanned(""); history.replaceState({}, "", "/settings"); }}>Back to settings</button></section>}
          {page === "settings" && !plannedModule && <Suspense fallback={<p>Loading settings…</p>}>
            <SettingsWorkspace
              profile={data.profile}
              preferences={{ theme, financeChartStyle }}
              avatarUrl={avatarUrl}
              avatarStatus={avatarStatus}
              canUploadAvatar={backend === live && configured && !sampleMode}
              onPreferencesChange={savePreferences}
              onAvatarChange={setAvatarUrl}
              onAvatarStatus={setAvatarStatus}
              onRequestPasswordReset={identity.user?.email ? () => void sendSignedInPasswordReset() : undefined}
              passwordResetBusy={passwordResetBusy}
              more={section => <MoreSettings backend={backend} data={data} section={section} onChanged={() => void refresh()} />}
              moreNav={settingsNav(data, data.country?.can_manage ?? false)}
            />
            {settingsStatus && <p role="status" className={settingsStatus.includes("could not") || settingsStatus.includes("invalid") ? "notice error" : "muted"}>{settingsStatus}</p>}
          </Suspense>}
          {page === "__style" && import.meta.env.DEV && <DesignStylePage />}
          {page === "help" && <Suspense fallback={<p>Loading workspace…</p>}><BusinessWorkspace mode="help" backend={backend} data={data} onChanged={() => void refresh()} /></Suspense>}
          {page === "admin" && can("ops.read") && <><Health backend={backend} /><Suspense fallback={<p>Loading audit verification…</p>}><BusinessWorkspace mode="admin" backend={backend} data={data} onChanged={() => void refresh()} /></Suspense></>}
          {page === "admin" && !can("ops.read") && <Empty title="Administration is restricted." text="This workspace role cannot view operational health or audit tools." />}
          {![...knownPages, "__style"].includes(page) && (
            <Empty
              title="This page could not be found."
              text="Use the navigation to return to your workspace."
            />
          )}
          {sampleMode && (
            <p className="sample-strip">
              Sample walkthrough · synthetic records · changes last for this
              session
            </p>
          )}
          </PageLayout>
          <footer className="app-footer">
            XELRA by Dreniak <span>Pre-production workspace</span>
          </footer>
        </main>
        <nav className="mobile-nav glass-bar" aria-label="Mobile workspace">
          {navItems.map(([id, name]) => <button key={id} aria-current={page === id ? "page" : undefined} onClick={() => go(id)}>{name}</button>)}
          <button onClick={() => setPalette(true)}>Find</button>
          <button onClick={() => void signOut()}>Sign out</button>
        </nav>
      </div>
      <dialog ref={mobileDialog} className="glass-overlay navigation-sheet" aria-label="Workspace navigation" onCancel={() => setMobileMenu(false)}>
        <button onClick={() => setMobileMenu(false)}>Close navigation</button>
        <nav>{navItems.map(([id, name]) => <button key={id} aria-current={page === id ? "page" : undefined} onClick={() => go(id)}><NavigationIcon name={id} identity={navigationIdentity} />{name}</button>)}</nav>
      </dialog>
      <dialog ref={notificationsDialog} className="glass-overlay" aria-label="Your notifications" onCancel={() => setNotificationsOpen(false)}>
        <button type="button" onClick={() => setNotificationsOpen(false)}>Close notifications</button>
        {notificationsOpen && <Suspense fallback={<p role="status">Loading notifications…</p>}><NotificationsCard backend={backend} /></Suspense>}
      </dialog>
      <CommandPalette dialog={dialog} commands={paletteCommands} query={query} onQuery={setQuery}
        status={recordSearchStatus}
        onClose={() => setPalette(false)} onRun={command => command.run(nav)} />
      {canViewAs && (
        <dialog
          ref={impersonationDialog}
          className="impersonation-dialog"
          aria-label="View as another person"
          onCancel={() => setImpersonationOpen(false)}
          onClick={(event) => {
            if (event.target === impersonationDialog.current) setImpersonationOpen(false);
          }}
        >
          <button type="button" onClick={() => setImpersonationOpen(false)}>Close View as</button>
          {canExploreRoles && <section className="calm-panel"><h2>Sample roles</h2><p>Explore every role, including directors and finance, with fictional assignments and documents. No account or previous login is required for a sample.</p><button type="button" className="primary" onClick={() => { setImpersonationOpen(false); nav("profiles"); }}>Explore sample roles</button></section>}
          {data.profile.can_impersonate ? <form onSubmit={(event) => { event.preventDefault(); void beginImpersonation(); }}>
            <h2>View as another person</h2>
            <p className="muted">Live accounts · read-only · up to 30 minutes. Protected accounts are excluded by the access policy.</p>
            {!impersonationCandidates.length && <p>No eligible live accounts are available. Use Sample roles to inspect all role contexts.</p>}
            <label>
              Person
              <select value={impersonationTarget} onChange={(event) => setImpersonationTarget(event.target.value)} required>
                <option value="">Choose a person</option>
                {impersonationCandidates.map((person) => (
                  <option key={person.id} value={person.id}>{person.full_name}</option>
                ))}
              </select>
            </label>
            <label>
              Reason
              <textarea minLength={10} required value={impersonationReason} onChange={(event) => setImpersonationReason(event.target.value)} />
            </label>
            {impersonationStatus && <p className="notice error" role="alert">{impersonationStatus}</p>}
            <div className="actions">
              <button type="button" onClick={() => setImpersonationOpen(false)}>Cancel</button>
              <button className="primary" type="submit" disabled={impersonationReason.trim().length < 10 || !impersonationTarget}>Start viewing</button>
            </div>
          </form> : <p>Live account viewing requires the Platform Support assignment and the enabled View as feature.</p>}
        </dialog>
      )}
    </div>
    </SectionScope>
    </CountryContext.Provider>
  );
}
function DesignStylePage() {
  const [section, setSection] = useState<"corporate" | "engineering" | "asset">("corporate");
  const [glass, setGlass] = useState<"solid" | "frosted" | "refract">("solid");
  useEffect(() => {
    document.documentElement.dataset.section = section;
    document.documentElement.dataset.glass = glass;
  }, [section, glass]);
  return (
    <section className="matte" aria-labelledby="design-system-title">
      <h1 id="design-system-title">Liquid Corporate style laboratory</h1>
      <p className="muted">Development-only design reference for palette, typography, matte content and glass chrome.</p>
      <div className="actions" aria-label="Style laboratory controls">
        {(["corporate", "engineering", "asset"] as const).map((value) => (
          <button key={value} className="btn btn-ghost" aria-pressed={section === value} onClick={() => setSection(value)}>
            {value}
          </button>
        ))}
        {(["solid", "frosted", "refract"] as const).map((value) => (
          <button key={value} className="btn btn-ghost" aria-pressed={glass === value} onClick={() => setGlass(value)}>
            {value}
          </button>
        ))}
      </div>
      <div className="style-lab-grid">
        <article className="matte"><p className="eyebrow">TYPOGRAPHY</p><h2>Clear operating text</h2><p>Inter is the local UI family. Text remains legible on matte and glass surfaces.</p></article>
        <article className="lg"><p className="eyebrow">GLASS CHROME</p><h2>Navigation layer</h2><button className="btn btn-primary">Primary action</button></article>
        <article className="matte"><p className="eyebrow">TABLE ROW</p><div className="table-wrap" role="region" aria-label="Example document table" tabIndex={0}><table><tbody><tr><td>Document number</td><td>Released</td></tr></tbody></table></div></article>
        <article className="matte"><p className="eyebrow">EMPTY STATE</p><h2>No items to show</h2><p className="muted">Create the first item or change the filters.</p><button className="btn btn-primary">Create item</button></article>
      </div>
    </section>
  );
}
function Health({ backend }: { backend: Backend }) {
  const [health, setHealth] = useState<{
      backup_ok: boolean;
      keepalive_ok: boolean;
      restore_drill_ok: boolean;
      meters: {
        kind: string;
        ratio: number;
        stale: boolean;
        critical: boolean;
        warning: boolean;
      }[];
    } | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    backend
      .rpc("health", {})
      .then((h) => setHealth(h as NonNullable<typeof health>))
      .catch((e) => setError(e.message));
  }, [backend]);
  if (error) return <p role="alert">{error}</p>;
  if (!health) return <p role="status">Checking operations health?</p>;
  return (
    <section className="form-panel operations-health">
      <h2>Operations health</h2>
      {backend !== live && <p className="notice">Illustrative sample status only. No backup, scheduler or provider checks ran.</p>}
      <ApprovalHealth backend={backend} />
      <p>Backup: {health.backup_ok ? "Recent success" : "Needs attention"}</p>
      <p>
        Keepalive: {health.keepalive_ok ? "Recent success" : "Needs attention"}
      </p>
      <p>
        Restore drill:{" "}
        {health.restore_drill_ok ? "Recent success" : "Needs attention"}
      </p>
      {health.meters.map((m) => (
        <p key={m.kind}>
          {label(m.kind)} ? {Math.round(m.ratio * 100)}% ?{" "}
          {m.stale
            ? "Stale measurement"
            : m.critical
              ? "Critical"
              : m.warning
                ? "Warning"
                : "Within capacity"}
        </p>
      ))}
    </section>
  );
}
function HomeActivity({ backend, myRequests, myOpen, onSeeAll, compact = false }: {
  backend: Backend; myRequests: Snapshot["requests"]; myOpen: number; onSeeAll: () => void; compact?: boolean;
}) {
  const [tab, setTab] = useState<"all" | "mine" | "notes">("all");
  const [open, setOpen] = useState(!compact);
  const tabs: ["all" | "mine" | "notes", string][] = [["all", "All"], ["mine", "My requests"], ["notes", "Notifications"]];
  const mine = myRequests.length ? (
    <ul className="home-list">
      {myRequests.map((r) => {
        const done = r.status === "pending" ? Math.max(0, r.current_step - 1) : r.status === "approved" ? r.steps : 0;
        return (
          <li key={r.id}>
            <div className="home-list-main">
              <strong>{r.payload.title}</strong>
              <small>{label(r.kind)} · {r.status === "pending" ? `Waiting on ${r.waiting_on}` : label(r.status)}</small>
            </div>
            <span className="home-progress" role="img" aria-label={`${done} of ${r.steps} approvals done`}>
              <span style={{ width: `${Math.round((done / Math.max(1, r.steps)) * 100)}%` }} />
            </span>
          </li>
        );
      })}
    </ul>
  ) : null;
  if (compact && !open) {
    return (
      <section className="home-activity-slim x-glass" aria-labelledby="home-activity">
        <header className="home-activity-head">
          <h2 id="home-activity">Activity</h2>
          <span className="home-activity-note">{myOpen > 0 ? `${myOpen} of your requests ${myOpen === 1 ? "is" : "are"} open.` : "You're all caught up."}</span>
          <button type="button" className="link-button" onClick={() => { setTab("mine"); setOpen(true); }}>My requests</button>
          <button type="button" className="link-button" onClick={() => { setTab("notes"); setOpen(true); }}>Notifications</button>
        </header>
        <Suspense fallback={<p role="status">Loading…</p>}>
          <NotificationsCard backend={backend} embedded limit={3} emptyText="Updates on your work will appear here." />
        </Suspense>
      </section>
    );
  }
  return (
    <section className="home-card home-activity x-glass" aria-labelledby="home-activity">
      <header className="home-card-head">
        <h2 id="home-activity">Activity {myOpen > 0 && <span className="home-count">{myOpen} open</span>}</h2>
        {compact && <button type="button" className="link-button home-link" onClick={() => setOpen(false)}>Hide</button>}
        <div className="home-tabs" role="group" aria-label="Show activity">
          {tabs.map(([id, text]) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{text}</button>
          ))}
        </div>
      </header>
      {tab !== "notes" && mine && (
        <div className="home-activity-group">
          {tab === "all" && <h3 className="home-subhead">My requests</h3>}
          {mine}
          <button className="link-button home-link" onClick={onSeeAll}>See all requests →</button>
        </div>
      )}
      {tab === "mine" && !mine && <p className="home-empty">Requests you send will appear here with their progress.</p>}
      {tab !== "mine" && (
        <Suspense fallback={<p role="status">Loading…</p>}>
          <NotificationsCard backend={backend} embedded heading={tab === "all" && Boolean(mine)}
            emptyText={tab === "all" && !mine ? "You're all caught up. Requests you send and updates on your work will appear here." : "You are all caught up."} />
        </Suspense>
      )}
    </section>
  );
}
/** The decision card once nothing waits: a calm finish, with what was just decided. */
function AllClear({ detail, onOpen }: { detail: string; onOpen: () => void }) {
  return (
    <div className="all-clear" role="status">
      <span className="all-clear-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false"><path className="all-clear-tick" pathLength={30} d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        <img src="/brand/xelra/symbol-dark.svg" alt="" width="30" height="30" />
      </span>
      <div className="all-clear-copy">
        <p className="all-clear-title">You’re all clear</p>
        <p>Nothing needs your decision right now.{detail ? ` ${detail}` : ""}</p>
        <button type="button" className="link-button" onClick={onOpen}>See your requests →</button>
      </div>
    </div>
  );
}
function Empty({ title, text }: { title: string; text: string }) {
  return (
    <section className="empty">
      <span aria-hidden="true">◫</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </section>
  );
}
function Status({ value }: { value: string }) {
  const good = ["approved", "active", "on track", "released"].includes(value);
  return (
    <span className={`status ${good ? "good" : ""}`}>
      <span aria-hidden="true">{good ? "✓" : "◷"}</span>{" "}
      {label(value === "rejected" ? "sent back" : value)}
    </span>
  );
}
function DraftForm({
  draftKey,
  onSubmit,
  children,
}: {
  draftKey: string;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLFormElement>(null),
    [saved, setSaved] = useState("");
  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(draftKey) || "{}");
      for (const [name, value] of Object.entries(draft)) {
        const el = ref.current?.elements.namedItem(name);
        if (
          el instanceof HTMLInputElement ||
          el instanceof HTMLTextAreaElement ||
          el instanceof HTMLSelectElement
        )
          el.value = String(value);
      }
    } catch {}
  }, [draftKey]);
  return (
    <Workflow>
    <form
      ref={ref}
      onSubmit={onSubmit}
      onChange={() => {
        try {
          sessionStorage.setItem(
            draftKey,
            JSON.stringify(Object.fromEntries(new FormData(ref.current!))),
          );
          setSaved("Draft saved in this tab.");
        } catch {
          setSaved("Draft storage unavailable. Keep this tab open.");
        }
      }}
    >
      {children}
      <p role="status" className="muted">
        {saved}
      </p>
    </form>
    </Workflow>
  );
}
function IdentityWorkspace() {
  const { user } = useAuthentication();
  return <App key={user?.id || 'signed-out'} />;
}
createRoot(document.getElementById("root")!).render(
  <AuthenticationProvider>
    <GlassProvider>
      <IdentityWorkspace />
    </GlassProvider>
  </AuthenticationProvider>,
);
