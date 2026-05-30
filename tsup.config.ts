import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/cli.tsx"],
  format: ["esm"],
  target: "node18",
  dts: true,
  clean: true,
  sourcemap: true,
});
