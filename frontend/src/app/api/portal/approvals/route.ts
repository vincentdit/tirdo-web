import { NextResponse } from "next/server";
import { approverCanSeeReview, collectionBySlug } from "@/lib/portal";
import { loadAccess } from "../_access";
import { portalToken, unauthorized } from "../_cms";
import { listPendingPublishReviews } from "../_reviews";

export async function GET() {
  const token = portalToken();
  if (!token) return unauthorized();
  const access = await loadAccess(token);
  if (!access) return NextResponse.json({ error: "Session expired. Sign in again." }, { status: 401 });

  const reviews = await listPendingPublishReviews(token);
  const results = reviews
    .filter((review) =>
      approverCanSeeReview({
        email: access.email,
        isHod: access.isHod,
        isSectionHead: access.isSectionHead,
        isDg: access.isDg,
        isSuperAdmin: access.isSuperAdmin,
        departments: access.departments,
        sectionSlugs: access.sectionSlugs,
        review,
      })
    )
    .map((review) => {
      const col = collectionBySlug(review.collectionSlug);
      return {
        documentId: review.documentId,
        collectionSlug: review.collectionSlug,
        collectionLabel: col?.label || review.collectionSlug,
        entryId: review.entryId,
        title: review.title || "Untitled",
        requestedBy: review.requestedBy || "",
        departmentSlug: review.departmentSlug || "",
        approvalPath: review.approvalPath || "hod",
        href: col && review.entryId ? `/portal/${col.slug}/${review.entryId}?review=1` : "",
      };
    })
    .filter((row) => row.href);

  return NextResponse.json({
    count: results.length,
    canReview: access.isHod || access.isSectionHead || access.isDg,
    results,
  });
}
