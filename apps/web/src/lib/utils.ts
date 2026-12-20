export { cn } from "cn";

const UNITLESS = new Set([
  "font-weight",
  "opacity",
  "z-index",
  "order",
  "flex",
  "flex-grow",
  "flex-shrink",
  "zoom",
  "scale",
  "fill-opacity",
  "stroke-opacity",
  "line-height",
]);

function kebab(key: string) {
  return key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
}

/**
 * React風の style オブジェクト（camelCase・数値px）を
 * Solid が要求する CSS 文字列に変換する。
 */
export function css(
  style: Record<string, string | number | undefined>,
): string {
  return Object.entries(style)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => {
      const prop = kebab(k);
      const value =
        typeof v === "number" && v !== 0 && !UNITLESS.has(prop)
          ? `${v}px`
          : String(v);
      return `${prop}:${value}`;
    })
    .join(";");
}
