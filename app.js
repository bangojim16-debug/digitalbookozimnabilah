{
const $=i=>document.getElementById(i);
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const x in a)x in e?e[x]=a[x]:e.setAttribute(x,a[x]);e.append(...k);return e};
const KAT=['VIP','Keluarga Ozim','Keluarga Nabilah','Teman Ozim','Teman Nabilah','Rekan Kerja Ozim','Rekan Kerja Nabilah'];
const simpanLokal=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch{return false}};
const bacaLokal=k=>{try{return localStorage.getItem(k)}catch{return null}};

/* ---------- membuka daftar undangan (terenkripsi) ---------- */
let undangan=[],kode='',url='',bawaan=null;
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const buka=async(k,D)=>{const bahan=await crypto.subtle.importKey('raw',new TextEncoder().encode(k),'PBKDF2',false,['deriveKey']);
 const kunci=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(D.salt),iterations:D.iter,hash:'SHA-256'},bahan,{name:'AES-GCM',length:256},false,['decrypt']);
 return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(D.iv)},kunci,b64(D.isi))))};
const rapikan=k=>k.trim().toLowerCase().replace(/[^a-z0-9]/g,'');
const masuk=async k=>{const d=await buka(rapikan(k),DATA);try{bawaan=await buka(rapikan(k),SAMBUNG)}catch{}
 if(!url&&bawaan&&bacaLokal('on-url')!=='putus')url=bawaan.url;kode=rapikan(k);simpanLokal('on-kode',kode);
 undangan=d.isi.split('\n').map((b,i)=>{const[nama,k,t]=b.split('|'),ket=d.ket[t]||'';return{id:'g'+(i+1),nama,kategori:d.kat[k],ket,cari:norma(nama+' '+ket)}});
 document.body.classList.remove('kunci');$('v-kunci').hidden=true;$('kerja').hidden=false;gambar();sinkron();if(matchMedia('(min-width:900px)').matches)$('cari').focus()};
