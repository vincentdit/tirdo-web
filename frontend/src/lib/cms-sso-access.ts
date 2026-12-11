import { cmsBase } from "@/lib/portal";

/** True when this TIRDO identity already has an active Content Management account. */
export async function cmsAccountCanManageContent(accessToken: string): Promise<boolean> {
  if (!accessToken) return false;
  try {
    const res = await fetch(`${cmsBase()}/portal-internal/cms-access`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return false;
    const json = (await res.json().catch(() => ({}))) as { contentManagement?: boolean };
    return json.contentManagement === true;
  } catch {
    return false;
  }
}
