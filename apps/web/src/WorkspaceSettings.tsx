import { useEffect, useState, type ReactNode } from "react";
import type { Profile } from "./data";
import { removeProfileImage, uploadProfileImage } from "./data";
import type { FinanceChartStyle, WorkspacePreferences } from "./workspace-preferences";
import { useGlass, type GlassPref, type MotionPref, type DensityPref } from "./design/GlassProvider";

type Props = {
  profile: Profile;
  preferences: WorkspacePreferences;
  avatarUrl: string;
  avatarStatus: string;
  canUploadAvatar: boolean;
  onPreferencesChange: (preferences: WorkspacePreferences) => void;
  onAvatarChange: (url: string) => void;
  onAvatarStatus: (status: string) => void;
  onRequestPasswordReset?: () => void;
  passwordResetBusy?: boolean;
  /** Extra sections (Notifications for everyone; approvals and company controls for Directors). */
  more?: (section: string) => ReactNode;
  moreNav?: [string, string][];
};

const chartOptions: { value: FinanceChartStyle; label: string; detail: string }[] = [
  { value: "columns", label: "Columns", detail: "Compare amounts month by month" },
  { value: "line", label: "Line", detail: "Follow movement over time" },
  { value: "area", label: "Area", detail: "Emphasise month-to-month magnitude" },
];

async function prepareAvatar(file: File): Promise<Blob> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw Error("Choose a JPEG, PNG or WebP profile photo.");
  if (!file.size || file.size > 5 * 1024 * 1024)
    throw Error("Choose a profile photo smaller than 5 MB.");
  const image = await createImageBitmap(file);
  try {
    const side = Math.min(image.width, image.height);
    if (side < 1) throw Error("This profile photo could not be read.");
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) throw Error("This browser could not prepare the profile photo.");
    if (image.width > 8000 || image.height > 8000 || image.width * image.height > 25000000)
      throw Error("Choose a profile photo with dimensions no larger than 25 megapixels.");
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 256, 256);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob || blob.size > 256 * 1024)
      throw Error("This profile photo could not be reduced to the 256 KB upload limit.");
    return blob;
  } finally {
    image.close();
  }
}

