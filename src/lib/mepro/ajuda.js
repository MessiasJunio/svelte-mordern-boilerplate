// @ts-nocheck
/* ===== mapa do ecossistema: grupo e ramos de cada tópico ('*' = vale para todos) ===== */
var GRUPOS={comecar:'Começar',setores:'Setores e ramos',auto:'Automação',admin:'Administração'};
var RAMOS=[['','✨ Todos'],['serv','🛠️ Serviços'],['barb','💈 Barbearia e salão'],['acad','🏋️ Academia'],['ofic','🚗 Oficina'],['transp','🚚 Transporte e grãos'],['vend','🛒 Vendas'],['esc','🎓 Escolar']];
var SV='serv barb acad ofic';
var META={visao:['comecar','*'],acesso:['comecar','*'],empresa:['comecar','*'],funcionalidades:['comecar','*'],usuarios:['comecar','*'],
 servicos:['setores',SV],'inicio-serv':['setores',SV],clientes:['setores',SV+' transp vend'],funcionarios:['setores',SV],agenda:['setores',SV],motivos:['setores','serv barb ofic'],
 orcamentos:['setores','serv ofic'],os:['setores','serv barb ofic'],manut:['setores','serv ofic'],produtos:['setores','serv barb ofic vend'],relatorios:['setores',SV],
 academia:['setores','acad'],barbearia:['setores','barb'],oficina:['setores','ofic'],transporte:['setores','transp'],vendas:['setores','vend'],catalogo:['setores','vend'],escolar:['setores','esc'],
 robo:['auto','serv barb acad'],notificacoes:['auto','*'],config:['admin','*'],licenca:['admin','*'],suporte:['admin','*'],dados:['admin','*'],faq:['admin','*']};
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var norm=function(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')};
var secs=$$('main section'),toc=$('#toc'),FILTRO='';
function tit(el){var c=el.cloneNode(true);$$('.ic,.novo,.anc',c).forEach(function(x){x.remove()});return c.textContent.trim()}
function ico(s){var i=$('h2 .ic',s);return i?i.textContent:'•'}
function ramoNome(k){for(var i=0;i<RAMOS.length;i++)if(RAMOS[i][0]===k)return RAMOS[i][1];return k}
/* tabelas roláveis no celular */
$$('main table').forEach(function(t){if(t.parentNode.classList.contains('tbl'))return;var d=document.createElement('div');d.className='tbl';t.parentNode.insertBefore(d,t);d.appendChild(t)});
/* cabeçalho de cada seção: grupo + ramos, âncora copiável */
secs.forEach(function(s){var m=META[s.id]||['admin','*'];s.dataset.g=m[0];s.dataset.r=m[1];
  var k=document.createElement('div');k.className='kick';k.innerHTML=GRUPOS[m[0]]+(m[1]==='*'?' · <span class="rb">Todos os ramos</span>':' '+m[1].split(' ').map(function(r){return '<span class="rb">'+ramoNome(r)+'</span>'}).join(''));
  s.insertBefore(k,s.firstChild);
  $$('h2,h3[id]',s).forEach(function(h){var id=h.tagName==='H2'?s.id:h.id,b=document.createElement('button');b.className='anc';b.title='Copiar link';b.textContent='#';
    b.onclick=function(){var u=location.origin+location.pathname+'#'+id;try{navigator.clipboard.writeText(u);b.textContent='✓';setTimeout(function(){b.textContent='#'},1200)}catch(e){location.hash=id}};h.appendChild(b)});
  s._txt=norm(s.textContent)});
/* índice lateral montado a partir das seções */
function montarToc(){var h='',g='';
  secs.forEach(function(s){if(s.classList.contains('oculta'))return;if(s.dataset.g!==g){g=s.dataset.g;h+='<h4>'+GRUPOS[g]+'</h4>'}
    h+='<a href="#'+s.id+'"><span class="e">'+ico(s)+'</span>'+tit($('h2',s))+($('h2 .novo',s)?'<i title="Novo"></i>':'')+'</a>';
    $$('h3[id]',s).forEach(function(x){h+='<a class="sa" href="#'+x.id+'">'+tit(x)+($('.novo',x)?'<i title="Novo"></i>':'')+'</a>'})});
  toc.innerHTML=h;$$('a',toc).forEach(function(a){a.addEventListener('click',fecharMenu)});ativo()}
/* filtro por ramo */
$('#fl').innerHTML=RAMOS.map(function(r){return '<button class="fc" data-k="'+r[0]+'">'+r[1]+'</button>'}).join('');
$('#fl').addEventListener('click',function(e){var b=e.target.closest('.fc');if(b)filtrar(b.dataset.k)});
function filtrar(k){FILTRO=k||'';try{localStorage.setItem('ajudaRamo',FILTRO)}catch(e){}
  var n=0;secs.forEach(function(s){var ok=!FILTRO||s.dataset.r==='*'||s.dataset.r.split(' ').indexOf(FILTRO)>-1;s.classList.toggle('oculta',!ok);if(ok)n++});
  $$('.fc').forEach(function(b){b.classList.toggle('on',b.dataset.k===FILTRO)});
  $('#finfo').innerHTML=FILTRO?'Mostrando <b>'+n+' tópicos</b> para '+ramoNome(FILTRO)+' · <button onclick="filtrar(\'\')">ver tudo</button>':'Mostrando todos os <b>'+n+' tópicos</b> · escolha seu ramo para filtrar';
  $('#vazio').style.display=n?'none':'block';montarToc();proximos()}
/* "Próximo tópico" no fim de cada seção */
function proximos(){$$('.prox').forEach(function(x){x.remove()});var vis=secs.filter(function(s){return !s.classList.contains('oculta')});
  vis.forEach(function(s,i){var p=vis[i+1];if(!p)return;var d=document.createElement('div');d.className='prox';d.innerHTML='<a href="#'+p.id+'"><small>Próximo tópico</small>'+ico(p)+' '+tit($('h2',p))+' →</a>';s.appendChild(d)})}
/* launcher de módulos */
$('#apps').addEventListener('click',function(e){var b=e.target.closest('.app');if(!b)return;if(b.dataset.f)filtrar(b.dataset.f);var el=document.getElementById(b.dataset.go);if(el){var s=el.closest('section');if(s&&s.classList.contains('oculta'))filtrar('');el.scrollIntoView({behavior:'smooth'});history.replaceState(null,'','#'+b.dataset.go)}});
/* novidades (gerado das etiquetas NOVO) */
(function(){var h='<span class="t">Novidades</span>';$$('.novo').forEach(function(n){var t=n.closest('h2,h3'),s=n.closest('section');if(!t)return;var id=t.tagName==='H2'?s.id:t.id;if(id)h+='<a href="#'+id+'">'+tit(t)+'</a>'});$('#novs').innerHTML=h})();
/* item ativo no índice + barra de progresso + botão topo */
var alvos=[];function ativo(){var y=scrollY+140,cur='';alvos=$$('main section:not(.oculta), main section:not(.oculta) h3[id]');alvos.forEach(function(a){if(a.getBoundingClientRect().top+scrollY<=y)cur=a.id});
  $$('a',toc).forEach(function(a){var on=a.getAttribute('href')==='#'+cur;a.classList.toggle('on',on);if(on&&toc.scrollHeight>toc.clientHeight){var r=a.offsetTop-toc.scrollTop;if(r<40||r>toc.clientHeight-40)toc.scrollTop=a.offsetTop-toc.clientHeight/2}})}
var _rf=0;addEventListener('scroll',function(){if(_rf)return;_rf=requestAnimationFrame(function(){_rf=0;var h=document.documentElement,p=h.scrollTop/(h.scrollHeight-h.clientHeight||1);$('#prog').style.width=(p*100)+'%';$('#topo').classList.toggle('on',h.scrollTop>900);ativo()})},{passive:true});
/* menu no celular */
function fecharMenu(){toc.classList.remove('aberto');document.body.classList.remove('menu')}
$('#menuBtn').onclick=function(){toc.classList.toggle('aberto');document.body.classList.toggle('menu')};
$('#ov').onclick=fecharMenu;
/* tema */
$('#tema').onclick=function(){var r=document.documentElement,esc=r.dataset.tema?r.dataset.tema==='escuro':matchMedia('(prefers-color-scheme:dark)').matches,n=esc?'claro':'escuro';r.dataset.tema=n;try{localStorage.setItem('ajudaTema',n)}catch(e){}};
/* ===== busca (paleta de comandos) ===== */
var IDX=[];secs.forEach(function(s){var g=GRUPOS[s.dataset.g];
  IDX.push({id:s.id,t:tit($('h2',s)),e:ico(s),g:g,n:norm(tit($('h2',s))),x:s._txt,s:s});
  $$('h3',s).forEach(function(h){var id=h.id,txt='',el=h.nextElementSibling;while(el&&!/^H[23]$/.test(el.tagName)){txt+=' '+el.textContent;el=el.nextElementSibling}
    IDX.push({id:id||s.id,t:tit(h),e:ico(s),g:g+' › '+tit($('h2',s)),n:norm(tit(h)),x:norm(txt),raw:txt,s:s,h:h})})});
var SUG=['mensalidade','recibo','promissória','frete','catálogo','robô','backup','PDF','senha','estoque'],sel=0,res=[];
function abrirPal(){$('#pal').classList.add('on');$('#pq').value='';buscar();setTimeout(function(){$('#pq').focus()},20)}
function fecharPal(){$('#pal').classList.remove('on')}
function trecho(it,ws){var raw=it.raw||it.s.textContent,n=norm(raw),i=-1;for(var k=0;k<ws.length&&i<0;k++)i=n.indexOf(ws[k]);if(i<0)return raw.trim().slice(0,120);var a=Math.max(0,i-40);return (a?'…':'')+raw.slice(a,a+140).replace(/\s+/g,' ').trim()+'…'}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function buscar(){var q=norm($('#pq').value.trim()),ws=q.split(/\s+/).filter(Boolean);
  if(!ws.length){res=IDX.filter(function(i){return !i.h}).slice(0,8);sel=0;
    $('#pres').innerHTML='<div class="psug">'+SUG.map(function(s){return '<button data-s="'+s+'">'+s+'</button>'}).join('')+'</div>'+res.map(function(it){return linha(it)}).join('');marcar();return}
  res=IDX.map(function(it){var sc=0;for(var k=0;k<ws.length;k++){var w=ws[k];if(it.n.indexOf(w)>-1)sc+=10;else if(it.x.indexOf(w)>-1)sc+=2;else return null}
    if(FILTRO&&(it.s.dataset.r==='*'||it.s.dataset.r.split(' ').indexOf(FILTRO)>-1))sc+=1;if(it.h)sc+=.5;return {it:it,sc:sc}}).filter(Boolean).sort(function(a,b){return b.sc-a.sc}).slice(0,30).map(function(r){r.it._tr=trecho(r.it,ws);return r.it});
  sel=0;$('#pres').innerHTML=res.length?res.map(function(it){return linha(it,ws)}).join(''):'<div class="pvz">Nada encontrado para “'+esc($('#pq').value)+'”.<br>Tente outra palavra, como “agenda”, “PDF” ou “mensalidade”.</div>';marcar()}
function realce(t,ws){t=esc(t);(ws||[]).forEach(function(w){if(w.length<2)return;var n=norm(t),i=n.indexOf(w);if(i>-1)t=t.slice(0,i)+'<mark>'+t.slice(i,i+w.length)+'</mark>'+t.slice(i+w.length)});return t}
function linha(it,ws){return '<a class="pr" href="#'+it.id+'"><span class="e">'+it.e+'</span><span><span class="g">'+esc(it.g)+'</span><b>'+realce(it.t,ws)+'</b>'+(ws&&it._tr?'<small>'+realce(it._tr,ws)+'</small>':'')+'</span></a>'}
function marcar(){$$('.pr').forEach(function(a,i){a.classList.toggle('on',i===sel);if(i===sel)a.scrollIntoView({block:'nearest'})})}
function irPara(it){fecharPal();if(it.s.classList.contains('oculta'))filtrar('');setTimeout(function(){(it.h||it.s).scrollIntoView({behavior:'smooth'});history.replaceState(null,'','#'+it.id);var el=it.h||$('h2',it.s);el.animate&&el.animate([{background:'#ffe9a8'},{background:'transparent'}],{duration:1600})},30)}
$('#pq').addEventListener('input',buscar);
$('#pq').addEventListener('keydown',function(e){if(e.key==='ArrowDown'){sel=Math.min(sel+1,res.length-1);marcar();e.preventDefault()}else if(e.key==='ArrowUp'){sel=Math.max(sel-1,0);marcar();e.preventDefault()}else if(e.key==='Enter'&&res[sel]){irPara(res[sel]);e.preventDefault()}});
$('#pres').addEventListener('click',function(e){var s=e.target.closest('[data-s]');if(s){$('#pq').value=s.dataset.s;buscar();$('#pq').focus();return}var a=e.target.closest('.pr');if(a){e.preventDefault();irPara(res[$$('.pr').indexOf(a)])}});
$('#pal').addEventListener('click',function(e){if(e.target.id==='pal')fecharPal()});
$$('[data-pal]').forEach(function(b){b.onclick=abrirPal});
document.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'||e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();abrirPal()}else if(e.key==='Escape'){fecharPal();zoom.classList.remove('on');fecharMenu()}});
/* ===== telas: celular / computador + zoom ===== */
var grupos=$$('.telas'),modo=innerWidth>900?'pc':'cel';try{modo=localStorage.getItem('ajudaModo')||modo}catch(e){}
function aplicar(m){modo=m;try{localStorage.setItem('ajudaModo',m)}catch(e){}
  grupos.forEach(function(g){g.classList.toggle('pc',m==='pc');$$('img[data-n]',g).forEach(function(im){var n=im.getAttribute('data-n');im.src='/ajuda/'+(m==='pc'?'pc-':'')+n+'.webp';im.width=m==='pc'?1366:585;im.height=m==='pc'?800:1200});
    var t=g.previousElementSibling;if(t&&t.className==='vtabs')$$('button',t).forEach(function(b){b.classList.toggle('on',b.getAttribute('data-m')===m)})})}
grupos.forEach(function(g){var t=document.createElement('div');t.className='vtabs';t.innerHTML='<button type="button" data-m="cel">📱 Celular</button><button type="button" data-m="pc">💻 Computador</button>';
  t.addEventListener('click',function(e){var b=e.target.closest('button');if(b)aplicar(b.getAttribute('data-m'))});g.parentNode.insertBefore(t,g)});
aplicar(modo);
var zoom=$('#zoom');
$$('.tela img').forEach(function(im){im.addEventListener('click',function(){$('img',zoom).src=im.src;zoom.classList.toggle('pc',modo==='pc');$('p',zoom).textContent=im.parentNode.querySelector('figcaption').textContent;zoom.classList.add('on')})});
zoom.addEventListener('click',function(){zoom.classList.remove('on')});
/* início: ramo salvo; link com #âncora dentro de seção filtrada mostra tudo */
var r0='';try{r0=localStorage.getItem('ajudaRamo')||''}catch(e){}
filtrar(r0);
if(location.hash){var a=document.getElementById(location.hash.slice(1));if(a&&a.closest('section')&&a.closest('section').classList.contains('oculta'))filtrar('');setTimeout(function(){a&&a.scrollIntoView()},60)}
$('#topo').onclick=function(){scrollTo({top:0})};
$('#vazio button').onclick=function(){filtrar('')};
window.filtrar=filtrar;
