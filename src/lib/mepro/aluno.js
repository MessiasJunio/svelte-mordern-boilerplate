// @ts-nocheck
import { firebaseConfig as FB_CONFIG } from '#lib/firebase/config.ts';
import { sdk } from '#lib/firebase/sdk.ts';

/* Área do Aluno – MEPRO APP. Lê empresas/{e}/treinos e mensalidades do aluno (regras: alunosAcesso/{uid}). Abas: Hoje / Semana / Financeiro / Minha ficha. */
const ALUNO_DOM='@aluno.climapro.app';
const DIAS=[['seg','Segunda','Seg'],['ter','Terça','Ter'],['qua','Quarta','Qua'],['qui','Quinta','Qui'],['sex','Sexta','Sex'],['sab','Sábado','Sáb'],['dom','Domingo','Dom']];
const KDOW=['dom','seg','ter','qua','qui','sex','sab'];
const GRUPO_IC={'Peito':'🏋️','Costas':'🧗','Ombros':'🤸','Bíceps':'💪','Tríceps':'💪','Pernas':'🦵','Glúteos':'🍑','Panturrilha':'🦶','Abdômen':'🔥','Cardio':'🏃','Funcional':'⚡'};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const hoje=()=>dstr(new Date());
const addDias=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return dstr(d)};
const fdate=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'—';
const kHoje=()=>KDOW[new Date().getDay()];
const nomeDia=k=>(DIAS.find(d=>d[0]===k)||[])[1]||'';
const num=x=>typeof x==='number'?x:(Number(String(x||'').replace(/\./g,'').replace(',','.'))||0);
const money=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
function toast(t){const el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(toast._t);toast._t=setTimeout(()=>el.classList.remove('on'),2400)}
function msgErro(e){const c=e&&e.code||'';return ({'auth/invalid-credential':'Usuário ou senha incorretos.','auth/wrong-password':'Usuário ou senha incorretos.','auth/user-not-found':'Usuário ou senha incorretos.','auth/invalid-email':'Usuário ou senha incorretos.','auth/user-disabled':'Usuário ou senha incorretos.','auth/invalid-login-credentials':'Usuário ou senha incorretos.','auth/too-many-requests':'Muitas tentativas. Aguarde 5 min para tentar de novo.','auth/network-request-failed':'Sem internet. Verifique sua conexão.','permission-denied':'Acesso indisponível no momento. Fale com a academia.','auth/weak-password':'A senha precisa ter pelo menos 8 caracteres, com letras e números.','auth/requires-recent-login':'Entre novamente para trocar a senha.'})[c]||('Erro: '+(e&&e.message||e))}

