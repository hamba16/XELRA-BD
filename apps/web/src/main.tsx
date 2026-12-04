import { LoadingState } from "./workflow-ui";
import { WorkspaceNavigation } from "./WorkspaceNavigation";
import { InboxDashboard } from "./InboxDashboard";
import { DivisionWorkspace } from "./DivisionWorkspace";
import { DraftForm } from "./DraftForm";
import { DesignStylePage } from "./DesignStylePage";
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import { useAuth0 } from "@auth0/auth0-react";
import { AuthenticationProvider, authConfigured, authEnabled, syntheticAuth } from "./auth";
import {
  SplitMark,
  type Lens,
} from "../../../packages/lab/src/ui/LensSwitcher";
import { CommandPalette, type PaletteCommand } from "./design/CommandPalette";
import { LensMark } from "./design/LensMark";
import { EmptyState } from './design/EmptyState';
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
import { GlassProvider } from "./design/GlassProvider";
import { SectionScope } from "./design/SectionScope";
import { morphFrom, navigateWithTransition } from "./design/motion";
import { LiquidSegmented } from "./design/LiquidSegmented";
import { useRefraction } from "./design/refraction";
import {
  WorkspaceIcon,
} from "./WorkspaceMotifs";
import { Home, Collection, Workspace, Flow } from "./archetypes";
import { OperationsHealth } from "./OperationsHealth";
import { sendFieldJob } from "./field-attachments";
import { LocalFileStore, compressPhoto, fileDigest, type StoredFile } from "./local-files";
const BusinessWorkspace = lazy(() => import("./BusinessWorkspace"));
const FinanceWorkspace = lazy(() => import("./FinanceWorkspace"));
const SettingsWorkspace = lazy(() => import("./WorkspaceSettings"));
const DocumentWorkspace = lazy(() => import("./DocumentWorkspace"));
const FieldReportHistory = lazy(() => import("./FieldReportHistory"));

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
  useEffect(() => {
    const name = page === "inbox" ? "Inbox" : page === "__style" ? "Design system" : label(page);
    document.title = `${name} · XELRA`;
  }, [page]);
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
  useEffect(() => {
    if (!data) return;
    // Native dialog close restores its trigger; route focus belongs after that restoration.
    const frame = requestAnimationFrame(() => document.getElementById("main")?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [page, Boolean(data)]);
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
      <main className="signin">
        <section className="brand-panel">
          <SplitMark
            lens="combined"
            canSee={{ eng: true, amg: true }}
            size={94}
          />
          <p className="signin-product">XELRA</p>
          <p className="eyebrow">DRENIAK · LIVE THE FUTURE</p>
          <h1>
            A clearer
            <br />working day.
          </h1>
          <p>
            Engineering and Asset Management.
            <br />
            Connected work. Considered decisions.
          </p>
          <div className="signin-divisions"><span>Engineering</span><span>Asset Management</span></div>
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
      </main>
    );
  if (!data)
    return (
      <main className="loading">
        <div className="loading-brand"><SplitMark lens="combined" canSee={{ eng: true, amg: true }} size={48} /><h1>XELRA</h1></div>
        {loading ? <LoadingState label="Opening your workspace…" /> : <p role="alert">{error}</p>}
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
        __style: "XELRA design system",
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
      <WorkspaceNavigation lens={lens} canSee={canSee} sidebarCollapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(value => !value)} nav={nav} navItems={navItems}
        page={page} pendingCount={pending.length} profile={data.profile} avatarUrl={avatarUrl} signOut={signOut} />
      <div className="workspace">
        <header ref={topbarRef} className="topbar lg chrome-top">
          <span className="spine" aria-hidden="true" />
          <span className="mobile-product">XELRA</span>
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
              Find or do something <kbd>{navigator.platform.includes("Mac") ? "⌘ K" : "Ctrl K"}</kbd>
            </button>
            <button
              className={syncError ? "error" : "sync"}
              aria-expanded={queueOpen}
              aria-controls="offline-queue"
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
                  ? "XELRA / Operations"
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
            <section className="queue-panel" id="offline-queue">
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
          {page === "inbox" && <InboxDashboard backend={backend} data={data} lens={lens} queueCount={queueCount}
            dashboardActions={dashboardActions} refresh={() => refresh()} setMessage={setMessage} setError={setError} />}
          {page === "projects" && <Suspense fallback={<LoadingState label="Loading workspace…" />}><BusinessWorkspace mode="projects" backend={backend} data={data} onChanged={() => void refresh()} /></Suspense>}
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
          {page === "documents" && <Suspense fallback={<LoadingState label="Loading documents…" />}><DocumentWorkspace
            key={`${data.profile.id}-${lens}:${location.search}`} backend={backend} profile={data.profile}
            division={lens === "combined" ? null : lens === "eng" ? "ENG" : "AMG"}
            preview={preview} onChanged={() => void refresh()} /></Suspense>}
          {page === "people" && <Suspense fallback={<LoadingState label="Loading workspace…" />}><BusinessWorkspace key={`${data.profile.id}:${location.search}`} mode="people" backend={backend} data={data} onChanged={() => void refresh()} /></Suspense>}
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
          {page === "capture" && <Suspense fallback={<LoadingState label="Loading synced reports…" />}><FieldReportHistory key={`${data.profile.id}:${queueCount}`} backend={backend} profile={data.profile} preview={preview} /></Suspense>}
          {page === "finance" && <Suspense fallback={<LoadingState label="Loading finance workspace…" />}><FinanceWorkspace backend={backend} data={data} chartStyle={financeChartStyle} /></Suspense>}
          {page === "settings" && <Suspense fallback={<LoadingState label="Loading settings…" />}>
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
          {page === "help" && <Suspense fallback={<LoadingState label="Loading workspace…" />}><BusinessWorkspace mode="help" backend={backend} data={data} onChanged={() => void refresh()} /></Suspense>}
          {page === "admin" && can("ops.read") && <><OperationsHealth backend={backend} /><Suspense fallback={<LoadingState label="Loading audit verification…" />}><BusinessWorkspace mode="admin" backend={backend} data={data} onChanged={() => void refresh()} /></Suspense></>}
          {page === "admin" && !can("ops.read") && <Empty title="Administration is restricted." text="This workspace role cannot view operational health or audit tools." />}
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
            </button> : <button aria-current={page === "projects" ? "page" : undefined} onClick={() => nav("projects")}>Projects</button>}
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
