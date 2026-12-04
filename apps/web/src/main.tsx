import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import { useAuth0 } from "@auth0/auth0-react";
import { AuthenticationProvider, authConfigured, authEnabled, syntheticAuth } from "./auth";
import {
  SplitMark,
  type Lens,
} from "../../../packages/lab/src/ui/LensSwitcher";
import {
  ApprovalCard,
  type Approval,
} from "../../../packages/lab/src/ui/ApprovalCard";
import { CommandPalette, type PaletteCommand } from "./design/CommandPalette";
import { LensMark } from "./design/LensMark";
import { EmptyState } from './design/EmptyState';
import "./design/shell-motion.css";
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
import "../../../packages/lab/src/ui/tokens.css";
import "./style.css";
import "./design/tokens.css";
import "./design/glass.css";
import "./design/matte.css";
import "./design/workspace-theme.css";
import "./design/data-craft.css";
import { GlassProvider } from "./design/GlassProvider";
import { SectionScope } from "./design/SectionScope";
import { morphFrom, navigateWithTransition } from "./design/motion";
import { LiquidSegmented } from "./design/LiquidSegmented";
import { useRefraction } from "./design/refraction";
import {
  RevisionOutline,
  SidebarDrafting,
  WorkspaceIcon,
} from "./WorkspaceMotifs";
import { Home, Collection, Workspace, Flow } from "./archetypes";
import { RequestWorkspace, ApprovalHealth } from "./RequestWorkspace";
import { sendFieldJob } from "./field-attachments";
import { LocalFileStore, compressPhoto, fileDigest, type StoredFile } from "./local-files";
const BusinessWorkspace = lazy(() => import("./BusinessWorkspace"));
const FinanceWorkspace = lazy(() => import("./FinanceWorkspace"));
const SettingsWorkspace = lazy(() => import("./WorkspaceSettings"));
const DocumentWorkspace = lazy(() => import("./DocumentWorkspace"));
const FieldReportHistory = lazy(() => import("./FieldReportHistory"));
const NotificationHistory = lazy(() => import("./BusinessWorkspace").then(m => ({ default: m.NotificationHistory })));
const OperationalOverview = lazy(() => import("./BusinessWorkspace").then(m => ({ default: m.OperationalOverview })));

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
function App() {
  const identity = useAuth0();
  const previewDeployment = __XELRA_VERCEL_ENV__ === "preview";
  const localDevLoginEnabled =
    import.meta.env.DEV &&
    !previewDeployment &&
    import.meta.env.VITE_DEV_LOGIN === "true";
  const devLoginEnabled =
    localDevLoginEnabled ||
    (previewDeployment && import.meta.env.VITE_DEV_LOGIN === "true");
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
    [theme, setTheme] = useState<"light" | "dark">("light");
  const [financeChartStyle, setFinanceChartStyle] = useState<WorkspacePreferences["financeChartStyle"]>("columns");
  const [recentCommands, setRecentCommands] = useState<string[]>([]);
  useEffect(() => { setRecentCommands([]); }, [data?.profile.id]);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarStatus, setAvatarStatus] = useState("");
  const [settingsStatus, setSettingsStatus] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [queueCount, setQueueCount] = useState(0),
    [queueOpen, setQueueOpen] = useState(false),
    [syncing, setSyncing] = useState(false),
    [syncError, setSyncError] = useState("");
  const [capturing, setCapturing] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [devProfiles, setDevProfiles] = useState<Profile[]>([]),
    [selectedDevProfile, setSelectedDevProfile] = useState("");
  const [devSelectorOpen, setDevSelectorOpen] =
    useState(localDevLoginEnabled);
  const devTrigger = useRef({ count: 0, startedAt: 0 });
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
  const preview = backend !== null && backend !== live;
  async function refresh(b = backend) {
    if (!b) return;
    setLoading(true);
    try {
      setData(await b.load());
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    if (!authEnabled || !configured || syntheticAuth) return;
    setBackend(identity.isAuthenticated ? live : null);
    if (!identity.isAuthenticated) setData(null);
  }, [identity.isAuthenticated]);
  useEffect(() => {
    if (!devLoginEnabled || !devSelectorOpen) return;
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
  }, [devLoginEnabled, devSelectorOpen]);
  useEffect(() => {
    if (backend) {
      if (location.pathname.startsWith("/auth/")) {
        history.replaceState({}, "", "/inbox");
        setPage("inbox");
      }
      void refresh(backend);
    } else setTheme("light");
  }, [backend]);
  useEffect(() => {
    const pop = () => setPage(location.pathname.split("/")[1] || "inbox");
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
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
      const preferences = readWorkspacePreferences(data.profile.id);
      setTheme(preferences.theme);
      setFinanceChartStyle(preferences.financeChartStyle);
      setSettingsStatus("");
    } catch (e) {
      setTheme("light");
      setFinanceChartStyle("columns");
      setSettingsStatus((e as Error).message);
    }
  }, [data?.profile.id]);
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
    () => (data ? new BrowserStore(data.profile.id) : null),
    [data?.profile.id],
  );
  const outbox = useMemo(
    () =>
      store && backend
        ? new Outbox(store, async (job) => {
            const localTransport = backend !== live ? { upload: async (file: StoredFile) => {
              const saved = await new LocalFileStore(data!.profile.id).put(file.id, new File([file.blob], file.name, { type: file.type }));
              return { id: file.id, key: `photos/local/${file.id}`, sha256: saved.sha256 };
            }} : { upload: (file: StoredFile, context: { report: string; project: string }) =>
              liveFileDelivery(data!.profile.id).upload(file, { purpose: "field", record: context.report, project: context.project }) };
            return sendFieldJob(job, localTransport, args => backend === live
              ? liveProfileRpc(data!.profile.id, "sync_field_report", args) : backend.rpc("sync_field_report", args));
          })
        : null,
    [store, backend],
  );
  async function sync() {
    if (!outbox) return;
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
    if (!backend || preview) return;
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
  function nav(next: string) {
    navigateWithTransition(() => {
      setPage(next.split("?")[0]);
      setForm("");
      setPalette(false);
      history.pushState({}, "", `/${next}`);
    });
  }
  function savePreferences(preferences: WorkspacePreferences) {
    if (!data) return;
    try {
      writeWorkspacePreferences(data.profile.id, preferences);
      setTheme(preferences.theme);
      setFinanceChartStyle(preferences.financeChartStyle);
      setSettingsStatus("Preferences saved for this profile on this browser.");
    } catch {
      setSettingsStatus("Preferences could not be saved in this browser. Check available storage and try again.");
    }
  }
  const navItems = [
    ["inbox", "Inbox", ""],
    lens === "eng"
      ? ["engineering", "Engineering", "projects.read"]
      : lens === "amg"
        ? ["assets", "Asset Management", "projects.read"]
        : ["projects", "Projects", "projects.read"],
    ["people", "People", ""],
    ["documents", "Documents", "documents.read"],
    ["finance", "Finance", ""],
    ["settings", "Settings", ""],
    ["capture", "Field reports", ""],
    ["help", "Helpdesk", ""],
    ["admin", "Administration", "ops.read"],
  ].filter(
    ([id, , perm]) =>
      (!(id === "finance" || id === "people" || id === "capture") || data?.profile.principal === "staff" || (id === "capture" && data?.profile.principal === "contractor")) && (!perm ||
      can(perm) ||
      (id === "projects" && Boolean(data?.projects.length)) ||
      (id === "documents" && Boolean(data?.documents.length))),
  );
  const commands: PaletteCommand[] = navItems.map(([id, name]) => ({
    id,
    label: name,
    group: "Go to",
    run: () => nav(id),
  }));
  for (const document of data?.documents || []) commands.push({ id: `document:${document.id}`, label: `${document.doc_no} ${document.title}`, group: "Documents", run: () => nav(`documents?document=${encodeURIComponent(document.id)}`) });
  if (can("hr.manage")) for (const person of data?.people || []) commands.push({ id: `person:${person.id}`, label: person.full_name, group: "People", run: () => nav(`people?person=${encodeURIComponent(person.id)}`) });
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
      const trigger = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
      panel?.showModal();
      if (panel && trigger) morphFrom(trigger, panel);
    } else {
      dialog.current?.close();
    }
  }, [palette]);
  async function auth() {
    setAuthBusy(true);
    setError("");
    try {
      await identity.loginWithRedirect({
        appState: {
          returnTo: location.pathname + location.search + location.hash,
        },
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAuthBusy(false);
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
      const { createPreview } = await import("./dev/preview");
      setBackend(createPreview(profile));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAuthBusy(false);
    }
  }
  async function startPreview() {
    const { preview: b } = await import("./dev/preview");
    setBackend(b);
  }
  async function signOut() {
    if (backend) {
      await backend.signOut();
      setBackend(null);
      setData(null);
      setMessage("");
    }
  }
  if (!backend)
    return (
      <div className="signin">
        <section className="brand-panel">
          <SplitMark
            lens="combined"
            canSee={{ eng: true, amg: true }}
            size={94}
          />
          <p className="eyebrow">DRENIAK · LIVE THE FUTURE</p>
          <h1>
            One company.
            <br />A clearer working day.
          </h1>
          <p>
            Engineering and Asset Management.
            <br />
            Connected work. Considered decisions.
          </p>
          <img
            src="/brand/lens-states.png"
            alt="The Dreniak division mark, shown in four access states"
          />
        </section>
        <section className="signin-form">
          <span className="wordmark">
            XELRA<span> / </span>WORKSPACE
          </span>
          <h2>Welcome back.</h2>
          <p className="muted">
            Your work, decisions and documents in one place.
          </p>
          {devSelectorOpen && devLoginEnabled ? (
            <>
              <p className="notice">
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
              {previewDeployment && (
                <button
                  type="button"
                  className="preview-button"
                  onClick={() => setDevSelectorOpen(false)}
                >
                  Return to sign in
                </button>
              )}
            </>
          ) : configured && (authConfigured || syntheticAuth) ? (
            <>
              <button
                className="primary wide"
                disabled={syntheticAuth || authBusy || (authEnabled && identity.isLoading)}
                onClick={() => void auth()}
              >
                {authEnabled && identity.isLoading ? "Checking sign-in…" : "Continue with Auth0"}
              </button>
              <p className="muted">Sign in securely with your workspace account.</p>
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
          {localDevLoginEnabled && !configured && (
            <button
              className="preview-button"
              onClick={() => void startDevLogin()}
            >
              Open sample walkthrough
            </button>
          )}
          <footer>
            XELRA · Dreniak Limited
            <br />
            <button
              type="button"
              className="preview-profile-trigger"
              onClick={() => {
                if (!previewDeployment || !devLoginEnabled) return;
                const now = performance.now();
                const sequence = devTrigger.current;
                // Count button activations across mouse, touch and keyboard.
                // Native click.detail only recognises rapid mouse multi-clicks.
                if (!sequence.count || now - sequence.startedAt > 2000) {
                  sequence.count = 0;
                  sequence.startedAt = now;
                }
                sequence.count += 1;
                if (sequence.count === 3) {
                  sequence.count = 0;
                  setDevSelectorOpen(true);
                }
              }}
            >
              Authorised access only.
            </button>
          </footer>
        </section>
      </div>
    );
  if (!data)
    return (
      <main className="loading">
        <h1>XELRA</h1>
        <p role="status">{loading ? "Opening your workspace…" : error}</p>
        {!loading && <button onClick={() => void refresh()}>Try again</button>}
        <button onClick={() => void signOut()}>Sign out</button>
      </main>
    );
  const inLens = (r: { division: Division }) =>
    lens === "combined" || r.division === (lens === "eng" ? "ENG" : "AMG");
  const requests = data.requests.filter(inLens),
    projects = data.projects.filter(inLens),
    documents = data.documents.filter(inLens);
  const pending = requests.filter(
    (r) => r.status === "pending" && r.can_decide,
  );
  const title =
    (
      {
        inbox: "Your working day",
        engineering: "Engineering",
        assets: "Asset Management",
        projects: "Projects",
        people: "People",
        documents: "Document centre",
        finance: "Finance",
        settings: "Settings",
        capture: "Field reports",
        help: "Helpdesk",
        admin: "Administration",
      } as Record<string, string>
    )[page] || "Page not found";
  const PageLayout = ["inbox", "engineering", "assets"].includes(page) ? Home : page === "projects" ? Workspace : ["settings", "capture"].includes(page) ? Flow : Collection;
  const dashboardActions: {
    label: string;
    description: string;
    icon: string;
    run: () => void;
  }[] = [];
  if (data.profile.principal === "staff") {
    dashboardActions.push(
      {
        label: "New field report",
        description: "Capture a note from the field",
        icon: "capture",
        run: () => nav("capture"),
      },
      {
        label: "Request leave",
        description: "Record time away from work",
        icon: "clock",
        run: () => setForm("leave"),
      },
      {
        label: "Claim expense",
        description: "Submit an expense for review",
        icon: "documents",
        run: () => setForm("expense"),
      },
      {
        label: "Raise requisition",
        description: "Request a purchase",
        icon: "add",
        run: () => setForm("requisition"),
      },
    );
  } else {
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
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
  const sectionDivision = lens === "eng" ? "ENG" : lens === "amg" ? "AMG" : "COR";
  return (
    <SectionScope division={sectionDivision}>
    <div className={`app${sidebarCollapsed ? " sidebar-collapsed" : ""}${page === "settings" ? " settings-page" : ""}`}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <aside className="rail">
        <SidebarDrafting />
        <div className="rail-brand-row">
          <button className="brand-link" onClick={() => nav("inbox")}>
            <span className="brand-mark">
              <SplitMark lens={lens} canSee={canSee} size={44} />
            </span>
            <span className="brand-name">
              XELRA<small>DRENIAK</small>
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
        <p className="rail-label">WORKSPACE</p>
        <nav id="primary-navigation">
          {navItems.map(([id, name]) => (
            <button
              key={id}
              aria-current={page === id ? "page" : undefined}
              title={sidebarCollapsed ? name : undefined}
              onClick={() => nav(id)}
            >
              <span className="nav-symbol" aria-hidden="true">
                <WorkspaceIcon name={id} />
              </span>
              <span className="nav-label">{name}</span>
              {id === "inbox" && pending.length > 0 && (
                <span className="count">{pending.length}</span>
              )}
              <RevisionOutline />
            </button>
          ))}
        </nav>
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
            <small className="rail-profile-role">{label(data.profile.principal)}</small>
          </div>
          <div className="rail-account-actions">
            <span className="rail-account-divider" aria-hidden="true" />
            <button
              onClick={() => void signOut()}
              title={sidebarCollapsed ? "Sign out" : undefined}
            >
              <span className="sign-out-label">Sign out</span>
              <svg
                className="sign-out-icon"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M10 17l5-5-5-5M15 12H3" />
                <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
              </svg>
            </button>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header ref={topbarRef} className="topbar lg chrome-top">
          <span className="spine" aria-hidden="true" />
          <LensMark lens={lens} canSee={canSee} />
          {data.profile.principal === "staff" || data.profile.principal === "it_admin" ? (
            (canSee.eng && canSee.amg) ? (
              <LiquidSegmented
                label="Division"
                value={lens}
                options={[
                  { value: "combined", label: "Both" },
                  { value: "eng", label: "Engineering" },
                  { value: "amg", label: "Asset Management" },
                ]}
                onChange={setLens}
              />
            ) : (
              <strong>{canSee.eng ? "Engineering" : "Asset Management"}</strong>
            )
          ) : <strong>{data.profile.principal === "client" ? "Your projects" : data.profile.principal === "contractor" ? "Your engagements" : "Audit workspace"}</strong>}
          <div className="top-actions">
            <button className="search-command" onClick={() => setPalette(true)}>
              Find or do something <kbd>Ctrl K</kbd>
            </button>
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
            <button
              aria-label={`Use ${theme === "light" ? "dark" : "light"} theme`}
              onClick={() => savePreferences({ theme: theme === "light" ? "dark" : "light", financeChartStyle })}
            >
              {theme === "light" ? "◐" : "◑"}
            </button>
          </div>
        </header>
        <PageLayout
          heading={<div className={`page-heading${page === "inbox" ? " dashboard-hero" : ""}`}>
            <div className="page-heading-copy">
              <p className="eyebrow">
                {lens === "combined"
                  ? "Dreniak workspace"
                  : lens === "eng"
                    ? "Engineering"
                    : "Asset Management"}
              </p>
              <h1>{title}</h1>
              <p className="muted">
                {page === "inbox"
                  ? "Decisions, people and progress. Start with what needs you."
                  : page === "capture"
                    ? "Record the work where it happens. Send it when you have signal."
                    : page === "settings"
                      ? "Make your workspace feel right for the way you work."
                      : ({ projects: "Track delivery, milestones and the people responsible.", engineering: "Engineering projects and documents in your division.", assets: "Asset projects and documents in your division.", people: "Contracts, time and leave for the people in your view.", documents: "Find a document, follow its history or prepare a revision.", finance: "Review financial records and the work awaiting approval.", help: "Get support and keep operational records up to date.", admin: "Review service health and audit evidence." } as Record<string, string>)[page] || "Use the navigation to return to your workspace."}
              </p>
            </div>
            <div className="actions">
              <button onClick={() => void refresh()} disabled={loading}>
                Refresh
              </button>
            </div>
          </div>}
          id="main"
          className={page === "inbox" ? "dashboard-page" : undefined}
          tabIndex={-1}
        >
          {page === "inbox" && (
            <div className="dashboard-background" aria-hidden="true">
              <img
                className="dashboard-background-image"
                src="/ag-rosa-render.webp"
                alt=""
              />
            </div>
          )}
          {preview && (
            <p className="preview-strip">
              Sample walkthrough · synthetic records · changes last for this
              session
            </p>
          )}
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
                        : "Raise a requisition"}
              </h2>
              <DraftForm
                key={form}
                draftKey={`xelra-draft-${data.profile.id}-${form}`}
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
                {form === "leave" && (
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
                    {loading ? "Sending…" : form === "register" ? "Add entry" : form === "helpdesk" ? "Send ticket" : "Send request"}
                  </button>
                  <button type="button" onClick={() => setForm("")}>
                    Close draft
                  </button>
                </div>
              </DraftForm>
            </section>
          )}
          {page === "inbox" && (
            <>
              <Suspense fallback={<p role="status" className="loading-state">Loading notifications…</p>}><NotificationHistory backend={backend} /></Suspense>
              <Suspense fallback={<p role="status" className="loading-state">Loading overview…</p>}><OperationalOverview backend={backend} /></Suspense>
              <section className="summary">
                <div className="summary-card">
                  <span className="summary-icon" aria-hidden="true"><WorkspaceIcon name="projects" /></span>
                  <div>
                    <p>Projects in view</p>
                    <strong>{projects.length}</strong>
                    <small>Authorised project register</small>
                  </div>
                </div>
                <div className="summary-card">
                  <span className="summary-icon" aria-hidden="true"><WorkspaceIcon name="clock" /></span>
                  <div>
                    <p>Waiting on you</p>
                    <strong>{pending.length}</strong>
                    <small>Decisions ready to make</small>
                  </div>
                </div>
                <div className="summary-card">
                  <span className="summary-icon" aria-hidden="true"><WorkspaceIcon name="documents" /></span>
                  <div>
                    <p>Your open requests</p>
                    <strong>
                      {
                        requests.filter(
                          (r) =>
                            r.requester === data.profile.id &&
                            r.status === "pending",
                        ).length
                      }
                    </strong>
                    <small>Follow progress below</small>
                  </div>
                </div>
                <div className="summary-card">
                  <span className="summary-icon" aria-hidden="true"><WorkspaceIcon name="sync" /></span>
                  <div>
                    <p>Field queue</p>
                    <strong>{queueCount}</strong>
                    <small>
                      {queueCount
                        ? "Saved on this device"
                        : "Nothing waiting to sync"}
                    </small>
                  </div>
                </div>
              </section>
              <section className="dashboard-quick-actions" aria-labelledby="quick-actions-heading">
                <h2 id="quick-actions-heading">Quick actions</h2>
                <div className="quick-action-grid">
                  {dashboardActions.map((action) => {
                    return (
                      <button
                        className="quick-action"
                        key={action.label}
                        onClick={action.run}
                      >
                        <span className="quick-action-icon" aria-hidden="true">
                          <WorkspaceIcon name={action.icon} />
                        </span>
                        <span>
                          <strong>{action.label}</strong>
                          <small>{action.description}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
              <div className="section-heading">
                <h2>
                  Waiting on you <span>{pending.length}</span>
                </h2>
              </div>
              <div className="approval-list">
                {pending.length ? (
                  pending.map((r) => (
                    <ApprovalCard
                      key={r.id}
                      a={{
                        id: r.id,
                        kind: r.kind as Approval["kind"],
                        title: r.payload.title,
                        requester: r.requester_name,
                        amountUgx: r.amount_ugx,
                        submittedAt: new Date(r.created_at).toLocaleDateString(
                          "en-GB",
                        ),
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
                          setMessage(
                            approve
                              ? "Decision recorded."
                              : "Sent back with your reason.",
                          );
                          await refresh();
                        } catch (e) {
                          setError((e as Error).message);
                          throw e;
                        }
                      }}
                    />
                  ))
                ) : (
                  <Empty
                    title="Nothing waiting on you."
                    text="New decisions will appear here when they need your attention."
                  />
                )}
              </div>
              <RequestWorkspace
                key={`${data.profile.id}-${lens}`}
                backend={backend}
                data={data}
                division={
                  lens === "combined" ? null : lens === "eng" ? "ENG" : "AMG"
                }
                onChanged={() => refresh()}
              />
            </>
          )}
          {page === "projects" && <Suspense fallback={<p role="status" className="loading-state">Loading workspace…</p>}><BusinessWorkspace mode="projects" backend={backend} data={data} onChanged={() => void refresh()} /></Suspense>}
          {page === "engineering" && (
            <DivisionWorkspace
              division="ENG"
              label="Engineering"
              data={data}
              onOpenDocuments={() => nav("documents")}
              onOpenProjects={() => nav("projects")}
            />
          )}
          {page === "assets" && (
            <DivisionWorkspace
              division="AMG"
              label="Asset Management"
              data={data}
              onOpenDocuments={() => nav("documents")}
              onOpenProjects={() => nav("projects")}
            />
          )}
          {page === "documents" && <Suspense fallback={<p role="status" className="loading-state">Loading documents…</p>}><DocumentWorkspace
            key={`${data.profile.id}-${lens}:${location.search}`} backend={backend} profile={data.profile}
            division={lens === "combined" ? null : lens === "eng" ? "ENG" : "AMG"}
            preview={preview} onChanged={() => void refresh()} /></Suspense>}
          {page === "people" && <Suspense fallback={<p role="status" className="loading-state">Loading workspace…</p>}><BusinessWorkspace key={`${data.profile.id}:${location.search}`} mode="people" backend={backend} data={data} onChanged={() => void refresh()} /></Suspense>}
          {page === "capture" && (
            <section className="form-panel">
              <h2>New site note</h2>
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
                    <button className="primary" disabled={capturing}>{capturing ? "Saving photos and report…" : "Save on this device"}</button>
                    <button
                      type="button"
                      disabled={!queueCount || syncing}
                      onClick={() => void sync()}
                    >
                      Sync now
                    </button>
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
          )}
          {page === "capture" && <Suspense fallback={<p role="status" className="loading-state">Loading synced reports…</p>}><FieldReportHistory key={`${data.profile.id}:${queueCount}`} backend={backend} profile={data.profile} preview={preview} /></Suspense>}
          {page === "finance" && <Suspense fallback={<p role="status" className="loading-state">Loading finance workspace…</p>}><FinanceWorkspace backend={backend} data={data} chartStyle={financeChartStyle} /></Suspense>}
          {page === "settings" && <Suspense fallback={<p role="status" className="loading-state">Loading settings…</p>}>
            <SettingsWorkspace
              profile={data.profile}
              preferences={{ theme, financeChartStyle }}
              avatarUrl={avatarUrl}
              avatarStatus={avatarStatus}
              canUploadAvatar={backend === live && configured && !preview}
              onPreferencesChange={savePreferences}
              onAvatarChange={setAvatarUrl}
              onAvatarStatus={setAvatarStatus}
            />
            {settingsStatus && <p role="status" className={settingsStatus.includes("could not") || settingsStatus.includes("invalid") ? "notice error" : "muted"}>{settingsStatus}</p>}
          </Suspense>}
          {page === "__style" && import.meta.env.DEV && <DesignStylePage />}
          {page === "help" && <Suspense fallback={<p role="status" className="loading-state">Loading workspace…</p>}><BusinessWorkspace mode="help" backend={backend} data={data} onChanged={() => void refresh()} /></Suspense>}
          {page === "admin" && can("ops.read") && <><Health backend={backend} /><Suspense fallback={<p role="status" className="loading-state">Loading audit verification…</p>}><BusinessWorkspace mode="admin" backend={backend} data={data} onChanged={() => void refresh()} /></Suspense></>}
          {![
            "inbox",
            "__style",
            "engineering",
            "assets",
            "projects",
            "people",
            "documents",
            "finance",
            "settings",
            "__style",
            "capture",
            "help",
            "admin",
          ].includes(page) && (
            <Empty
              title="This page could not be found."
              text="Use the navigation to return to your workspace."
            />
          )}
          <footer className="app-footer">
            XELRA · Dreniak Limited <span>Pre-production workspace</span>
          </footer>
        </PageLayout>
        <nav className="mobile-nav" aria-label="Mobile workspace">

            <button
              aria-current={page === "inbox" ? "page" : undefined}
              onClick={() => nav("inbox")}
            >
              Inbox
            </button>
            {(data.profile.principal === "staff" || data.profile.principal === "contractor") ? <button
              aria-current={page === "capture" ? "page" : undefined}
              onClick={() => nav("capture")}
            >
              Field reports
            </button> : <button onClick={() => nav("projects")}>Projects</button>}
            <button onClick={() => setPalette(true)}>Find</button>
            <button aria-current={page === "settings" ? "page" : undefined} onClick={() => nav("settings")}>Settings</button>
            <button onClick={() => void signOut()}>Sign out</button>

        </nav>
      </div>
      <CommandPalette dialog={dialog} commands={[...recentCommands.flatMap(id => { const command = commands.find(item => item.id === id); return command ? [{ ...command, group: "Recent" }] : []; }), ...commands]} query={query} onQuery={setQuery} onClose={() => setPalette(false)} onRun={command => { setRecentCommands(previous => [command.id, ...previous.filter(id => id !== command.id)].slice(0, 4)); command.run(nav); }} />
    </div>
    </SectionScope>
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
      <h2 id="design-system-title">Working ledger style reference</h2>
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
        <article className="matte"><p className="eyebrow">TABLE ROW</p><table><tbody><tr><td>Document number</td><td>Released</td></tr></tbody></table></article>
        <article className="matte"><p className="eyebrow">EMPTY STATE</p><h2>No items to show</h2><p className="muted">Create the first item or change the filters.</p><button className="btn btn-primary">Create item</button></article>
      </div>
    </section>
  );
}
function DivisionWorkspace({
  division,
  label,
  data,
  onOpenDocuments,
  onOpenProjects,
}: {
  division: Division;
  label: string;
  data: Snapshot;
  onOpenDocuments: () => void;
  onOpenProjects: () => void;
}) {
  const projects = data.projects.filter((project) => project.division === division);
  const documents = data.documents.filter((document) => document.division === division);
  const approvals = data.requests.filter((request) => request.division === division && request.status === "pending");
  return (
    <div className="division-home">
      <section className="summary matte" aria-label={`${label} summary`}>
        <article className="summary-card">
          <p>Active projects</p>
          <strong>{projects.length}</strong>
          <small>{projects.length ? "Current division register" : "No projects in view"}</small>
        </article>
        <article className="summary-card">
          <p>Documents</p>
          <strong>{documents.length}</strong>
          <small>{documents.length ? "Visible lifecycle records" : "No documents in view"}</small>
        </article>
        <article className="summary-card">
          <p>Pending approvals</p>
          <strong>{approvals.length}</strong>
          <small>{approvals.length ? "Decisions in the shared inbox" : "No pending decisions"}</small>
        </article>
      </section>
      <div className="division-home-grid">
        <section className="matte">
          <p className="eyebrow">{label.toUpperCase()}</p>
          <h2>{division === "ENG" ? "Delivery work" : "Asset work"}</h2>
          {projects.length ? (
            <ul className="division-record-list">
              {projects.slice(0, 6).map((project) => (
                <li key={project.code}>
                  <button type="button" className="request-title" onClick={onOpenProjects}>
                    <strong>{project.code}</strong>
                    <span>{project.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={`No ${label} projects in view.`} text="Project access and creation are controlled by the existing Projects workspace." />
          )}
          <button className="btn btn-primary" type="button" onClick={onOpenProjects}>Open Projects</button>
        </section>
        <section className="matte">
          <p className="eyebrow">SHARED DOCUMENTS</p>
          <h2>Division records</h2>
          {documents.length ? (
            <ul className="division-record-list">
              {documents.slice(0, 6).map((document) => (
                <li key={document.id}>
                  <button type="button" className="request-title" onClick={onOpenDocuments}>
                    <strong>{document.doc_no}</strong>
                    <span>{document.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={`No ${label} documents in view.`} text="Open Documents to search or create a draft when your role allows." />
          )}
          <button className="btn" type="button" onClick={onOpenDocuments}>Open Documents</button>
        </section>
      </div>
    </div>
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
  if (!health) return <p role="status">Checking operations health…</p>;
  return (
    <section className="form-panel">
      <h2>Operations health</h2>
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
function Empty({ title, text }: { title: string; text: string }) {
  return <EmptyState title={title} body={text} />;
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
  );
}
function IdentityWorkspace() {
  const { user } = useAuth0();
  return <App key={user?.sub || 'signed-out'} />;
}
createRoot(document.getElementById("root")!).render(
  <AuthenticationProvider>
    <GlassProvider>
      <IdentityWorkspace />
    </GlassProvider>
  </AuthenticationProvider>,
);
