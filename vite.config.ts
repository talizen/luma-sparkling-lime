import fs from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

const notices = ['three', 'react', '@fontsource/dm-sans', '@fontsource/instrument-serif'].map((pkg) =>
  fs.readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'),
)
notices.push(fs.readFileSync('NOTICE.txt', 'utf8'))

export default defineConfig({
  plugins: [
    react(),
    viteSingleFile(),
    {
      name: 'bundle-notices',
      transformIndexHtml: {
        order: 'post',
        handler: (html) =>
          html.replace(
            '</body>',
            '<script type="text/plain" id="third-party-notices">' + notices.join('\n') + '</script></body>',
          ),
      },
    },
  ],
  base: './',
})
