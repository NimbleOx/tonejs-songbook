import { defineConfig } from "cf/config";

// The site is an assets-only Worker: `npm run deploy` builds dist/ with Vite
// and uploads it with `cf deploy dist`. The domain is attached on each deploy.
export default defineConfig({
  worker: {
    name: "warrick-band",
    compatibilityDate: "2026-12-10",
    domains: ["warrick.band", "www.warrick.band"],
  },
});
