"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PortalShell } from "@/components/tirdo-auth/portal-shell";

type RequestRow = {
  documentId: string;
  collectionLabel: string;
  title: string;
  requestedBy: string;
  departmentSlug: string;
  href: string;
};

export default function ApprovalsPage() {
  const [rows, setRows] = useState<RequestRow[] | null>(null);
  const [canReview, setCanReview] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/portal/approvals")
      .then(async (res) => {
        if (res.status === 401) {
          window.location.href = "/portal/login";
          return null;
        }
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Could not load approval requests.");
        return json;
      })
      .then((json) => {
        if (!json) return;
        setCanReview(Boolean(json.canReview));
        setRows(Array.isArray(json.results) ? json.results : []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load approval requests."));
  }, []);

  return (
    <PortalShell>
      <h1 className="font-serif text-2xl font-bold text-[#0A192F]">Requests to approve</h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-600">
        Open a request, read the content, then approve it to publish. You only see items sent by someone else for your department.
      </p>
      {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
      {!rows && !error && <p className="mt-6 text-sm text-slate-500">Loading…</p>}
      {rows && rows.length === 0 && (
        <div className="mt-6 max-w-2xl rounded-lg border bg-white p-6 text-sm text-slate-600">
          {canReview
            ? "Nothing is waiting for you. When an officer saves an item with your department and requests publish, it appears here."
            : "This account is not assigned as a Head of Department, division head, or Director General. Ask a user administrator to set that duty on Edit access."}
        </div>
      )}
      {rows && rows.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-lg border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Content</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">From</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.documentId} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium text-[#0A192F]">{row.title}</td>
                  <td className="px-4 py-3">{row.collectionLabel}</td>
                  <td className="px-4 py-3">{row.requestedBy}</td>
                  <td className="px-4 py-3">{row.departmentSlug || "Not set"}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={row.href} className="rounded-md bg-[#0A192F] px-3 py-1.5 text-xs font-semibold text-white">
                      Review content
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PortalShell>
  );
}
