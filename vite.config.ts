import { defineConfig } from "vite";
export default defineConfig({
  root: "apps/web",
  envDir: "../..",
  build: {
    outDir: "../../out", emptyOutDir: true, sourcemap: false,
    // Related workflows share forms and document controls. A common chunk avoids
    // repeated compression overhead while retaining the existing transfer budget.
    rolldownOptions: { output: { codeSplitting: { groups: [{
      name: 'workflows', test: /[\\/]src[\\/](BusinessWorkspace|ClientWorkspace|DeliveryWork|ContextDocuments|ActionCentre|FinanceWorkspace|DocumentHistory|DocumentReader|DocumentWorkspace|DocumentTemplates|DocumentUpload|LocalDocumentFile|workflow-ui|document-templates)\.(tsx?|mjs)$/,
    }] } } },
  },
});
