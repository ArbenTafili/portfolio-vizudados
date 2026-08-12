import { defineConfig } from 'vite';
import path from 'path';

// publicDir aponta para `data/` -> /union-wages.csv, /2.1.png, etc.
export default defineConfig({
  base: './',
  publicDir: path.resolve(__dirname, 'data'),
});