/* ---------- regras do treino ---------- */
const diaOk=d=>d&&d.ativo&&(d.exercicios||[]).length>0;
const diasAtivos=t=>DIAS.filter(([k])=>t&&t.dias&&diaOk(t.dias[k]));
function trSit(t){if(t.status==='encerrado')return 'encerrado';if(t.validade&&t.validade<hoje())return 'vencido';if(t.validade&&t.validade<=addDias(hoje(),7))return 'avencer';return 'ativo'}
const nSeries=e=>Math.min(Math.max(parseInt(e.series)||1,1),12);
function segDesc(s){s=String(s||'').toLowerCase().replace(',','.').trim();if(!s)return 0;let m=s.match(/(\d+)\s*[:'’]\s*(\d{1,2})/);if(m)return +m[1]*60+ +m[2];
  m=s.match(/(\d+(?:\.\d+)?)/);if(!m)return 0;const n=+m[1];return /min|\dm\b|\sm\b/.test(s)?Math.round(n*60):Math.round(n)}
function duracaoMin(d){let s=0;(d.exercicios||[]).forEach(e=>{const n=nSeries(e);s+=n*45+(n-1)*(segDesc(e.descanso)||60)+60});return Math.max(10,Math.round(s/300)*5)}

/* ---------- estado ---------- */
const S={user:null,acc:null,treinos:[],mens:[],tab:'hoje',tid:null,dia:null,carregado:false,erro:''};
let FBM=null,AUTH=null,FS=null,subs=[];
const progKey=(tid,k)=>`mt_p_${S.user.uid}_${tid}_${k}_${hoje()}`;
const logKey=()=>`mt_log_${S.user.uid}`;
const getProg=(tid,k)=>LS.get(progKey(tid,k),{});
const logs=()=>LS.get(logKey(),[]);
const feitoEm=(d,tid,k)=>logs().some(l=>l.d===d&&(!tid||l.t===tid)&&(!k||l.k===k));
function semanaAtual(){const d=new Date(),dw=(d.getDay()+6)%7,ini=new Date(d);ini.setDate(d.getDate()-dw);return DIAS.map((x,i)=>{const z=new Date(ini);z.setDate(ini.getDate()+i);return dstr(z)})}
function progDia(t,k){const d=t.dias[k],p=getProg(t.id,k);let tot=0,f=0;d.exercicios.forEach((e,i)=>{const n=nSeries(e);tot+=n;f+=Math.min(p[i]||0,n)});return {tot,f,pct:tot?Math.round(f/tot*100):0}}
const treinosVisiveis=()=>S.treinos.filter(t=>t.status!=='encerrado'&&diasAtivos(t).length).sort((a,b)=>(trSit(a)==='vencido')-(trSit(b)==='vencido')||(b.inicio||'').localeCompare(a.inicio||''));
function treinoAtual(){const l=treinosVisiveis();return l.find(t=>t.id===S.tid)||l[0]||null}
const trDia=()=>S.dia&&S.treinos.find(x=>x.id===S.dia.tid);

/* ---------- firebase ---------- */
async function fb(){if(FBM)return FBM;FBM=sdk;
  const app=FBM.initializeApp(FB_CONFIG,'aluno');AUTH=FBM.getAuth(app);
  try{FS=FBM.initializeFirestore(app,{localCache:FBM.persistentLocalCache()})}catch(e){FS=FBM.getFirestore(app)}
  return FBM}
function parar(){subs.forEach(f=>f());subs=[]}
async function entrou(user){parar();
  if(!user){Object.assign(S,{user:null,acc:null,treinos:[],mens:[],dia:null,carregado:false,erro:'',mensOk:false});return viewLogin(entrou.msg||'')}
  S.user={uid:user.uid};
  const cache=LS.get('mt_cache_'+user.uid,null);if(cache){S.acc=cache.acc;S.treinos=cache.treinos||[];S.mens=cache.mens||[];S.carregado=true}render();
  try{const sn=await FBM.getDoc(FBM.doc(FS,'alunosAcesso/'+user.uid));
    if(!sn.exists()||sn.data().ativo!==true){LS.del('mt_cache_'+user.uid);entrou.msg='Seu acesso foi bloqueado ou trocado. Fale com a academia.';return FBM.signOut(AUTH)}
    S.acc=sn.data();FBM.updateDoc(FBM.doc(FS,'alunosAcesso/'+user.uid),{ultimoAcesso:Date.now()}).catch(()=>{})}
  catch(e){if(!cache){entrou.msg=msgErro(e);return FBM.signOut(AUTH)}S.erro='Sem conexão: mostrando a última versão salva.';return render()}
  const e=S.acc.empresaId,cid=S.acc.clienteId,q=col=>FBM.query(FBM.collection(FS,`empresas/${e}/${col}`),FBM.where('clienteId','==',cid));
  let n=0;const ok=()=>{if(++n>=2)S.carregado=true;guardar();render()};
  subs.push(FBM.onSnapshot(q('treinos'),qs=>{S.erro='';S.treinos=qs.docs.map(d=>Object.assign({},d.data(),{id:d.id}));ok()},er=>{S.erro=msgErro(er);S.carregado=true;render()}));
  subs.push(FBM.onSnapshot(q('mensalidades'),qs=>{S.mens=qs.docs.map(d=>Object.assign({},d.data(),{id:d.id}));S.mensOk=true;ok()},()=>{S.mens=[];ok()}));
}
const guardar=()=>S.user&&LS.set('mt_cache_'+S.user.uid,{acc:S.acc,treinos:S.treinos,mens:S.mens});

/* ---------- login ---------- */
function viewLogin(msg){entrou.msg='';document.body.style.paddingBottom='0';
  $('app').innerHTML=`<div class="login"><div class="logo">💪</div><h1>Área do Aluno</h1><p class="mut">Veja seu treino, marque as séries e acompanhe sua evolução.</p>
  <form onsubmit="M.entrar(event)"><div class="fld"><span>👤</span><input id="lu" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Usuário" required></div>
  <div class="fld"><span>🔑</span><input id="lp" type="password" autocomplete="current-password" placeholder="Senha" required><button type="button" class="eye" onclick="M.olho()">👁️</button></div>
  <input id="lsite" name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">
  <div class="err" id="lerr">${esc(msg||'')}</div><button class="btn" id="lbt">Entrar</button></form>
  <p class="mut sm" style="text-align:center;margin-top:22px">Seu usuário e senha são entregues pela sua academia.</p></div>`}
/* proteção do login: espera progressiva por usuário e por aparelho + honeypot */
const LG_K='mt_lgTent',LG_ESPERA=[[10,900],[7,300],[5,120],[3,30]];
function lgBloqueio(k){const o=LS.get(LG_K,{});return Math.max((o[k]||{}).ate||0,(o['*']||{}).ate||0)-Date.now()}
function lgFalha(k,seg){const o=LS.get(LG_K,{}),ag=Date.now();
  for(const x of [k,'*']){const r=o[x]&&ag-o[x].em<864e5?o[x]:{n:0};r.n++;r.em=ag;const t=LG_ESPERA.find(e=>r.n>=e[0]*(x==='*'?2:1));r.ate=ag+1000*Math.max(seg||0,t?t[1]:0);o[x]=r}
  LS.set(LG_K,o)}
function lgOk(k){const o=LS.get(LG_K,{});delete o[k];if(o['*']){o['*'].n=Math.max(0,o['*'].n-3);o['*'].ate=0}LS.set(LG_K,o)}
const lgTempo=ms=>{const s=Math.ceil(ms/1000);return s<60?s+' s':Math.ceil(s/60)+' min'};
async function entrar(ev){ev.preventDefault();const u=$('lu').value.trim().toLowerCase().replace(/\s+/g,''),p=$('lp').value,b=$('lbt');if(!u||!p)return;
  const bl=lgBloqueio(u);if(bl>0){$('lerr').textContent=`Muitas tentativas. Aguarde ${lgTempo(bl)} para tentar de novo.`;return}
  b.disabled=true;b.textContent='Entrando…';$('lerr').textContent='';
  const fim=m=>{$('lerr').textContent=m;$('lp').value='';b.disabled=false;b.textContent='Entrar'};
  const login=u.endsWith(ALUNO_DOM)?u.slice(0,-ALUNO_DOM.length):u,hp=$('lsite');
  if((hp&&hp.value)||!/^[a-z0-9]{3,30}$/.test(login)){lgFalha(u);await new Promise(r=>setTimeout(r,700+Math.random()*600));fim('Usuário ou senha incorretos.');return}   // robô ou formato inválido (só contas de aluno entram aqui)
  try{await fb();await FBM.signInWithEmailAndPassword(AUTH,login+ALUNO_DOM,p);lgOk(u)}
  catch(e){const c=e&&e.code;if(['auth/invalid-credential','auth/invalid-login-credentials','auth/wrong-password','auth/user-not-found','auth/invalid-email','auth/user-disabled'].includes(c))lgFalha(u);else if(c==='auth/too-many-requests')lgFalha(u,300);fim(msgErro(e))}}

/* ---------- telas ---------- */
function render(){if(!S.user)return;document.body.style.paddingBottom='';
  if(S.dia)return viewTreinoDia();
  if(!S.carregado){$('app').innerHTML='<div class="empty" style="padding-top:40vh"><div class="spin"></div></div>';return}
  const v=({hoje:viewHoje,semana:viewSemana,ficha:viewFicha,fin:viewFin}[S.tab]||viewHoje)();
  $('app').innerHTML=`<div class="wrap">${v}</div>${nav()}`;popupFin()}
function nav(){const na=mnAtrasadas().length;return `<nav class="nav">${[['hoje','🏠','Hoje'],['semana','📅','Semana'],['fin','💳','Financeiro'],['ficha','📋','Minha ficha']].map(([k,i,l])=>`<button class="${S.tab===k?'on':''}" onclick="M.tab('${k}')"><i>${i}</i>${l}${k==='fin'&&na?`<span class="dot">${na}</span>`:''}</button>`).join('')}</nav>`}
const primeiroNome=()=>(S.acc&&S.acc.nome||'Aluno').split(' ')[0];
const fotoOk=f=>typeof f==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f);
function avAluno(tag,attrs){const a=S.acc||{},n=primeiroNome(),f=fotoOk(a.foto)?a.foto:'';return `<${tag} class="av${f?' foto':''}"${f?` style="background-image:url('${f}')"`:''} ${attrs||''}>${esc(n[0]||'A').toUpperCase()}</${tag}>`}
function topo(){const n=primeiroNome(),dt=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
  return `<div class="top"><div class="hi"><div class="mut cap">${esc(dt)}</div><h1>Olá, ${esc(n)} 👋</h1></div>${avAluno('button',`onclick="M.tab('ficha')" aria-label="Minha ficha"`)}</div>`}
function alertas(t){let h='';if(S.erro)h+=`<div class="alert bad">⚠️<div>${esc(S.erro)}</div></div>`;if(!t)return h;const s=trSit(t);
  if(s==='vencido')h+=`<div class="alert bad">⏰<div><b>Seu treino venceu em ${fdate(t.validade)}.</b><br>Fale com seu personal${t.personalNome?' ('+esc(t.personalNome)+')':''} para renovar a ficha.</div></div>`;
  else if(s==='avencer')h+=`<div class="alert warn">⏳<div>Seu treino vence em <b>${fdate(t.validade)}</b>. Combine a renovação com seu personal.</div></div>`;return h}
function chipsTreino(){const l=treinosVisiveis(),t=treinoAtual();if(l.length<2)return '';return `<div class="chips">${l.map(x=>`<button class="chip ${x.id===t.id?'on':''}" onclick="M.setT('${x.id}')">${esc(x.nome||'Treino')}</button>`).join('')}</div>`}
function viewHoje(){const t=treinoAtual();let h=topo()+mensAlerta()+chipsTreino();
  if(!t)return h+alertas(null)+`<div class="empty"><div class="e">📝</div><h2>Nenhum treino ainda</h2><p class="mut" style="margin-top:6px">Assim que seu personal montar sua ficha, ela aparece aqui automaticamente.</p></div>`+mensCard();
  h+=alertas(t);const k=kHoje(),d=t.dias[k];
  if(diaOk(d)){const p=progDia(t,k),fe=feitoEm(hoje(),t.id,k);
    h+=`<div class="hero ${fe?'done':''}"><div class="lb">${fe?'Treino concluído 🎉':'Treino de hoje'} · ${nomeDia(k)}</div><h2>${esc(d.foco||t.nome)}</h2>
     <div class="meta"><span>🏋️ ${d.exercicios.length} exercícios</span><span>⏱️ ~${duracaoMin(d)} min</span></div>
     ${p.f&&!fe?`<div class="bar"><i style="width:${p.pct}%"></i></div>`:''}
     <button class="btn" onclick="M.abrir('${k}')">${fe?'Ver treino de novo':p.f?`▶ Continuar (${p.pct}%)`:'▶ Começar treino'}</button></div>`}
  else{const prox=proximoDia(t);h+=`<div class="hero rest"><div class="lb">Hoje · ${nomeDia(k)}</div><h2>Dia de descanso</h2><div class="meta"><span>Recuperar também faz parte do treino. Hidrate-se! 💧</span></div>
     ${prox?`<button class="btn" onclick="M.abrir('${prox[0]}')">Próximo: ${prox[1]}${t.dias[prox[0]].foco?' · '+esc(t.dias[prox[0]].foco):''}</button>`:''}</div>`}
  const sem=semanaAtual(),da=diasAtivos(t),feitos=sem.filter((dd,i)=>feitoEm(dd,t.id,DIAS[i][0])).length;
  h+=`<div class="sec-t">Esta semana</div><div class="semana">${DIAS.map(([kk,,ab],i)=>{const tr=diaOk(t.dias[kk]),f=feitoEm(sem[i],t.id,kk);
    return `<button class="dia ${tr?'tr':''} ${f?'feito':''} ${sem[i]===hoje()?'hoje':''}" ${tr?`onclick="M.abrir('${kk}')"`:'disabled'}><b>${ab}</b><div class="pt">${f?'✓':tr?t.dias[kk].exercicios.length:'–'}</div></button>`}).join('')}</div>
  <div class="stat" style="margin-top:12px"><div class="card"><div class="n">${feitos}<span class="mut" style="font-size:16px">/${da.length}</span></div><div class="mut">treinos nesta semana</div></div>
   <div class="card"><div class="n">${sequencia()} 🔥</div><div class="mut">semanas seguidas</div></div></div>`;
  return h+mensCard()}
function proximoDia(t){const i0=KDOW.indexOf(kHoje());for(let j=1;j<=7;j++){const k=KDOW[(i0+j)%7];if(diaOk(t.dias[k]))return [k,j===1?'amanhã':nomeDia(k)]}return null}
function sequencia(){const ls=logs();if(!ls.length)return 0;const sem=d=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()-(x.getDay()+6)%7);return dstr(x)};
  const set=new Set(ls.map(l=>sem(l.d)));let cur=sem(hoje()),n=0;if(!set.has(cur))cur=addDias(cur,-7);while(set.has(cur)){n++;cur=addDias(cur,-7)}return n}
