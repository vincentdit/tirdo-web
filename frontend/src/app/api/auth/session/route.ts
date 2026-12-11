import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { cmsAccountCanManageContent } from "@/lib/cms-sso-access";
import { canOpenContentManagementAccount } from "@/lib/e-service-access";
import { clientFacingRoles, readOidcAccessToken, readOidcBrowserSession } from "@/lib/oidc-session-cookie";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = readOidcBrowserSession(cookies());
  if (!session) {
    return NextResponse.json({ authenticated: false, roles: [] });
  }
  const token = readOidcAccessToken(cookies());
  const cmsAccount = await cmsAccountCanManageContent(token);
  return NextResponse.json({
    authenticated: true,
    sub: session.sub,
    username: session.username,
    name: session.name,
    email: session.email,
    roles: clientFacingRoles(session.roles),
    contentManagement: canOpenContentManagementAccount(session.roles, cmsAccount),
  });
}
