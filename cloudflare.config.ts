import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'nly-note',
    compatibilityDate: '2026-12-13',
    workersDev: true,
    assets: {
      notFoundHandling: 'single-page-application',
    },
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
  },
});
