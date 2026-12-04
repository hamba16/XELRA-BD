import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

export function DraftForm({
  draftKey,
  onSubmit,
  children,
}: {
  draftKey: string;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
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
