import game from '../content/game.json'
import {skyline} from './art'

export function paint(canvas:HTMLCanvasElement,m:string,x=0,y=0,t=0,last=0){
 if(m==='night')return skyline(canvas)
 const g=canvas.getContext('2d')!
 const ink='#192438',cream='#fff0cc',gold='#ffbb46',red='#c4433e',wood='#95523a',dark='#472c32',blue='#3973ad',green='#276153',white='#fffcf0'
 function box(c:string,a:number,b:number,w:number,h:number){g.fillStyle=c;g.fillRect(Math.round(a),Math.round(b),w,h)}
 function disc(c:string,a:number,b:number,r:number){
 for(let j=-r;j<=r;j++){const w=Math.floor(Math.sqrt(r*r-j*j));box(c,a-w,b+j,w*2+1,1)}
 }
 function star(a:number,b:number){box(gold,a-1,b-5,3,11);box(gold,a-5,b-1,11,3);box(cream,a-2,b-2,5,5)}
 function hero(a:number,b:number,girl=false,shirt=girl?'#bc5788':blue){
 const leg=Math.round(Math.sin(t/85)*2)
 box(ink,a-4-leg,b-6,3,7);box(ink,a+1+leg,b-6,3,7)
 box(shirt,a-5,b-15,10,10)
 box(shirt,a-7,b-14,2,6);box(shirt,a+5,b-14,2,6)
 box('#ffb87e',a-7,b-8,2,2);box('#ffb87e',a+5,b-8,2,2)
 if(m!=='room'){box(cream,a-5-leg,b,4,1);box(cream,a+1+leg,b,4,1)}
 box('#ffb87e',a-4,b-22,9,8);box(dark,a-5,b-24,10,4);box(wood,a-3,b-25,6,2)
 box(dark,a-6,b-22,3,6)
 if(girl)for(let j=0;j<4;j++){disc(wood,a-6+j%2,b-21+j*3,2);disc(wood,a+5+j%2,b-21+j*3,2)}
 box(ink,a-1,b-20,1,2);box(ink,a+3,b-20,1,2);box(wood,a,b-16,3,1)
 if(m==='run'||m==='park'||m==='snow'||m==='snowend'){
 box(red,a-5,b-26,10,4);box(gold,a-6,b-23,12,2);disc(cream,a,b-28,2)
 }
 }
 function bike(a:number,b:number){
 for(const k of [-10,10]){disc(ink,a+k,b,6);disc('#d2b980',a+k,b,4)}
 box(red,a-10,b-3,19,2);box(ink,a+8,b-11,2,11);box(ink,a+5,b-11,6,2)
 }
 if(m==='meet'){box('#101b33',0,0,240,32);hero(12+x,29,false);hero(228-x,29,true);if(!t)star(120,12);return}
 const snow=['park','snow','snowend','ice','run','lake'].includes(m)
 box(snow?'#91b8d5':'#81c5d5',0,0,240,112);disc(cream,191,21,12)
 for(let j=0;j<240;j++){
 const h=12+Math.round(Math.abs(j%88-44)*.85)
 box('#587d91',j,h,1,65);box('#dce5da',j,h,1,Math.max(0,22-h))
 }
 for(let j=0;j<25;j++){
 const a=j*11-(m==='run'||m==='bike'?Math.floor(t/65)%11:0)
 for(let k=0;k<14;k++)box(j%2?green:'#347765',a-k,31+j%4*4+k*2,2*k+1,2)
 }
 box(snow?'#e4f1fa':'#91b856',0,60,240,52)
 if(m==='donut'||m==='park'||m==='hill'){
 box(snow?'#bad5e4':'#eec18c',0,78,240,19)
 if(m==='park'){
 for(const a of [22,44,154,222]){
 box(dark,a,33,3,39);box(wood,a+2,43,2,29)
 for(let j=0;j<13;j++){box(dark,a-j,47-j,2,2);box(white,a-j,46-j,2,1);box(dark,a+j,54-j,2,2)}
 disc(white,a,71,5)
 }
 box(ink,128,29,4,44);box(ink,122,26,16,14);box(gold,124,27,12,10);box(cream,127,28,6,7)
 box(ink,120,24,20,3);box(white,122,22,16,3)
 for(let k=0;k<3;k++)box(wood,180,52+k*5,36,4)
 box(white,180,50,36,3);box(dark,178,66,40,4)
 for(const a of [182,211])box(ink,a,70,3,6)
 for(let k=0;k<65;k++)box(white,k*79%240,(k*k+7*k)%78,1,1)
 }
 if(m==='donut'){
 for(let j=0;j<5;j++){box(j%2?cream:'#e59a67',j*50,24,46,37);box(red,j*50-2,20,50,5);for(let k=0;k<3;k++)box(blue,j*50+5+13*k,33,8,14)}
 if(y){disc(dark,y,76,10);disc(wood,y,75,9);disc('#eec18c',y,75,4);box(gold,y-6,69,4,2)}
 }else{hero(x-15,91,true);if(y)star(y,82)}
 hero(x,90)
 }else if(m==='route'||m==='lake'){
 if(m==='lake')box('#3193ab',0,48,240,20)
 for(let j=0;j<3;j++){box('#d3ae7f',35+80*j,59,12,53);if(j===x)star(41+80*j,71);if(j===y)disc('#505867',41+80*j,72,8)}
 hero(112,108);hero(130,108,true)
 }else if(m==='snow'||m==='ice'||m==='snowend'){
 const flight=Math.min(1,(t-last)/220)
 if(m==='ice'){
 box(red,29,25,182,40);box(cream,32,28,176,35)
 for(let j=0;j<25;j++)box('#b0c6d6',34+j*7,28,1,35)
 box(ink,x-19,42,38,19);hero(x,58,true,red);hero(110,102,false,ink);box(red,105,90,10,4);box(wood,119,89,2,14);box(wood,119,102,11,2);disc(ink,y?132+(y-132)*flight:132,y?102-48*flight:102,3)
 }else if(m==="snowend"){hero(112,84);hero(132,84,true);disc(white,122,105,32)}
 else{hero(x,66,true);disc(red,x,66,12);disc(white,x,66,8);disc(red,x,66,4);hero(120,105);disc(white,31,104,34);disc(white,208,109,32)
 if(y)disc(white,120+(y-120)*flight,94-29*flight-17*Math.sin(flight*Math.PI),5)}
 }else if(m==='car'||m==='run'||m==='bike'){
 const f=t/game.settings.spawnMs,j=Math.floor(f),offset=f-j
 if(m==='car'){
 const curve=(h:number)=>Math.round(36*Math.sin(t/1500+h/37))
 box(green,0,0,240,112)
 for(let h=0;h<112;h++){
 const a=curve(h)+120
 box(Math.floor((h-t/30)/6)%2?red:white,a-61,h,122,1);box('#465063',a-57,h,114,1)
 if(Math.floor((h-t/30)/6)%2)for(const d of [-18,18])box(cream,a+d,h,1,1)
 }
 const h=Math.round(offset*110),a=curve(85)+84+x*36,b=curve(h)+84+y*36
 box(ink,a-7,77,14,17);box(red,a-5,74,10,22);box(cream,a-4,78,8,5);disc(gold,b,h,6);box(red,b-7,h+3,15,3)
 const finish=Math.round(85+(t-game.levels[12].seconds!*1000)/15)
 if(finish>=0)for(let z=0;z<20;z++)for(let r=0;r<2;r++)box((z+r)%2?ink:white,curve(finish)+60+z*6,finish+r*5,6,5)
 }else{
 const cycling=m==='bike',a=230-offset*226,b=56+y*23
 box(cycling?'#d2b980':'#d7eaf6',0,42,240,70)
 for(let k=0;k<3;k++)box(cream,0,64+k*23,240,1)
 if(j%3===2)disc('#5d5364',a,b,7)
 else if(!cycling)star(a,b)
 else if(j%3===0){box(blue,a-3,b-6,7,13);box(white,a-2,b-9,5,3)}
 else box(wood,a-7,b-3,15,7)
 for(let k=0;k<(cycling||t>game.levels[9].seconds!*1000-5000?2:1);k++){
 const u=56-k*32,v=60+x*23
 hero(u,v-(cycling?9:0),!!k,k?gold:red);if(cycling)bike(u,v-4)
 }
 }
 }else if(m==='pack'||m==='tent'){
 hero(68,93);hero(172,93,true)
 if(m==='pack'){box(wood,100,43,40,53);box(dark,106,38,28,7);for(let j=0;j<x;j++)box(gold,104,86-8*j,32,6)}
 else{for(let j=0;j<48;j++){box(ink,120-j,43+j,2,2);box(ink,120+j,43+j,2,2);if(x>1)box(gold,121-j,43+j,j*2,1);if(x>2)box(dark,120-j/2,43+j,j,1)}}
 }else if(m==='chest'||m==='theater'){
 box(ink,0,0,240,112);box(wood,0,94,240,18)
 if(m==='chest'){
 box(dark,80,54,80,40);box(gold,83,56,74,35);box(wood,88,60,64,26)
 box(dark,80,x?20:39,80,24);box(wood,83,x?23:42,74,17)
 for(const a of [91,142])box(gold,a,40,7,51)
 if(x)box(cream,85,46,70,13)
 box(gold,113,55,14,15);box(ink,118,60,4,6)
 for(let j=0;j<22;j++)star(29+j*41%183,90-(j*37+t/50)%85)
 }else{
 for(let j=0;j<94;j++)box('#695942',120-j/2,j,j,1)
 for(let k=0;k<6;k++)for(const a of [k*8,232-k*8])box(k%2?red:'#8e283f',a,0,8,94)
 box(ink,120,54,3,42);disc(ink,121,52,6);box(cream,118,49,6,3)
 }
 }else if(m==='traffic'){
 box('#525366',0,52,240,60)
 for(let j=0;j<5;j++){const a=j*49+x*3;box(j%2?gold:red,a,73,39,16);box(blue,a+6,64,27,10);disc(ink,a+8,90,5);disc(ink,a+30,90,5)}
 }else{
 box('#c78664',0,0,240,112);box('#75483e',0,87,240,25)
 box(blue,14,10,55,35);box(cream,40,10,3,35)
 box(cream,14,26,55,2);box(cream,12,44,59,3)
 for(let j=0;j<12;j++)box(wood,j*21,88,1,24)
 box(dark,0,86,240,2)
 if(m==='room'){
 box(ink,88,38,70,4);box(cream,92,42,61,19);box(wood,122,42,2,19)
 box(ink,100,34,11,4);box(red,128,30,9,8);box(cream,84,8,76,23);box(dark,120,8,2,23);box(red,72,65,16,20);box(wood,4,8,8,80);box('#576da2',5,60,65,32);box('#758cc0',9,72,70,13);box(ink,73,62,12,3);box(dark,74,73,12,8);box(gold,76,74,8,1)
 bike(144,83);box(wood,177,6,58,87);box(dark,205,6,2,87);box(gold,199,50,12,3);hero(104,96,false,'#ffb87e');box(blue,99,85,10,5)
 }else{
 box(cream,0,68,240,26);box(dark,0,66,240,4);hero(90,64);hero(110,64,true)
 box(ink,122,51,43,15);for(let j=0;j<x;j++)disc(j%2?red:gold,128+10*j,50,5)
 }
 }
}
