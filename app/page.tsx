import App from "../src/main";
import { catalog, catalogVersion } from "../server/store";

import type { Catalog } from "../src/shared";

// The page is built with the latest sheet data already in it, so the pieces
// show the moment it opens. It is rebuilt in the background at most once a
// minute, and straight away when a visitor's browser sees newer sheet data.
export const revalidate = 60;

export default async function Page() {
  let initial: Catalog | null = null;
  let version = "";
  try {
    initial = await catalog();
    version = catalogVersion(initial);
  } catch {
    // The sheet could not be reached: the browser loads the pieces itself.
  }
  return <App initial={initial} version={version} />;
}
