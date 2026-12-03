import { resolve } from 'node:path';

export default {
  plugins: {
    [resolve('node_modules/@tailwindcss/postcss/dist/index.js')]: {},
  },
};