function mensCard(){const ab=mnAbertas();if(!ab.length)return '';
  const m=ab[0],at=mnSit(m)==='atrasada',v=mnTotal(m);
  return `<div class="sec-t">Mensalidade</div><button class="lst" onclick="M.tab('fin')"><div class="ic">${at?'⚠️':'💳'}</div><div class="tx"><b style="${at?'color:var(--bad)':''}">${at?'Em atraso desde':'Próximo vencimento'} ${fdate(m.venc)}</b><div class="mut">${v?money(v):''}${ab.length>1?` · ${ab.length} em aberto`:''}</div></div><span class="go">›</span></button>`}

/* ---------- financeiro: só informa vencimentos (o pagamento é registrado pela academia) ---------- */
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const mesLongo=ym=>{if(!ym||ym.length<7)return 'Mensalidade';const [y,m]=ym.split('-');return (MESES[+m-1]||'')+' de '+y};
const diasEntre=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
const plural=(n,s,p)=>n+' '+(n===1?s:p);
const mnTotal=m=>Math.max(0,num(m.valor)-num(m.desconto)+num(m.juros));
function mnSit(m){if(m.status==='paga')return 'paga';if(m.status==='cancelada')return 'cancelada';return m.venc&&m.venc<hoje()?'atrasada':'aberta'}
const FORMAS={dinheiro:'Dinheiro',pix:'Pix',debito:'Cartão de débito',credito:'Cartão de crédito',parcelado:'Cartão parcelado'};
const mnAbertas=()=>S.mens.filter(m=>['aberta','atrasada'].includes(mnSit(m))).sort((a,b)=>(a.venc||'9999').localeCompare(b.venc||'9999'));
const mnAtrasadas=()=>mnAbertas().filter(m=>mnSit(m)==='atrasada');
function waAcad(txt){const tel=String((S.acc&&S.acc.empresaTel)||'').replace(/\D/g,'');if(!tel)return '';return `https://wa.me/${tel.length<=11?'55'+tel:tel}`+(txt?'?text='+encodeURIComponent(txt):'')}
const txtRegularizar=()=>`Olá! Sou ${(S.acc&&S.acc.nome)||'aluno(a)'} e gostaria de regularizar minha mensalidade.`;
// faixa de aviso que aparece no topo das telas (vencida = vermelha; vence em até 3 dias = amarela)
function mensAlerta(){const at=mnAtrasadas();
  if(at.length){const m=at[0],d=diasEntre(m.venc,hoje()),tot=at.reduce((a,x)=>a+mnTotal(x),0);
    return `<button class="alert bad forte" onclick="M.tab('fin')"><span class="ai">🚨</span><div class="tx2"><b>${at.length>1?at.length+' mensalidades vencidas':'Mensalidade vencida'}</b>${at.length>1?`A mais antiga venceu em ${fdate(m.venc)} (${plural(d,'dia','dias')} de atraso).${tot?' Total: '+money(tot)+'.':''}`:`Venceu em ${fdate(m.venc)} · ${plural(d,'dia','dias')} de atraso${tot?' · '+money(tot):''}.`} Procure a recepção para regularizar.</div><span class="go">›</span></button>`}
  const p=mnAbertas()[0];if(!p||!p.venc)return '';const d=diasEntre(hoje(),p.venc);if(d>3)return '';
  return `<button class="alert warn" onclick="M.tab('fin')"><span class="ai">⏳</span><div class="tx2"><b>${d===0?'Sua mensalidade vence hoje':d===1?'Sua mensalidade vence amanhã':`Sua mensalidade vence em ${d} dias`}</b>Vencimento em ${fdate(p.venc)}${mnTotal(p)?' · '+money(mnTotal(p)):''}.</div><span class="go">›</span></button>`}
