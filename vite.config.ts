import { defineConfig } from "vite";
export default defineConfig(({ command }) => {
  const build = command === "build";
  return {
    root: "apps/web",
    envDir: "../..",
    define: {
      "process.env.NODE_ENV": JSON.stringify(build ? "production" : "development"),
      __XELRA_VERCEL_ENV__: JSON.stringify(process.env.VERCEL_ENV ?? ""),
    },
    build: { outDir: "../../out", emptyOutDir: true, sourcemap: false },
  };
});