$('f-kunci').onsubmit=async e=>{e.preventDefault();$('k-salah').hidden=true;try{await masuk($('kode').value)}catch{$('k-salah').textContent=self.crypto?.subtle?'Kode tidak cocok. Periksa lagi huruf dan angkanya.':'Peramban ini terlalu lama. Perbarui Chrome atau Safari, lalu coba lagi.';$('k-salah').hidden=false}};
const norma=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’`]/g,'').replace(/[^a-z0-9]+/g,' ').trim();

/* ---------- catatan kehadiran ----------
   {id,nama,kategori,jumlah,waktu,ubah,hapus,b}  b=true: belum terkirim ke Google Sheets */
let C=new Map(),aman=true;
const muat=()=>{try{C=new Map(JSON.parse(bacaLokal('on-hadir')||'[]').map(r=>[r.id,r]))}catch{}};muat();
const simpan=()=>{aman=simpanLokal('on-hadir',JSON.stringify([...C.values()]))};
const hadir=()=>[...C.values()].filter(r=>!r.hapus).sort((a,b)=>b.waktu-a.waktu);
const ada=id=>{const r=C.get(id);return r&&!r.hapus?r:null};
const taruh=r=>{muatTab();C.set(r.id,{...r,ubah:Math.max(Date.now(),(C.get(r.id)?.ubah||0)+1),b:true});simpan();gambar();sinkron()};
const muatTab=()=>{/* gabungkan perubahan dari tab lain di perangkat yang sama */try{for(const r of JSON.parse(bacaLokal('on-hadir')||'[]')){const s=C.get(r.id);if(!s||r.ubah>s.ubah)C.set(r.id,r)}}catch{}};
addEventListener('storage',e=>{if(e.key==='on-hadir'){muatTab();gambar()}});

/* ---------- sinkronisasi Google Sheets ---------- */
const POLA=/^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
let jalan=false,lagi=false,akhir='';
const sinkron=async()=>{if(!url||!kode)return status();if(jalan){lagi=true;return}jalan=true;const kirim=[...C.values()].filter(r=>r.b);
 try{const h=await fetch(url,{method:'POST',body:JSON.stringify({baris:kirim.map(({b,...r})=>r)}),signal:AbortSignal.timeout?.(25000)});const j=await h.json();if(!Array.isArray(j.baris))throw 0;
  for(const r of kirim){const s=C.get(r.id);if(s&&s.ubah===r.ubah)s.b=false}
  for(const r of j.baris){const s=C.get(r.id);if(r.id&&(!s||r.ubah>s.ubah))C.set(r.id,{id:String(r.id),nama:String(r.nama),kategori:String(r.kategori),jumlah:+r.jumlah||1,waktu:+r.waktu,ubah:+r.ubah,hapus:!!r.hapus,b:false})}
  simpan();akhir='ok';gambar()}catch{akhir='gagal';status()}
 jalan=false;if(lagi){lagi=false;sinkron()}};
setInterval(()=>{if(!document.hidden)sinkron()},12000);addEventListener('online',sinkron);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sinkron()});
const status=()=>{const n=[...C.values()].filter(r=>r.b).length,s=$('status');s.className='';
 if(!aman){s.textContent='Penyimpanan perangkat penuh. Unduh data sekarang.';s.className='awas'}
 else if(!url)s.textContent='Tersimpan di perangkat ini';
 else if(akhir==='gagal'){s.textContent=n?`${n} catatan menunggu internet`:'Belum tersambung ke Google Sheets';s.className='awas'}
 else s.textContent=n||!akhir?'Mengirim…':'Tersinkron';
 $('s-info').textContent=url?'Tersambung. Semua perangkat yang memakai tautan petugas melihat catatan yang sama, dan datanya masuk ke spreadsheet Anda.':'Saat ini catatan hanya tersimpan di perangkat ini. Jika petugas memakai lebih dari satu perangkat, sambungkan ke Google Sheets supaya datanya menyatu.';
 $('s-putus').hidden=!url;const x=!!bawaan&&url===bawaan.url;$('s-buka').hidden=!x;if(x)$('s-buka').href=bawaan.sheet;$('s-cara').hidden=x;$('s-pakai').hidden=!bawaan||x;if(document.activeElement!==$('s-url'))$('s-url').value=url};

/* ---------- pencarian ---------- */
let pilih=-1,opsi=[];
const jam=w=>new Date(w).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
const tag=k=>el('span',{className:'tag'+(k==='VIP'?' VIP':''),textContent:k});
const cocok=q=>{const p=norma(q).split(' ').filter(Boolean);if(!p.length)return[];
 return undangan.map(g=>{const w=g.cari.split(' ');let n=0;for(const x of p){if(w.includes(x))n+=3;else if(w.some(y=>y.startsWith(x)))n+=2;else if(g.cari.includes(x))n+=1;else return null}
  return{g,n:n+(g.cari.startsWith(p[0])?1:0)}}).filter(Boolean).sort((a,b)=>b.n-a.n||a.g.nama.localeCompare(b.g.nama)).map(x=>x.g)};
const cari=()=>{const q=$('cari').value.trim(),H=$('hasil');pilih=-1;$('ringkas').hidden=!!q;$('cari').setAttribute('aria-expanded',!!q);$('cari').removeAttribute('aria-activedescendant');
 if(!q){H.replaceChildren();opsi=[];return}
 const l=cocok(q).slice(0,8),nq=norma(q);
 const manualAda=hadir().filter(r=>r.id[0]==='m'&&norma(r.nama).includes(nq)).slice(0,3);
 opsi=[...l.map(g=>({buka:()=>keLangkah2(g),n:baris(g.nama,[g.kategori==='VIP'?g.ket:'',''].filter(Boolean).join(''),g.kategori,ada(g.id))})),
  ...manualAda.map(r=>({buka:()=>ubah(r.id),n:baris(r.nama,'Input manual',r.kategori,r)})),
  {manual:1,buka:()=>keLangkah2(null,q),n:[el('span',{},el('b',{textContent:`Input manual: ${q}`}),el('small',{textContent:l.length?'Pilih ini kalau namanya tidak ada di atas':'Nama ini tidak ada di daftar undangan'}))]}];
 H.replaceChildren(...opsi.map((o,i)=>el('button',{type:'button',id:'o'+i,role:'option','aria-selected':'false',tabIndex:-1,className:o.manual?'manual':'',onclick:o.buka},...o.n)))};
const baris=(nama,ket,kat,r)=>[el('span',{},el('b',{textContent:nama}),el('small',{textContent:ket})),r?el('span',{className:'tag sudah',textContent:`Hadir ${jam(r.waktu)}`}):tag(kat)];
$('cari').oninput=cari;
$('cari').onkeydown=e=>{if(!opsi.length)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();pilih=(pilih+(e.key==='ArrowDown'?1:-1)+opsi.length)%opsi.length;[...$('hasil').children].forEach((b,i)=>b.setAttribute('aria-selected',i===pilih));$('cari').setAttribute('aria-activedescendant','o'+pilih);$('o'+pilih).scrollIntoView({block:'nearest'})}
 else if(e.key==='Enter'){e.preventDefault();opsi[Math.max(0,pilih)].buka()}else if(e.key==='Escape'){$('cari').value='';cari()}};

/* ---------- langkah 2: kategori dan jumlah ---------- */
let tamu=null,jml=1;
$('kat').append(...[...KAT,'Lainnya'].map((k,i)=>el('label',{},el('input',{type:'radio',name:'kat',value:k,id:'k'+i}),el('span',{textContent:k}))));
$('dk').append(...KAT.map(k=>el('option',{value:k})));
$('d-kat').append(el('option',{value:'',textContent:'Semua kategori'}),...KAT.map(k=>el('option',{value:k,textContent:k})),el('option',{value:'*',textContent:'Lainnya'}));
const setKat=k=>{for(const r of document.getElementsByName('kat'))r.checked=!!k&&(r.value===k||(r.value==='Lainnya'&&!KAT.includes(k)));const x=!!k&&!KAT.includes(k);$('kat-lain').hidden=!x;$('kat-lain').value=x&&k!=='Lainnya'?k:'';$('kat-salah').hidden=true};
$('kat').onchange=e=>{const x=e.target.value==='Lainnya';$('kat-lain').hidden=!x;$('kat-salah').hidden=true;if(x)$('kat-lain').focus()};
const setJ=n=>{jml=Math.min(99,Math.max(1,n));$('jml').textContent=jml;for(const b of $('cepat').children)b.setAttribute('aria-pressed',+b.textContent===jml)};$('cepat').append(...[1,2,3,4,5].map(n=>el('button',{type:'button',textContent:n,onclick:()=>setJ(n)})));$('kurang').onclick=()=>setJ(jml-1);$('tambah').onclick=()=>setJ(jml+1);
const keLangkah2=(g,q)=>{tamu=g;$('kabar').hidden=true;const r=g&&ada(g.id);$('langkah1').hidden=true;$('langkah2').hidden=false;$('b-nama').hidden=!g;$('b-manual').hidden=!!g;
 if(g){$('t-nama').textContent=g.nama;$('asalnama').textContent=['Ada di daftar undangan',g.ket].filter(Boolean).join(' · ')}else $('m-nama').value=q||'';
 setKat(r?r.kategori:g?g.kategori:'');setJ(r?r.jumlah:1);$('ingat').hidden=!r;if(r)$('ingat').textContent=`Tamu ini sudah dicatat pukul ${jam(r.waktu)} untuk ${r.jumlah} orang. Simpan lagi hanya untuk mengubahnya.`;
 $('simpan').textContent=r?'Simpan perubahan':'Catat kehadiran';$('v-catat').scrollIntoView({block:'nearest'});if(innerWidth<900)scrollTo(0,$('sampul').offsetHeight-8);(g?$('tambah'):$('m-nama')).focus({preventScroll:true})};
const keLangkah1=()=>{$('langkah2').hidden=true;$('langkah1').hidden=false;$('cari').value='';cari();$('cari').focus({preventScroll:innerWidth<900})};
$('kembali').onclick=keLangkah1;
$('langkah2').onsubmit=e=>{e.preventDefault();const nama=tamu?tamu.nama:$('m-nama').value.trim();if(!nama){$('m-nama').focus();return}
 let k=[...document.getElementsByName('kat')].find(r=>r.checked)?.value;if(k==='Lainnya')k=$('kat-lain').value.trim()||'Lainnya';
 if(!k){$('kat-salah').textContent='Pilih kategori tamu dulu.';$('kat-salah').hidden=false;$('k0').focus();return}
 const id=tamu?tamu.id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),dulu=ada(id);
 taruh({id,nama,kategori:k,jumlah:jml,waktu:dulu?dulu.waktu:Date.now(),hapus:false});kabar(dulu?`${nama} diperbarui, ${jml} orang.`:`${nama} tercatat, ${jml} orang.`,()=>dulu?taruh({...dulu}):taruh({...C.get(id),hapus:true}));keLangkah1()};

/* ---------- tampilan ---------- */
let batas=80;
const gambar=()=>{const h=hadir(),n=x=>x.toLocaleString('id-ID');$('n-orang').textContent=n(h.reduce((s,r)=>s+r.jumlah,0));$('n-tamu').textContent=n(h.length);$('n-belum').textContent=n(undangan.filter(g=>!ada(g.id)).length);
 $('baru').replaceChildren(...h.slice(0,5).map(r=>el('li',{},el('span',{className:'i'},el('b',{textContent:r.nama}),el('small',{textContent:`${r.kategori} · ${jam(r.waktu)}`})),el('span',{className:'o',textContent:`${r.jumlah} orang`}))));$('baru-kosong').hidden=!!h.length;
 const K=new Map;for(const r of h){const k=K.get(r.kategori)||[0,0];k[0]+=r.jumlah;k[1]++;K.set(r.kategori,k)}const mx=Math.max(1,...[...K.values()].map(k=>k[0]));
 $('r-isi').replaceChildren(...[...K].sort((a,b)=>b[1][0]-a[1][0]).map(([k,[o,t]])=>{const g=el('i');g.style.setProperty('--p',o/mx*100+'%');return el('li',{},el('span',{textContent:k}),el('b',{textContent:`${o} orang, ${t} nama`}),g)}));$('rekap').hidden=!h.length;
 daftar();status()};
const daftar=()=>{const b=document.querySelector('[name=tab]:checked').value==='belum',q=norma($('d-cari').value),k=$('d-kat').value;
 const l=(b?undangan.filter(g=>!ada(g.id)):hadir()).filter(r=>(!q||norma(r.nama).includes(q))&&(!k||(k==='*'?!KAT.includes(r.kategori):r.kategori===k)));
 $('d-jml').textContent=b?`${l.length} undangan belum datang`:`${l.length} nama, ${l.reduce((s,r)=>s+r.jumlah,0)} orang`;$('d-lagi').hidden=l.length<=batas;
 $('daftar').replaceChildren(...l.slice(0,batas).map(r=>el('li',{},el('span',{className:'i'},el('b',{textContent:r.nama}),el('small',{textContent:b?[r.kategori,r.ket].filter(Boolean).join(' · '):`${r.kategori} · ${jam(r.waktu)}`})),
  ...(b?[el('span',{className:'ak'},el('button',{type:'button',textContent:'Catat hadir',onclick:()=>{ke('catat');keLangkah2(r)}}))]:[el('span',{className:'o',textContent:`${r.jumlah} orang`}),el('span',{className:'ak'},el('button',{type:'button',textContent:'Ubah','aria-label':'Ubah '+r.nama,onclick:()=>ubah(r.id)}),el('button',{type:'button',textContent:'Hapus','aria-label':'Hapus '+r.nama,onclick:()=>{const d={...r};taruh({...r,hapus:true});kabar(`Catatan ${r.nama} dihapus.`,()=>taruh(d))}}))]))))};
$('d-cari').oninput=$('d-kat').onchange=$('tab').onchange=()=>{batas=80;daftar()};$('d-lagi').onclick=()=>{batas+=80;daftar()};
let uid;const ubah=id=>{const r=C.get(id);uid=id;$('u-nama').value=r.nama;$('u-nama').readOnly=id[0]==='g';$('u-kat').value=r.kategori;$('u-jml').value=r.jumlah;$('dlg').showModal()};
$('u-batal').onclick=()=>$('dlg').close();$('f-ubah').onsubmit=e=>{e.preventDefault();taruh({...C.get(uid),nama:$('u-nama').value.trim()||C.get(uid).nama,kategori:$('u-kat').value.trim(),jumlah:Math.max(1,Math.round(+$('u-jml').value)||1)});$('dlg').close();kabar('Perubahan tersimpan.')};
const ke=v=>{for(const x of['catat','daftar','atur'])$('v-'+x).hidden=x!==v;document.querySelectorAll('nav button').forEach(b=>b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));if(v!=='atur')batalKosong()};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{ke(b.dataset.v);if(b.dataset.v==='catat')keLangkah1()});
let tk;const kabar=(t,urung)=>{const k=$('kabar');k.firstChild.textContent=t;k.lastChild.hidden=!urung;k.lastChild.onclick=()=>{k.hidden=true;urung()};k.hidden=false;clearTimeout(tk);tk=setTimeout(()=>k.hidden=true,7000)};

/* ---------- unduh dan pengaturan ---------- */
$('unduh').onclick=()=>{const c=v=>{v=String(v??'');if(/^[=+\-@\t]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 const h=hadir().reverse().map((r,i)=>[i+1,r.nama,r.kategori,r.jumlah,'Hadir',jam(r.waktu),r.id[0]==='g'?'Daftar undangan':'Input manual']),b=undangan.filter(g=>!ada(g.id)).map((g,i)=>[h.length+i+1,g.nama,g.kategori,0,'Belum hadir','','Daftar undangan']);
 const t='\ufeff'+[['No','Nama','Kategori','Jumlah hadir','Status','Jam','Sumber'],...h,...b].map(r=>r.map(c).join(';')).join('\r\n');
 const a=el('a',{href:URL.createObjectURL(new Blob([t],{type:'text/csv'})),download:'buku-tamu-ozim-nabilah.csv'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9000)};
$('pdf').onclick=()=>{const h=hadir().reverse(),n=x=>x.toLocaleString('id-ID');if(!h.length)return kabar('Belum ada tamu yang dicatat untuk diekspor.');
 const K=new Map;for(const r of h){const k=K.get(r.kategori)||[0,0];k[0]++;k[1]+=r.jumlah;K.set(r.kategori,k)}const w=new Date(),orang=h.reduce((s,r)=>s+r.jumlah,0);
 const f=buatPDF({judul:'Buku Tamu Digital Ozim & Nabilah',anak:'Minggu, 28 Maret 2027, Auditorium UINSA',ringkas:[[n(orang),'orang hadir'],[n(h.length),'nama tercatat']],
  kolom:[{n:'No',w:42,rata:1},{n:'Nama',w:245},{n:'Kategori',w:134.28},{n:'Jumlah hadir',w:90,rata:1}],
  bagian:[{judul:'Daftar hadir',baris:h.map((r,i)=>[i+1,r.nama,r.kategori,r.jumlah])},{judul:'Rekap per kategori',kolom:[{n:'Kategori',w:300},{n:'Nama tercatat',w:105.64,rata:1},{n:'Jumlah hadir',w:105.64,rata:1}],baris:[...K].sort((a,b)=>b[1][1]-a[1][1]).map(([k,[t,o]])=>[k,t,o])}],
  kaki:`Diekspor ${w.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})} pukul ${jam(w)}`});
 const a=el('a',{href:URL.createObjectURL(f),download:'Buku Tamu Digital Ozim & Nabilah.pdf'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);kabar(`PDF berisi ${n(h.length)} nama terunduh.`)};
$('f-sambung').onsubmit=async e=>{e.preventDefault();const u=$('s-url').value.trim();$('s-salah').hidden=true;if(!POLA.test(u)){$('s-salah').textContent='Tautannya harus berawalan https://script.google.com/macros/s/ dan berakhiran /exec.';$('s-salah').hidden=false;return}
 const lama=url;url=u;for(const r of C.values())r.b=true;while(jalan)await new Promise(r=>setTimeout(r,200));await sinkron();
 if(akhir!=='ok'){url=lama;$('s-salah').textContent='Belum tersambung. Pastikan aksesnya "Siapa saja" dan internet menyala.';$('s-salah').hidden=false;status();return}simpanLokal('on-url',u===bawaan?.url?null:u);kabar('Tersambung ke Google Sheets.');status()};
$('s-putus').onclick=()=>{url='';akhir='';simpanLokal('on-url','putus');$('s-url').value='';status()};
$('s-pakai').onclick=()=>{url=bawaan.url;simpanLokal('on-url',null);for(const r of C.values())r.b=true;simpan();status();sinkron()};
const salin=async(t,p)=>{try{await navigator.clipboard.writeText(t);kabar(p)}catch{const x=el('textarea',{value:t});document.body.append(x);x.select();const b=document.execCommand('copy');x.remove();kabar(b?p:'Tidak bisa menyalin di peramban ini.')}};
$('salin-kode').onclick=async()=>{try{salin(await(await fetch('google-sheets.gs')).text(),'Kode tersalin.')}catch{kabar('Kode belum bisa diambil. Periksa internet.')}};
$('salin-tautan').onclick=()=>salin(location.origin+location.pathname+'#k='+kode+(url&&url!==bawaan?.url?'&s='+encodeURIComponent(url):''),'Tautan petugas tersalin.');
let yakin;const batalKosong=()=>{clearTimeout(yakin);yakin=0;$('kosongkan').textContent='Kosongkan catatan kehadiran'};
$('kosongkan').onclick=()=>{const n=hadir().length;if(!n)return kabar('Belum ada catatan.');if(!yakin){$('kosongkan').textContent=`Ketuk sekali lagi untuk menghapus ${n} catatan`;yakin=setTimeout(batalKosong,6000);return}
 const d=hadir(),w=Date.now(),set=h=>{for(const r of d)C.set(r.id,{...r,hapus:h,ubah:Math.max(Date.now(),C.get(r.id).ubah+1),b:true});simpan();gambar();sinkron()};batalKosong();set(true);kabar(`${n} catatan dihapus.`,()=>set(false))};

/* ---------- mulai ---------- */
const mulai=async()=>{const h=new URLSearchParams(location.hash.slice(1)),s=h.get('s');if(location.hash)history.replaceState(null,'',location.pathname);
 if(s&&POLA.test(s))simpanLokal('on-url',s);url=s&&POLA.test(s)?s:bacaLokal('on-url')||'';if(!POLA.test(url))url='';$('s-url').value=url;
 for(const k of[h.get('k'),bacaLokal('on-kode')])if(k)try{await masuk(k);return}catch{}};
mulai();addEventListener('hashchange',mulai);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
