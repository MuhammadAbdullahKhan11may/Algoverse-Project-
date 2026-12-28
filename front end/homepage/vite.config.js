import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const appDir = fileURLToPath(new URL('.', import.meta.url));                 // front end/homepage
const codeFilesDir = fileURLToPath(new URL('../../', import.meta.url));      // code files (holds index.html)
const dashboardDir = fileURLToPath(new URL('../dashboard', import.meta.url));
const appEntry = fileURLToPath(new URL('./src/main.jsx', import.meta.url));

const norm = (p) => p.replace(/\\/g, '/').toLowerCase();

/**
 * Dashboard files have no node_modules of their own. Resolve their package
 * imports (react, lucide-react, ...) as if they were imported from the homepage
 * app, so they use homepage/node_modules: one shared React installation.
 */
function dashboardPackagesFromHomepage() {
  return {
    name: 'algoverse-dashboard-packages',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      const isPackage = !source.startsWith('.') && !source.startsWith('/') && !source.startsWith('\0') && !/^[a-zA-Z]:/.test(source);
      if (!importer || !isPackage || !norm(importer).startsWith(norm(dashboardDir))) return null;
      return this.resolve(source, appEntry, { ...options, skipSelf: true });
    },
  };
}

export default defineConfig({
  // index.html lives in "code files/", so that folder is Vite's root.
  // Everything else (node_modules, cache, build output) stays inside homepage/.
  root: codeFilesDir,
  cacheDir: fileURLToPath(new URL('./node_modules/.vite', import.meta.url)),
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  envDir: appDir,
  plugins: [dashboardPackagesFromHomepage(), react()],
  resolve: {
    // Never bundle a second copy of these packages.
    dedupe: ['react', 'react-dom', 'react-router-dom', 'framer-motion', 'lucide-react'],
  },
  server: {
    port: 5173,
    fs: { allow: [codeFilesDir, appDir, dashboardDir] },
  },
  build: {
    // Output stays in homepage/dist, as before. It is outside the root, so Vite
    // must be told explicitly that it may clear it before each build.
    outDir: fileURLToPath(new URL('./dist', import.meta.url)),
    emptyOutDir: true,
  },
});
