import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { cmsAccountCanManageContent } from "@/lib/cms-sso-access";
import { canOpenContentManagementAccount, workspaceServices } from "@/lib/e-service-access";
import { readOidcAccessToken, readOidcBrowserSession } from "@/lib/oidc-session-cookie";
import { getEServices } from "@/lib/strapi";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = readOidcBrowserSession(cookies());
  if (!session) {
    return NextResponse.json({ authenticated: false, services: [] }, { status: 401 });
  }
  const items = await getEServices();
  const token = readOidcAccessToken(cookies());
  const cmsAccount = await cmsAccountCanManageContent(token);
  return NextResponse.json({
    authenticated: true,
    services: workspaceServices(items, session.roles),
    contentManagement: canOpenContentManagementAccount(session.roles, cmsAccount),
    staffPortal: session.roles.includes("staff") || session.roles.includes("tirdo-admin"),
  });
}
