/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_MOODLE_URL: string;
  readonly VITE_BFA_TSA_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
