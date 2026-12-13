// @ts-nocheck
/* Catálogo público. Os textos montados em innerHTML chamam as funções publicadas em window no fim do arquivo. */
import { firebaseConfig as FB_CONFIG } from '#lib/firebase/config.ts';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const qtdF=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:3});
const sa=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const ini=s=>String(s||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase();
const imgOk=s=>typeof s==='string'&&/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
const corOk=c=>/^#[0-9a-f]{6}$/i.test(c||'');
const WA='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z"/></svg>';
const PLUS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
const XI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
const P=new URLSearchParams(location.search),EID0=(P.get('e')||'').trim(),EID=/^[A-Za-z0-9_-]{1,64}$/.test(EID0)?EID0:'';
const idOk=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v),txt=(v,n)=>typeof v==='string'?v.slice(0,n):(typeof v==='number'?String(v):''),num=(v,max)=>{v=+v;return isFinite(v)&&v>=0&&v<=max?v:0};
// dados vindos da nuvem só entram limpos (id seguro, textos limitados, números válidos)
function limpaItem(i){if(!i||!idOk(i.id))return null;const n=txt(i.n,120).trim();if(!n)return null;
  return {id:i.id,n,p:num(i.p,1e9),u:txt(i.u,10)||'un',cat:txt(i.cat,40),cod:txt(i.cod,40),d:txt(i.d,2000),f:imgOk(i.f)?i.f:'',es:!!i.es,q:i.q==null||i.q===''?null:num(i.q,1e9)}}
function limpaMeta(m){m=m||{};const t=String(m.tel||'').replace(/\D/g,'');return Object.assign({},m,{pags:(Array.isArray(m.pags)?m.pags:[]).filter(k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(PAGS,k)).slice(0,10),parc:Math.min(24,Math.max(1,parseInt(m.parc)||1)),pagInfo:txt(m.pagInfo,120),nome:txt(m.nome,80),cidade:txt(m.cidade,60),endereco:txt(m.endereco,120),msg:txt(m.msg,500),tel:t.length>=10&&t.length<=15?t:'',logo:imgOk(m.logo)?m.logo:'',cor:corOk(m.cor)?m.cor:''})}
const S={meta:null,itens:[],q:'',cat:'',ord:'az',cart:{},pg:'',parc:1,troco:''};
const PAGS={pix:['Pix','💠'],dinheiro:['Dinheiro','💵'],credito:['Cartão de crédito','💳'],debito:['Cartão de débito','💳'],transf:['Transferência','🏦'],boleto:['Boleto','🧾'],crediario:['Crediário','📝']};
const PAGS_PADRAO=['pix','dinheiro','credito','debito'];
function pagsLoja(){const p=S.meta&&Array.isArray(S.meta.pags)?S.meta.pags:[];return p.length?p:PAGS_PADRAO}
function pagHtml(t){const ps=pagsLoja();if(!ps.includes(S.pg))S.pg=ps.length===1?ps[0]:'';const m=S.meta||{},pmax=m.parc||1;
  let x=`<label id="lPg">Forma de pagamento</label><div class="pgs">${ps.map(k=>`<button type="button" class="${S.pg===k?'on':''}" onclick="escPag('${k}')">${PAGS[k][1]} ${PAGS[k][0]}</button>`).join('')}</div>`;
  if(S.pg==='credito'&&pmax>1){S.parc=Math.min(Math.max(1,S.parc||1),pmax);x+=`<div class="pgx"><select id="cParc" onchange="S.parc=+this.value" aria-label="Parcelas">${Array.from({length:pmax},(_,i)=>`<option value="${i+1}" ${S.parc===i+1?'selected':''}>${i?`${i+1}x de ${money(t.v/(i+1))}`:`À vista · ${money(t.v)}`}</option>`).join('')}</select></div>`}
  if(S.pg==='dinheiro')x+=`<div class="pgx"><input id="cTroco" inputmode="decimal" maxlength="12" value="${esc(S.troco)}" oninput="S.troco=this.value" placeholder="Precisa de troco? Para quanto (opcional)"></div>`;
  if(m.pagInfo)x+=`<div class="pginfo">ℹ️ ${esc(m.pagInfo)}</div>`;return x}
