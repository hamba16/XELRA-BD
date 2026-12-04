import { SplitMark, type Lens } from "../../../packages/lab/src/ui/LensSwitcher";
import { RevisionOutline, SidebarDrafting, WorkspaceIcon } from "./WorkspaceMotifs";
import type { Profile } from "./data";

export function WorkspaceNavigation({ lens, canSee, sidebarCollapsed, onToggle, nav, navItems, page, pendingCount, profile, avatarUrl, signOut }: {
  lens: Lens; canSee: { eng: boolean; amg: boolean }; sidebarCollapsed: boolean;
  onToggle: () => void; nav: (page: string) => void; navItems: string[][]; page: string;
  pendingCount: number; profile: Profile; avatarUrl: string; signOut: () => Promise<void>;
}) {
  const label = (value: string) => value.replaceAll("_", " ").replace(/^./, c => c.toUpperCase());
  return (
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
            onClick={() => onToggle()}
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
        <nav id="primary-navigation" aria-label="Primary workspace">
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
              {id === "inbox" && pendingCount > 0 && (
                <span className="count">{pendingCount}</span>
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
            <strong className="rail-profile-name">{profile.name}</strong>
            <small className="rail-profile-role">{label(profile.principal)}</small>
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
  );
}
