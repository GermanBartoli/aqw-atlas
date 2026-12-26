import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "aqw-atlas",
    compatibilityDate: "2026-12-26",
    entrypoint,
    assets: { runWorkerFirst: ["/api/*"] },
    exports: { Diario: exports.durableObject({ storage: "sqlite" }) },
    env: {
      LIMITE: bindings.rateLimit({ namespace: "1513119258", simple: { limit: 20, period: 60 } }),
    },
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true, headSamplingRate: 0.05 },
    },
  },
});