function escPag(k){S.pg=k;try{localStorage.setItem('cat_pag',k)}catch(_){}abrirCarrinho(true)}
function pagTxt(t){if(!S.pg||!PAGS[S.pg])return '';const [n,i]=PAGS[S.pg];let s=`${i} *Pagamento:* ${n}`;
  if(S.pg==='credito'){const p=Math.min(S.parc||1,(S.meta&&S.meta.parc)||1);s+=p>1?` em ${p}x de ${money(t.v/p)}`:' (à vista)'}
  if(S.pg==='dinheiro'){const v=parseFloat(String(S.troco).replace(/[^\d,.]/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.'));if(v>t.v)s+=`\n💱 *Troco para:* ${money(v)} (troco de ${money(v-t.v)})`;else if(String(S.troco).trim())s+=' · sem troco'}
  return s}
const KC='cat_carrinho_'+EID,KD='cat_dados_'+EID;
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),2000)}
function lerCarrinho(){S.cart={};try{const c=JSON.parse(localStorage.getItem(KC)||'{}');if(c&&typeof c==='object')Object.keys(c).slice(0,300).forEach(k=>{const q=+c[k];if(idOk(k)&&isFinite(q)&&q>0&&q<=99999)S.cart[k]=q})}catch(_){}}
function gravarCarrinho(){try{localStorage.setItem(KC,JSON.stringify(S.cart))}catch(_){}}
const item=id=>S.itens.find(i=>i.id===id);
const podePedir=()=>!!(S.meta&&S.meta.pedido&&S.meta.tel);

/* ---------- dados (econômico) ----------
   Sem SDK: REST do Firestore (página leve). Cache versionado no aparelho do cliente:
   - visto há menos de CACHE_MIN → 0 leituras;
   - depois disso → 1 leitura (doc principal) e compara v/ph; baixa só as partes que mudaram (normalmente nenhuma).
   - ao voltar para a aba, revalida só se o cache passou do prazo. */
const CACHE_MIN=10,REST=`https://firestore.googleapis.com/v1/projects/${FB_CONFIG.projectId}/databases/(default)/documents/`;
function dec(v){if(!v||typeof v!=='object')return null;
  if('stringValue' in v)return v.stringValue;if('integerValue' in v)return +v.integerValue;if('doubleValue' in v)return +v.doubleValue;
  if('booleanValue' in v)return v.booleanValue;if('nullValue' in v)return null;if('timestampValue' in v)return Date.parse(v.timestampValue);
  if('arrayValue' in v)return (v.arrayValue.values||[]).map(dec);if('mapValue' in v)return decF(v.mapValue.fields);return null}
function decF(f){const o={};Object.entries(f||{}).forEach(([k,x])=>o[k]=dec(x));return o}
async function lerDoc(path){const r=await fetch(REST+path+'?key='+FB_CONFIG.apiKey,{cache:'no-store'});
  if(r.status===404)return null;if(r.status===403){const e=new Error('negado');e.code='permission-denied';throw e}
  if(!r.ok)throw new Error('http '+r.status);return decF((await r.json()).fields)}
function lerCache(){try{const c=JSON.parse(localStorage.getItem(KD)||'null');return c&&c.meta&&c.partes?c:null}catch(_){return null}}
function gravarCache(c){try{localStorage.setItem(KD,JSON.stringify(c))}catch(_){try{localStorage.removeItem(KD)}catch(__){}}}
const itensCache=c=>[].concat(...Array.from({length:+c.meta.partes||0},(_,i)=>(c.partes[i]&&c.partes[i].itens)||[]));
let _rodando=false;
async function carregar(){
  if(!EID){indisp('Link incompleto','Peça um novo link do catálogo para a loja.');return}
  lerCarrinho();
  const c=lerCache();
  if(c)aplicar(c.meta,itensCache(c));else skeleton();
  if(c&&!P.has('r')&&Date.now()-(c.em||0)<CACHE_MIN*60000)return;   // cache novo: nenhuma leitura (&r = aberto pelo app: revalida)
  await revalidar(c)}