// aviso em janela: uma vez por dia, quando há mensalidade vencida
function popupFin(){if(!S.user||!S.mensOk||S.dia||S.tab==='fin')return;const at=mnAtrasadas();if(!at.length)return;
  const k='mt_avfin_'+S.user.uid,md=$('modal');if(LS.get(k,'')===hoje()||md.classList.contains('on'))return;LS.set(k,hoje());
  const m=at[0],d=diasEntre(m.venc,hoje()),tot=at.reduce((a,x)=>a+mnTotal(x),0);
  md.innerHTML=`<div class="card" style="text-align:center"><div style="font-size:54px;line-height:1">🚨</div><div class="b" style="font-size:20px;margin:10px 0 6px">${at.length>1?'Você tem '+at.length+' mensalidades vencidas':'Sua mensalidade venceu'}</div>
   <p class="mut" style="margin-bottom:18px">${at.length>1?'A mais antiga venceu':'Venceu'} em <b style="color:var(--tx)">${fdate(m.venc)}</b> (${plural(d,'dia','dias')} de atraso)${tot?`. Valor em aberto: <b style="color:var(--tx)">${money(tot)}</b>`:''}. Procure a recepção da academia para regularizar.</p>
   <div style="display:flex;gap:10px"><button class="btn sec" onclick="M.mFechar()">Agora não</button><button class="btn" onclick="M.mFechar();M.tab('fin')">Ver detalhes</button></div></div>`;md.classList.add('on')}
