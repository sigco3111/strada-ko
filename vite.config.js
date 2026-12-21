import {defineConfig} from 'vite'

export default defineConfig({
  // The single-file offline build embeds the compiled CSS. Inline the Korean
  // font too so the same CSS works offline and from a Pages project subpath.
  build:{assetsInlineLimit:(path)=>path.endsWith('/StradaHangul.woff')?true:undefined}
})