async function revalidar(c){if(_rodando)return;_rodando=true;
  try{const meta=await lerDoc('catalogos/'+encodeURIComponent(EID));
    if(!meta){limparCache();indisp('Catálogo não encontrado','Confira o link com a loja.');return}
    if(meta.ativo!==true){limparCache();indisp('Catálogo indisponível no momento','A loja pausou o catálogo. Fale com ela para mais informações.');return}
    const n=+meta.partes||0,ph=meta.ph||[],velho=(c&&c.partes)||{},novo={};
    if(c&&c.meta.v&&c.meta.v===meta.v){c.em=Date.now();c.meta=meta;gravarCache(c);if(c.meta.atualizado!==S.meta?.atualizado)aplicar(meta,itensCache(c));return}  // nada mudou: 1 leitura
    const falta=[];for(let i=0;i<n;i++){if(velho[i]&&ph[i]&&velho[i].h===ph[i])novo[i]=velho[i];else falta.push(i)}
    const lidas=await Promise.all(falta.map(i=>lerDoc(`catalogos/${encodeURIComponent(EID)}/partes/${i}`)));
    lidas.forEach((d,k)=>{novo[falta[k]]={h:(d&&d.h)||ph[falta[k]]||'',itens:(d&&d.itens)||[]}});
    const nc={meta,partes:novo,em:Date.now()};gravarCache(nc);aplicar(meta,itensCache(nc));
  }catch(e){console.warn(e);
    if(e&&e.code==='permission-denied'){limparCache();indisp('Catálogo indisponível no momento','Fale com a loja para mais informações.');return}
    if(!S.meta)indisp('Sem conexão','Verifique sua internet e tente de novo.',true);else toast('Sem conexão: mostrando a última versão')}
  finally{_rodando=false}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||!EID)return;const c=lerCache();if(c&&Date.now()-(c.em||0)>=CACHE_MIN*60000)revalidar(c)});
function limparCache(){try{localStorage.removeItem(KD)}catch(_){}}
function aplicar(meta,itens){S.meta=limpaMeta(meta);S.itens=(Array.isArray(itens)?itens:[]).slice(0,20000).map(limpaItem).filter(Boolean);meta=S.meta;
  Object.keys(S.cart).forEach(id=>{const i=item(id);if(!i||i.es)delete S.cart[id]});gravarCarrinho();
  const cor=corOk(meta.cor)?meta.cor:'#0b6e8a';document.documentElement.style.setProperty('--c',cor);document.documentElement.style.setProperty('--cd',mix(cor,'#000000',.28));document.documentElement.style.setProperty('--cl',mix(cor,'#ffffff',.88));
  document.querySelector('meta[name=theme-color]').content=cor;
  document.title=(meta.nome||'Loja')+' · Catálogo';
  const lg=$('logo');if(imgOk(meta.logo)){lg.style.backgroundImage=`url('${meta.logo}')`;lg.textContent=''}else{lg.style.backgroundImage='';lg.textContent=ini(meta.nome)}
  $('nome').textContent=meta.nome||'Catálogo';
  $('sub').innerHTML=`<span>🛍️ ${S.itens.length} produto${S.itens.length===1?'':'s'}</span>`;
  const loc=[meta.endereco,meta.cidade].filter(Boolean).join(' · '),tf=fmtTel(meta.tel),hi=[];
  if(loc)hi.push(`<a class="ic" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([meta.endereco,meta.cidade].filter(Boolean).join(', '))}">📍<span>${esc(loc)}</span></a>`);
  if(tf)hi.push(`<a class="ic" href="tel:+${meta.tel.length<=11?'55'+meta.tel:meta.tel}">📞<span>${esc(tf)}</span></a>`);
  $('hinfo').innerHTML=hi.join('');
  $('hsh').style.display=navigator.share||navigator.clipboard?'':'none';
  $('hmsg').textContent=meta.msg||'';
  const hw=$('hwa');if(meta.tel){hw.style.display='';hw.href='https://wa.me/'+meta.tel+'?text='+encodeURIComponent('Olá! Vi o catálogo da '+(meta.nome||'loja')+' e gostaria de mais informações.');hw.innerHTML=WA+'<span>WhatsApp</span>'}else hw.style.display='none';
  const at=meta.atualizado?new Date(meta.atualizado):null;
  $('ft').innerHTML=`Preços sujeitos a alteração sem aviso prévio.${at?`<br>Atualizado em ${at.toLocaleDateString('pt-BR')} às ${at.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}.`:''}<br><br>Catálogo feito com <b>MEPRO APP</b>`;
  cats();lista();barra();
  const pid=P.get('p');if(pid&&item(pid)&&!aplicar._abriu){aplicar._abriu=1;verProduto(pid)}}
