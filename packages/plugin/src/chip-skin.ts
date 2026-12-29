import type { RuntimeState } from "./types.js";

/** The chip's tokens, inlined because it lives in the host page. */
export type ChipSkin = {
  screen: string; button: string; hover: string; rule: string; border: string; ink: string; ink2: string; ink3: string;
  accent: string; accentInk: string; accentHover: string; wait: string; notice: string; cut: string; ok: string; sans: string;
  radius: string; radiusOpen: string; buttonRadius: string; buttonAlign: string; shadow: string; backdrop: string;
};
const PHONE_SANS = '-apple-system,BlinkMacSystemFont,"SF Pro Text","Pretendard Variable",Pretendard,"Pretendard JP","Noto Sans JP","Noto Sans SC",system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const PHONE_CHIP_LIGHT: ChipSkin = {
  screen: "rgba(255,255,255,.8)", button: "rgba(118,118,128,.12)", hover: "rgba(118,118,128,.2)", rule: "rgba(60,60,67,.18)", border: ".5px solid rgba(0,0,0,.08)",
  ink: "#000000", ink2: "rgba(60,60,67,.85)", ink3: "#6C6C70", accent: "#007AFF", accentInk: "#ffffff", accentHover: "#0A6CE0", wait: "#BF7000", notice: "#FF9500", cut: "#FF3B30", ok: "#34C759",
  sans: PHONE_SANS, radius: "50%", radiusOpen: "16px", buttonRadius: "10px", buttonAlign: "center", shadow: "0 10px 30px -8px rgba(0,0,0,.28)", backdrop: "blur(24px) saturate(1.8)",
};
const PHONE_CHIP_DARK: ChipSkin = {
  screen: "rgba(30,30,32,.8)", button: "rgba(118,118,128,.24)", hover: "rgba(118,118,128,.36)", rule: "rgba(84,84,88,.6)", border: ".5px solid rgba(255,255,255,.12)",
  ink: "#ffffff", ink2: "rgba(235,235,245,.82)", ink3: "rgba(235,235,245,.6)", accent: "#0A84FF", accentInk: "#ffffff", accentHover: "#3395FF", wait: "#FFD60A", notice: "#FF9F0A", cut: "#FF453A", ok: "#30D158",
  sans: PHONE_SANS, radius: "50%", radiusOpen: "16px", buttonRadius: "10px", buttonAlign: "center", shadow: "0 10px 30px -8px rgba(0,0,0,.6)", backdrop: "blur(24px) saturate(1.8)",
};
export function chipSkin(settings: Pick<RuntimeState["settings"], "dashboardTheme">): ChipSkin {
  return settings.dashboardTheme === "light" ? PHONE_CHIP_LIGHT : PHONE_CHIP_DARK;
}
