(function(){

var tx=[],mode='out',view='out',armed=false;
var NAVY='#0b1f3a',GOLD='#c9a227',MUTE='#5b6b82',MONO='"Courier Prime","Courier New",monospace',SANS='Manrope,system-ui,sans-serif';
var $=function(i){return document.getElementById(i)};
var CFG=(typeof FIREBASE_CONFIG!=='undefined'&&FIREBASE_CONFIG.apiKey&&FIREBASE_CONFIG.databaseURL)?FIREBASE_CONFIG:null;
var SKEY='brankas-session',session=null,timer=null;
function dataKey(){return 'catatan-keuangan-v1'+(session?':'+session.uid:'')}
function loadLocal(){try{var s=localStorage.getItem(dataKey());tx=s?(JSON.parse(s)||[]):[]}catch(e){tx=[]}}
function save(){try{localStorage.setItem(dataKey(),JSON.stringify(tx))}catch(e){}}
function rp(n){return 'Rp '+Math.round(n).toLocaleString('id-ID')}
function sg(n){return (n<0?'-':'')+rp(Math.abs(n))}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function tgl(d){var p=d.split('-');return p.length==3?p[2]+'/'+p[1]+'/'+p[0]:d}
function today(){var n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0')}
function sum(t){return tx.filter(function(x){return x.type==t}).reduce(function(a,x){return a+x.amt},0)}
function list(t){return tx.filter(function(x){return x.type==t}).sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:a.id-b.id})}
function say(m){$('msg').textContent=m}
/* ---------- akun & data online (Firebase REST) ---------- */
function api(url,body,form){
  return fetch(url,{method:'POST',headers:{'Content-Type':form?'application/x-www-form-urlencoded':'application/json'},body:form?body:JSON.stringify(body)})
    .then(function(r){return r.json().then(function(j){if(!r.ok)throw j;return j})});
}
function setSession(j){
  session={idToken:j.idToken||j.id_token,refreshToken:j.refreshToken||j.refresh_token,uid:j.localId||j.user_id,
    email:j.email||(session&&session.email)||'',exp:Date.now()+(parseInt(j.expiresIn||j.expires_in,10)||3600)*1000};
  try{localStorage.setItem(SKEY,JSON.stringify(session))}catch(e){}
}
function token(){
  if(session.exp>Date.now()+60000)return Promise.resolve(session.idToken);
  return api('https://securetoken.googleapis.com/v1/token?key='+CFG.apiKey,'grant_type=refresh_token&refresh_token='+encodeURIComponent(session.refreshToken),true)
    .then(function(j){setSession(j);return session.idToken});
}
function remote(path,method,body){
  if(!CFG||!session)return Promise.resolve();
  return token().then(function(t){
    return fetch(CFG.databaseURL.replace(/\/$/,'')+'/users/'+session.uid+path+'?auth='+encodeURIComponent(t),{method:method,body:body?JSON.stringify(body):undefined})
      .then(function(r){if(!r.ok)throw 0;return r.json()});
  });
}
function pull(){
  if(!CFG||!session)return;
  remote('/tx.json','GET').then(function(o){
    var n=o?Object.keys(o).map(function(k){return o[k]}):[];
    if(JSON.stringify(n)!==JSON.stringify(tx)){tx=n;save();render()}
    $('sync').textContent='Tersimpan online di akun '+session.email+'.';
  }).catch(function(){$('sync').textContent='Tidak bisa terhubung ke server. Data di layar tetap tersimpan di perangkat ini.'});
}
function authMsg(e){
  var m=(e&&e.error&&e.error.message)||'';
  if(!m)return 'Tidak bisa terhubung. Cek koneksi internet.';
  var map={EMAIL_EXISTS:'Email ini sudah terdaftar. Silakan masuk.',INVALID_LOGIN_CREDENTIALS:'Email atau password salah.',INVALID_PASSWORD:'Email atau password salah.',EMAIL_NOT_FOUND:'Email belum terdaftar. Ketuk "Daftar akun baru".',WEAK_PASSWORD:'Password minimal 6 karakter.',INVALID_EMAIL:'Format email tidak valid.',MISSING_PASSWORD:'Isi password.',TOO_MANY_ATTEMPTS_TRY_LATER:'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.',OPERATION_NOT_ALLOWED:'Login email belum diaktifkan di Firebase. Lihat README.'};
  for(var k in map)if(m.indexOf(k)==0)return map[k];
  return 'Gagal: '+m;
}
function busy(b){['login','signup','forgot'].forEach(function(i){$(i).disabled=b})}
function doAuth(kind){
  var em=$('em').value.trim(),pw=$('pw').value,er=$('aerr');
  if(!em||!pw){er.textContent='Isi email dan password.';return}
  er.style.color='';er.textContent='';busy(true);
  api('https://identitytoolkit.googleapis.com/v1/accounts:'+(kind=='up'?'signUp':'signInWithPassword')+'?key='+CFG.apiKey,{email:em,password:pw,returnSecureToken:true})
    .then(function(j){session=null;setSession(j);$('pw').value='';showApp()})
    .catch(function(e){er.textContent=authMsg(e)})
    .then(function(){busy(false)});
}
function forgot(){
  var em=$('em').value.trim(),er=$('aerr');
  if(!em){er.textContent='Isi email dulu, lalu ketuk "Lupa password?".';return}
  busy(true);
  api('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key='+CFG.apiKey,{requestType:'PASSWORD_RESET',email:em})
    .then(function(){er.textContent='';er.style.color='var(--in)';er.textContent='Tautan reset password dikirim ke '+em+'.'})
    .catch(function(e){er.style.color='';er.textContent=authMsg(e)})
    .then(function(){busy(false)});
}
function showAuth(){$('auth').hidden=false;$('app').hidden=true;$('acct').hidden=true}
function showApp(){
  $('auth').hidden=true;$('app').hidden=false;
  loadLocal();render();
  if(CFG){$('acct').hidden=false;$('who').textContent=session.email;pull();clearInterval(timer);timer=setInterval(pull,10000)}
  else $('sync').textContent='Mode lokal: data tersimpan di browser perangkat ini saja (belum ada login).';
}
function logout(){
  clearInterval(timer);try{localStorage.removeItem(SKEY)}catch(e){}
  session=null;tx=[];$('msg').textContent='';$('em').value='';$('pw').value='';$('aerr').textContent='';showAuth();
}

function setMode(m){
  mode=m;
  $('bOut').classList.toggle('on',m=='out');$('bIn').classList.toggle('on',m=='in');
  $('lAmt').textContent=m=='out'?'Berapa uang yang keluar?':'Berapa uang yang masuk?';
  $('lNote').textContent=m=='out'?'Untuk apa pengeluaran ini?':'Dari mana pemasukan ini?';
  $('note').placeholder=m=='out'?'Contoh: makan siang':'Contoh: gaji bulanan';
  $('add').textContent=m=='out'?'Simpan pengeluaran':'Simpan pemasukan';
  setView(m);
}
function setView(v){view=v;$('tOut').classList.toggle('on',v=='out');$('tIn').classList.toggle('on',v=='in');render()}

function render(){
  var i=sum('in'),o=sum('out');
  $('sIn').textContent=rp(i);$('sOut').textContent=rp(o);$('sBal').textContent=sg(i-o);
  var items=list(view),title=view=='out'?'STRUK PENGELUARAN':'STRUK PEMASUKAN';
  var h='<div class="rc"><div class="hd"><img src="assets/logo.svg" alt=""><div><b>BRANKAS</b><span>Catatan Keuangan</span></div></div><div class="bd"><h2>'+title+'</h2><div class="c">Dicetak '+tgl(today())+'</div><hr>';
  if(!items.length)h+='<div class="empty">Belum ada catatan.<br>Isi formulir di atas.</div>';
  items.forEach(function(x){
    h+='<div class="it"><div class="d">'+esc(x.note)+'<small>'+tgl(x.date)+'</small></div><div class="p">'+rp(x.amt)+'</div><button type="button" data-id="'+x.id+'" aria-label="Hapus '+esc(x.note)+'">×</button></div>';
  });
  h+='<hr><div class="row"><span>Jumlah item</span><span>'+items.length+'</span></div>';
  h+='<div class="tot '+view[0]+'"><span>TOTAL</span><span>'+rp(sum(view))+'</span></div><hr>';
  if(view=='out')h+='<div class="row"><span>Total pemasukan</span><span>'+rp(i)+'</span></div><div class="row"><span>Sisa uang</span><span>'+sg(i-o)+'</span></div><hr>';
  h+='<div class="c">Terima kasih</div></div></div>';
  $('receipt').innerHTML=h;
}

/* ---------- teks struk ---------- */
function receiptText(){
  var W=32,items=list(view),t=[],d='-'.repeat(W);
  function ctr(s){return ' '.repeat(Math.max(0,Math.floor((W-s.length)/2)))+s}
  function lr(a,b){return a+' '.repeat(Math.max(1,W-a.length-b.length))+b}
  t.push(ctr('BRANKAS'),ctr(view=='out'?'STRUK PENGELUARAN':'STRUK PEMASUKAN'),ctr('Dicetak '+tgl(today())),d);
  items.forEach(function(x){t.push(x.note.slice(0,W));t.push(lr(tgl(x.date),rp(x.amt)))});
  if(!items.length)t.push(ctr('Belum ada catatan'));
  t.push(d,lr('Jumlah item',String(items.length)),lr('TOTAL',rp(sum(view))),d);
  if(view=='out'){var i=sum('in'),o=sum('out');t.push(lr('Total pemasukan',rp(i)),lr('Sisa uang',sg(i-o)),d)}
  t.push(ctr('Terima kasih'));
  return t.join('\n');
}

/* ---------- gambar JPG ---------- */
var W=528,M=20,PAD=26;
function wrap(ctx,s,max){
  var out=[],cur='';
  s.split(' ').forEach(function(w){
    var t=cur?cur+' '+w:w;
    if(ctx.measureText(t).width<=max){cur=t;return}
    if(cur)out.push(cur);
    while(ctx.measureText(w).width>max&&w.length>1){var k=1;while(k<w.length-1&&ctx.measureText(w.slice(0,k+1)).width<=max)k++;out.push(w.slice(0,k));w=w.slice(k)}
    cur=w;
  });
  if(cur)out.push(cur);
  return out.length?out:[''];
}
function paint(ctx,draw,v){
  var items=list(v),x0=M+PAD,x1=M+W-PAD,cx=M+W/2,y=M,i=sum('in'),o=sum('out');
  function T(s,x,yy,font,col,al){ctx.font=font;if(draw){ctx.fillStyle=col;ctx.textAlign=al||'left';ctx.fillText(s,x,yy)}}
  function dash(yy){if(draw){ctx.strokeStyle='#c5cedb';ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(x0,yy);ctx.lineTo(x1,yy);ctx.stroke();ctx.setLineDash([])}}
  function R(a,b,yy){T(a,x0,yy,'400 14px '+MONO,MUTE);T(b,x1,yy,'400 14px '+MONO,MUTE,'right')}
  if(draw){
    ctx.fillStyle=NAVY;ctx.fillRect(M,M,W,92);
    ctx.save();ctx.translate(x0,M+24);ctx.scale(1.1,1.1);
    ctx.fillStyle=GOLD;ctx.beginPath();ctx.rect(0,0,40,40);ctx.fill();
    ctx.fillStyle=NAVY;ctx.beginPath();ctx.moveTo(20,7);ctx.lineTo(34,15);ctx.lineTo(6,15);ctx.closePath();ctx.fill();
    ctx.fillRect(9,18,4,12);ctx.fillRect(18,18,4,12);ctx.fillRect(27,18,4,12);ctx.fillRect(6,32,28,3);
    ctx.restore();
  }
  T('BRANKAS',x0+58,M+46,'800 22px '+SANS,'#fff');
  T('Catatan Keuangan',x0+58,M+68,'600 13px '+SANS,'#e0b73a');
  y=M+92+36;
  T(v=='out'?'STRUK PENGELUARAN':'STRUK PEMASUKAN',cx,y,'700 19px '+MONO,NAVY,'center');y+=24;
  T('Dicetak '+tgl(today()),cx,y,'400 13px '+MONO,MUTE,'center');y+=18;
  dash(y);y+=28;
  if(!items.length){T('Belum ada catatan',cx,y,'400 15px '+MONO,MUTE,'center');y+=30}
  items.forEach(function(x){
    ctx.font='400 15px '+MONO;
    wrap(ctx,x.note,x1-x0).forEach(function(l){T(l,x0,y,'400 15px '+MONO,NAVY);y+=20});
    T(tgl(x.date),x0,y,'400 13px '+MONO,MUTE);
    T(rp(x.amt),x1,y,'700 15px '+MONO,NAVY,'right');
    y+=30;
  });
  dash(y);y+=26;
  R('Jumlah item',String(items.length),y);y+=28;
  T('TOTAL',x0,y,'700 19px '+MONO,NAVY);
  T(rp(sum(v)),x1,y,'700 21px '+MONO,v=='out'?'#b3261e':'#0a7a5c','right');y+=18;
  dash(y);y+=26;
  if(v=='out'){R('Total pemasukan',rp(i),y);y+=22;R('Sisa uang',sg(i-o),y);y+=18;dash(y);y+=28}
  T('Terima kasih',cx,y,'400 14px '+MONO,MUTE,'center');y+=26;
  return y+12;
}
function build(v){
  var tmp=document.createElement('canvas').getContext('2d');
  var H=paint(tmp,false,v),S=2,c=document.createElement('canvas');
  c.width=(W+2*M)*S;c.height=(H+M)*S;
  var ctx=c.getContext('2d');ctx.scale(S,S);
  ctx.fillStyle='#dfe5ee';ctx.fillRect(0,0,W+2*M,H+M);
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(M,M);ctx.lineTo(M+W,M);ctx.lineTo(M+W,H-8);
  for(var xx=M+W;xx>M;xx-=12){ctx.lineTo(xx-6,H);ctx.lineTo(xx-12,H-8)}
  ctx.closePath();ctx.fill();
  paint(ctx,true,v);
  return c;
}
async function exportJpg(){
  say('Membuat gambar…');
  try{
    try{await Promise.all([document.fonts.load('400 15px "Courier Prime"'),document.fonts.load('700 15px "Courier Prime"'),document.fonts.load('800 15px Manrope'),document.fonts.load('600 13px Manrope')])}catch(e){}
    var c=build(view);
    var blob=await new Promise(function(r){c.toBlob(r,'image/jpeg',0.93)});
    if(!blob){say('Gagal membuat gambar.');return}
    var a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='struk-'+(view=='out'?'pengeluaran':'pemasukan')+'-'+today()+'.jpg';
    document.body.appendChild(a);a.click();document.body.removeChild(a);
    setTimeout(function(){URL.revokeObjectURL(a.href)},4000);
    say('Struk JPG diunduh. Cek folder Unduhan atau Galeri.');
  }catch(e){
    say('Gagal membuat gambar. Coba lagi.');
  }
}

/* ---------- event ---------- */
$('amt').addEventListener('input',function(){
  var v=this.value.replace(/\D/g,'').replace(/^0+/,'');
  this.value=v?Number(v).toLocaleString('id-ID'):'';
});
$('bOut').onclick=function(){setMode('out')};
$('bIn').onclick=function(){setMode('in')};
$('tOut').onclick=function(){setView('out')};
$('tIn').onclick=function(){setView('in')};
$('add').onclick=function(){
  var amt=parseInt($('amt').value.replace(/\D/g,''),10),note=$('note').value.trim(),err=$('err');
  if(!amt){err.textContent='Isi jumlah uang lebih dari nol.';return}
  if(!note){err.textContent=mode=='out'?'Tulis untuk apa pengeluaran ini.':'Tulis dari mana pemasukan ini.';return}
  err.textContent='';
  var it={id:Date.now()*1000+Math.floor(Math.random()*1000),type:mode,amt:amt,note:note,date:$('date').value||today()};
  tx.push(it);save();
  remote('/tx/'+it.id+'.json','PUT',it).catch(function(){say('Tersimpan di perangkat ini, tapi gagal dikirim ke akun online.')});$('amt').value='';$('note').value='';$('amt').focus();
  say(mode=='out'?'Pengeluaran tersimpan.':'Pemasukan tersimpan.');setView(mode);
};
$('receipt').addEventListener('click',function(e){
  var id=e.target.getAttribute&&e.target.getAttribute('data-id');
  if(!id)return;
  tx=tx.filter(function(x){return String(x.id)!==id});save();render();say('Catatan dihapus.');
  remote('/tx/'+id+'.json','DELETE').catch(function(){say('Gagal menghapus di akun online.')});
});
$('copy').onclick=function(){
  var txt=receiptText();
  function fb(){var a=document.createElement('textarea');a.value=txt;document.body.appendChild(a);a.select();var ok=false;try{ok=document.execCommand('copy')}catch(e){}document.body.removeChild(a);say(ok?'Teks struk disalin.':'Gagal menyalin teks struk.')}
  try{navigator.clipboard.writeText(txt).then(function(){say('Teks struk disalin.')},fb)}catch(e){fb()}
};
$('jpg').onclick=exportJpg;
$('clear').onclick=function(){
  var b=$('clear');
  if(!armed){armed=true;b.textContent='Ketuk lagi untuk hapus';setTimeout(function(){armed=false;b.textContent='Hapus semua'},3500);return}
  tx=[];save();armed=false;b.textContent='Hapus semua';render();say('Semua catatan dihapus.');
  remote('/tx.json','DELETE').catch(function(){say('Gagal menghapus di akun online.')});
};
$('date').value=today();
setMode('out');
$('login').onclick=function(){doAuth('in')};
$('signup').onclick=function(){doAuth('up')};
$('forgot').onclick=forgot;
$('logout').onclick=logout;
$('pw').addEventListener('keydown',function(e){if(e.key=='Enter')doAuth('in')});
if(CFG){
  try{session=JSON.parse(localStorage.getItem(SKEY)||'null')}catch(e){session=null}
  if(session&&session.uid&&session.refreshToken)showApp();else{session=null;showAuth()}
}else showApp();
})();
