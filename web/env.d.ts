/// <reference types="vite/client" />

// Set by the stack when it builds the site.
interface ImportMetaEnv {
  readonly VITE_CONVEX_URL: string;
  readonly VITE_CONVEX_SITE_URL: string;
}