export default function WorkspaceSettings({
  profile,
  preferences,
  avatarUrl,
  avatarStatus,
  canUploadAvatar,
  onPreferencesChange,
  onAvatarChange,
  onAvatarStatus,
  onRequestPasswordReset,
  passwordResetBusy = false,
  more,
  moreNav = [],
}: Props) {
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const { pref, motion, density, setPref, setMotion, setDensity } = useGlass();
  const categories: [string, string][] = [
    ["#settings-profile", "Profile"], ["#settings-appearance", "Appearance"],
    ["#settings-finance", "Finance visuals"], ...moreNav,
  ];
  const [requestedSection, setRequestedSection] = useState(() => location.hash);
  const section = categories.some(([id]) => id === requestedSection) ? requestedSection : "#settings-profile";
  useEffect(() => {
    const sync = () => {
      // The shared skip link moves focus without changing the selected category.
      if (location.hash !== "#main") setRequestedSection(location.hash);
    };
    addEventListener("hashchange", sync);
    addEventListener("popstate", sync);
    return () => { removeEventListener("hashchange", sync); removeEventListener("popstate", sync); };
  }, []);
  const chooseSection = (id: string) => {
    history.pushState({}, "", id);
    setRequestedSection(id);
  };

  async function upload(file: File | undefined) {
    if (!file) return;
    setAvatarBusy(true);
    setAvatarError("");
    try {
      const image = await prepareAvatar(file);
      const url = await uploadProfileImage(profile.id, image);
      onAvatarChange(url);
      onAvatarStatus("Profile photo updated. It is stored privately with your account.");
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : "The profile photo could not be uploaded.");
    } finally {
      setAvatarBusy(false);
    }
  }

  async function remove() {
    setAvatarBusy(true);
    setAvatarError("");
    try {
      await removeProfileImage(profile.id);
      onAvatarChange("");
      onAvatarStatus("Profile photo removed.");
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : "The profile photo could not be removed.");
    } finally {
      setAvatarBusy(false);
    }
  }

  return (
    <div className="settings-layout">
      <nav className="settings-nav" aria-label="Settings sections">
        <p className="eyebrow">Preferences & controls</p>
        <div className="settings-category-list">
          {categories.map(([href, text]) => <a key={href} href={href} aria-current={section === href ? "page" : undefined} aria-controls={href.slice(1)} onClick={event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault(); chooseSection(href);
          }}>{text}<span aria-hidden="true">›</span></a>)}
        </div>
        <label className="settings-category-select">Settings category<select value={section} onChange={event => chooseSection(event.target.value)}>
          {categories.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </select></label>
        <p className="settings-scope-note">Personal preferences apply to your profile. Company controls apply across the workspace.</p>
      </nav>
      <div className="settings-sections">
        <section id="settings-profile" className="settings-card" hidden={section !== "#settings-profile"} aria-labelledby="settings-profile-title">
          <div className="settings-section-copy">
            <p className="eyebrow">YOUR ACCOUNT</p>
            <h2 id="settings-profile-title">Profile</h2>
            <p className="muted">Personalise your XELRA workspace identity.</p>
          </div>
          <div className="settings-profile-content">
            <div className="settings-identity">
              <span className="settings-avatar" aria-hidden="true">
                {avatarUrl ? <img src={avatarUrl} alt="" /> : <span>{profile.name.trim().slice(0, 1).toUpperCase()}</span>}
              </span>
              <div>
                <strong>{profile.name}</strong>
                <p>{profile.principal.replaceAll("_", " ")} · {profile.divisions.join(", ") || "No division assigned"}</p>
              </div>
            </div>
            <div className="settings-profile-fields">
              <label>
                Display name
                <input value={profile.name} readOnly />
              </label>
              <label>
                Workspace role
                <input value={profile.principal.replaceAll("_", " ")} readOnly />
              </label>
            </div>
            {onRequestPasswordReset && (
              <div className="settings-account-actions">
                <button type="button" onClick={onRequestPasswordReset} disabled={passwordResetBusy}>
                  {passwordResetBusy ? "Sending password link…" : "Email password setup/reset link"}
                </button>
                <small>A secure link will be sent to your signed-in account email.</small>
              </div>
            )}
            <div className="settings-avatar-actions">
              <label className="settings-upload">
                {avatarBusy ? "Saving photo…" : "Upload profile photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Upload profile photo"
                  disabled={!canUploadAvatar || avatarBusy}
                  onChange={event => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    void upload(file);
                  }}
                />
              </label>
              {avatarUrl && <button type="button" disabled={!canUploadAvatar || avatarBusy} onClick={() => void remove()}>Remove photo</button>}
              {!canUploadAvatar && <small>Photo uploads are disabled in local sample mode. In a live workspace, images are private to your account.</small>}
              {avatarError && <p role="alert" className="notice error">{avatarError}</p>}
              {avatarStatus && <p role="status">{avatarStatus}</p>}
            </div>
          </div>
        </section>

        <section id="settings-appearance" className="settings-card" hidden={section !== "#settings-appearance"} aria-labelledby="settings-appearance-title">
          <div className="settings-section-copy">
            <p className="eyebrow">WORKSPACE DISPLAY</p>
            <h2 id="settings-appearance-title">Appearance</h2>
            <p className="muted">Choose how XELRA presents information on this device.</p>
          </div>
          <div className="settings-controls">
            <fieldset className="settings-choice-group">
              <legend>Colour theme</legend>
              <div className="settings-choice-grid settings-theme-options">
                {(["light", "dark"] as const).map(theme => (
                  <button key={theme} type="button" aria-pressed={preferences.theme === theme} onClick={() => onPreferencesChange({ ...preferences, theme })}>
                    <span className={`theme-swatch theme-swatch--${theme}`} aria-hidden="true" />
                    <strong>{theme === "light" ? "Light" : "Dark"}</strong>
                    <small>{theme === "light" ? "Muted stone surfaces" : "Low-light contrast"}</small>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="settings-choice-group">
              <legend>Glass</legend>
              <p className="muted">Navigation glass is quieter with a solid surface fallback for busy or low-contrast conditions.</p>
              <div className="settings-choice-grid">
                {([
                  ["auto", "Auto", "Choose the best supported tier"],
                  ["frosted", "Frosted", "Blur and specular rim"],
                  ["solid", "Solid", "Opaque, solid surfaces"],
                ] as [GlassPref, string, string][]).map(([value, label, detail]) => (
                  <button key={value} type="button" aria-pressed={pref === value} onClick={() => setPref(value)}>
                    <strong>{label}</strong>
                    <small>{detail}</small>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="settings-choice-group">
              <legend>Density</legend>
              <div className="settings-choice-grid">
                {([
                  ["comfortable", "Comfortable", "48px record rows"],
                  ["compact", "Compact", "40px record rows"],
                ] as [DensityPref, string, string][]).map(([value, label, detail]) => (
                  <button key={value} type="button" aria-pressed={density === value} onClick={() => setDensity(value)}>
                    <strong>{label}</strong>
                    <small>{detail}</small>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="settings-choice-group">
              <legend>Motion</legend>
              <div className="settings-choice-grid">
                {([
                  ["system", "System", "Follow device preferences"],
                  ["reduce", "Reduced", "Keep simple transitions only"],
                ] as [MotionPref, string, string][]).map(([value, label, detail]) => (
                  <button key={value} type="button" aria-pressed={motion === value} onClick={() => setMotion(value)}>
                    <strong>{label}</strong>
                    <small>{detail}</small>
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        </section>
        <section id="settings-finance" className="settings-card" hidden={section !== "#settings-finance"} aria-labelledby="settings-finance-title">
          <div className="settings-section-copy">
            <p className="eyebrow">REPORT PRESENTATION</p>
            <h2 id="settings-finance-title">Finance visuals</h2>
          </div>
          <div className="settings-controls">
            <fieldset className="settings-choice-group">
              <legend>Finance chart style</legend>
              <p className="muted">Used across every finance dashboard. This changes presentation only, not the underlying figures.</p>
              <div className="settings-choice-grid">
                {chartOptions.map(option => (
                  <button key={option.value} type="button" aria-pressed={preferences.financeChartStyle === option.value} onClick={() => onPreferencesChange({ ...preferences, financeChartStyle: option.value })}>
                    <span className={`chart-swatch chart-swatch--${option.value}`} aria-hidden="true"><i /><i /><i /><i /></span>
                    <strong>{option.label}</strong>
                    <small>{option.detail}</small>
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        </section>
        {more?.(section)}
      </div>
    </div>
  );
}
