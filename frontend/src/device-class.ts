// Phone, tablet, or desktop, from what the browser says. From diagnostics.ts of the original.

export type DeviceClass = "tablet" | "phone" | "desktop";

/** Phone, tablet or desktop from the User-Agent, the screen's shorter side (CSS px) and touch points. */
export function deviceClass(ua: string, shortSide: number, touchPoints: number): DeviceClass {
  if (/iPad|Tablet|Silk|\bKF[A-Z]{2,4}\b/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) return "tablet";
  if (/iPhone|iPod|Windows Phone/.test(ua)) return "phone";
  if (/Android/.test(ua)) return /Mobile/.test(ua) && shortSide < 600 ? "phone" : "tablet";
  if (touchPoints > 0 && shortSide > 0 && shortSide < 500) return "phone";
  return "desktop";
}
