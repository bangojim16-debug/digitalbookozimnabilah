// Pembuat PDF kecil tanpa pustaka luar, supaya tetap jalan saat internet putus.
// buatPDF({judul,anak,ringkas:[[angka,label]],kolom:[{n,w,rata}],bagian:[{judul,kolom?,baris:[[...]]}],kaki}) -> Blob
{
const W=595.28,H=841.89,M=42;
const LEBAR=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const KHUSUS={'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'…':133};
const kode=s=>[...String(s).normalize('NFC')].map(c=>{const n=KHUSUS[c]||c.charCodeAt(0);return n<256&&n>31?String.fromCharCode(n):(c.normalize('NFD').replace(/[^\x20-\x7e]/g,'')||'?')}).join('');
const lebar=(s,z,b)=>[...s].reduce((t,c)=>t+(LEBAR[c.charCodeAt(0)-32]??556),0)*z/1000*(b?1.07:1);
const lolos=s=>s.replace(/[\\()]/g,'\\$&');
const bungkus=(s,z,w,b)=>{const o=[];let l='';for(let k of kode(s).split(' ')){while(lebar(k,z,b)>w){let i=k.length;while(i>1&&lebar(k.slice(0,i),z,b)>w)i--;if(l){o.push(l);l=''}o.push(k.slice(0,i));k=k.slice(i)}const x=l?l+' '+k:k;if(lebar(x,z,b)>w){o.push(l);l=k}else l=x}o.push(l);return o};
window.buatPDF=({judul,anak,ringkas,kolom:kolom0,bagian,kaki})=>{
 const hal=[];let c,y,kol=kolom0;
 const warna=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
 const kotak=(x,yy,w,h,f)=>c.push(`${warna(f)} rg ${x.toFixed(2)} ${(H-yy-h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
 const teks=(s,x,yy,z,f='#06281e',b=0,rata=0,w=0)=>{s=kode(s);const l=lebar(s,z,b);if(rata)x+=rata===1?w-l:(w-l)/2;c.push(`BT /${['F1','F2','F3'][b]} ${z} Tf ${warna(f)} rg ${x.toFixed(2)} ${(H-yy).toFixed(2)} Td (${lolos(s)}) Tj ET`)};
 const baru=()=>{hal.push(c=[]);y=M};
 const kepala=()=>{const kolom=kol;kotak(M,y,W-2*M,22,'#045c43');let x=M;for(const k of kolom){teks(k.n,x+7,y+14.8,9.5,'#ffffff',1,k.rata||0,k.w-14);x+=k.w}y+=22};
 baru();kotak(0,0,W,116,'#03402f');kotak(0,116,W,3,'#e6c26a');
 teks(judul,M,58,25,'#f3d58a',2);teks(anak,M,82,11.5,'#ffffff');y=140;
 const lw=(W-2*M)/ringkas.length;ringkas.forEach(([n,l],i)=>{teks(n,M+i*lw,y+22,25,'#045c43',1);teks(l,M+i*lw,y+38,10,'#48675c')});y+=60;
 for(const g of bagian){const kolom=kol=g.kolom||kolom0;if(y>H-130)baru();teks(g.judul,M,y+14,14,'#045c43',1);y+=26;
  if(!g.baris.length){teks(g.kosong||'-',M,y+10,10.5,'#48675c');y+=30;continue}
  kepala();g.baris.forEach((r,i)=>{const s=r.map((v,j)=>bungkus(v,10,kolom[j].w-14,0)),t=Math.max(...s.map(a=>a.length))*12.5+8.5;
   if(y+t>H-52){baru();kepala()}
   if(i%2)kotak(M,y,W-2*M,t,'#eef7f2');let x=M;s.forEach((a,j)=>{a.forEach((b,n)=>teks(b,x+7,y+14+n*12.5,10,'#06281e',0,kolom[j].rata||0,kolom[j].w-14));x+=kolom[j].w});y+=t;kotak(M,y-.5,W-2*M,.5,'#bfd8cd')});y+=26}
 hal.forEach((p,i)=>{c=p;teks(kaki,M,H-26,8.5,'#48675c');teks(`Halaman ${i+1} dari ${hal.length}`,M,H-26,8.5,'#48675c',0,1,W-2*M)});
 const o=['<</Type/Catalog/Pages 2 0 R>>',`<</Type/Pages/Count ${hal.length}/Kids[${hal.map((_,i)=>`${7+2*i} 0 R`).join(' ')}]>>`,
  ...['Helvetica','Helvetica-Bold','Times-Roman'].map(f=>`<</Type/Font/Subtype/Type1/BaseFont/${f}/Encoding/WinAnsiEncoding>>`),`<</Title(${lolos(kode(judul))})>>`];
 hal.forEach((p,i)=>{const s=p.join('\n');o.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</Font<</F1 3 0 R/F2 4 0 R/F3 5 0 R>>>>/Contents ${8+2*i} 0 R>>`,`<</Length ${s.length}>>\nstream\n${s}\nendstream`)});
 let d='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';const pos=o.map((x,i)=>{const p=d.length;d+=`${i+1} 0 obj\n${x}\nendobj\n`;return p}),mulai=d.length;
 d+=`xref\n0 ${o.length+1}\n0000000000 65535 f \n${pos.map(p=>String(p).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${o.length+1}/Root 1 0 R/Info 6 0 R>>\nstartxref\n${mulai}\n%%EOF`;
 return new Blob([Uint8Array.from(d,x=>x.charCodeAt(0))],{type:'application/pdf'})};
}