function itemMens(m){const s=mnSit(m),v=s==='paga'?(num(m.valorPago)||mnTotal(m)):mnTotal(m);let sub;
  if(s==='paga')sub=`Paga em ${fdate(m.pagoEm)}${FORMAS[m.formaPag]?' · '+FORMAS[m.formaPag]:''}`;
  else if(s==='atrasada'){const d=diasEntre(m.venc,hoje());sub=`<span style="color:var(--bad)">Venceu em ${fdate(m.venc)} · ${plural(d,'dia','dias')} de atraso</span>`}
  else if(m.venc){const d=diasEntre(hoje(),m.venc);sub=`Vence em ${fdate(m.venc)}${d===0?' · <b style="color:var(--warn)">hoje</b>':d===1?' · amanhã':d<=7?` · faltam ${d} dias`:''}`}
  else sub='Sem data de vencimento';
  const [lb,ic]={paga:['Paga','✅'],atrasada:['Vencida','⚠️'],aberta:['Em aberto','💳']}[s];
  return `<div class="lst"><div class="ic" ${s==='atrasada'?'style="background:#ff5a6a22"':''}>${ic}</div><div class="tx"><b class="cap">${esc(mesLongo(m.competencia))}</b><div class="mut q">${m.planoNome?esc(m.planoNome)+' · ':''}${sub}</div></div><div class="vl"><b>${v?money(v):''}</b><span class="st ${s}">${lb}</span></div></div>`}
function viewFin(){const ab=mnAbertas(),at=mnAtrasadas(),pg=S.mens.filter(m=>m.status==='paga').sort((a,b)=>(b.pagoEm||'').localeCompare(a.pagoEm||'')),a=S.acc||{};
  let h=`<div class="top"><div class="hi"><div class="mut">${esc(a.empresaNome||'Academia')}</div><h1>Financeiro</h1></div></div>`;
  if(S.erro)h+=`<div class="alert bad">⚠️<div>${esc(S.erro)}</div></div>`;
  if(at.length){const m=at[0],d=diasEntre(m.venc,hoje()),tot=at.reduce((s,x)=>s+mnTotal(x),0),wa=waAcad(txtRegularizar());
    h+=`<div class="hero fin bad"><div class="lb">Atenção</div><h2>${at.length>1?at.length+' mensalidades vencidas':'Mensalidade vencida'}</h2>
     <div class="meta"><span>📅 ${at.length>1?'Desde':'Venceu em'} ${fdate(m.venc)}</span><span>⏰ ${plural(d,'dia','dias')} de atraso</span>${tot?`<span>💰 ${money(tot)}</span>`:''}</div>
     <div class="sm" style="margin-bottom:${wa?'14px':'0'}">Procure a recepção da academia para regularizar.</div>${wa?`<a class="btn" href="${wa}" target="_blank" rel="noopener">💬 Falar com a academia</a>`:''}</div>`}
  else if(ab.length){const m=ab[0],d=m.venc?diasEntre(hoje(),m.venc):null;
    h+=`<div class="hero fin"><div class="lb">Próximo vencimento</div><h2>${m.venc?fdate(m.venc):'Sem data'}</h2>
     <div class="meta">${mnTotal(m)?`<span>💰 ${money(mnTotal(m))}</span>`:''}${d!=null?`<span>⏳ ${d===0?'Vence hoje':d===1?'Vence amanhã':'Faltam '+d+' dias'}</span>`:''}<span class="cap">🗓️ ${esc(mesLongo(m.competencia))}</span></div></div>`}
  else h+=`<div class="hero fin done"><div class="lb">Situação</div><h2>Tudo em dia</h2><div class="meta"><span>${S.mens.length?'Você não tem mensalidades em aberto. Obrigado! 🙌':'Nenhuma mensalidade lançada pela academia ainda.'}</span></div></div>`;
  if(ab.length)h+=`<div class="sec-t">Em aberto</div>`+ab.map(itemMens).join('');
  if(pg.length)h+=`<div class="sec-t">Pagas</div>`+pg.slice(0,12).map(itemMens).join('')+(pg.length>12?`<p class="mut sm" style="text-align:center">Mostrando as 12 mais recentes de ${pg.length}.</p>`:'');
  return h+`<p class="mut sm" style="text-align:center;margin-top:16px">Os pagamentos são registrados pela academia. Se você já pagou e ainda aparece em aberto, fale com a recepção.</p>`}
