// Fixed-resolution night skyline for scenes without an illustration.
export function skyline(canvas: HTMLCanvasElement) {
  canvas.width = 320
  canvas.height = 144
  const ctx = canvas.getContext('2d')!
  function rect(color:string,x:number,y:number,w:number,h:number){
    ctx.fillStyle = color
    ctx.fillRect(x,y,w,h)
  }
  rect('#1a2e50',0,0,320,144)
  for(let i=0;i<62;i++) rect('#9dbad5',i*47%320,i*i*17%91,1,1)
  for(let y=-10;y<=10;y++){
    const r=Math.floor(Math.sqrt(109-y*y))
    rect('#ffdb95',269-r,27+y,2*r+1,1)
    rect('#1a2e50',274-r,24+y,2*r+1,1)
  }
  for(let layer=0;layer<2;layer++){
    for(let i=0;i<17;i++){
      const x=i*21-9*layer, y=57+(i*37%47)+layer*33
      const color=layer?'#0c182f':'#132441'
      rect(color,x,y,22,144-y)
      rect(color,x+3,y-5,8,6)
      rect('#6685a4',x,y,21,1)
      for(let j=0;j<20;j++){
        rect((i*3+j*7)%11<2?'#e6ab60':'#294064',x+2+j%4*5,y+5+Math.floor(j/4)*8,2,3)
      }
    }
  }
}

const shapes = {
  heart:['01100110','11111111','11111111','01111110','00111100','00011000'],
  play:['100000','111000','111110','111111','111110','111000','100000'],
  lock:['0011100','0100010','0100010','1111111','1110111','1110111','1111111'],
  photo:['111111111','100000001','101100101','100001111','101011111','111111111','111111111'],
  star:['0001000','0001000','0011100','1111111','0011100','0001000','0001000'],
  cup:['011111110','110111011','110111011','011111110','000111000','000010000','001111100']
}
export function icon(name:keyof typeof shapes){
  const rows=shapes[name]
  const pixels=rows.map((row,y)=>[...row].map((p,x)=>p==='1'?'<rect x="'+x+'" y="'+y+'" width="1" height="1"/>':'').join('')).join('')
  return '<svg aria-hidden="true" viewBox="0 0 '+rows[0].length+' '+rows.length+'" fill="currentColor" shape-rendering="crispEdges">'+pixels+'</svg>'
}
