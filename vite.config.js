import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFile, mkdir, writeFile } from 'node:fs/promises';

function motionStudio() {
  const isStudio = url => /^\/motion-studio(?:\/|\.html)?(?:\?|$)/.test(url || '');
  return {
    name: 'codnestx-development-motion-studio',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        // Local-only QA receiver: no arbitrary paths or remote origins.
        if (req.url === '/__motion-studio/capture' && req.method === 'POST') {
          if (req.headers.origin !== `http://${req.headers.host}`) { res.statusCode = 403; res.end('Local Studio origin required'); return; }
          try {
            let body = '';
            for await (const chunk of req) { body += chunk; if (body.length > 3000000) throw new Error('Capture too large'); }
            const { name, data } = JSON.parse(body);
            if (!/^(?:(?:erp|crm|hrms|automation)-scene-[1-6](?:-mobile)?|all-scenes-desktop|all-scenes-mobile)\.jpg$/.test(name)) throw new Error('Invalid capture name');
            const jpeg = Buffer.from(data, 'base64');
            if (jpeg[0] !== 255 || jpeg[1] !== 216) throw new Error('JPEG capture required');
            const directory = new URL('./reports/feature-motion/screenshots/', import.meta.url);
            await mkdir(directory, { recursive: true });
            await writeFile(new URL(name, directory), jpeg);
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ saved: name }));
          } catch (error) { res.statusCode = 400; res.end(error.message); }
          return;
        }
        if (!isStudio(req.url)) return next();
        try {
          const html = await readFile(new URL('./dev/motion-studio.html', import.meta.url), 'utf8');
          res.setHeader('Content-Type', 'text/html');
          res.end(await server.transformIndexHtml('/motion-studio', html));
        } catch (error) { next(error); }
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!isStudio(req.url)) return next();
        res.statusCode = 404;
        res.end('Motion Studio is available in development only.');
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), motionStudio()],
  base: process.env.VITE_BASE_PATH || "/",
  build: {
    rollupOptions: {
      input: { home: "index.html", portfolio: "portfolio.html" },
    },
  },
  server: {
    port: 5173,
    open: true,
    watch: { ignored: ['**/reports/feature-motion/screenshots/**'] },
  },
});
