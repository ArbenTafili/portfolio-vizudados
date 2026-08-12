import { defineConfig } from 'vite';
import path from 'path';

// publicDir aponta para a pasta `data/`, assim os CSVs viram /ai-startups.csv
export default defineConfig({
  base: './',
  publicDir: path.resolve(__dirname, 'data'),
});
