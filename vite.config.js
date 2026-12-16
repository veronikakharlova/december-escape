import {defineConfig} from 'vite'
export default defineConfig(({command,isPreview})=>({
  base:command==='build'||isPreview?'/december-escape/':'/',
  publicDir:false,
  server:{host:'127.0.0.1',port:5173,strictPort:true,
    fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/originals/**','**/docs/**']}},
  preview:{host:'127.0.0.1'}
}))
