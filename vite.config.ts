import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
export default defineConfig({
  root: "apps/web",
  envDir: "../..",
  build: {
    outDir: "../../out", emptyOutDir: true, sourcemap: false,
    // Related workflows share forms and document controls. A common chunk avoids
    // repeated compression overhead while retaining the existing transfer budget.
    rolldownOptions: { input: {
      main: fileURLToPath(new URL("./apps/web/index.html", import.meta.url)),
      notFound: fileURLToPath(new URL("./apps/web/404.html", import.meta.url)),
    }, output: { codeSplitting: { groups: [{
      name: 'workflows', test: /[\\/]src[\\/](BusinessWorkspace|ClientWorkspace|DeliveryWork|ContextDocuments|ActionCentre|FinanceWorkspace|DocumentHistory|DocumentReader|DocumentWorkspace|DocumentTemplates|DocumentUpload|LocalDocumentFile|workflow-ui|document-templates)\.(tsx?|mjs)$/,
    }] } } },
  },
});
