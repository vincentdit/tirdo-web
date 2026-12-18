import { IamError, kcAdmin, kcJson } from "@/lib/iam-keycloak";

type PortalKeycloakUser = {
  id: string;
  email?: string;
  enabled?: boolean;
};

type PortalKeycloakUserInput = {
  email: string;
  firstname?: string;
  lastname?: string;
  password: string;
  role: "tirdo-admin" | "content-editor";
  rejectExisting?: boolean;
  updateExistingPassword?: boolean;
};

export async function syncPortalKeycloakUser(input: PortalKeycloakUserInput) {
  const email = input.email.trim().toLowerCase();
  const users = await kcJson<PortalKeycloakUser[]>(`/users?email=${encodeURIComponent(email)}&exact=true`);
  const existing = users.find((user) => String(user.email || "").trim().toLowerCase() === email);
  let id = existing ? String(existing.id || "") : "";
  let created = false;

  if (existing && input.rejectExisting) {
    throw new IamError("A TIRDO sign-in account already exists for this email. Use IAM User Management to grant Content Manager access.", 409);
  }

  if (existing && existing.enabled === false) {
    throw new IamError("This TIRDO sign-in account is disabled. Enable it in IAM User Management first.", 409);
  }

  if (existing && input.updateExistingPassword) {
    const reset = await kcAdmin(`/users/${encodeURIComponent(id)}/reset-password`, {
      method: "PUT",
      body: JSON.stringify({ type: "password", value: input.password, temporary: false }),
    });
    if (!reset.ok) throw new IamError("Could not synchronize the TIRDO sign-in password.", 502);
  }

  if (!existing) {
    const result = await kcAdmin("/users", {
      method: "POST",
      body: JSON.stringify({
        username: email,
        email,
        firstName: String(input.firstname || ""),
        lastName: String(input.lastname || ""),
        enabled: true,
        requiredActions: [],
        credentials: [{ type: "password", value: input.password, temporary: false }],
      }),
    });
    if (!result.ok) throw new IamError("Could not create the TIRDO sign-in account.", 502);
    id = String(result.headers.get("location") || "").split("/").filter(Boolean).pop() || "";
    if (!id) {
      const createdUsers = await kcJson<PortalKeycloakUser[]>(`/users?email=${encodeURIComponent(email)}&exact=true`);
      id = String(createdUsers.find((user) => String(user.email || "").trim().toLowerCase() === email)?.id || "");
    }
    if (!id) throw new IamError("The TIRDO sign-in account was created but could not be identified.", 502);
    created = true;
  }

  if (!id) throw new IamError("Could not identify the TIRDO sign-in account.", 502);

  try {
    const role = await kcJson<Record<string, unknown>>(`/roles/${encodeURIComponent(input.role)}`);
    const mapping = await kcAdmin(`/users/${encodeURIComponent(id)}/role-mappings/realm`, {
      method: "POST",
      body: JSON.stringify([role]),
    });
    if (!mapping.ok) throw new IamError("Could not grant Content Manager sign-in access.", 502);
  } catch (error) {
    if (created) {
      const removed = await deletePortalKeycloakUser(id);
      if (!removed) {
        throw new IamError("The TIRDO sign-in account was created, but access setup failed and the account could not be removed.", 502);
      }
    }
    throw error;
  }

  return { id, created };
}

export async function deletePortalKeycloakUser(id: string) {
  const response = await kcAdmin(`/users/${encodeURIComponent(id)}`, { method: "DELETE" });
  return response.ok || response.status === 404;
}
