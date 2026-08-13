import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    optimizeDeps: {
      exclude: ['@xenova/transformers'],
    },
  }),
  manifest: {
    name: 'NoteMind — AI Meeting & Lecture Summarizer',
    short_name: 'NoteMind',
    description:
      'Free local AI notes from meetings & lectures. Record tab or mic, transcribe in browser, summarize with Ollama. No cloud, no API keys.',
    version: '1.0.0',
    permissions: ['tabCapture', 'activeTab', 'storage', 'sidePanel', 'tabs'],
    host_permissions: [
      'http://localhost:11434/*',
      'http://127.0.0.1:11434/*',
      'https://huggingface.co/*',
    ],
    content_security_policy: {
      extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self';",
    },
  },
});