function fmtTel(t){t=String(t||'');let d=t.length>11&&t.startsWith('55')?t.slice(2):t;if(d.length===11)return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`;if(d.length===10)return `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;return t?'+'+t:''}
async function compLoja(){const u=location.origin+location.pathname+'?e='+encodeURIComponent(EID),n=(S.meta&&S.meta.nome)||'Catálogo';
  try{if(navigator.share){await navigator.share({title:n,text:'Confira o catálogo da '+n,url:u});return}await navigator.clipboard.writeText(u);if(window.toast)toast('Link copiado');else $('hsh').textContent='✔ Link copiado'}catch(e){}}
function mix(a,b,t){const h=x=>[1,3,5].map(i=>parseInt(x.substr(i,2),16)),A=h(a),B=h(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function skeleton(){$('grid').innerHTML=Array.from({length:8},()=>'<div class="sk" style="aspect-ratio:3/4.3"></div>').join('')}
function indisp(t,s,retry){$('nome').textContent=S.meta?S.meta.nome:'Catálogo';$('bar').style.display='none';$('cats').innerHTML='';$('info').innerHTML='';
  $('grid').innerHTML=`<div class="empty" style="grid-column:1/-1"><div class="ei">🛍️</div><b>${esc(t)}</b>${esc(s)}${retry?'<br><br><button class="big" style="max-width:220px;margin:0 auto" onclick="location.reload()">Tentar de novo</button>':''}</div>`;
  $('cartbar').classList.remove('on')}

/* ---------- lista ---------- */
function cats(){const cs=(S.meta.cats||[]).filter(c=>S.itens.some(i=>i.cat===c));if(S.cat&&!cs.includes(S.cat))S.cat='';
  $('cats').style.display=cs.length?'':'none';
  $('cats').innerHTML=[['','Todos'],...cs.map(c=>[c,c])].map(([k,l])=>`<button class="cat ${S.cat===k?'on':''}" data-k="${esc(k)}" onclick="S.cat=this.dataset.k;cats();lista()">${esc(l)}</button>`).join('')}
function filtrados(){const q=sa(S.q).split(/\s+/).filter(Boolean);
  let l=S.itens.filter(i=>(!S.cat||i.cat===S.cat)&&q.every(w=>sa([i.n,i.cat,i.cod,i.d].join(' ')).includes(w)));
  const o={az:(a,b)=>a.n.localeCompare(b.n),menor:(a,b)=>a.p-b.p,maior:(a,b)=>b.p-a.p}[S.ord];
  return l.sort((a,b)=>(a.es?1:0)-(b.es?1:0)||o(a,b))}
function phHtml(i,cls){return `<div class="ph ${cls||''}" style="${imgOk(i.f)?`background-image:url('${i.f}')`:''}">${imgOk(i.f)?'':esc(ini(i.n))}`}
function ctrl(i){if(i.es||!podePedir())return '';const q=S.cart[i.id]||0;
  return q?`<div class="stp" onclick="event.stopPropagation()"><button onclick="mudar('${i.id}',-1)" aria-label="Diminuir">−</button><b>${qtdF(q)}</b><button onclick="mudar('${i.id}',1)" aria-label="Aumentar">+</button></div>`
    :`<button class="add" onclick="event.stopPropagation();mudar('${i.id}',1)" aria-label="Adicionar ao pedido">${PLUS}</button>`}
function card(i){return `<div class="card${i.es?' esg':''}" onclick="verProduto('${i.id}')">${phHtml(i)}${i.es?'<span class="bdg">ESGOTADO</span>':i.q!=null?`<span class="bdg q">${qtdF(i.q)} ${esc(i.u)} disp.</span>`:''}</div>
  <div class="cb">${i.cat?`<div class="cc">${esc(i.cat)}</div>`:''}<div class="cn">${esc(i.n)}</div>
  <div class="cp"><div class="pr">${money(i.p)}<small>por ${esc(i.u)}</small></div><span id="ct_${i.id}">${ctrl(i)}</span></div></div></div>`}
function lista(){if(!S.meta)return;const l=filtrados();
  $('info').innerHTML=`<span>${l.length} produto${l.length===1?'':'s'}${S.cat?' em <b>'+esc(S.cat)+'</b>':''}</span>${S.q||S.cat?'<button class="lnk" onclick="limpar()">Limpar filtros</button>':''}`;
  $('grid').innerHTML=l.length?l.map(card).join(''):`<div class="empty" style="grid-column:1/-1"><div class="ei">🔎</div><b>${S.itens.length?'Nada encontrado':'Nenhum produto por aqui ainda'}</b>${S.itens.length?'Tente outra palavra ou categoria.':'Volte em breve!'}</div>`}
function limpar(){S.q='';S.cat='';$('q').value='';cats();lista()}

/* ---------- carrinho ---------- */
function mudar(id,d,abs){const i=item(id);if(!i||i.es)return;let q=abs!=null?abs:(S.cart[id]||0)+d;q=Math.max(0,Math.round(q*1000)/1000);
  if(i.q!=null&&q>i.q){q=i.q;toast('Só temos '+qtdF(i.q)+' '+i.u+' disponíveis')}
  if(q>0)S.cart[id]=q;else delete S.cart[id];
  if(d>0&&q===1&&!abs)toast('Adicionado ao pedido ✓');
  gravarCarrinho();const el=$('ct_'+id);if(el)el.innerHTML=ctrl(i);barra();
  if($('sheet').dataset.t==='p'&&$('sheet').dataset.id===id)pdCtrl(i);
  if($('sheet').dataset.t==='c')abrirCarrinho(true)}
function totais(){let n=0,v=0;Object.entries(S.cart).forEach(([id,q])=>{const i=item(id);if(i){n+=q;v+=q*i.p}});return {n,v,k:Object.keys(S.cart).filter(item).length}}
function barra(){const t=totais(),on=podePedir()&&t.k>0;$('cartbar').classList.toggle('on',on&&$('sheet').dataset.t!=='c');$('cbN').textContent=t.k;$('cbV').textContent=money(t.v)}

/* ---------- folhas ---------- */
function abrir(html,t,id){const s=$('sheet');s.innerHTML=html;s.dataset.t=t;s.dataset.id=id||'';s.scrollTop=0;$('ov').classList.add('on');requestAnimationFrame(()=>s.classList.add('on'));barra();document.body.style.overflow='hidden'}
function fechar(){const s=$('sheet');s.classList.remove('on');$('ov').classList.remove('on');s.dataset.t='';document.body.style.overflow='';barra();
  if(P.get('p')){P.delete('p');history.replaceState(null,'','?'+P.toString())}}
document.addEventListener('keydown',e=>{if(e.key==='Escape')fechar()});
function verProduto(id){const i=item(id);if(!i)return;
  abrir(`<div class="sh"><h3></h3><button class="x" onclick="fechar()" aria-label="Fechar">${XI}</button></div>
  <div class="pbig" style="${imgOk(i.f)?`background-image:url('${i.f}')`:''}">${imgOk(i.f)?'':esc(ini(i.n))}</div>
  <div class="pd">${i.cat?`<div class="cc">${esc(i.cat)}</div>`:''}<h2>${esc(i.n)}</h2>
   <div>${i.es?'<span class="tagq bad">Esgotado</span>':i.q!=null?`<span class="tagq">${qtdF(i.q)} ${esc(i.u)} disponíve${i.q===1?'l':'is'}</span>`:'<span class="tagq">Disponível</span>'}</div>
   <div class="pr">${money(i.p)}<small>por ${esc(i.u)}</small></div>
   ${i.d?`<div class="desc">${esc(i.d)}</div>`:''}${i.cod?`<div class="meta">Código: ${esc(i.cod)}</div>`:''}
   <div id="pdc"></div>
   <div style="display:flex;justify-content:center;margin-top:8px"><button class="lnk" onclick="compartilhar('${i.id}')">📤 Compartilhar este produto</button></div>
  </div>`,'p',id);pdCtrl(i)}
function pdCtrl(i){const el=$('pdc');if(!el)return;const q=S.cart[i.id]||0,M=S.meta;
  if(i.es){el.innerHTML=M.tel?`<div class="prow"><a class="big wa" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${M.tel}?text=${encodeURIComponent('Olá! O produto "'+i.n+'" vai voltar ao estoque?')}">${WA}Avise-me quando chegar</a></div>`:'';return}
  if(!podePedir()){el.innerHTML=M.tel?`<div class="prow"><a class="big wa" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${M.tel}?text=${encodeURIComponent('Olá! Tenho interesse no produto "'+i.n+'" ('+money(i.p)+').')}">${WA}Tenho interesse</a></div>`:'';return}
  el.innerHTML=q?`<div class="prow"><div class="stp"><button onclick="mudar('${i.id}',-1)">−</button><b>${qtdF(q)}</b><button onclick="mudar('${i.id}',1)">+</button></div><button class="big" onclick="abrirCarrinho()">Ver pedido · ${money(totais().v)}</button></div>`
    :`<div class="prow"><button class="big" onclick="mudar('${i.id}',1)">${PLUS}Adicionar ao pedido</button></div>`}
async function compartilhar(id){const i=item(id),u=location.origin+location.pathname+'?e='+encodeURIComponent(EID)+'&p='+encodeURIComponent(id),t=`${i.n} por ${money(i.p)} na ${S.meta.nome||'loja'} 🛍️`;
  if(navigator.share){try{await navigator.share({title:i.n,text:t,url:u})}catch(_){}return}
  try{await navigator.clipboard.writeText(t+'\n'+u);toast('Link copiado!')}catch(_){window.open('https://wa.me/?text='+encodeURIComponent(t+'\n'+u),'_blank')}}
function abrirCarrinho(manter){const ids=Object.keys(S.cart).filter(item),t=totais();
  if(!ids.length){if(manter){fechar();return}toast('Seu pedido está vazio');return}
  let nome='',obs='';try{nome=localStorage.getItem('cat_nome')||'';if(!manter&&!S.pg)S.pg=localStorage.getItem('cat_pag')||''}catch(_){}
  if(manter&&$('cNome')){nome=$('cNome').value;obs=$('cObs').value}
  const st=manter?$('sheet').scrollTop:0;
  abrir(`<div class="sh"><h3>🛒 Meu pedido</h3><button class="x" onclick="fechar()" aria-label="Fechar">${XI}</button></div>
  ${ids.map(id=>{const i=item(id),q=S.cart[id];return `<div class="ci">${phHtml(i)}</div><div class="b"><b>${esc(i.n)}</b><span>${money(i.p)} / ${esc(i.u)} · <b style="display:inline;color:var(--tx)">${money(i.p*q)}</b></span></div>
   <div class="stp"><button onclick="mudar('${id}',-1)" aria-label="Diminuir">−</button><b>${qtdF(q)}</b><button onclick="mudar('${id}',1)" aria-label="Aumentar">+</button></div></div>`}).join('')}
  <div class="tot"><span>Total (${t.k} ite${t.k===1?'m':'ns'})</span><b>${money(t.v)}</b></div>
  <div class="fm"><label for="cNome">Seu nome</label><input id="cNome" maxlength="60" value="${esc(nome)}" placeholder="Como podemos te chamar?" autocomplete="name">
   ${pagHtml(t)}
   <label for="cObs">Observações (opcional)</label><textarea id="cObs" rows="2" maxlength="500" placeholder="Ex.: entrega, retirada, cor…">${esc(obs)}</textarea>
   <div class="prow"><button class="big wa" onclick="enviarPedido()">${WA}Enviar pedido pelo WhatsApp</button></div>
   <div class="note">Você vai conversar direto com a loja para confirmar o pedido e combinar a entrega.</div>
   <div style="text-align:center"><button class="lnk" onclick="if(confirm('Esvaziar o pedido?')){S.cart={};gravarCarrinho();lista();fechar()}">Esvaziar pedido</button></div></div>`,'c');
  $('sheet').scrollTop=st}
function enviarPedido(){const ids=Object.keys(S.cart).filter(item),t=totais(),nome=$('cNome').value.trim().slice(0,60),obs=$('cObs').value.trim().slice(0,500);if(!S.meta.tel)return;
  if(!S.pg||!pagsLoja().includes(S.pg)){toast('Escolha a forma de pagamento');const l=$('lPg');if(l){l.classList.add('err');l.scrollIntoView({behavior:'smooth',block:'center'})}return}
  try{localStorage.setItem('cat_nome',nome)}catch(_){}
  const L='━━━━━━━━━━━━━━━━',d=new Date(),dt=d.toLocaleDateString('pt-BR')+' às '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  const linhas=ids.map((id,k)=>{const i=item(id),q=S.cart[id];return `*${k+1}.* ${i.n}\n      ${qtdF(q)} ${i.u} × ${money(i.p)} = *${money(i.p*q)}*${i.cod?`\n      Cód.: ${i.cod}`:''}`});
  const txt=[`🛍️ *NOVO PEDIDO · Catálogo online*`,`${S.meta.nome||'Loja'}`,L,
    nome?`👤 *Cliente:* ${nome}`:null,`📅 ${dt}`,'',
    `*ITENS DO PEDIDO (${ids.length})*`,'',linhas.join('\n\n'),'',L,
    `📦 Quantidade: ${qtdF(t.n)} ${t.n===1?'item':'itens'}`,`💰 *TOTAL: ${money(t.v)}*`,pagTxt(t),L,
    obs?`📝 *Observações:*\n${obs}`:null,'',
    `Olá! Gostaria de fazer este pedido. Por favor, confirme a disponibilidade, a forma de pagamento e a entrega. Obrigado! 🙏`
  ].filter(x=>x!==null).join('\n').replace(/\n{3,}/g,'\n\n');
  window.open('https://wa.me/'+S.meta.tel+'?text='+encodeURIComponent(txt),'_blank')}
let _y=0;window.addEventListener('scroll',()=>{const b=$('bar'),f=b.getBoundingClientRect().top<=0;b.classList.toggle('fix',f)},{passive:true});
$('hsh').onclick=compLoja;$('cartbar').querySelector('button').onclick=()=>abrirCarrinho();$('ov').onclick=fechar;
let _t=0;$('q').oninput=e=>{S.q=e.target.value;clearTimeout(_t);_t=setTimeout(lista,150)};
$('ord').onchange=e=>{S.ord=e.target.value;lista()};
Object.assign(window,{S,toast,escPag,mudar,verProduto,cats,lista,limpar,fechar,abrirCarrinho,compartilhar,enviarPedido,gravarCarrinho});
carregar();
