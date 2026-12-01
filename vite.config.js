import {defineConfig} from 'vite';
import {installGitHub} from './server/github.js';

export default defineConfig({
  plugins:[{
    name:'starframe-local-github',
    configureServer:installGitHub,
    configurePreviewServer:installGitHub
  }]
});
