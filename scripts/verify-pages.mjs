import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import game from '../content/game.json' with {type:'json'}
import diary from '../content/adventures.json' with {type:'json'}

const base='/december-escape/'
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
const {memories,levels}=game
assert.equal(memories.length,35)
assert.deepEqual(levels.find(l=>l.id==="minsk").photos.map(i=>memories[i]),["memories/minsk-square.png"])
assert.equal(diary.adventures.length,52)
assert.equal(new Set(diary.adventures.map(v=>v.id)).size,52)
const ids=memories.map((_,i)=>i)
assert.deepEqual(levels.flatMap(l=>l.photos).sort((a,b)=>a-b),ids)
assert.deepEqual([...levels[16].order].sort((a,b)=>a-b),ids)
const files=[...memories,game.future,'scenes/'+game.cover,...levels.flatMap(l=>l.images??(l.image?[l.image]:[]))]
const expected=new Set(files.map(f=>{
 assert.match(f,/^(memories|scenes)\/[a-z0-9-]+\.png$/)
 return hash('assets/'+f)
}))
assert.equal(expected.size,40)
const paths=new Set()
const refs=new Set()
for(const item of readdirSync('dist',{recursive:true,withFileTypes:true})){
 const path=item.parentPath+'/'+item.name
 if(item.isDirectory()){assert.equal(path,'dist/assets');continue}
 assert(item.isFile(),path)
 assert.match(path,/^dist\/(index\.html|assets\/[\w-]+\.(js|css|woff2?|png))$/)
 paths.add(base+path.slice(5))
 if(path.endsWith('.png'))assert(expected.delete(hash(path)),path)
 if(!/\.(js|html|css)$/.test(path))continue
 const text=readFileSync(path,'utf8')
 assert(!/assets\/originals|december-preview|\/src\/|\/tests\/|localhost:|127\.0\.0\.1|data:image\/[\w+.-]+;base64,|PRIVATE KEY|photo_\d+_2026|IMG_\d+\./i.test(text),path)
 for(const [,url] of text.matchAll(/[\x60"'(]([^\x60"'()\s]+\.(?:woff2?|js|css|png))[\x60"')]/g)){
  if(url.startsWith(base))refs.add(url)
  else if(!path.endsWith('.js')||url.startsWith('/'))assert.fail('Unexpected resource path '+url)
 }
}
assert.equal(expected.size,0)
assert.deepEqual(refs,new Set([...paths].filter(p=>!p.endsWith('index.html'))))
console.log('Pages OK: 35 memories, 5 more scenes, 52 adventures, '+refs.size+' local resources')