function viewSemana(){const t=treinoAtual();let h=`<div class="top"><div class="hi"><div class="mut">Sua rotina</div><h1>Semana de treino</h1></div></div>`+mensAlerta()+chipsTreino();
  if(!t)return h+`<div class="empty"><div class="e">📅</div><p class="mut">Nenhum treino cadastrado.</p></div>`;
  h+=alertas(t);const hk=kHoje();
  return h+DIAS.map(([k,n])=>{const d=t.dias[k];if(!diaOk(d))return `<div class="lst off"><div class="ic">😴</div><div class="tx"><b>${n}${k===hk?' · hoje':''}</b><div class="mut">Descanso</div></div></div>`;
    const p=progDia(t,k),gr=[...new Set(d.exercicios.map(e=>e.grupo).filter(Boolean))];
    return `<button class="lst" onclick="M.abrir('${k}')" ${k===hk?'style="outline:2px solid var(--pri);outline-offset:-2px"':''}><div class="ic">${GRUPO_IC[gr[0]]||'🏋️'}</div><div class="tx"><b>${n}${k===hk?' · hoje':''}</b><div class="mut">${esc(d.foco||gr.join(', ')||'Treino')} · ${d.exercicios.length} exerc.${p.f?` · ${p.pct}% hoje`:''}</div></div><span class="go">›</span></button>`}).join('')}
function viewFicha(){const t=treinoAtual(),a=S.acc||{};let h=`<div class="top"><div class="hi"><div class="mut">${esc(a.empresaNome||'Academia')}</div><h1>Minha ficha</h1></div></div><div class="perfil">${avAluno('div','role="img" aria-label="Sua foto"')}<div class="b">${esc(a.nome||'')}</div></div>`+mensAlerta()+chipsTreino();
  if(t){const da=diasAtivos(t),s=trSit(t),stl={ativo:'✅ Ativo',avencer:'⏳ Vence em breve',vencido:'⛔ Vencido'}[s]||s,p=num(t.peso),al=num(t.altura),imc=p&&al?(p/(al*al)).toFixed(1).replace('.',','):'';
    h+=alertas(t)+`<div class="card"><div class="b" style="font-size:18px;margin-bottom:6px">${esc(t.nome||'Treino')}</div>
     <div class="kv"><span>Objetivo</span><span>${esc(t.objetivo||'—')}</span></div><div class="kv"><span>Nível</span><span>${esc(t.nivel||'—')}</span></div>
     <div class="kv"><span>Personal</span><span>👤 ${esc(t.personalNome||'—')}</span></div>
     <div class="kv"><span>Frequência</span><span>${da.length}x por semana</span></div>
     <div class="kv"><span>Período</span><span>${fdate(t.inicio)} a ${fdate(t.validade)}</span></div>
     <div class="kv"><span>Situação</span><span>${stl}</span></div>
     ${t.peso||t.altura?`<div class="kv"><span>Peso / altura</span><span>${t.peso?esc(t.peso)+' kg':'—'} · ${t.altura?esc(t.altura)+' m':'—'}${imc?' · IMC '+imc:''}</span></div>`:''}</div>
     ${t.restricoes?`<div class="alert warn">🩺<div><b>Atenção</b><br>${esc(t.restricoes)}</div></div>`:''}
     ${t.obs?`<div class="card"><div class="b" style="margin-bottom:6px">📌 Orientações do personal</div><div style="white-space:pre-wrap;font-size:14.5px">${esc(t.obs)}</div></div>`:''}`}
  const wa=waAcad();
  h+=`<div class="sec-t">Conta</div><div class="card"><div class="kv"><span>Nome</span><span>${esc(a.nome||'—')}</span></div><div class="kv"><span>Usuário</span><span>${esc(a.login||'')}</span></div><div class="kv"><span>Treinos concluídos</span><span>${logs().length}</span></div></div>
  ${wa?`<a class="lst" href="${wa}" target="_blank" rel="noopener"><div class="ic">💬</div><div class="tx"><b>Falar com a academia</b><div class="mut">WhatsApp</div></div><span class="go">›</span></a>`:''}
  <button class="lst" onclick="M.senha()"><div class="ic">🔒</div><div class="tx"><b>Trocar senha</b></div><span class="go">›</span></button>
  <button class="lst" onclick="M.sair()"><div class="ic">🚪</div><div class="tx"><b style="color:var(--bad)">Sair</b></div></button>`;return h}

