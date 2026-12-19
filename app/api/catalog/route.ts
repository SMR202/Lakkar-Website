import { revalidatePath } from "next/cache";

import { catalog, catalogVersion } from "../../../server/store";

export const dynamic = "force-dynamic";

export async function GET(request?: Request) {
  try {
    const data = await catalog();
    // The page sends the version it was built with. When the sheet has
    // changed since, rebuild the page so the next visitor gets it at once.
    const built = request ? new URL(request.url).searchParams.get("v") : null;
    if (built && built !== catalogVersion(data)) {
      try {
        revalidatePath("/");
      } catch {
        // Rebuilding is best effort; the fresh data is still returned.
      }
    }
    return Response.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      {
        error:
          "The collection is temporarily unavailable. Please try again shortly.",
      },
      { status: 503 },
    );
  }
}
