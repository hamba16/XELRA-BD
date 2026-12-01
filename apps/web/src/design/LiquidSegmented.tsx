import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useRefraction } from "./refraction";

type Option<T extends string> = { value: T; label: string };

export function LiquidSegmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const rootRef = useRef<HTMLDivElement>(null);
  useRefraction(rootRef);
  const [thumb, setThumb] = useState({ x: 0, w: 0, ready: false });

  useLayoutEffect(() => {
    const measure = () => {
      const element = refs.current[value];
      if (element) setThumb({ x: element.offsetLeft, w: element.offsetWidth, ready: true });
    };
    measure();
    const parent = refs.current[value]?.parentElement;
    const observer = new ResizeObserver(measure);
    if (parent) observer.observe(parent);
    return () => observer.disconnect();
  }, [value, options]);

  const onKey = (event: KeyboardEvent) => {
    const index = options.findIndex((option) => option.value === value);
    const step = event.key === "ArrowRight" || event.key === "ArrowDown"
      ? 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? -1
        : 0;
    if (!step) return;
    event.preventDefault();
    const next = options[(index + step + options.length) % options.length];
    onChange(next.value);
    refs.current[next.value]?.focus();
  };

  return (
    <div ref={rootRef} className="lq-seg" role="radiogroup" aria-label={label} onKeyDown={onKey}>
      <span
        className="lq-thumb"
        aria-hidden="true"
        style={{ width: thumb.w, transform: `translateX(${thumb.x}px)`, opacity: thumb.ready ? 1 : 0 }}
      />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          tabIndex={option.value === value ? 0 : -1}
          ref={(element) => { refs.current[option.value] = element; }}
          className="lq-opt"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