/* ---------- treino do dia ---------- */
function viewTreinoDia(){const t=trDia(),k=S.dia.k;if(!t||!diaOk(t.dias[k])){S.dia=null;return render()}
  document.body.style.paddingBottom='24px';const d=t.dias[k],p=getProg(t.id,k),pr=progDia(t,k),fe=feitoEm(hoje(),t.id,k),ehHoje=k===kHoje();
  const atual=d.exercicios.findIndex((e,i)=>(p[i]||0)<nSeries(e));
  let h=`<div class="wrap" style="padding-top:0"><div class="hd"><button class="back" onclick="M.fechar()" aria-label="Voltar">‹</button><div class="t"><b>${nomeDia(k)}${ehHoje?' · hoje':''}</b><div class="mut">${esc(d.foco||t.nome)}</div></div><b style="font-size:15px">${pr.pct}%</b></div>
  <div class="prog"><i style="width:${pr.pct}%"></i></div>
  ${!ehHoje?`<div class="alert dica"><span class="ai">📅</span><div class="tx2"><b>Treino de ${nomeDia(k)}</b>Hoje é ${nomeDia(kHoje()).toLowerCase()}, mas você pode fazer este treino agora, se quiser.</div></div>`:''}
  ${t.restricoes?`<div class="alert warn">🩺<div>${esc(t.restricoes)}</div></div>`:''}`;
  h+=d.exercicios.map((e,i)=>{const n=nSeries(e),f=Math.min(p[i]||0,n),ok=f>=n;
    return `<div class="ex ${ok?'ok':''} ${i===atual?'atual':''}" id="ex${i}"><div class="h"><div class="num">${ok?'✓':i+1}</div><div style="flex:1;min-width:0"><div class="nm">${esc(e.nome)}</div>${e.grupo?`<span class="tag">${GRUPO_IC[e.grupo]||''} ${esc(e.grupo)}</span>`:''}</div></div>
     <div class="info"><div><small>Séries</small><b>${esc(e.series||n)}</b></div><div><small>Reps</small><b>${esc(e.reps||'—')}</b></div><div><small>Carga</small><b>${esc(e.carga||'—')}</b></div><div><small>Descanso</small><b>${esc(e.descanso||'—')}</b></div></div>
     ${e.obs?`<div class="obs">💡 ${esc(e.obs)}</div>`:''}
     <div class="series">${Array.from({length:n},(_,j)=>`<button class="sr ${j<f?'f':''}" onclick="M.serie(${i},${j})" aria-label="Série ${j+1}">${j<f?'✓':j+1}</button>`).join('')}<span class="lbl">${ok?'Concluído ✔':`${f}/${n} séries`}</span></div></div>`}).join('');
  h+=fe?`<div class="alert dica" style="justify-content:center">🏆 Treino de hoje registrado!</div><button class="btn sec" onclick="M.zerar()">Recomeçar marcações</button>`
       :`<button class="btn ${pr.pct===100?'ok':''}" onclick="M.finalizar()" style="margin-top:6px">🏁 Finalizar treino</button>`;
  h+=`<p class="mut sm" style="text-align:center;margin-top:14px">Toque no número de cada série quando terminar. O descanso começa sozinho.</p>`;
  $('app').innerHTML=h+'</div>';wake(true)}
function serie(i,j){const t=trDia(),k=S.dia.k,d=t.dias[k],p=getProg(t.id,k),e=d.exercicios[i],n=nSeries(e),f=p[i]||0;
  const marcou=j>=f;p[i]=marcou?j+1:j;LS.set(progKey(t.id,k),p);if(navigator.vibrate)navigator.vibrate(30);
  const pr=progDia(t,k);viewTreinoDia();if(!marcou)return;
  if(pr.pct===100){toast('Todas as séries feitas! Toque em Finalizar 🏁');setTimeout(()=>scrollTo({top:document.body.scrollHeight,behavior:'smooth'}),150);return}
  const fim=p[i]>=n,prox=fim?d.exercicios.find((x,ii)=>ii>i&&(p[ii]||0)<nSeries(x))||d.exercicios.find((x,ii)=>(p[ii]||0)<nSeries(x)):e;
  if(fim&&prox){const ip=d.exercicios.indexOf(prox);setTimeout(()=>{const el=$('ex'+ip);el&&el.scrollIntoView({behavior:'smooth',block:'center'})},150)}
  const s=segDesc(e.descanso);if(s>0)tmStart(s,prox?(prox===e?`Próximo: série ${p[i]+1} de ${n}`:`Próximo: ${esc(prox.nome)}`):'')}
function finalizar(){const t=trDia(),k=S.dia.k,pr=progDia(t,k);
  const go=()=>{const ls=logs();if(!feitoEm(hoje(),t.id,k))ls.push({d:hoje(),t:t.id,k,pct:pr.pct});LS.set(logKey(),ls);wake(false);tmStop();
    const sem=semanaAtual(),f=sem.filter((dd,i)=>feitoEm(dd,t.id,DIAS[i][0])).length;
    $('app').innerHTML=`<div class="wrap"><div class="fim"><div class="big">🏆</div><h2>Treino concluído!</h2><p class="mut">Mandou bem, ${esc(primeiroNome())}! ${pr.pct<100?`Você fez ${pr.pct}% do treino.`:'Todas as séries feitas.'}</p>
     <div class="stat" style="margin:26px 0"><div class="card"><div class="n">${f}/${diasAtivos(t).length}</div><div class="mut">nesta semana</div></div><div class="card"><div class="n">${ls.length}</div><div class="mut">treinos no total</div></div></div>
     <button class="btn" onclick="M.fechar()">Voltar ao início</button></div></div>`;scrollTo(0,0)};
  if(pr.pct<100)confirmar(`Você fez ${pr.pct}% do treino. Finalizar mesmo assim?`,'Finalizar',go);else go()}
