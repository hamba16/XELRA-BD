import { useEffect, type RefObject } from "react";
import { useGlass } from "./GlassProvider";

const SVG_NS = "http://www.w3.org/2000/svg";
const mapCache = new Map<string, string>();

function defs(): SVGDefsElement {
  let svg = document.getElementById("lg-defs") as SVGSVGElement | null;
  if (!svg) {
    svg = document.createElementNS(SVG_NS, "svg") as SVGSVGElement;
    svg.id = "lg-defs";
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.style.position = "absolute";
    svg.appendChild(document.createElementNS(SVG_NS, "defs"));
    document.body.appendChild(svg);
  }
  return svg.querySelector("defs") as SVGDefsElement;
}

export function buildMapData(width: number, height: number, radius: number, bezel: number): Uint8ClampedArray<ArrayBuffer> {
  const data = new Uint8ClampedArray(new ArrayBuffer(width * height * 4));
  const hx = width / 2;
  const hy = height / 2;
  const rr = Math.min(radius, hx, hy);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - hx;
      const py = y + 0.5 - hy;
      const qx = Math.abs(px) - (hx - rr);
      const qy = Math.abs(py) - (hy - rr);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const outside = Math.hypot(ox, oy);
      const depth = -(outside + Math.min(Math.max(qx, qy), 0) - rr);
      let r = 128;
      let g = 128;
      if (depth >= 0 && depth < bezel) {
        const strength = (1 - depth / bezel) ** 2;
        const sx = px < 0 ? -1 : 1;
        const sy = py < 0 ? -1 : 1;
        let nx: number;
        let ny: number;
        if (outside > 0) {
          nx = (ox / outside) * sx;
          ny = (oy / outside) * sy;
        } else if (qx > qy) {
          nx = sx;
          ny = 0;
        } else {
          nx = 0;
          ny = sy;
        }
        r = Math.round(128 - 127 * strength * nx);
        g = Math.round(128 - 127 * strength * ny);
      }
      const index = (y * width + x) * 4;
      data[index] = r;
      data[index + 1] = g;
      data[index + 2] = 128;
      data[index + 3] = 255;
    }
  }
  return data;
}

function mapUrl(width: number, height: number, radius: number, bezel: number): string {
  const key = `${width}x${height}r${radius}b${bezel}`;
  const cached = mapCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return "";
  context.putImageData(new ImageData(buildMapData(width, height, radius, bezel), width, height), 0, 0);
  const url = canvas.toDataURL("image/png");
  mapCache.set(key, url);
  return url;
}

export function useRefraction(
  ref: RefObject<HTMLElement | null>,
  options: { bezel?: number; scale?: number; blur?: number } = {},
) {
  const { tier } = useGlass();
  const { bezel = 22, scale = 34, blur = 2 } = options;
  useEffect(() => {
    const element = ref.current;
    if (!element || tier !== "refract") return;
    const id = `lg-${Math.random().toString(36).slice(2, 9)}`;
    let filter: SVGFilterElement | null = null;
    let raf = 0;
    const clear = () => {
      filter?.remove();
      filter = null;
      element.style.removeProperty("--lg-refract");
      element.removeAttribute("data-refract");
    };
    const build = () => {
      const width = Math.round(element.offsetWidth);
      const height = Math.round(element.offsetHeight);
      if (width < 24 || height < 24 || width > 800 || height > 800) {
        clear();
        return;
      }
      const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius) || 16;
      const url = mapUrl(width, height, radius, bezel);
      if (!url) {
        clear();
        return;
      }
      filter?.remove();
      filter = document.createElementNS(SVG_NS, "filter") as SVGFilterElement;
      filter.id = id;
      filter.setAttribute("filterUnits", "userSpaceOnUse");
      filter.setAttribute("primitiveUnits", "userSpaceOnUse");
      filter.setAttribute("x", "0");
      filter.setAttribute("y", "0");
      filter.setAttribute("width", String(width));
      filter.setAttribute("height", String(height));
      filter.setAttribute("color-interpolation-filters", "sRGB");
      filter.innerHTML =
        `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="soft"/>` +
        `<feImage href="${url}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="none" result="map"/>` +
        `<feDisplacementMap in="soft" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/>`;
      defs().appendChild(filter);
      element.style.setProperty("--lg-refract", `url(#${id})`);
      element.setAttribute("data-refract", "");
    };
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(build);
    });
    observer.observe(element);
    build();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      clear();
    };
  }, [ref, tier, bezel, scale, blur]);
}
