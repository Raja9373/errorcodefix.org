import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import {defineConfig} from 'vite';
import {resolveRouteSsr} from './api/fix.js';

const rootDir = import.meta.dirname;

export default defineConfig(() => {
  return {
    optimizeDeps: {
      entries: [],
      noDiscovery: true,
    },
    plugins: [
      {
        name: 'serve-large-static-index-directly',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const rawUrl = req.url || '/';
            const urlPath = rawUrl.split('?')[0];
            const acceptEnc = String(req.headers['accept-encoding'] || '');
            const supportsGzip = acceptEnc.includes('gzip');

            // Let Vite internal endpoints & source assets pass through untouched
            if (
              urlPath.startsWith('/@') ||
              urlPath.startsWith('/__') ||
              urlPath.startsWith('/node_modules/') ||
              urlPath.startsWith('/src/')
            ) {
              return next();
            }

            // Serve lazy-loaded /assets/* bundles with 7-day cache & gzip compression
            if (urlPath.startsWith('/assets/')) {
              const relPath = urlPath.replace(/^\/+/, '');
              const targetFile = path.join(rootDir, relPath);
              if (fs.existsSync(targetFile) && fs.statSync(targetFile).isFile()) {
                const ext = path.extname(targetFile).toLowerCase();
                const mimeMap: Record<string, string> = {
                  '.js': 'application/javascript; charset=utf-8',
                  '.css': 'text/css; charset=utf-8',
                  '.jpg': 'image/jpeg',
                  '.jpeg': 'image/jpeg',
                  '.png': 'image/png',
                  '.webp': 'image/webp',
                  '.svg': 'image/svg+xml',
                  '.ico': 'image/x-icon',
                };
                const contentType = mimeMap[ext] || 'application/octet-stream';
                const isCompressible = ext === '.js' || ext === '.css' || ext === '.svg';
                res.statusCode = 200;
                res.setHeader('Content-Type', contentType);
                res.setHeader('Cache-Control', isCompressible ? 'public, max-age=604800, s-maxage=604800, immutable' : 'public, max-age=604800, s-maxage=604800');
                const gzFile = targetFile + '.gz';
                if (isCompressible && supportsGzip && fs.existsSync(gzFile)) {
                  res.setHeader('Vary', 'Accept-Encoding');
                  res.setHeader('Content-Encoding', 'gzip');
                  fs.createReadStream(gzFile).pipe(res);
                  return;
                }
                if (isCompressible && supportsGzip) {
                  res.setHeader('Vary', 'Accept-Encoding');
                  res.setHeader('Content-Encoding', 'gzip');
                  fs.createReadStream(targetFile).pipe(zlib.createGzip()).pipe(res);
                  return;
                }
                fs.createReadStream(targetFile).pipe(res);
                return;
              }
            }

            // Serve clean curated sitemap.xml & sitemap-index.xml; return 410 for deleted sharded sitemaps
            if (urlPath === '/sitemap.xml' || urlPath === '/sitemap-index.xml') {
              const xmlFile = path.join(rootDir, urlPath.slice(1));
              if (fs.existsSync(xmlFile)) {
                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/xml; charset=utf-8');
                res.setHeader('X-Robots-Tag', 'noindex, follow');
                fs.createReadStream(xmlFile).pipe(res);
                return;
              }
            }
            if (/^\/sitemap-\d+\.xml$/i.test(urlPath) || urlPath === '/sitemap-auto-updates.xml') {
              res.statusCode = 410;
              res.setHeader('Content-Type', 'text/plain; charset=utf-8');
              res.setHeader('X-Robots-Tag', 'noindex, nofollow');
              res.end('410 Gone — Sitemap consolidated to https://www.errorcodefix.org/sitemap.xml');
              return;
            }

            if (urlPath === '/robots.txt') {
              const robotsFile = path.join(rootDir, 'robots.txt');
              if (fs.existsSync(robotsFile)) {
                res.statusCode = 200;
                res.setHeader('Content-Type', 'text/plain; charset=utf-8');
                fs.createReadStream(robotsFile).pipe(res);
                return;
              }
            }

            // Let genuine static files (favicon, png, ico, svg, css, js, etc.) fall through to Vite static server;
            // never intercept /fix/* routes even if a model number contains dots (e.g. 1.8l, v2.4)
            if (
              !urlPath.startsWith('/fix/') &&
              /\.(js|mjs|css|png|jpe?g|gif|svg|ico|webp|avif|xml|txt|json|woff2?|ttf|eot|map|gz|webmanifest|pdf)$/i.test(
                urlPath,
              ) &&
              urlPath !== '/index.html'
            ) {
              return next();
            }

            // Stream the fast minified index.html (with unified SSR/301/404/noindex resolution)
            const indexPath = path.join(rootDir, 'index.html');
            if (fs.existsSync(indexPath)) {
              const rawHtml = fs.readFileSync(indexPath, 'utf8');
              const reqHost = String((req.headers && (req.headers['x-forwarded-host'] || req.headers.host)) || '');
              const result = resolveRouteSsr(rawHtml, rawUrl, reqHost);

              res.statusCode = result.status;
              for (const [k, v] of Object.entries(result.headers || {})) {
                res.setHeader(k, v);
              }
              if (result.status === 301 || !result.body) {
                res.end(result.body || '');
                return;
              }
              res.setHeader('Vary', 'Accept-Encoding');
              if (supportsGzip && typeof result.body === 'string') {
                res.setHeader('Content-Encoding', 'gzip');
                res.end(zlib.gzipSync(result.body));
                return;
              }
              res.end(result.body);
              return;
            }
            next();
          });
        },
      },
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