function confirmar(msg,lb,fn){const m=$('modal');m.innerHTML=`<div class="card"><p style="font-size:16px;margin-bottom:16px">${esc(msg)}</p><div style="display:flex;gap:10px"><button class="btn sec" onclick="M.mFechar()">Cancelar</button><button class="btn" id="mok">${esc(lb)}</button></div></div>`;m.classList.add('on');$('mok').onclick=()=>{m.classList.remove('on');fn()}}

/* ---------- cronômetro de descanso ---------- */
const TM={fim:0,tot:0,iv:null};
function tmStart(s,nx){TM.tot=s;TM.fim=Date.now()+s*1000;$('tnx').innerHTML=nx||'';$('timer').classList.add('on');clearInterval(TM.iv);TM.iv=setInterval(tmTick,200);tmTick()}
function tmTick(){const r=Math.max(0,Math.ceil((TM.fim-Date.now())/1000));$('ttm').textContent=Math.floor(r/60)+':'+pad(r%60);
  $('trc').style.strokeDashoffset=653.5*(1-r/Math.max(TM.tot,1));if(r<=0){tmStop();beep();if(navigator.vibrate)navigator.vibrate([250,120,250,120,400]);toast('Bora! Próxima série 💪')}}
function tmAdd(s){TM.fim+=s*1000;TM.tot=Math.max(TM.tot+s,1);if(TM.fim<=Date.now())return tmStop();tmTick()}
function tmStop(){clearInterval(TM.iv);$('timer').classList.remove('on')}
function beep(){try{const c=new (window.AudioContext||window.webkitAudioContext)();[0,.25,.5].forEach((t,i)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=i===2?1320:880;o.connect(g);g.connect(c.destination);g.gain.setValueAtTime(.25,c.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t+.2);o.start(c.currentTime+t);o.stop(c.currentTime+t+.22)})}catch(e){}}
let WL=null;async function wake(on){try{if(on&&!WL&&navigator.wakeLock){WL=await navigator.wakeLock.request('screen');WL.addEventListener('release',()=>WL=null)}else if(!on&&WL){WL.release();WL=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.dia)wake(true)});

/* ---------- senha ---------- */
function senha(){const m=$('modal');m.innerHTML=`<div class="card"><div class="b" style="font-size:18px;margin-bottom:12px">Trocar senha</div>
  <div class="fld"><input id="s0" type="password" placeholder="Senha atual" autocomplete="current-password"></div><div class="fld"><input id="s1" type="password" placeholder="Nova senha (mín. 8, letras e números)" autocomplete="new-password"></div>
  <div class="err" id="serr"></div><div style="display:flex;gap:10px"><button class="btn sec" onclick="M.mFechar()">Cancelar</button><button class="btn" id="sbt" onclick="M.salvarSenha()">Salvar</button></div></div>`;m.classList.add('on')}
async function salvarSenha(){const a=$('s0').value,n=$('s1').value,er=$('serr');if(n.length<8||!/[a-z]/i.test(n)||!/[0-9]/.test(n)){er.textContent='A nova senha precisa ter pelo menos 8 caracteres, com letras e números.';return}
  if(n===a){er.textContent='A nova senha precisa ser diferente da atual.';return}
  $('sbt').disabled=true;try{const u=AUTH.currentUser;await FBM.reauthenticateWithCredential(u,FBM.EmailAuthProvider.credential(u.email,a));await FBM.updatePassword(u,n);$('modal').classList.remove('on');toast('Senha alterada ✔')}
  catch(e){er.textContent=['auth/invalid-credential','auth/wrong-password'].includes(e.code)?'Senha atual incorreta.':msgErro(e);$('sbt').disabled=false}}

/* ---------- ações ---------- */
function fecharDia(){S.dia=null;wake(false);tmStop();scrollTo(0,0);render()}
window.M={entrar,serie,finalizar,tmAdd,tmStop,senha,salvarSenha,
  olho(){const i=$('lp');i.type=i.type==='password'?'text':'password'},
  tab(k){S.tab=k;S.dia=null;scrollTo(0,0);render()},
  setT(id){S.tid=id;render()},
  abrir(k){const t=treinoAtual();if(!t)return;S.dia={tid:t.id,k};history.pushState({dia:1},'');scrollTo(0,0);render();
    const p=getProg(t.id,k),i=t.dias[k].exercicios.findIndex((e,ii)=>(p[ii]||0)<nSeries(e));if(i>0)setTimeout(()=>{const el=$('ex'+i);el&&el.scrollIntoView({block:'center'})},60)},
  fechar(){if(history.state&&history.state.dia)history.back();else fecharDia()},
  zerar(){const t=trDia(),k=S.dia.k;LS.set(progKey(t.id,k),{});LS.set(logKey(),logs().filter(l=>!(l.d===hoje()&&l.t===t.id&&l.k===k)));render()},
  mFechar(){$('modal').classList.remove('on')},
  sair(){confirmar('Sair da sua conta neste aparelho?','Sair',async()=>{parar();if(S.user)LS.del('mt_cache_'+S.user.uid);await FBM.signOut(AUTH)})}};
window.addEventListener('popstate',()=>{if($('timer').classList.contains('on'))tmStop();if(S.dia)fecharDia()});

$('timer').addEventListener('click',e=>{const s=e.target.dataset.tm;if(s)+s?tmAdd(+s):tmStop()});
(async()=>{try{await fb();FBM.onAuthStateChanged(AUTH,entrou)}catch(e){viewLogin('Sem internet para carregar o app. Verifique a conexão e tente de novo.')}})();
