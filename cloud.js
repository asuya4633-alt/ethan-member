(function(){
var MODE=window.APP_MODE||"member",CFG=window.APPWRITE_CONFIG||{};
var $=function(i){return document.getElementById(i)};
var A=$("auth"),msg=$("aMsg");
$("aRole").textContent=MODE==="admin"?"Aplikasi Admin":"Aplikasi Member";
function say(t){msg.textContent=t||""}
function show(v){A.style.display=v?"grid":"none"}
function st(t){$("cloudSt").textContent=t||""}
function err(e){var c=e&&e.code,m=e&&e.message||"";
  if(c===401)return"Email atau password salah.";
  if(c===429)return"Terlalu banyak percobaan, coba lagi nanti.";
  if(/fetch|network/i.test(m))return"Tidak ada koneksi internet.";
  return"Gagal: "+(m||c)}
if(!window.Appwrite||!CFG.projectId||CFG.projectId.indexOf("ISI")===0||(CFG.databaseId||"").indexOf("ISI")===0||(CFG.endpoint||"").indexOf("ISI")>-1){say("Isi dulu appwrite-config.js dengan data Appwrite kamu.");$("aGo").disabled=true;return}
var client=new Appwrite.Client().setEndpoint(CFG.endpoint).setProject(CFG.projectId),
    account=new Appwrite.Account(client),db=new Appwrite.TablesDB(client),
    me=null,last={},timer=null,poll=null,pending=false,pulling=false;
var T={databaseId:CFG.databaseId,tableId:CFG.tableId};

function parts(){var S=APP.S;return{stok:{racks:S.racks},bbc:{bbc:S.bbc,bh:S.bh},kas:{cash:S.cash}}}
function write(k,s){
  return db.updateRow({databaseId:T.databaseId,tableId:T.tableId,rowId:k,data:{d:s,by:me.name}})
  .catch(function(e){
    if(e&&e.code===404)return db.createRow({databaseId:T.databaseId,tableId:T.tableId,rowId:k,data:{d:s,by:me.name}});
    throw e})}
function push(){clearTimeout(timer);pending=true;
  timer=setTimeout(function(){
    if(!me){pending=false;return}
    var p=parts(),jobs=[];
    Object.keys(p).forEach(function(k){var s=JSON.stringify(p[k]);if(s===last[k])return;last[k]=s;
      jobs.push(write(k,s).catch(function(e){last[k]=null;st("Gagal simpan: "+(e.code||""));throw e}))});
    Promise.all(jobs).then(function(){if(jobs.length)st("Tersimpan")}).catch(function(){}).then(function(){pending=false})
  },600)}
window.onSaved=push;
function apply(k,s){last[k]=s;var v=JSON.parse(s),S=APP.S;
  if(k==="stok")S.racks=v.racks;if(k==="bbc"){S.bbc=v.bbc;S.bh=v.bh}if(k==="kas")S.cash=v.cash;APP.save();APP.all()}
function pull(){
  if(!me||pulling||pending)return;pulling=true;
  db.listRows({databaseId:T.databaseId,tableId:T.tableId}).then(function(res){
    if(!me||pending)return;
    var keys=Object.keys(parts()),seen={},miss=false;
    res.rows.forEach(function(r){if(keys.indexOf(r.$id)<0)return;seen[r.$id]=1;if(r.d!==last[r.$id])apply(r.$id,r.d)});
    keys.forEach(function(k){if(!seen[k]){last[k]=null;miss=true}});
    st("Tersambung");if(miss)push()
  }).catch(function(e){st("Sinkron gagal: "+(e.code||""))}).then(function(){pulling=false})}

function start(){show(false);say("");APP.S.user=me.name;APP.save();
  $("tKas").style.display="";if($("tAdm"))$("tAdm").style.display="none";
  if(APP.S.tab==="adm")APP.tab("stok");
  APP.header();pull();clearInterval(poll);poll=setInterval(pull,5000)}
function stop(){clearInterval(poll);clearTimeout(timer);poll=null;last={};me=null;pending=false}
function bad(m){account.deleteSession({sessionId:"current"}).catch(function(){}).then(function(){stop();show(true);say(m)})}
function handle(u){stop();
  var admin=(u.labels||[]).indexOf("admin")>-1;
  if(MODE==="admin"&&!admin)return bad("Ini bukan akun admin. Pakai aplikasi member.");
  me={uid:u.$id,name:u.name||u.email,role:admin?"admin":"member"};start()}
window.cloudLogout=function(){account.deleteSession({sessionId:"current"}).catch(function(){}).then(function(){stop();show(true)})};

$("aGo").onclick=function(){say("");var em=$("aEmail").value.trim(),pw=$("aPass").value;
  if(!em||!pw)return say("Isi email dan password.");
  account.createEmailPasswordSession({email:em,password:pw})
  .catch(function(e){if(e&&e.code===409)return;throw e})
  .then(function(){return account.get()}).then(handle).catch(function(e){say(err(e))})};
account.get().then(handle).catch(function(){show(true)});
})();
