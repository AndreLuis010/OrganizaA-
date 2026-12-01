(function(){
'use strict';

/* ---------- servidor (Supabase) ---------- */
var CFG=window.OA_CONFIG||{};
var SB=null;
try{ if(window.supabase&&CFG.url&&CFG.key) SB=window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}); }catch(e){ SB=null; }
var FN_URL=(CFG.url||'')+'/functions/v1/auth-helper';
function fnCall(action,payload,token){
  var h={'Content-Type':'application/json',apikey:CFG.key};
  if(token) h.Authorization='Bearer '+token;
  return fetch(FN_URL,{method:'POST',headers:h,body:JSON.stringify(Object.assign({action:action},payload||{}))}).then(function(r){
    return r.json().catch(function(){ return {}; }).then(function(j){
      if(!r.ok){ var e=new Error(j.error||'server_error'); e.code=j.error||'server_error'; e.status=r.status; throw e; }
      return j;
    });
  });
}

/* ---------- utilidades ---------- */
var $=function(s,r){ return (r||document).querySelector(s); };
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function uid(){
  if(window.crypto&&crypto.randomUUID) return crypto.randomUUID();
  var b=crypto.getRandomValues(new Uint8Array(16)); b[6]=(b[6]&15)|64; b[8]=(b[8]&63)|128;
  var h=Array.prototype.map.call(b,function(x){ return ('0'+x.toString(16)).slice(-2); }).join('');
  return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
}
function norm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''); }
function pad(n){ return (n<10?'0':'')+n; }
function isoDay(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function today(){ return isoDay(new Date()); }
function addDays(n){ var d=new Date(); d.setDate(d.getDate()+n); return isoDay(d); }
function fmtDate(iso){ var p=String(iso||'').split('-'); return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:''; }
function fmtSize(b){ if(b<1024) return b+' B'; if(b<1048576) return Math.round(b/1024)+' KB'; return (b/1048576).toFixed(1).replace('.',',')+' MB'; }
function plural(n,a,b){ return n+' '+(n===1?a:b); }

/* mensagens de erro em português, sem expor detalhes técnicos */
function errMsg(e,fb){
  if(e&&e.userMessage) return e.userMessage;
  var m=String((e&&(e.message||e.error_description))||''), c=String((e&&(e.code||e.error))||''), st=e&&e.status;
  if(/failed to fetch|networkerror|load failed|network request failed/i.test(m)||(typeof navigator!=='undefined'&&navigator.onLine===false)) return 'Sem conexão com o servidor. Verifique sua internet e tente de novo.';
  if(expired(e)) return 'Sua sessão expirou. Entre novamente.';
  if(c==='23505') return 'Já existe um registro igual a este.';
  if(c==='23514'||c==='22001') return 'Algum campo está fora do limite permitido.';
  if(c==='42501') return 'Você não tem permissão para esta ação.';
  if(/mime type|not supported|invalid_mime/i.test(m)) return 'Este tipo de arquivo não é aceito. Use PDF, imagem, Word, PowerPoint, Excel, texto ou ZIP.';
  if(/exceeded the maximum|too large|payload/i.test(m)||st===413) return 'O arquivo é maior que o limite de 25 MB.';
  if(st===429||/rate_limit/.test(c)||/rate limit/i.test(m)) return 'Muitas tentativas em pouco tempo. Aguarde um instante e tente de novo.';
  return fb||'Não foi possível concluir. Tente novamente.';
}
function expired(e){
  var m=String((e&&e.message)||''), c=String((e&&(e.code||e.error))||'');
  return c==='PGRST301'||c==='PGRST303'||/jwt expired|invalid jwt|jwt/i.test(m)&&/expired|invalid/i.test(m)||c==='session_expired'||c==='bad_jwt';
}

/* ---------- ícones ---------- */
var I={
  home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  cap:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  note:'<path d="M5 4h14v16H5z"/><path d="M9 9h6M9 13h6M9 17h3"/>',
  cards:'<rect x="3" y="7" width="14" height="12" rx="2"/><path d="M7 4h12a2 2 0 0 1 2 2v10"/>',
  quiz:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7"/><path d="M12 17h.01"/>',
  book:'<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  logout:'<path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M16 8l4 4-4 4M20 12H9"/>',
  check:'<path d="M5 12l5 5L20 7"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  clip:'<path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L14 7"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  download:'<path d="M12 4v11M7 11l5 5 5-5"/><path d="M5 20h14"/>',
  shield:'<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  monitor:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
};
function ic(n,s){ s=s||18; return '<svg class="ic" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+I[n]+'</svg>'; }
var LOGO='<svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="var(--btn)"/><path d="M7.5 12h6l2 2.2h9v9.3h-17z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><circle cx="24.5" cy="8.5" r="4.5" fill="#34C275"/><path d="M22.5 8.6l1.4 1.4 2.5-2.7" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function logo(act){ return '<button type="button" class="logo" data-act="'+(act||'home')+'" aria-label="OrganizaAí – início">'+LOGO+'<span>Organiza<b>Aí</b></span></button>'; }

/* ---------- constantes ---------- */
var TYPES=[['pdf','PDF'],['slides','Slides'],['notas','Anotações'],['exercicios','Exercícios'],['imagem','Imagem'],['link','Link'],['outro','Outro']];
function typeLabel(t){ for(var i=0;i<TYPES.length;i++) if(TYPES[i][0]===t) return TYPES[i][1]; return 'Outro'; }
var KINDS=[['graduacao','Graduação'],['tecnico','Técnico'],['pos','Pós-graduação'],['outro','Outro']];
var KMAX={graduacao:12,tecnico:6,pos:6,outro:12};
var KUNIT={graduacao:'período',tecnico:'período',pos:'semestre',outro:'período'};
function kindLabel(k){ for(var i=0;i<KINDS.length;i++) if(KINDS[i][0]===k) return KINDS[i][1]; return 'Outro'; }
function perLabel(n,kind){ return n+'º '+(KUNIT[kind]||'período'); }
function periodOptions(kind,sel){
  var max=Math.max(KMAX[kind]||12,+sel||0), o='';
  for(var p=1;p<=max;p++) o+='<option value="'+p+'"'+(+sel===p?' selected':'')+'>'+perLabel(p,kind)+'</option>';
  return o;
}
function kindOptions(sel){ return KINDS.map(function(k){ return '<option value="'+k[0]+'"'+(sel===k[0]?' selected':'')+'>'+k[1]+'</option>'; }).join(''); }
var AVA=['a','b','c'];
var THEME_LABEL={auto:'Automático',light:'Claro',dark:'Escuro'}, THEME_NEXT={auto:'light',light:'dark',dark:'auto'};
function getTheme(){ try{ var t=localStorage.getItem('oa-theme'); return t==='light'||t==='dark'?t:'auto'; }catch(e){ return S&&S.theme||'auto'; } }
function applyTheme(t){
  var r=document.documentElement; S.theme=t;
  if(t==='auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme',t);
  try{ if(t==='auto') localStorage.removeItem('oa-theme'); else localStorage.setItem('oa-theme',t); }catch(e){}
  var dark=t==='dark'||(t==='auto'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches), m=document.querySelector('meta[name=theme-color]');
  if(m) m.setAttribute('content',dark?'#0F1521':'#2456D6');
}
function themeIcon(t){ return ic(t==='dark'?'moon':t==='light'?'sun':'monitor',t==='auto'?18:18); }
function themeBtn(labeled){
  var t=getTheme(), lab='Tema: '+THEME_LABEL[t];
  return '<button type="button" class="'+(labeled?'btn btn-sm':'icon-btn')+' theme-btn" data-act="theme" data-labeled="'+(labeled?1:0)+'" aria-label="'+lab+'. Clique para alterar" title="'+lab+'">'+themeIcon(t)+(labeled?' <span>'+lab+'</span>':'')+'</button>';
}
var MAX_FILE=25*1024*1024;
var PDFJS='vendor/pdfjs/pdf.min.js';
var PDFWORKER='vendor/pdfjs/pdf.worker.min.js';
var PDF_MAX_PAGES=30;

/* ---------- estado ---------- */
var S={theme:'auto',view:'boot',page:'dashboard',subjectId:null,formationId:'',user:null,data:null,demo:false,recover:false,q:'',fSubject:'',fType:'',flash:null,prefill:'',study:null,quiz:null,fcSubject:'',qzSubject:'',nav:false,regStep:1,reg:null,viewId:null};
function emptyData(){ return {formations:[],subjects:[],materials:[],summaries:[],flashcards:[],questions:[]}; }
function byId(arr,id){ for(var i=0;i<arr.length;i++) if(arr[i].id===id) return arr[i]; return null; }
function subj(id){ return byId(S.data.subjects,id); }
function fm(id){ return byId(S.data.formations,id); }
function subjName(id){ var s=subj(id); return s?s.name:'Sem disciplina'; }
function normData(d){
  d=d||{};
  ['formations','subjects','materials','summaries','flashcards','questions'].forEach(function(k){ if(!Array.isArray(d[k])) d[k]=[]; });
  return d;
}

/* escopo: formação ativa ('' = todas) */
function inScopeSub(s){ return !S.formationId||s.formationId===S.formationId; }
function scopedSubjects(){ return S.data.subjects.filter(inScopeSub); }
function scopedMaterials(){ var ok={}; scopedSubjects().forEach(function(s){ ok[s.id]=1; }); return S.data.materials.filter(function(m){ return ok[m.subjectId]; }); }
function inScopeItem(x){ var s=x.subjectId?subj(x.subjectId):null; if(!s) return true; return inScopeSub(s); }
/* ---------- arquivos anexados (Supabase Storage, bucket privado) ---------- */
var BUCKET='materials', memFiles={};
var MIMES={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',ppt:'application/vnd.ms-powerpoint',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',xls:'application/vnd.ms-excel',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',txt:'text/plain',csv:'text/csv',zip:'application/zip'};
function mimeFor(file){
  var ext=((file&&file.name||'').split('.').pop()||'').toLowerCase(), t=(file&&file.type)||'', k;
  for(k in MIMES) if(MIMES[k]===t) return t;
  return MIMES[ext]||'';
}
function safeName(n){ n=String(n||'arquivo').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9._-]+/g,'_').replace(/^\.+/,'').slice(-100); return n||'arquivo'; }
function putFile(mid,file){
  if(S.demo){ memFiles[mid]=file; return Promise.resolve({path:'demo/'+mid}); }
  var path=S.user.id+'/'+mid+'/'+Date.now().toString(36)+'-'+safeName(file.name);
  return SB.storage.from(BUCKET).upload(path,file,{contentType:mimeFor(file)||'application/octet-stream',cacheControl:'3600',upsert:false}).then(function(r){ if(r.error) throw r.error; return {path:path}; });
}
function getFile(m){
  if(S.demo) return Promise.resolve(memFiles[m.id]||null);
  if(!m.file||!m.file.path) return Promise.resolve(null);
  return SB.storage.from(BUCKET).download(m.file.path).then(function(r){ return r.error?null:r.data; },function(){ return null; });
}
function delFiles(paths){
  paths=(paths||[]).filter(Boolean);
  if(S.demo||!paths.length) return Promise.resolve();
  return SB.storage.from(BUCKET).remove(paths).then(function(){},function(){});
}
function fileKind(f){
  var t=(f&&f.type)||'', n=((f&&f.name)||'').toLowerCase();
  if(/^image\//.test(t)||/\.(png|jpe?g|gif|webp|bmp)$/.test(n)) return 'image';
  if(t==='application/pdf'||/\.pdf$/.test(n)) return 'pdf';
  return 'other';
}
function blobBuf(b){
  if(b.arrayBuffer) return b.arrayBuffer();
  return new Promise(function(res,rej){ var r=new FileReader(); r.onload=function(){ res(r.result); }; r.onerror=function(){ rej(r.error); }; r.readAsArrayBuffer(b); });
}

/* ---------- banco de dados: conversão app <-> tabelas ---------- */
function created(r){ var t=Date.parse(r.created_at); return isNaN(t)?Date.now():t; }
var MAP={
  formations:{
    from:function(r){ return {id:r.id,name:r.name,kind:r.kind,period:r.period,created:created(r)}; },
    to:function(o){ return {name:o.name,kind:o.kind,period:o.period}; }},
  subjects:{
    from:function(r){ return {id:r.id,formationId:r.formation_id,name:r.name,period:r.period,desc:r.description||'',created:created(r)}; },
    to:function(o){ return {formation_id:o.formationId,name:o.name,period:o.period,description:o.desc||''}; }},
  materials:{
    from:function(r){ return {id:r.id,subjectId:r.subject_id,title:r.title,type:r.type,desc:r.description||'',url:r.url||'',remind:r.remind||'',done:!!r.done,created:created(r),
      file:r.file_path?{path:r.file_path,name:r.file_name||'arquivo',size:+r.file_size||0,type:r.file_type||''}:null}; },
    to:function(o){ return {subject_id:o.subjectId,title:o.title,type:o.type,description:o.desc||'',url:o.url||'',remind:o.remind||null,done:!!o.done,
      file_path:o.file?o.file.path:null,file_name:o.file?o.file.name:null,file_size:o.file?o.file.size:null,file_type:o.file?(o.file.type||null):null}; }},
  summaries:{
    from:function(r){ return {id:r.id,subjectId:r.subject_id||'',title:r.title,text:r.body,created:created(r)}; },
    to:function(o){ return {subject_id:o.subjectId||null,title:o.title,body:o.text}; }},
  flashcards:{
    from:function(r){ return {id:r.id,subjectId:r.subject_id||'',front:r.front,back:r.back,known:!!r.known,created:created(r)}; },
    to:function(o){ return {subject_id:o.subjectId||null,front:o.front,back:o.back,known:!!o.known}; }},
  questions:{
    from:function(r){ return {id:r.id,subjectId:r.subject_id||'',text:r.text,options:r.options||[],correct:r.correct,created:created(r)}; },
    to:function(o){ return {subject_id:o.subjectId||null,text:o.text,options:o.options,correct:o.correct}; }}
};
function chk(r){ if(r&&r.error) throw r.error; return r; }
var API={
  save:function(t,o){
    if(S.demo) return Promise.resolve();
    var row=MAP[t].to(o); row.id=o.id; row.user_id=S.user.id;
    return SB.from(t).upsert(row).then(chk);
  },
  patch:function(t,id,fields){ if(S.demo) return Promise.resolve(); return SB.from(t).update(fields).eq('id',id).then(chk); },
  remove:function(t,id){ if(S.demo) return Promise.resolve(); return SB.from(t).delete().eq('id',id).then(chk); }
};
function fetchAll(t){
  var out=[], from=0, step=1000;
  function page(){
    return SB.from(t).select('*').order('created_at',{ascending:true}).order('id',{ascending:true}).range(from,from+step-1).then(function(r){
      chk(r); out=out.concat(r.data||[]);
      if((r.data||[]).length===step){ from+=step; return page(); }
      return out;
    });
  }
  return page();
}
function loadAll(){
  var tb=['formations','subjects','materials','summaries','flashcards','questions'];
  return Promise.all(tb.map(fetchAll)).then(function(res){ var d=emptyData(); tb.forEach(function(t,i){ d[t]=res[i].map(MAP[t].from); }); return d; });
}

/* PDF de exemplo, gerado no navegador, usado só na conta de demonstração */
function samplePdfText(){
  var content='BT /F1 22 Tf 60 760 Td (OrganizaAi - documento de exemplo) Tj /F1 13 Tf 0 -34 Td (Este PDF foi gerado pelo prototipo para demonstrar a visualizacao.) Tj 0 -20 Td (Ele fica salvo apenas neste navegador, nao na nuvem.) Tj ET';
  var objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  var out='%PDF-1.4\n', offs=[];
  objs.forEach(function(o,i){ offs.push(out.length); out+=(i+1)+' 0 obj\n'+o+'\nendobj\n'; });
  var x=out.length; out+='xref\n0 6\n0000000000 65535 f \n';
  offs.forEach(function(o){ out+=('0000000000'+o).slice(-10)+' 00000 n \n'; });
  return out+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF';
}

/* ---------- dados de exemplo (fictícios), só para a conta de demonstração ---------- */
function seedData(){
  var d=emptyData(), t0=Date.now();
  var f1={id:uid(),name:'Engenharia de Produção',kind:'graduacao',period:6,created:t0};
  var f2={id:uid(),name:'Técnico em Informática',kind:'tecnico',period:2,created:t0};
  d.formations.push(f1,f2);
  function ms(f,name,p,desc){ var o={id:uid(),formationId:f.id,name:name,period:p,desc:desc||'',created:t0}; d.subjects.push(o); return o.id; }
  var gq=ms(f1,'Gestão da Qualidade',6,'Ferramentas da qualidade e método DMAIC.'), po=ms(f1,'Pesquisa Operacional I',6,'Programação linear e inteira.'), es=ms(f1,'Estatística Aplicada',4), pf=ms(f1,'Processos de Fabricação',5), pc=ms(f1,'Programação em C',3);
  var lp=ms(f2,'Lógica de Programação',2,'Estruturas de decisão e repetição.'), bd=ms(f2,'Banco de Dados',2,'Modelo relacional e SQL básico.');
  var t=t0;
  function mt(s,title,type,desc,o){ o=o||{}; d.materials.push({id:uid(),subjectId:s,title:title,type:type,desc:desc||'',url:o.url||'',file:o.file||null,remind:o.remind||'',done:!!o.done,created:t--}); }
  mt(gq,'Slides – Introdução ao ciclo DMAIC','slides','Definir, Medir, Analisar, Melhorar e Controlar, com exemplos.',{done:true});
  mt(gq,'Apostila de exemplo – DMAIC (PDF)','pdf','PDF gerado pela plataforma para você testar a visualização.',{file:{name:'exemplo-dmaic.pdf',size:samplePdfText().length,type:'application/pdf',stored:true}});
  mt(gq,'Lista 1 – Pareto e Ishikawa','exercicios','Exercícios 1 a 8. Entregar na próxima aula.',{remind:addDays(3)});
  mt(gq,'ISO 9001 – visão geral','link','Página de referência sobre a norma.',{url:'https://www.iso.org/iso-9001-quality-management.html'});
  mt(gq,'Anotações – ferramentas da qualidade','notas','Folha de verificação, histograma, diagrama de dispersão.');
  mt(po,'Apostila – Método Simplex','pdf','Capítulos 2 e 3. O arquivo de exemplo não está anexado de verdade.',{file:{name:'apostila-simplex.pdf',size:1843200,type:'application/pdf',stored:true}});
  mt(po,'Exercícios – Problema da mochila','exercicios','Modelagem e resolução por branch-and-bound.',{remind:addDays(6)});
  mt(es,'Slides – Distribuição normal','slides','Propriedades e padronização.',{done:true});
  mt(es,'Tabela Z para consulta rápida','pdf','Usar nas listas e na prova.');
  mt(pf,'Anotações – processos de conformação','notas','Comparativo entre laminação, forjamento e estampagem.',{done:true});
  mt(pc,'Lista 2 – Vetores e ponteiros','exercicios','Questões 1 a 5 em C.',{remind:addDays(-1)});
  mt(lp,'Lista 1 – Estruturas condicionais','exercicios','Exercícios de if/else.',{remind:addDays(4)});
  mt(bd,'Slides – Modelo relacional','slides','Tabelas, chaves primárias e estrangeiras.');
  d.summaries.push({id:uid(),subjectId:gq,title:'Resumo – etapas do DMAIC',text:'Definir: delimitar o problema e o escopo.\nMedir: coletar dados do processo atual.\nAnalisar: encontrar as causas raiz.\nMelhorar: implantar e testar soluções.\nControlar: padronizar e monitorar os resultados.',created:t},
                    {id:uid(),subjectId:es,title:'Resumo – distribuição normal',text:'Curva simétrica em torno da média. Na normal padrão, média 0 e desvio padrão 1. Cerca de 68% dos valores ficam a 1 desvio da média.',created:t-1});
  d.flashcards.push({id:uid(),subjectId:gq,front:'O que significa DMAIC?',back:'Definir, Medir, Analisar, Melhorar (Improve) e Controlar.',known:false},
                    {id:uid(),subjectId:gq,front:'Para que serve o diagrama de Pareto?',back:'Priorizar causas: poucas causas respondem pela maior parte dos problemas (regra 80/20).',known:true},
                    {id:uid(),subjectId:po,front:'O que é a região viável?',back:'O conjunto de pontos que satisfazem todas as restrições do modelo.',known:false},
                    {id:uid(),subjectId:lp,front:'Para que serve um laço while?',back:'Repetir um bloco enquanto uma condição for verdadeira.',known:false});
  d.questions.push({id:uid(),subjectId:gq,text:'Qual etapa do DMAIC busca identificar as causas raiz do problema?',options:['Definir','Medir','Analisar','Controlar'],correct:2},
                   {id:uid(),subjectId:es,text:'Qual é a média de uma distribuição normal padrão?',options:['0','1','-1','100'],correct:0});
  return d;
}

/* ---------- avisos e janelas ---------- */
var pendingConfirm=null, curUrls=[];
function toast(msg,bad){
  var el=document.createElement('div'); el.className='toast'+(bad?' bad':''); el.textContent=msg;
  $('#toast').appendChild(el); setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); },4200);
}
var lastFocus=null;
function openModal(title,body,wide){
  S.viewId=null; if(!$('#modal .modal')) lastFocus=document.activeElement;
  $('#modal').innerHTML='<div class="overlay" data-act="closeBg"><div class="modal'+(wide?' wide':'')+'" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="mh"><h2 id="mt">'+esc(title)+'</h2><button type="button" class="icon-btn" data-act="closeModal" aria-label="Fechar">'+ic('x')+'</button></div>'+body+'</div></div>';
  var f=$('#modal input:not([type=hidden]):not([type=file]),#modal textarea,#modal select'); if(f) f.focus();
}
function closeModal(){
  $('#modal').innerHTML=''; pendingConfirm=null; S.viewId=null;
  curUrls.forEach(function(u){ try{ URL.revokeObjectURL(u); }catch(e){} }); curUrls=[];
  if(lastFocus&&lastFocus.isConnected&&lastFocus.focus){ try{ lastFocus.focus(); }catch(e){} } lastFocus=null;
}
function confirmBox(title,msg,yes){
  pendingConfirm=yes;
  openModal(title,'<p>'+msg+'</p><div class="foot3"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button type="button" class="btn btn-danger" data-act="confirmYes">Excluir</button></div>');
}
function setErrors(form,errs){
  var first=null;
  form.querySelectorAll('[data-err]').forEach(function(p){
    var k=p.getAttribute('data-err'), m=errs[k]; var inp=form.querySelector('[name="'+k+'"]');
    if(m){ p.textContent=m; p.hidden=false; if(inp){ inp.setAttribute('aria-invalid','true'); if(!first) first=inp; } }
    else { p.textContent=''; p.hidden=true; if(inp) inp.removeAttribute('aria-invalid'); }
  });
  if(first) first.focus();
  return Object.keys(errs).length===0;
}
function formAlert(form,msg){ var a=form.querySelector('.form-alert'); if(!a) return; a.textContent=msg||''; a.hidden=!msg; }

/* ---------- telas públicas ---------- */
function legalLinks(){ return '<button type="button" class="linkbtn plain" data-act="privacy">Política de privacidade</button> · <button type="button" class="linkbtn plain" data-act="terms">Termos de uso</button>'; }

function viewBoot(){ return '<div class="boot" role="status" aria-live="polite"><div class="spin" aria-hidden="true"></div><p class="muted">Carregando…</p></div>'; }

function viewLanding(){
  return '<div class="wrap"><header class="top">'+logo('home')+'<div class="actions">'+themeBtn()+'<button type="button" class="btn" data-act="toLogin">Entrar</button><button type="button" class="btn btn-primary" data-act="toRegister">Criar conta</button></div></header>'+
  '<main><section class="hero"><div><span class="eyebrow">Para estudantes universitários e de cursos técnicos</span><h1>Todos os seus materiais de estudo em um só lugar.</h1>'+
  '<p class="lead">O OrganizaAí reúne PDFs, slides, anotações, exercícios e links por formação, disciplina e período. Você cadastra uma vez e encontra em segundos, sem procurar em pastas, grupos de conversa e e-mails.</p>'+
  '<div class="cta"><button type="button" class="btn btn-primary" data-act="toRegister">Criar conta</button><button type="button" class="btn" data-act="toLogin">Entrar</button></div>'+
  '<p class="cta-sub">Só quer dar uma olhada? <button type="button" class="linkbtn" data-act="demo">Explorar com dados de exemplo</button> <span class="hint">(sem cadastro, nada é salvo)</span></p></div>'+
  '<div class="mock" aria-hidden="true"><div class="bar">'+ic('search',16)+'<span>Buscar por material ou disciplina</span></div>'+
  '<div class="row"><div class="ava a">G</div><div><div class="t">Gestão da Qualidade</div><div class="s">4 materiais · 6º período</div></div><span class="chip green">1 estudado</span></div>'+
  '<div class="row"><div class="ava b">P</div><div><div class="t">Pesquisa Operacional I</div><div class="s">2 materiais · 6º período</div></div><span class="chip amber">Lembrete</span></div>'+
  '<div class="row"><div class="ava c">L</div><div><div class="t">Lógica de Programação</div><div class="s">1 material · Técnico</div></div><span class="chip lilac">Slides</span></div></div></section>'+
  '<section class="three"><div class="card"><h3>Centralize</h3><p>Cada material fica dentro da sua disciplina, e cada disciplina dentro da sua formação, com título, tipo e descrição no mesmo padrão.</p></div>'+
  '<div class="card"><h3>Encontre rápido</h3><p>A busca filtra pelo nome do material ou da disciplina, sem depender da memória de onde você salvou.</p></div>'+
  '<div class="card"><h3>Acompanhe</h3><p>Marque o que já estudou, veja o progresso por disciplina e receba lembretes de revisão.</p></div></section></main>'+
  '<footer class="foot"><span>Projeto acadêmico de Engenharia de Produção (Gestão da Qualidade, DMAIC). Seus dados ficam na sua conta e só você os vê.</span><span>'+legalLinks()+'</span></footer></div>';
}

function authNote(){ return '<p class="hint authnote">'+ic('shield',14)+' Conexão protegida. Sua senha é guardada com criptografia pelo serviço de autenticação e nunca fica visível para a equipe.</p>'; }
function pwHint(){ return 'Mínimo de 8 caracteres, com letras e números.'; }
function pwErr(pw){
  if(pw.length<8) return 'A senha precisa ter pelo menos 8 caracteres.';
  if(!/[A-Za-z]/.test(pw)||!/[0-9]/.test(pw)) return 'Misture letras e números na senha.';
  return '';
}
function svcWarn(){ return SB?'':'<div class="alert bad" role="alert">O servidor não está configurado neste ambiente. Cadastro e login não funcionam, mas você ainda pode explorar a demonstração.</div>'; }

function viewRegister(){
  var r=S.reg||{username:'',email:'',pw:'',pw2:'',terms:false};
  if(S.regStep===2){
    return '<div class="wrap"><header class="top">'+logo('home')+themeBtn()+'</header><main class="auth"><div><h1>Sua formação</h1><p class="muted">Conte o que você estuda. Você poderá adicionar outras formações depois, em Minhas Formações.</p></div>'+
    '<form class="card" data-form="register2" novalidate><div class="stepind"><span class="chip blue">Etapa 2 de 2</span><span class="muted">Formação acadêmica</span></div><div class="alert bad form-alert" role="alert" hidden></div>'+
    '<div class="field"><label for="fname">Nome do curso</label><input class="input" id="fname" name="name" maxlength="80" placeholder="Ex.: Engenharia de Produção"><p class="err" data-err="name" hidden></p></div>'+
    '<div class="two"><div class="field"><label for="fkind">Tipo de formação</label><select class="input" id="fkind" name="kind">'+kindOptions('graduacao')+'</select><p class="err" data-err="kind" hidden></p></div>'+
    '<div class="field"><label for="fperiod">Período atual</label><select class="input" id="fperiod" name="period">'+periodOptions('graduacao',1)+'</select><p class="err" data-err="period" hidden></p></div></div>'+
    '<p class="hint">A conta começa sem disciplinas. Você cadastra as suas depois.</p>'+
    '<div class="actions" style="justify-content:space-between"><button type="button" class="btn" data-act="regBack">Voltar</button><button class="btn btn-primary" type="submit">Criar conta</button></div></form></main></div>';
  }
  return '<div class="wrap"><header class="top">'+logo('home')+themeBtn()+'</header><main class="auth"><div><h1>Criar conta</h1><p class="muted">Leva menos de um minuto.</p></div>'+svcWarn()+
  '<form class="card" data-form="register" novalidate><div class="stepind"><span class="chip blue">Etapa 1 de 2</span><span class="muted">Dados de acesso</span></div><div class="alert bad form-alert" role="alert" hidden></div>'+
  '<div class="field"><label for="username">Nome de usuário</label><input class="input" id="username" name="username" autocomplete="username" maxlength="20" autocapitalize="none" spellcheck="false" value="'+esc(r.username)+'"><p class="hint">3 a 20 caracteres: letras, números, ponto ou sublinhado.</p><p class="err" data-err="username" hidden></p></div>'+
  '<div class="field"><label for="email">E-mail</label><input class="input" id="email" name="email" type="email" autocomplete="email" value="'+esc(r.email)+'"><p class="err" data-err="email" hidden></p></div>'+
  '<div class="field"><label for="password">Senha</label><input class="input" id="password" name="password" type="password" autocomplete="new-password" value="'+esc(r.pw)+'"><p class="hint">'+pwHint()+'</p><p class="err" data-err="password" hidden></p></div>'+
  '<div class="field"><label for="confirm">Confirmar senha</label><input class="input" id="confirm" name="confirm" type="password" autocomplete="new-password" value="'+esc(r.pw2)+'"><p class="err" data-err="confirm" hidden></p></div>'+
  '<label class="check"><input type="checkbox" data-act="togglepw"> Mostrar senhas</label>'+
  '<div class="field"><label class="check terms"><input type="checkbox" name="terms"'+(r.terms?' checked':'')+'> <span>Li e aceito os <button type="button" class="linkbtn" data-act="terms">Termos de uso</button> e a <button type="button" class="linkbtn" data-act="privacy">Política de privacidade</button>.</span></label><p class="err" data-err="terms" hidden></p></div>'+
  '<button class="btn btn-primary" type="submit">Continuar</button>'+
  '<p class="muted" style="text-align:center">Já tem conta? <button type="button" class="linkbtn" data-act="toLogin">Entrar</button></p></form>'+authNote()+'</main></div>';
}

function viewLogin(){
  var fl=S.flash?'<div class="alert '+(S.flash.type==='ok'?'ok':'bad')+'" role="status">'+esc(S.flash.msg)+'</div>':'';
  return '<div class="wrap"><header class="top">'+logo('home')+themeBtn()+'</header><main class="auth"><div><h1>Entrar</h1><p class="muted">Acesse seus materiais e disciplinas.</p></div>'+fl+svcWarn()+
  '<form class="card" data-form="login" novalidate><div class="alert bad form-alert" role="alert" hidden></div>'+
  '<div class="field"><label for="ident">E-mail ou nome de usuário</label><input class="input" id="ident" name="ident" autocomplete="username" autocapitalize="none" spellcheck="false" value="'+esc(S.prefill)+'"><p class="err" data-err="ident" hidden></p></div>'+
  '<div class="field"><label for="password">Senha</label><input class="input" id="password" name="password" type="password" autocomplete="current-password"><p class="err" data-err="password" hidden></p></div>'+
  '<div class="rowsplit"><label class="check"><input type="checkbox" data-act="togglepw"> Mostrar senha</label><button type="button" class="linkbtn" data-act="toForgot">Esqueci minha senha</button></div>'+
  '<button class="btn btn-primary" type="submit">Entrar</button>'+
  '<p class="muted" style="text-align:center">Ainda não tem conta? <button type="button" class="linkbtn" data-act="toRegister">Criar conta</button></p></form>'+
  '<div class="card demo-card"><p class="lbl">Só quer conhecer?</p><p class="hint" style="margin:4px 0 12px">Explore a plataforma com dados fictícios. Nada é salvo e não precisa de cadastro.</p><button type="button" class="btn btn-sm" data-act="demo">Explorar com dados de exemplo</button></div>'+authNote()+'</main></div>';
}

function viewForgot(){
  return '<div class="wrap"><header class="top">'+logo('home')+themeBtn()+'</header><main class="auth"><div><h1>Recuperar senha</h1><p class="muted">Informe o e-mail da sua conta. Enviaremos um link para criar uma nova senha.</p></div>'+
  '<form class="card" data-form="forgot" novalidate><div class="alert bad form-alert" role="alert" hidden></div><div class="alert ok form-ok" role="status" hidden></div>'+
  '<div class="field"><label for="femail">E-mail</label><input class="input" id="femail" name="email" type="email" autocomplete="email"><p class="err" data-err="email" hidden></p></div>'+
  '<button class="btn btn-primary" type="submit">Enviar link</button>'+
  '<p class="muted" style="text-align:center"><button type="button" class="linkbtn" data-act="toLogin">Voltar para entrar</button></p></form></main></div>';
}

function viewRecover(){
  return '<div class="wrap"><header class="top">'+logo('home')+themeBtn()+'</header><main class="auth"><div><h1>Nova senha</h1><p class="muted">Escolha uma nova senha para a sua conta.</p></div>'+
  '<form class="card" data-form="recover" novalidate><div class="alert bad form-alert" role="alert" hidden></div>'+
  '<div class="field"><label for="password">Nova senha</label><input class="input" id="password" name="password" type="password" autocomplete="new-password"><p class="hint">'+pwHint()+'</p><p class="err" data-err="password" hidden></p></div>'+
  '<div class="field"><label for="confirm">Confirmar nova senha</label><input class="input" id="confirm" name="confirm" type="password" autocomplete="new-password"><p class="err" data-err="confirm" hidden></p></div>'+
  '<label class="check"><input type="checkbox" data-act="togglepw"> Mostrar senhas</label>'+
  '<button class="btn btn-primary" type="submit">Salvar nova senha</button></form></main></div>';
}

/* textos legais (resumo em linguagem simples; revise com o responsável jurídico antes de operar em produção) */
var LEGAL_DATE='01/12/2026';
function legalWho(){
  var nome=CFG.controller?esc(CFG.controller):'a equipe responsável pelo projeto acadêmico OrganizaAí';
  var c=CFG.contact?' Canal de contato: <a href="mailto:'+esc(CFG.contact)+'">'+esc(CFG.contact)+'</a>.':'';
  return nome+'.'+c;
}
function legalPrivacy(){
  return '<div class="legal"><p class="hint">Última atualização: '+LEGAL_DATE+'</p>'+
  '<p>Esta política explica, em linguagem simples, quais dados o OrganizaAí trata, por quê, por quanto tempo e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018).</p>'+
  '<h3>1. Quem é o responsável</h3><p>O controlador dos dados é '+legalWho()+'</p>'+
  '<h3>2. Quais dados tratamos</h3><ul>'+
  '<li><strong>Dados de conta:</strong> nome de usuário, e-mail e senha. A senha é guardada de forma criptografada (hash) pelo serviço de autenticação; ninguém da equipe consegue lê-la.</li>'+
  '<li><strong>Conteúdo que você cadastra:</strong> formações, disciplinas, materiais (títulos, descrições, links e arquivos anexados), resumos, flashcards e questões.</li>'+
  '<li><strong>Dados técnicos:</strong> registros de acesso e de segurança gerados pela infraestrutura (como endereço IP e data/hora), usados para proteger o serviço.</li>'+
  '<li><strong>No seu aparelho:</strong> o navegador guarda a sessão de login e a sua preferência de tema. Não usamos cookies de publicidade nem ferramentas de rastreamento.</li></ul>'+
  '<h3>3. Para que usamos e em que base legal</h3><ul>'+
  '<li>Criar a conta, autenticar você e manter a sua sessão: execução do serviço que você pediu (art. 7º, V).</li>'+
  '<li>Guardar, organizar e mostrar o seu conteúdo: execução do serviço (art. 7º, V).</li>'+
  '<li>Enviar e-mails de confirmação de cadastro e de recuperação de senha: execução do serviço (art. 7º, V).</li>'+
  '<li>Segurança, prevenção a fraudes e abusos: legítimo interesse (art. 7º, IX), com o mínimo de dados necessário.</li>'+
  '<li>Registro do seu aceite a estes documentos: consentimento (art. 7º, I).</li></ul>'+
  '<p>Não vendemos seus dados, não os usamos para publicidade e não usamos o seu conteúdo para treinar modelos de inteligência artificial.</p>'+
  '<h3>4. Com quem compartilhamos</h3><p>Apenas com prestadores que operam a plataforma em nosso nome: o <strong>Supabase</strong> (banco de dados, autenticação, armazenamento de arquivos e envio de e-mails) e o <strong>GitHub Pages</strong> (hospedagem das páginas do site). As fontes de letra são carregadas do <strong>Google Fonts</strong>, o que permite ao Google receber o endereço IP do seu navegador. Podemos também divulgar dados quando uma lei ou ordem judicial exigir.</p>'+
  '<h3>5. Transferência internacional</h3><p>Os servidores do Supabase estão nos Estados Unidos. Por isso, seus dados podem ser tratados fora do Brasil, com as salvaguardas contratuais e de segurança do provedor (LGPD, art. 33).</p>'+
  '<h3>6. Por quanto tempo guardamos</h3><p>Enquanto a sua conta existir. Quando você exclui a conta, apagamos a conta, o conteúdo e os arquivos anexados. Registros técnicos de segurança podem permanecer pelo prazo curto definido pelo provedor, e cópias de segurança podem demorar algum tempo para expirar.</p>'+
  '<h3>7. Como protegemos</h3><p>Conexão criptografada (HTTPS), regras de acesso no banco que isolam cada conta das demais, arquivos em área privada, senhas com hash e limites de tentativas de acesso. Nenhum sistema é totalmente imune a falhas; se houver um incidente que possa causar risco relevante a você, avisaremos você e a ANPD, nos termos da lei.</p>'+
  '<h3>8. Seus direitos</h3><p>Você pode, a qualquer momento: confirmar que tratamos seus dados e ter acesso a eles; corrigir dados incorretos; pedir a eliminação; levar uma cópia (portabilidade); saber com quem compartilhamos; revogar o consentimento; e se opor a tratamentos indevidos. Em <strong>Minha conta</strong> você já pode <strong>exportar seus dados</strong> e <strong>excluir a conta</strong> sozinho. Para os demais pedidos, use o canal de contato acima. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>'+
  '<h3>9. Menores de idade</h3><p>Se você tem menos de 18 anos, use a plataforma com o conhecimento e o consentimento de um responsável legal (LGPD, art. 14). Não é permitido o cadastro de menores de 13 anos.</p>'+
  '<h3>10. Conteúdo de terceiros</h3><p>Não cadastre nos seus materiais dados pessoais sensíveis de outras pessoas (como saúde, religião ou documentos de identificação). Você é responsável pelo que anexa.</p>'+
  '<h3>11. Mudanças nesta política</h3><p>Se houver mudanças relevantes, avisaremos na própria plataforma e atualizaremos a data no topo deste texto.</p></div>';
}
function legalTerms(){
  return '<div class="legal"><p class="hint">Última atualização: '+LEGAL_DATE+'</p>'+
  '<p>Ao criar uma conta no OrganizaAí, você concorda com estes Termos de uso. Leia também a Política de privacidade.</p>'+
  '<h3>1. O que é o OrganizaAí</h3><p>Uma plataforma web para estudantes organizarem formações, disciplinas e materiais de estudo. Foi desenvolvida em contexto acadêmico (Engenharia de Produção, Gestão da Qualidade) e é oferecida gratuitamente, no estado em que se encontra.</p>'+
  '<h3>2. Quem pode usar</h3><p>Pessoas com 13 anos ou mais. Menores de 18 anos devem ter o conhecimento e o consentimento de um responsável legal.</p>'+
  '<h3>3. Sua conta</h3><p>Você informa dados verdadeiros, mantém a senha em segurança e não a compartilha. Você é responsável pelas atividades feitas na sua conta. Avise-nos se suspeitar de acesso indevido. Você pode excluir a conta a qualquer momento em <strong>Minha conta</strong>.</p>'+
  '<h3>4. Uso permitido</h3><p>Use a plataforma apenas para organizar materiais de estudo. É proibido: enviar conteúdo ilegal, ofensivo ou que viole direitos de terceiros; enviar vírus ou código malicioso; tentar acessar contas ou dados de outras pessoas; sobrecarregar ou tentar burlar a segurança do serviço; usar a plataforma para armazenar ou distribuir material protegido por direitos autorais sem autorização.</p>'+
  '<h3>5. Seu conteúdo</h3><p>O conteúdo que você cadastra continua sendo seu. Você nos autoriza apenas a armazená-lo e exibi-lo a você para que a plataforma funcione. Você declara ter o direito de usar o que anexa. Cada arquivo pode ter até 25 MB e só são aceitos os tipos indicados na tela de envio.</p>'+
  '<h3>6. Disponibilidade e garantias</h3><p>Fazemos o possível para manter o serviço disponível e seguro, mas não garantimos funcionamento ininterrupto nem ausência de erros. Mantenha cópia dos materiais importantes.</p>'+
  '<h3>7. Limitação de responsabilidade</h3><p>Na extensão permitida pela lei, não nos responsabilizamos por perdas decorrentes de indisponibilidade, falhas, perda de conteúdo causada por ações do próprio usuário ou por conteúdo de terceiros. Isso não afasta direitos que a lei garante a você.</p>'+
  '<h3>8. Suspensão e encerramento</h3><p>Podemos limitar, suspender ou encerrar contas que violem estes termos ou coloquem o serviço ou outras pessoas em risco. Podemos também encerrar o serviço, avisando com antecedência razoável para que você exporte seus dados em <strong>Minha conta</strong>.</p>'+
  '<h3>9. Mudanças</h3><p>Estes termos podem ser atualizados. Mudanças relevantes serão avisadas na plataforma; continuar usando depois do aviso significa concordar com a nova versão.</p>'+
  '<h3>10. Lei aplicável e contato</h3><p>Estes termos seguem a legislação brasileira. Responsável e contato: '+legalWho()+'</p></div>';
}

/* ---------- aplicação ---------- */
var NAV=[['dashboard','Painel','home','Principal'],['formations','Minhas Formações','cap'],['subjects','Minhas Disciplinas','folder'],['materials','Materiais','file'],
  ['summaries','Resumos','note','Complementares'],['flashcards','Flashcards','cards'],['review','Revisão','quiz'],['guide','Orientações','book','Ajuda'],['account','Minha conta','user']];
var TITLES={dashboard:'Painel',formations:'Minhas Formações',subjects:'Minhas Disciplinas',subject:'Disciplina',materials:'Materiais',summaries:'Resumos',flashcards:'Flashcards',review:'Revisão',guide:'Orientações',account:'Minha conta'};

function viewApp(){
  if(S.formationId&&!fm(S.formationId)) S.formationId='';
  var nav='', i, n, active=S.page==='subject'?'subjects':S.page;
  for(i=0;i<NAV.length;i++){ n=NAV[i]; if(n[3]) nav+='<div class="nav-label">'+n[3]+'</div>'; nav+='<button type="button" class="nav'+(n[0]===active?' on':'')+'" data-act="go" data-page="'+n[0]+'"'+(n[0]===active?' aria-current="page"':'')+'>'+ic(n[2])+'<span>'+n[1]+'</span></button>'; }
  var scope='';
  if(S.data.formations.length>1&&S.page!=='formations'&&S.page!=='guide'&&S.page!=='account'){
    scope='<div class="scopebar"><label for="scope">Formação</label><select class="input" id="scope"><option value="">Todas as formações</option>'+S.data.formations.map(function(f){ return '<option value="'+f.id+'"'+(S.formationId===f.id?' selected':'')+'>'+esc(f.name)+' · '+kindLabel(f.kind)+'</option>'; }).join('')+'</select></div>';
  }
  var demo=S.demo?'<div class="alert info demo-bar" role="status"><div class="alert-row"><span><strong>Modo demonstração.</strong> Os dados são fictícios e nada é salvo: ao sair ou recarregar, tudo volta ao início.</span><button type="button" class="btn btn-sm btn-primary" data-act="toRegister">Criar conta</button></div></div>':'';
  return '<div class="shell"><aside class="side'+(S.nav?' open':'')+'" id="side" aria-label="Menu principal">'+logo('dash')+nav+
  '<div class="userbox"><div class="who"><span class="ava a" style="width:34px;height:34px;flex:none">'+esc(S.user.username.charAt(0).toUpperCase())+'</span><span>'+esc(S.user.username)+'</span></div>'+themeBtn(true)+'<button type="button" class="btn btn-sm" data-act="logout">'+ic('logout',16)+' Sair</button></div></aside>'+
  '<div class="scrim'+(S.nav?' open':'')+'" data-act="closeNav"></div>'+
  '<div class="main"><div class="bar-app"><button type="button" class="icon-btn" data-act="openNav" aria-label="Abrir menu">'+ic('menu',22)+'</button><span class="ttl">'+TITLES[S.page]+'</span>'+themeBtn()+'</div>'+demo+scope+'<div id="content">'+pageHtml()+'</div></div></div>';
}

function pageHtml(){
  switch(S.page){
    case 'dashboard': return pgDashboard();
    case 'formations': return pgFormations();
    case 'subjects': return pgSubjects();
    case 'subject': return pgSubject();
    case 'materials': return pgMaterials();
    case 'summaries': return pgSummaries();
    case 'flashcards': return pgFlashcards();
    case 'review': return pgReview();
    case 'guide': return pgGuide();
    case 'account': return pgAccount();
  }
  return '';
}

function head(title,sub,btns){ return '<div class="page-head"><div><h1>'+title+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div><div class="actions">'+(btns||'')+'</div></div>'; }
function emptyBox(msg,btn){ return '<div class="empty"><p>'+msg+'</p>'+(btn||'')+'</div>'; }
function noFormationBox(){ return emptyBox('<strong>Você ainda não cadastrou uma formação.</strong><br>Cadastre seu curso para começar a adicionar disciplinas e materiais.','<button type="button" class="btn btn-primary" data-act="newFormation">'+ic('plus',16)+' Cadastrar formação</button>'); }
function scopeText(){ var f=S.formationId?fm(S.formationId):null; return f?'Formação: '+esc(f.name)+' ('+kindLabel(f.kind)+')':(S.data.formations.length>1?'Todas as suas formações':''); }

/* painel */
function subjStats(id){
  var m=S.data.materials.filter(function(x){ return x.subjectId===id; });
  var done=m.filter(function(x){ return x.done; }).length;
  return {total:m.length,done:done,pct:m.length?Math.round(done*100/m.length):0};
}
function remindChip(m){
  if(!m.remind||m.done) return '';
  var t=today();
  if(m.remind<t) return '<span class="chip red">'+ic('bell',13)+' Atrasado · '+fmtDate(m.remind)+'</span>';
  if(m.remind===t) return '<span class="chip amber">'+ic('bell',13)+' Para hoje</span>';
  return '<span class="chip amber">'+ic('bell',13)+' Revisar até '+fmtDate(m.remind)+'</span>';
}
function pgDashboard(){
  var d=S.data;
  var out=head('Olá, '+esc(S.user.username)+'!','Veja como estão seus estudos e acesse o que precisa.'+(scopeText()?' <span class="chip lilac">'+scopeText()+'</span>':''));
  if(!d.formations.length) return out+'<div class="card"><h2>Comece por aqui</h2><ol class="steps"><li><div><strong>Cadastre sua formação</strong><p class="muted">Informe o curso, o tipo de formação e o período atual.</p></div></li><li><div><strong>Adicione suas disciplinas</strong><p class="muted">Cada formação tem as próprias disciplinas.</p></div></li><li><div><strong>Guarde seus materiais</strong><p class="muted">PDFs, slides, anotações, exercícios, imagens ou links.</p></div></li></ol><div style="margin-top:16px"><button type="button" class="btn btn-primary" data-act="newFormation">'+ic('plus',16)+' Cadastrar formação</button></div></div>';
  var subs=scopedSubjects(), mats=scopedMaterials(), nd=mats.filter(function(m){ return m.done; }).length;
  var pend=mats.filter(function(m){ return m.remind&&!m.done; }).sort(function(a,b){ return a.remind<b.remind?-1:1; });
  var pct=mats.length?Math.round(nd*100/mats.length):0;
  out+='<div class="stats"><div class="stat"><span class="n tnum">'+subs.length+'</span><span class="l">Disciplinas</span></div><div class="stat"><span class="n tnum">'+mats.length+'</span><span class="l">Materiais registrados</span></div><div class="stat"><span class="n tnum">'+pct+'%</span><span class="l">Materiais estudados</span></div><div class="stat"><span class="n tnum">'+pend.length+'</span><span class="l">Lembretes pendentes</span></div></div>';
  out+='<div class="card"><form class="search" data-form="quicksearch"><label class="sr" for="qq">Buscar materiais</label><input class="input" id="qq" name="qq" placeholder="Buscar material ou disciplina"><button class="btn btn-primary" type="submit">'+ic('search',16)+' Buscar</button></form></div>';
  out+='<div class="actions"><button type="button" class="btn btn-primary" data-act="newSubject">'+ic('plus',16)+' Nova disciplina</button><button type="button" class="btn" data-act="newMaterial">'+ic('plus',16)+' Novo material</button><button type="button" class="btn" data-act="go" data-page="materials">'+ic('file',16)+' Ver materiais</button></div>';
  var org;
  if(!subs.length){
    org='<div class="card"><h2>Organização dos estudos</h2><p class="muted" style="margin-bottom:12px">Nenhuma disciplina cadastrada'+(S.formationId?' nesta formação':'')+' ainda. Cadastre as suas para começar a guardar materiais.</p><button type="button" class="btn btn-primary btn-sm" data-act="newSubject">'+ic('plus',16)+' Adicionar disciplina</button></div>';
  } else {
    var multi=d.formations.length>1&&!S.formationId;
    var rows=subs.slice().sort(function(a,b){ return a.period-b.period||norm(a.name).localeCompare(norm(b.name)); }).map(function(s,i){
      var st=subjStats(s.id), f=fm(s.formationId);
      return '<div class="srow"><div class="ava '+AVA[i%3]+'">'+esc(s.name.charAt(0).toUpperCase())+'</div><div style="min-width:0"><button type="button" class="linkbtn t" data-act="openSubject" data-id="'+s.id+'" style="display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left;text-decoration:none;color:var(--ink)">'+esc(s.name)+'</button>'+(multi&&f?'<div class="hint">'+esc(f.name)+'</div>':'')+'<div class="progress" style="margin-top:6px" role="progressbar" aria-valuenow="'+st.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso em '+esc(s.name)+'"><i style="width:'+st.pct+'%"></i></div></div><span class="muted tnum" style="font-size:13.5px">'+st.done+'/'+st.total+'</span></div>';
    }).join('');
    org='<div class="card"><h2>Organização dos estudos</h2><div class="list">'+rows+'</div></div>';
  }
  var rem='<div class="rem"><h2>'+ic('bell',18)+' Lembretes</h2>'+(pend.length?'<div class="list">'+pend.slice(0,5).map(function(m){ var late=m.remind<today(); return '<div><button type="button" data-act="editMaterial" data-id="'+m.id+'">'+esc(m.title)+'</button><span class="tnum" style="white-space:nowrap">'+(late?'atrasado · ':'')+fmtDate(m.remind)+'</span></div>'; }).join('')+'</div>':'<p>Nenhum lembrete pendente. Defina uma data de revisão ao cadastrar um material.</p>')+'</div>';
  out+='<div class="cols">'+org+rem+'</div>';
  var rec=mats.slice().sort(function(a,b){ return b.created-a.created; }).slice(0,3);
  if(rec.length) out+='<div><h2 style="font-size:18px;margin-bottom:10px">Adicionados recentemente</h2><div class="list">'+rec.map(function(m){ return materialCard(m); }).join('')+'</div></div>';
  return out;
}

/* formações */
function pgFormations(){
  var d=S.data, out=head('Minhas Formações','Cadastre seus cursos. Cada formação tem as próprias disciplinas.','<button type="button" class="btn btn-primary" data-act="newFormation">'+ic('plus',16)+' Nova formação</button>');
  if(!d.formations.length) return out+noFormationBox();
  out+='<div class="cards">'+d.formations.map(function(f,i){
    var subs=d.subjects.filter(function(s){ return s.formationId===f.id; }), ids={}; subs.forEach(function(s){ ids[s.id]=1; });
    var nm=d.materials.filter(function(m){ return ids[m.subjectId]; }).length;
    return '<article class="card subj"><div class="head"><div class="ava '+AVA[i%3]+'">'+esc(f.name.charAt(0).toUpperCase())+'</div><div style="min-width:0"><div class="name">'+esc(f.name)+'</div><div class="meta"><span class="chip lilac">'+kindLabel(f.kind)+'</span> '+perLabel(f.period,f.kind)+' atual</div></div>'+
      '<div style="display:flex"><button type="button" class="icon-btn" data-act="editFormation" data-id="'+f.id+'" aria-label="Editar '+esc(f.name)+'">'+ic('edit',17)+'</button><button type="button" class="icon-btn del" data-act="delFormation" data-id="'+f.id+'" aria-label="Excluir '+esc(f.name)+'">'+ic('trash',17)+'</button></div></div>'+
      '<div class="meta">'+plural(subs.length,'disciplina','disciplinas')+' · '+plural(nm,'material','materiais')+'</div>'+
      '<div class="actions"><button type="button" class="btn btn-sm btn-primary" data-act="formationSubjects" data-id="'+f.id+'">Ver disciplinas</button><button type="button" class="btn btn-sm" data-act="newSubject" data-fid="'+f.id+'">'+ic('plus',15)+' Adicionar disciplina</button></div></article>';
  }).join('')+'</div>';
  return out;
}

/* disciplinas */
function subjectCard(s,i){
  var st=subjStats(s.id);
  return '<article class="card subj"><div class="head"><div class="ava '+AVA[i%3]+'">'+esc(s.name.charAt(0).toUpperCase())+'</div><div style="min-width:0"><div class="name">'+esc(s.name)+'</div><div class="meta">'+plural(st.total,'material','materiais')+' · '+st.done+' estudado'+(st.done===1?'':'s')+'</div></div>'+
    '<div style="display:flex"><button type="button" class="icon-btn" data-act="editSubject" data-id="'+s.id+'" aria-label="Editar '+esc(s.name)+'">'+ic('edit',17)+'</button><button type="button" class="icon-btn del" data-act="delSubject" data-id="'+s.id+'" aria-label="Excluir '+esc(s.name)+'">'+ic('trash',17)+'</button></div></div>'+
    (s.desc?'<p class="sdesc">'+esc(s.desc)+'</p>':'')+
    '<div class="progress" role="progressbar" aria-valuenow="'+st.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso"><i style="width:'+st.pct+'%"></i></div>'+
    '<button type="button" class="btn btn-sm" data-act="openSubject" data-id="'+s.id+'">Acessar materiais</button></article>';
}
function pgSubjects(){
  var d=S.data, one=S.formationId?fm(S.formationId):null, forms=one?[one]:d.formations;
  var out=head('Minhas Disciplinas',scopeText()||'Disciplinas de cada formação, organizadas por período.',d.formations.length?'<button type="button" class="btn btn-primary" data-act="newSubject">'+ic('plus',16)+' Nova disciplina</button>':'');
  if(!d.formations.length) return out+noFormationBox();
  var k=0;
  forms.forEach(function(f){
    var list=d.subjects.filter(function(s){ return s.formationId===f.id; });
    out+='<section class="fsec"><div class="fhead"><div><h2>'+esc(f.name)+'</h2><div class="muted"><span class="chip lilac">'+kindLabel(f.kind)+'</span> '+perLabel(f.period,f.kind)+' atual</div></div><button type="button" class="btn btn-sm btn-primary" data-act="newSubject" data-fid="'+f.id+'">'+ic('plus',16)+' Adicionar disciplina</button></div>';
    if(!list.length) out+=emptyBox('<strong>Nenhuma disciplina nesta formação.</strong><br>Cadastre as disciplinas que você está cursando.','');
    else {
      var periods=[]; list.forEach(function(s){ if(periods.indexOf(s.period)<0) periods.push(s.period); }); periods.sort(function(a,b){ return a-b; });
      periods.forEach(function(p){
        var g=list.filter(function(s){ return s.period===p; }).sort(function(a,b){ return norm(a.name).localeCompare(norm(b.name)); });
        out+='<div class="sem"><h3>'+perLabel(p,f.kind)+'</h3><div class="cards">'+g.map(function(s){ return subjectCard(s,k++); }).join('')+'</div></div>';
      });
    }
    out+='</section>';
  });
  return out;
}
function pgSubject(){
  var s=subj(S.subjectId); if(!s){ S.page='subjects'; return pgSubjects(); }
  var f=fm(s.formationId);
  var list=S.data.materials.filter(function(m){ return m.subjectId===s.id; }).sort(function(a,b){ return b.created-a.created; });
  var st=subjStats(s.id);
  var out='<div><button type="button" class="btn btn-sm" data-act="go" data-page="subjects">'+ic('back',16)+' Disciplinas</button></div>';
  out+=head(esc(s.name),(f?'<span class="chip gray">'+esc(f.name)+'</span> ':'')+'<span class="chip lilac">'+perLabel(s.period,f?f.kind:'graduacao')+'</span> &nbsp;'+plural(st.total,'material','materiais')+' · '+st.pct+'% estudado','<button type="button" class="btn" data-act="editSubject" data-id="'+s.id+'">'+ic('edit',16)+' Editar</button><button type="button" class="btn btn-primary" data-act="newMaterial" data-sid="'+s.id+'">'+ic('plus',16)+' Novo material</button>');
  if(s.desc) out+='<p class="muted" style="overflow-wrap:anywhere">'+esc(s.desc)+'</p>';
  out+='<div class="progress" aria-hidden="true"><i style="width:'+st.pct+'%"></i></div>';
  out+=list.length?'<div class="list">'+list.map(function(m){ return materialCard(m,true); }).join('')+'</div>':emptyBox('<strong>Esta disciplina ainda não tem materiais.</strong>','<button type="button" class="btn btn-primary" data-act="newMaterial" data-sid="'+s.id+'">'+ic('plus',16)+' Adicionar material</button>');
  return out;
}

/* materiais */
function materialCard(m,hideSubject){
  var s=subj(m.subjectId), f=s?fm(s.formationId):null;
  var extra='<button type="button" class="btn btn-sm" data-act="viewMaterial" data-id="'+m.id+'">'+ic('eye',16)+' Visualizar material</button>';
  if(m.url) extra+='<a href="'+esc(m.url)+'" target="_blank" rel="noopener noreferrer">'+ic('link',14)+' Abrir link</a>';
  if(m.file) extra+='<span class="muted">'+ic('clip',14)+' '+esc(m.file.name)+' · '+fmtSize(m.file.size)+'</span>';
  var rc=remindChip(m); if(rc) extra+=rc;
  var showF=f&&S.data.formations.length>1&&!S.formationId&&!hideSubject;
  return '<article class="mat'+(m.done?' is-done':'')+'"><label class="chk" title="Marcar como estudado"><input type="checkbox" data-change="toggleDone" data-id="'+m.id+'"'+(m.done?' checked':'')+'><span class="sr">Estudado: '+esc(m.title)+'</span><span class="box">'+ic('check',14)+'</span></label>'+
    '<div class="mat-main" data-act="viewMaterial" data-id="'+m.id+'"><div class="row1"><span class="chip lilac">'+typeLabel(m.type)+'</span>'+(hideSubject||!s?'':'<span class="chip blue">'+esc(s.name)+'</span>')+(showF?'<span class="chip gray">'+esc(f.name)+'</span>':'')+(m.done?'<span class="chip green">Estudado</span>':'')+'</div><div class="mt"><button type="button" class="mt-btn" data-act="viewMaterial" data-id="'+m.id+'">'+esc(m.title)+'</button></div>'+(m.desc?'<div class="desc">'+esc(m.desc)+'</div>':'')+'<div class="extra">'+extra+'</div></div>'+
    '<div class="tools"><button type="button" class="icon-btn" data-act="editMaterial" data-id="'+m.id+'" aria-label="Editar '+esc(m.title)+'">'+ic('edit',17)+'</button><button type="button" class="icon-btn del" data-act="delMaterial" data-id="'+m.id+'" aria-label="Excluir '+esc(m.title)+'">'+ic('trash',17)+'</button></div></article>';
}
function filterMaterials(){
  var toks=norm(S.q).split(/\s+/).filter(Boolean);
  return scopedMaterials().filter(function(m){
    if(S.fSubject&&m.subjectId!==S.fSubject) return false;
    if(S.fType&&m.type!==S.fType) return false;
    var s=subj(m.subjectId), f=s?fm(s.formationId):null;
    var hay=norm(m.title+' '+(s?s.name:'')+' '+(f?f.name:'')+' '+m.desc+' '+typeLabel(m.type));
    return toks.every(function(t){ return hay.indexOf(t)>=0; });
  }).sort(function(a,b){ return b.created-a.created; });
}
function resultsHtml(list){
  if(!S.data.materials.length) return emptyBox('<strong>Você ainda não cadastrou materiais.</strong>','<button type="button" class="btn btn-primary" data-act="newMaterial">'+ic('plus',16)+' Novo material</button>');
  if(!list.length) return emptyBox('<strong>Nada encontrado.</strong><br>Tente outro termo ou limpe os filtros.','<button type="button" class="btn btn-sm" data-act="clearFilters">Limpar filtros</button>');
  return '<div class="list">'+list.map(function(m){ return materialCard(m); }).join('')+'</div>';
}
function subjOptions(sel,allowNone,noneLabel,list){
  list=(list||S.data.subjects).slice().sort(function(a,b){ return norm(a.name).localeCompare(norm(b.name)); });
  var o=allowNone?'<option value="">'+(noneLabel||'Sem disciplina')+'</option>':'';
  function opt(s){ return '<option value="'+s.id+'"'+(sel===s.id?' selected':'')+'>'+esc(s.name)+'</option>'; }
  if(S.data.formations.length<2||S.formationId){ list.forEach(function(s){ o+=opt(s); }); return o; }
  S.data.formations.forEach(function(f){
    var g=list.filter(function(s){ return s.formationId===f.id; });
    if(g.length) o+='<optgroup label="'+esc(f.name)+'">'+g.map(opt).join('')+'</optgroup>';
  });
  return o;
}
function pgMaterials(){
  if(!S.data.formations.length) return head('Materiais','Busque pelo nome do material ou da disciplina.')+noFormationBox();
  var list=filterMaterials();
  return head('Materiais','Busque pelo nome do material ou da disciplina.'+(scopeText()?' <span class="chip lilac">'+scopeText()+'</span>':''),'<button type="button" class="btn btn-primary" data-act="newMaterial">'+ic('plus',16)+' Novo material</button>')+
  '<div class="toolbar"><div class="field"><label class="sr" for="q">Buscar</label><input class="input" id="q" type="search" placeholder="Buscar por material ou disciplina" value="'+esc(S.q)+'" autocomplete="off"></div>'+
  '<div class="field"><label class="sr" for="fSubject">Disciplina</label><select class="input" id="fSubject"><option value="">Todas as disciplinas</option>'+subjOptions(S.fSubject,false,'',scopedSubjects())+'</select></div>'+
  '<div class="field"><label class="sr" for="fType">Tipo</label><select class="input" id="fType"><option value="">Todos os tipos</option>'+TYPES.map(function(t){ return '<option value="'+t[0]+'"'+(S.fType===t[0]?' selected':'')+'>'+t[1]+'</option>'; }).join('')+'</select></div></div>'+
  '<p class="muted" id="count" aria-live="polite">'+plural(list.length,'material encontrado','materiais encontrados')+'</p><div id="results">'+resultsHtml(list)+'</div>';
}
function updateResults(){
  var r=$('#results'); if(!r) return;
  var list=filterMaterials(); r.innerHTML=resultsHtml(list);
  $('#count').textContent=plural(list.length,'material encontrado','materiais encontrados');
}

/* visualização de material */
var pdfPromise=null;
function loadPdfJs(){
  if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if(pdfPromise) return pdfPromise;
  pdfPromise=new Promise(function(res,rej){
    var s=document.createElement('script'); s.src=PDFJS;
    var t=setTimeout(function(){ pdfPromise=null; rej(new Error('timeout')); },20000);
    s.onload=function(){ clearTimeout(t); if(window.pdfjsLib){ try{ window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFWORKER; }catch(e){} res(window.pdfjsLib); } else { pdfPromise=null; rej(new Error('pdfjs')); } };
    s.onerror=function(){ clearTimeout(t); pdfPromise=null; rej(new Error('load')); };
    document.head.appendChild(s);
  });
  return pdfPromise;
}
function renderPdfPage(doc,p,box){
  return doc.getPage(p).then(function(page){
    if(!box.isConnected) return;
    var vp=page.getViewport({scale:1}), w=Math.max(280,box.clientWidth-24||600);
    var scale=Math.min(2,w/vp.width)*Math.min(2,window.devicePixelRatio||1);
    var v=page.getViewport({scale:scale}), cv=document.createElement('canvas');
    cv.width=Math.floor(v.width); cv.height=Math.floor(v.height); cv.setAttribute('aria-label','Página '+p);
    box.appendChild(cv);
    return page.render({canvasContext:cv.getContext('2d'),viewport:v}).promise;
  });
}
function renderPdf(blob,box){
  loadPdfJs().then(function(lib){ return blobBuf(blob).then(function(buf){ return lib.getDocument({data:buf}).promise; }); }).then(function(doc){
    var n=Math.min(doc.numPages,PDF_MAX_PAGES); box.innerHTML='';
    var chain=Promise.resolve();
    for(var p=1;p<=n;p++) (function(pp){ chain=chain.then(function(){ return renderPdfPage(doc,pp,box); }); })(p);
    return chain.then(function(){ if(doc.numPages>n&&box.isConnected){ var m=document.createElement('p'); m.className='hint'; m.textContent='Mostrando as primeiras '+n+' páginas de '+doc.numPages+'. Use “Abrir em outra aba” para ver o documento inteiro.'; box.appendChild(m); } });
  }).catch(function(){ if(box.isConnected) box.innerHTML='<div class="alert warn">Não foi possível exibir o PDF dentro da plataforma neste ambiente. Use “Abrir em outra aba”.</div>'; });
}
function viewMaterial(m){
  if(!m.file&&m.url&&m.type==='link'){
    var w=null; try{ w=window.open(m.url,'_blank'); }catch(e){}
    if(w){ try{ w.opener=null; }catch(e){} toast('Link aberto em outra aba.'); return; }
  }
  openViewer(m);
}
function openViewer(m){
  var s=subj(m.subjectId), f=s?fm(s.formationId):null;
  var meta='<div class="vmeta"><span class="chip lilac">'+typeLabel(m.type)+'</span>'+(s?'<span class="chip blue">'+esc(s.name)+'</span>':'')+(f?'<span class="chip gray">'+esc(f.name)+'</span>':'')+(m.done?'<span class="chip green">Estudado</span>':'')+'</div>';
  var urlBlock=m.url?'<div><a class="btn btn-primary" href="'+esc(m.url)+'" target="_blank" rel="noopener noreferrer">'+ic('link',16)+' Abrir link</a><p class="vurl muted" style="margin-top:6px">'+esc(m.url)+'</p></div>':'';
  var desc=m.desc?'<div><p class="lbl">Descrição</p><p class="vdesc">'+esc(m.desc)+'</p></div>':'<p class="muted">Este material não tem descrição.</p>';
  openModal(m.title,meta+'<div id="vbody" class="viewer">'+(m.file?'<p class="muted">Carregando arquivo…</p>':'')+'</div>'+urlBlock+desc+'<div class="foot3"><button type="button" class="btn" data-act="editMaterial" data-id="'+m.id+'">'+ic('edit',16)+' Editar</button><button type="button" class="btn btn-primary" data-act="closeModal">Fechar</button></div>',true);
  S.viewId=m.id;
  if(!m.file) return;
  getFile(m).then(function(blob){
    var body=$('#vbody'); if(!body||S.viewId!==m.id) return;
    if(!blob){
      body.innerHTML=S.demo?'<div class="alert warn">Este é só um registro de exemplo: o arquivo <strong>'+esc(m.file.name)+'</strong> não existe de verdade. Na conta real, você anexa o seu arquivo e visualiza aqui.</div>':'<div class="alert warn">Não foi possível carregar o arquivo <strong>'+esc(m.file.name)+'</strong> agora. Verifique sua conexão e tente de novo. Se o problema continuar, edite o material e anexe o arquivo outra vez.</div>';
      return;
    }
    var url=URL.createObjectURL(blob); curUrls.push(url);
    var kind=fileKind(m.file);
    var openTab='<div><a class="btn btn-sm" href="'+esc(url)+'" target="_blank" rel="noopener">Abrir em outra aba</a></div>';
    var note='<p class="hint">'+(S.demo?'Na demonstração o arquivo existe só nesta página. ':'')+'Seu arquivo fica guardado com segurança na sua conta e só você tem acesso.</p>';
    if(kind==='image') body.innerHTML='<img src="'+esc(url)+'" alt="'+esc(m.title)+'">'+openTab+note;
    else if(kind==='pdf'){ body.innerHTML='<div class="pdfwrap" id="pdfwrap"><p class="muted">Carregando PDF…</p></div>'+openTab+note; renderPdf(blob,$('#pdfwrap')); }
    else body.innerHTML='<div class="alert warn">Este tipo de arquivo ('+esc(m.file.name)+') não tem pré-visualização aqui. Use “Abrir em outra aba” para baixar.</div>'+openTab+note;
  });
}

/* resumos */
function pgSummaries(){
  var d=S.data, out=head('Resumos','Guarde seus resumos junto das disciplinas.','<button type="button" class="btn btn-primary" data-act="newSummary">'+ic('plus',16)+' Novo resumo</button>');
  var list=d.summaries.filter(inScopeItem);
  if(!list.length) return out+emptyBox('<strong>Nenhum resumo por aqui.</strong>','<button type="button" class="btn btn-primary" data-act="newSummary">'+ic('plus',16)+' Novo resumo</button>');
  out+='<div class="list">'+list.sort(function(a,b){ return b.created-a.created; }).map(function(r){
    return '<details class="sum"><summary>'+ic('note',17)+'<span>'+esc(r.title)+'</span>'+(r.subjectId?'<span class="chip blue">'+esc(subjName(r.subjectId))+'</span>':'')+'</summary><div class="body">'+esc(r.text)+'</div><div class="foot2"><span class="hint">Criado em '+fmtDate(isoDay(new Date(r.created)))+'</span><span><button type="button" class="icon-btn" data-act="editSummary" data-id="'+r.id+'" aria-label="Editar resumo">'+ic('edit',17)+'</button><button type="button" class="icon-btn del" data-act="delSummary" data-id="'+r.id+'" aria-label="Excluir resumo">'+ic('trash',17)+'</button></span></div></details>';
  }).join('')+'</div>';
  return out;
}

/* flashcards */
function pgFlashcards(){
  var d=S.data;
  if(S.study) return studyView();
  var list=d.flashcards.filter(function(c){ return inScopeItem(c)&&(!S.fcSubject||c.subjectId===S.fcSubject); });
  var known=list.filter(function(c){ return c.known; }).length;
  var out=head('Flashcards','Crie cartões e revise virando um por vez.','<button type="button" class="btn" data-act="newCard">'+ic('plus',16)+' Novo flashcard</button><button type="button" class="btn btn-primary" data-act="startStudy"'+(list.length?'':' disabled')+'>Estudar</button>');
  out+='<div class="alert warn">Os cartões são criados por você. A plataforma não gera flashcards com inteligência artificial.</div>';
  out+='<div class="toolbar" style="grid-template-columns:minmax(0,1fr) auto;align-items:center"><div class="field"><label class="sr" for="fcSubject">Disciplina</label><select class="input" id="fcSubject" data-change="fcFilter"><option value="">Todas as disciplinas</option>'+subjOptions(S.fcSubject,false,'',scopedSubjects())+'</select></div><span class="chip green tnum">'+known+' de '+list.length+' dominados</span></div>';
  if(!list.length) return out+emptyBox('<strong>Nenhum flashcard por aqui.</strong>','<button type="button" class="btn btn-primary" data-act="newCard">'+ic('plus',16)+' Novo flashcard</button>');
  out+='<div class="list">'+list.map(function(c){
    return '<div class="fc"><div style="min-width:0"><div class="q">'+esc(c.front)+'</div><div class="a">'+esc(c.back)+'</div><div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">'+(c.subjectId?'<span class="chip blue">'+esc(subjName(c.subjectId))+'</span>':'')+(c.known?'<span class="chip green">Dominado</span>':'')+'</div></div><div style="display:flex"><button type="button" class="icon-btn" data-act="editCard" data-id="'+c.id+'" aria-label="Editar flashcard">'+ic('edit',17)+'</button><button type="button" class="icon-btn del" data-act="delCard" data-id="'+c.id+'" aria-label="Excluir flashcard">'+ic('trash',17)+'</button></div></div>';
  }).join('')+'</div>';
  return out;
}
function studyView(){
  var st=S.study, total=st.ids.length;
  if(st.i>=total){
    var kn=st.ids.filter(function(id){ var c=byId(S.data.flashcards,id); return c&&c.known; }).length;
    return head('Sessão concluída','Você revisou '+plural(total,'cartão','cartões')+'.')+'<div class="card" style="text-align:center;display:grid;gap:14px;justify-items:center"><p><strong class="tnum">'+kn+' de '+total+'</strong> dominados nesta sessão.</p><div class="actions" style="justify-content:center"><button type="button" class="btn btn-primary" data-act="startStudy">Estudar de novo</button><button type="button" class="btn" data-act="endStudy">Voltar aos cartões</button></div></div>';
  }
  var c=byId(S.data.flashcards,st.ids[st.i]);
  return head('Estudar flashcards','Cartão '+(st.i+1)+' de '+total,'<button type="button" class="btn btn-sm" data-act="endStudy">Encerrar</button>')+
  '<div class="progress" aria-hidden="true"><i style="width:'+Math.round(st.i*100/total)+'%"></i></div>'+
  '<div class="study"><button type="button" class="flip'+(st.flip?' back':'')+'" data-act="flip" aria-label="Virar cartão"><span><small>'+(st.flip?'Resposta':'Pergunta')+'</small>'+esc(st.flip?c.back:c.front)+'</span></button>'+
  (st.flip?'<div class="actions"><button type="button" class="btn" data-act="rate" data-k="0">Revisar de novo</button><button type="button" class="btn btn-primary" data-act="rate" data-k="1">'+ic('check',16)+' Já sei</button></div>':'<p class="muted">Toque no cartão para ver a resposta.</p>')+'</div>';
}

/* revisão (questões) */
function pgReview(){
  var d=S.data;
  if(S.quiz) return quizView();
  var list=d.questions.filter(function(q){ return inScopeItem(q)&&(!S.qzSubject||q.subjectId===S.qzSubject); });
  var out=head('Revisão','Questões de múltipla escolha para testar o que você estudou.','<button type="button" class="btn" data-act="newQuestion">'+ic('plus',16)+' Nova questão</button><button type="button" class="btn btn-primary" data-act="startQuiz"'+(list.length?'':' disabled')+'>Iniciar revisão</button>');
  out+='<div class="alert warn">As questões são cadastradas por você. A plataforma não gera questões com inteligência artificial.</div>';
  out+='<div class="field" style="max-width:360px"><label class="sr" for="qzSubject">Disciplina</label><select class="input" id="qzSubject" data-change="qzFilter"><option value="">Todas as disciplinas</option>'+subjOptions(S.qzSubject,false,'',scopedSubjects())+'</select></div>';
  if(!list.length) return out+emptyBox('<strong>Nenhuma questão cadastrada.</strong>','<button type="button" class="btn btn-primary" data-act="newQuestion">'+ic('plus',16)+' Nova questão</button>');
  out+='<div class="list">'+list.map(function(q){
    return '<div class="fc"><div style="min-width:0"><div class="q">'+esc(q.text)+'</div><div class="a">'+plural(q.options.length,'alternativa','alternativas')+' · gabarito: '+'ABCD'.charAt(q.correct)+'</div>'+(q.subjectId?'<div style="margin-top:8px"><span class="chip blue">'+esc(subjName(q.subjectId))+'</span></div>':'')+'</div><div style="display:flex"><button type="button" class="icon-btn" data-act="editQuestion" data-id="'+q.id+'" aria-label="Editar questão">'+ic('edit',17)+'</button><button type="button" class="icon-btn del" data-act="delQuestion" data-id="'+q.id+'" aria-label="Excluir questão">'+ic('trash',17)+'</button></div></div>';
  }).join('')+'</div>';
  return out;
}
function quizView(){
  var z=S.quiz, total=z.ids.length;
  if(z.i>=total) return head('Revisão concluída','Você acertou '+z.score+' de '+total+'.')+'<div class="card" style="text-align:center;display:grid;gap:14px;justify-items:center"><div class="stat" style="border:0"><span class="n tnum">'+Math.round(z.score*100/total)+'%</span><span class="l">de acertos</span></div><div class="actions" style="justify-content:center"><button type="button" class="btn btn-primary" data-act="startQuiz">Refazer</button><button type="button" class="btn" data-act="endQuiz">Voltar às questões</button></div></div>';
  var q=byId(S.data.questions,z.ids[z.i]);
  var opts=q.options.map(function(o,idx){
    var cls='opt'; if(z.picked!==null){ if(idx===q.correct) cls+=' right'; else if(idx===z.picked) cls+=' wrong'; }
    return '<button type="button" class="'+cls+'" data-act="pick" data-i="'+idx+'"'+(z.picked!==null?' disabled':'')+'><span class="k">'+'ABCD'.charAt(idx)+'</span><span>'+esc(o)+'</span></button>';
  }).join('');
  var fb=z.picked===null?'':'<div class="alert '+(z.picked===q.correct?'ok':'bad')+'" role="status">'+(z.picked===q.correct?'Resposta correta.':'Resposta incorreta. O gabarito é a alternativa '+'ABCD'.charAt(q.correct)+'.')+'</div>';
  return head('Revisão','Questão '+(z.i+1)+' de '+total,'<button type="button" class="btn btn-sm" data-act="endQuiz">Encerrar</button>')+
  '<div class="progress" aria-hidden="true"><i style="width:'+Math.round(z.i*100/total)+'%"></i></div><div class="card" style="display:grid;gap:14px"><h2 style="margin:0;font-size:19px;overflow-wrap:anywhere">'+esc(q.text)+'</h2><div class="opts">'+opts+'</div>'+fb+(z.picked!==null?'<div><button type="button" class="btn btn-primary" data-act="nextQ">'+(z.i+1>=total?'Ver resultado':'Próxima')+'</button></div>':'')+'</div>';
}

/* orientações */
function pgGuide(){
  return head('Orientações','Um padrão simples para manter tudo fácil de achar.')+'<div class="guide">'+
  '<div class="card"><h2>Como organizar seus materiais</h2><ol class="steps">'+
  '<li><div><strong>Cadastre sua formação.</strong><p class="muted">Em Minhas Formações, informe o curso, o tipo (graduação, técnico, pós-graduação ou outro) e o período atual. Se você cursa duas coisas ao mesmo tempo, cadastre as duas.</p></div></li>'+
  '<li><div><strong>Cadastre as disciplinas dentro da formação.</strong><p class="muted">Use o botão “Adicionar disciplina” da formação e o nome oficial da disciplina, para evitar duplicatas. Assim, matérias de cursos diferentes não se misturam.</p></div></li>'+
  '<li><div><strong>Adicione cada material dentro da disciplina certa.</strong><p class="muted">Escolha o tipo (PDF, slides, anotações, exercícios, imagem, link ou outro) para filtrar depois.</p></div></li>'+
  '<li><div><strong>Padronize os títulos.</strong><p class="muted">Use o formato <code>Tipo – assunto</code>, como “Slides – Distribuição normal” ou “Lista 2 – Vetores e ponteiros”.</p></div></li>'+
  '<li><div><strong>Use a descrição para o que o título não diz.</strong><p class="muted">Capítulos, páginas, prazo de entrega ou onde o conteúdo cai na prova.</p></div></li>'+
  '<li><div><strong>Marque o que já estudou e defina lembretes.</strong><p class="muted">A marcação é independente da visualização. O progresso aparece no Painel e os lembretes ajudam a não deixar revisões para a véspera.</p></div></li></ol></div>'+
  '<div class="card"><h2>Do problema à solução</h2><p class="muted" style="margin-bottom:10px">Exemplo de como cada recurso responde a uma dificuldade comum. Ajuste à análise do seu projeto.</p><div class="tbl"><table><thead><tr><th>Dificuldade</th><th>Recurso do OrganizaAí</th></tr></thead><tbody>'+
  '<tr><td>Materiais espalhados em vários lugares</td><td>Cadastro único por formação, disciplina e período</td></tr>'+
  '<tr><td>Tempo perdido procurando o arquivo</td><td>Pesquisa por material ou disciplina, com filtros</td></tr>'+
  '<tr><td>Nomes e formatos diferentes a cada semestre</td><td>Tipos fixos e padrão de títulos sugerido</td></tr>'+
  '<tr><td>Revisões esquecidas</td><td>Marcação de estudado, progresso e lembretes</td></tr></tbody></table></div></div>'+
  '<div class="card"><h2>Seus dados e sua privacidade</h2><p class="muted">Tudo o que você cadastra fica salvo na sua conta e aparece em qualquer aparelho em que você entrar. Só você acessa o seu conteúdo, e os arquivos anexados ficam em área privada (limite de 25 MB por arquivo). Em Minha conta você pode alterar a senha, exportar seus dados e excluir a conta. Flashcards, resumos e questões são criados manualmente: a plataforma não usa inteligência artificial.</p></div></div>';
}

/* minha conta */
function pgAccount(){
  var d=S.data, u=S.user, out=head('Minha conta','Seus dados de acesso, privacidade e segurança.');
  out+='<div class="guide"><div class="card"><h2>Dados de acesso</h2><dl class="kv"><div><dt>Nome de usuário</dt><dd>'+esc(u.username)+'</dd></div><div><dt>E-mail</dt><dd>'+(u.email?esc(u.email):'—')+'</dd></div><div><dt>Seu conteúdo</dt><dd>'+plural(d.formations.length,'formação','formações')+' · '+plural(d.subjects.length,'disciplina','disciplinas')+' · '+plural(d.materials.length,'material','materiais')+'</dd></div></dl></div>';
  if(S.demo){
    out+='<div class="card"><h2>Disponível com uma conta</h2><p class="muted">Alterar senha, exportar seus dados e excluir a conta ficam disponíveis depois de criar uma conta.</p><div style="margin-top:12px"><button type="button" class="btn btn-primary" data-act="toRegister">Criar conta</button></div></div>';
  } else {
    out+='<div class="card"><h2>Alterar senha</h2><form class="form-grid" data-form="changepw" novalidate style="max-width:420px"><div class="alert bad form-alert" role="alert" hidden></div>'+
      '<div class="field"><label for="npw">Nova senha</label><input class="input" id="npw" name="password" type="password" autocomplete="new-password"><p class="hint">'+pwHint()+'</p><p class="err" data-err="password" hidden></p></div>'+
      '<div class="field"><label for="npw2">Confirmar nova senha</label><input class="input" id="npw2" name="confirm" type="password" autocomplete="new-password"><p class="err" data-err="confirm" hidden></p></div>'+
      '<div><button type="submit" class="btn btn-primary">Alterar senha</button></div></form></div>';
    out+='<div class="card"><h2>Seus dados e privacidade</h2><p class="muted" style="margin-bottom:12px">Você é dono do que cadastra. Pode levar uma cópia dos seus dados ou apagar tudo quando quiser.</p>'+
      '<div class="actions"><button type="button" class="btn" data-act="exportData">'+ic('download',16)+' Exportar meus dados</button><button type="button" class="btn" data-act="privacy">Política de privacidade</button><button type="button" class="btn" data-act="terms">Termos de uso</button></div></div>'+
      '<div class="card danger-zone"><h2>Excluir conta</h2><p class="muted" style="margin-bottom:12px">Apaga a conta e todo o conteúdo, inclusive os arquivos anexados. Não dá para desfazer.</p><button type="button" class="btn btn-danger" data-act="deleteAccount">'+ic('trash',16)+' Excluir minha conta</button></div>';
  }
  out+=installCard();
  return out+'</div>';
}
function isStandalone(){ return (window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true; }
function installCard(){
  if(isStandalone()) return '<div class="card"><h2>Aplicativo instalado</h2><p class="muted">Você está usando o OrganizaAí como aplicativo.</p></div>';
  var ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  var how=S.installEv?'<div style="margin-top:12px"><button type="button" class="btn btn-primary" data-act="install">'+ic('download',16)+' Instalar aplicativo</button></div>':
    '<p class="hint" style="margin-top:8px">'+(ios?'No iPhone/iPad: toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.':'No navegador, abra o menu e escolha <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.')+'</p>';
  return '<div class="card"><h2>Instalar no celular ou computador</h2><p class="muted">Instale o OrganizaAí para abrir como um aplicativo, com ícone próprio e tela cheia.</p>'+how+'</div>';
}

/* ---------- formulários (modais) ---------- */
function formationOptions(sel){ return S.data.formations.map(function(f){ return '<option value="'+f.id+'"'+(sel===f.id?' selected':'')+'>'+esc(f.name)+' · '+kindLabel(f.kind)+'</option>'; }).join(''); }
function openFormationForm(f){
  var kind=f?f.kind:'graduacao';
  openModal(f?'Editar formação':'Nova formação','<form class="form-grid" data-form="formation" novalidate><input type="hidden" name="id" value="'+(f?f.id:'')+'"><div class="alert bad form-alert" role="alert" hidden></div>'+
  '<div class="field"><label for="fname">Nome do curso</label><input class="input" id="fname" name="name" maxlength="80" placeholder="Ex.: Técnico em Informática" value="'+esc(f?f.name:'')+'"><p class="err" data-err="name" hidden></p></div>'+
  '<div class="two"><div class="field"><label for="fkind">Tipo de formação</label><select class="input" id="fkind" name="kind">'+kindOptions(kind)+'</select><p class="err" data-err="kind" hidden></p></div>'+
  '<div class="field"><label for="fperiod">Período atual</label><select class="input" id="fperiod" name="period">'+periodOptions(kind,f?f.period:1)+'</select><p class="err" data-err="period" hidden></p></div></div>'+
  '<div class="foot3"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button type="submit" class="btn btn-primary">'+(f?'Salvar':'Cadastrar')+'</button></div></form>');
}
function openSubjectForm(s,fid){
  var d=S.data;
  if(!d.formations.length){ toast('Cadastre uma formação antes de adicionar disciplinas.',true); openFormationForm(null); return; }
  var cur=s?s.formationId:(fid||S.formationId||(d.formations.length===1?d.formations[0].id:''));
  var f=fm(cur), kind=f?f.kind:'graduacao', per=s?s.period:(f?f.period:1);
  var fsel=d.formations.length>1?'<div class="field"><label for="sformation">Formação</label><select class="input" id="sformation" name="formation"><option value="">Selecione…</option>'+formationOptions(cur)+'</select><p class="err" data-err="formation" hidden></p></div>':'<input type="hidden" name="formation" value="'+d.formations[0].id+'">';
  openModal(s?'Editar disciplina':'Nova disciplina','<form class="form-grid" data-form="subject" novalidate><input type="hidden" name="id" value="'+(s?s.id:'')+'"><div class="alert bad form-alert" role="alert" hidden></div>'+fsel+
  '<div class="field"><label for="sname">Nome da disciplina</label><input class="input" id="sname" name="name" maxlength="60" value="'+esc(s?s.name:'')+'"><p class="err" data-err="name" hidden></p></div>'+
  '<div class="field"><label for="speriod">Período</label><select class="input" id="speriod" name="period">'+periodOptions(kind,per)+'</select><p class="err" data-err="period" hidden></p></div>'+
  '<div class="field"><label for="sdesc">Descrição (opcional)</label><textarea class="input" id="sdesc" name="desc" maxlength="300" style="min-height:72px">'+esc(s?s.desc:'')+'</textarea></div>'+
  '<div class="foot3"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button type="submit" class="btn btn-primary">'+(s?'Salvar':'Cadastrar')+'</button></div></form>');
}
function openMaterialForm(m,sid){
  if(!S.data.formations.length){ toast('Cadastre uma formação antes de adicionar materiais.',true); openFormationForm(null); return; }
  if(!S.data.subjects.length){ toast('Cadastre uma disciplina antes de adicionar materiais.',true); openSubjectForm(null); return; }
  var types=TYPES.map(function(t){ return '<option value="'+t[0]+'"'+((m?m.type:'pdf')===t[0]?' selected':'')+'>'+t[1]+'</option>'; }).join('');
  var cur=m?m.subjectId:(sid||(S.fSubject&&subj(S.fSubject)&&inScopeSub(subj(S.fSubject))?S.fSubject:''));
  openModal(m?'Editar material':'Novo material','<form class="form-grid" data-form="material" novalidate><input type="hidden" name="id" value="'+(m?m.id:'')+'"><div class="alert bad form-alert" role="alert" hidden></div>'+
  '<div class="field"><label for="mtitle">Título</label><input class="input" id="mtitle" name="title" maxlength="100" placeholder="Ex.: Slides – Distribuição normal" value="'+esc(m?m.title:'')+'"><p class="err" data-err="title" hidden></p></div>'+
  '<div class="two"><div class="field"><label for="msubject">Disciplina</label><select class="input" id="msubject" name="subject"><option value="">Selecione…</option>'+subjOptions(cur,false,'',S.formationId&&!m?scopedSubjects():S.data.subjects)+'</select><p class="err" data-err="subject" hidden></p></div>'+
  '<div class="field"><label for="mtype">Tipo</label><select class="input" id="mtype" name="type">'+types+'</select></div></div>'+
  '<div class="field"><label for="mdesc">Descrição (opcional)</label><textarea class="input" id="mdesc" name="desc" maxlength="500">'+esc(m?m.desc:'')+'</textarea></div>'+
  '<div class="field"><label for="murl">Link (obrigatório para o tipo Link)</label><input class="input" id="murl" name="url" type="url" placeholder="https://" value="'+esc(m?m.url:'')+'"><p class="err" data-err="url" hidden></p></div>'+
  '<div class="field"><label for="mfile">Anexo (opcional)</label><input class="input" id="mfile" name="file" type="file">'+(m&&m.file?'<p class="hint">Anexo atual: '+esc(m.file.name)+' ('+fmtSize(m.file.size)+'). Escolher outro arquivo substitui o atual.</p><label class="check"><input type="checkbox" name="rmfile"> Remover anexo atual</label>':'')+'<p class="err" data-err="file" hidden></p><p class="hint">O arquivo fica guardado com segurança na sua conta, em área privada. Limite de 25 MB. Aceitos: PDF, imagens, Word, PowerPoint, Excel, texto e ZIP. PDFs e imagens podem ser visualizados dentro da plataforma.'+(S.demo?' Na demonstração o arquivo não é salvo.':'')+'</p></div>'+
  '<div class="field"><label for="mremind">Lembrete de revisão (opcional)</label><input class="input" id="mremind" name="remind" type="date" value="'+esc(m?m.remind:'')+'"></div>'+
  '<div class="foot3"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button type="submit" class="btn btn-primary">'+(m?'Salvar':'Cadastrar')+'</button></div></form>');
}
function openSummaryForm(r){
  openModal(r?'Editar resumo':'Novo resumo','<form class="form-grid" data-form="summary" novalidate><input type="hidden" name="id" value="'+(r?r.id:'')+'"><div class="alert bad form-alert" role="alert" hidden></div>'+
  '<div class="field"><label for="rtitle">Título</label><input class="input" id="rtitle" name="title" maxlength="100" value="'+esc(r?r.title:'')+'"><p class="err" data-err="title" hidden></p></div>'+
  '<div class="field"><label for="rsubject">Disciplina (opcional)</label><select class="input" id="rsubject" name="subject">'+subjOptions(r?r.subjectId:'',true)+'</select></div>'+
  '<div class="field"><label for="rtext">Texto do resumo</label><textarea class="input" id="rtext" name="text" style="min-height:160px" maxlength="5000">'+esc(r?r.text:'')+'</textarea><p class="err" data-err="text" hidden></p></div>'+
  '<div class="foot3"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button type="submit" class="btn btn-primary">Salvar</button></div></form>');
}
function openCardForm(c){
  openModal(c?'Editar flashcard':'Novo flashcard','<form class="form-grid" data-form="card" novalidate><input type="hidden" name="id" value="'+(c?c.id:'')+'"><div class="alert bad form-alert" role="alert" hidden></div>'+
  '<div class="field"><label for="cfront">Pergunta (frente)</label><textarea class="input" id="cfront" name="front" maxlength="300">'+esc(c?c.front:'')+'</textarea><p class="err" data-err="front" hidden></p></div>'+
  '<div class="field"><label for="cback">Resposta (verso)</label><textarea class="input" id="cback" name="back" maxlength="500">'+esc(c?c.back:'')+'</textarea><p class="err" data-err="back" hidden></p></div>'+
  '<div class="field"><label for="csubject">Disciplina (opcional)</label><select class="input" id="csubject" name="subject">'+subjOptions(c?c.subjectId:S.fcSubject,true)+'</select></div>'+
  '<div class="foot3"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button type="submit" class="btn btn-primary">Salvar</button></div></form>');
}
function openQuestionForm(q){
  var o=''; for(var i=0;i<4;i++) o+='<div class="field"><label for="qo'+i+'">Alternativa '+'ABCD'.charAt(i)+'</label><div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center"><input class="input" id="qo'+i+'" name="o'+i+'" maxlength="150" value="'+esc(q&&q.options[i]?q.options[i]:'')+'"><label class="check"><input type="radio" name="correct" value="'+i+'"'+(q&&q.correct===i?' checked':'')+'> Correta</label></div></div>';
  openModal(q?'Editar questão':'Nova questão','<form class="form-grid" data-form="question" novalidate><input type="hidden" name="id" value="'+(q?q.id:'')+'"><div class="alert bad form-alert" role="alert" hidden></div>'+
  '<div class="field"><label for="qtext">Enunciado</label><textarea class="input" id="qtext" name="text" maxlength="400">'+esc(q?q.text:'')+'</textarea><p class="err" data-err="text" hidden></p></div>'+o+'<p class="err" data-err="correct" hidden></p><p class="err" data-err="o0" hidden></p>'+
  '<div class="field"><label for="qsubject">Disciplina (opcional)</label><select class="input" id="qsubject" name="subject">'+subjOptions(q?q.subjectId:S.qzSubject,true)+'</select></div>'+
  '<div class="foot3"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button type="submit" class="btn btn-primary">Salvar</button></div></form>');
}

/* ---------- renderização e sessão ---------- */
function render(){
  var r=$('#root');
  if(S.view==='boot') r.innerHTML=viewBoot();
  else if(S.view==='landing') r.innerHTML=viewLanding();
  else if(S.view==='register') r.innerHTML=viewRegister();
  else if(S.view==='login') r.innerHTML=viewLogin();
  else if(S.view==='forgot') r.innerHTML=viewForgot();
  else if(S.view==='recover') r.innerHTML=viewRecover();
  else r.innerHTML=viewApp();
}
function refresh(){ var c=$('#content'); if(c) c.innerHTML=pageHtml(); }
function refreshList(){ if(S.page==='materials') updateResults(); else refresh(); }
function go(page,opts){
  S.page=page; S.nav=false; if(opts&&opts.sid) S.subjectId=opts.sid;
  if(page!=='flashcards') S.study=null;
  if(page!=='review') S.quiz=null;
  render(); window.scrollTo(0,0);
}
function resetUi(){ S.page='dashboard'; S.formationId=''; S.q=''; S.fSubject=''; S.fType=''; S.fcSubject=''; S.qzSubject=''; S.study=null; S.quiz=null; S.flash=null; S.prefill=''; S.reg=null; S.regStep=1; S.nav=false; S.subjectId=null; }
function clearSession(){ closeModal(); S.user=null; S.data=null; S.demo=false; S.recover=false; memFiles={}; resetUi(); }
function toView(v,flash){ clearSession(); S.view=v; S.flash=flash||null; render(); window.scrollTo(0,0); }

/* abre a área logada com os dados do servidor */
function bootSession(session){
  var id=session.user.id;
  return Promise.all([SB.from('profiles').select('username').eq('id',id).maybeSingle(),loadAll()]).then(function(res){
    chk(res[0]);
    S.demo=false; S.recover=false;
    S.user={id:id,email:session.user.email||'',username:(res[0].data&&res[0].data.username)||String(session.user.email||'aluno').split('@')[0]};
    S.data=normData(res[1]); resetUi(); S.view='app'; render(); window.scrollTo(0,0);
  });
}
function sessionLost(){ toView('login',{type:'bad',msg:'Sua sessão expirou. Entre novamente.'}); }
function oops(e){ if(expired(e)){ sessionLost(); return; } toast(errMsg(e),true); }

/* envia um formulário ao servidor: bloqueia o botão, mostra erro no próprio formulário e só fecha se der certo */
function submitForm(f,label,work){
  var b=f.querySelector('[type=submit]'), old=b?b.textContent:'';
  if(b){ b.disabled=true; b.textContent=label||'Salvando…'; }
  formAlert(f,'');
  return Promise.resolve().then(work).catch(function(e){
    if(b&&b.isConnected){ b.disabled=false; b.textContent=old; }
    if(expired(e)){ sessionLost(); return; }
    formAlert(f,errMsg(e));
  });
}

function cascadeDeleteSubjects(ids){
  var set={}, paths=[]; ids.forEach(function(i){ set[i]=1; });
  S.data.materials.forEach(function(m){ if(set[m.subjectId]&&m.file&&m.file.path) paths.push(m.file.path); });
  S.data.materials=S.data.materials.filter(function(m){ return !set[m.subjectId]; });
  S.data.subjects=S.data.subjects.filter(function(s){ return !set[s.id]; });
  ['summaries','flashcards','questions'].forEach(function(k){ S.data[k].forEach(function(x){ if(set[x.subjectId]) x.subjectId=''; }); });
  if(set[S.fSubject]) S.fSubject=''; if(set[S.fcSubject]) S.fcSubject=''; if(set[S.qzSubject]) S.qzSubject='';
  return paths;
}
function filePathsOfSubjects(ids){
  var set={}, paths=[]; ids.forEach(function(i){ set[i]=1; });
  S.data.materials.forEach(function(m){ if(set[m.subjectId]&&m.file&&m.file.path) paths.push(m.file.path); });
  return paths;
}

/* ---------- ações ---------- */
var A={
  home:function(){ S.view='landing'; S.reg=null; S.regStep=1; render(); },
  dash:function(){ go('dashboard'); },
  toLogin:function(){ if(S.demo||S.user){ clearSession(); } S.view='login'; S.flash=null; S.reg=null; S.regStep=1; render(); },
  toRegister:function(){ if(S.demo||S.user){ clearSession(); } S.view='register'; S.regStep=1; S.reg=null; render(); },
  toForgot:function(){ S.view='forgot'; render(); },
  regBack:function(){ S.regStep=1; render(); },
  togglepw:function(el){ document.querySelectorAll('input[name=password],input[name=confirm]').forEach(function(i){ i.type=el.checked?'text':'password'; }); },
  privacy:function(){ openModal('Política de privacidade',legalPrivacy()+'<div class="foot3"><button type="button" class="btn btn-primary" data-act="closeModal">Fechar</button></div>',true); },
  terms:function(){ openModal('Termos de uso',legalTerms()+'<div class="foot3"><button type="button" class="btn btn-primary" data-act="closeModal">Fechar</button></div>',true); },
  demo:function(){
    var d=seedData(), pm=d.materials.filter(function(m){ return m.file&&m.file.name==='exemplo-dmaic.pdf'; })[0];
    clearSession(); S.demo=true; S.user={id:'demo',username:'estudante.demo',email:''}; S.data=d;
    if(pm) memFiles[pm.id]=new Blob([samplePdfText()],{type:'application/pdf'});
    S.view='app'; render(); window.scrollTo(0,0);
  },
  logout:function(){
    if(S.demo){ toView('landing'); toast('Você saiu da demonstração.'); return; }
    var done=function(){ toView('landing'); toast('Você saiu da conta.'); };
    SB.auth.signOut().then(done,done);
  },
  install:function(){
    var ev=S.installEv; if(!ev) return;
    ev.prompt(); ev.userChoice.then(function(c){ S.installEv=null; if(S.page==='account') refresh(); if(c&&c.outcome==='accepted') toast('Instalando o OrganizaAí…'); });
  },
  theme:function(){
    var n=THEME_NEXT[getTheme()]; applyTheme(n);
    document.querySelectorAll('[data-act=theme]').forEach(function(b){
      var lab='Tema: '+THEME_LABEL[n], l=b.getAttribute('data-labeled')==='1';
      b.setAttribute('aria-label',lab+'. Clique para alterar'); b.title=lab; b.innerHTML=themeIcon(n)+(l?' <span>'+lab+'</span>':'');
    });
    toast('Tema: '+THEME_LABEL[n].toLowerCase()+'.');
  },
  go:function(el){ go(el.dataset.page); },
  openNav:function(){ S.nav=true; $('#side').classList.add('open'); document.querySelector('.scrim').classList.add('open'); },
  closeNav:function(){ S.nav=false; $('#side').classList.remove('open'); document.querySelector('.scrim').classList.remove('open'); },
  closeModal:function(){ closeModal(); },
  closeBg:function(el,e){ if(e.target===el) closeModal(); },
  confirmYes:function(){ var f=pendingConfirm; closeModal(); if(f) f(); },
  newFormation:function(){ openFormationForm(null); },
  editFormation:function(el){ openFormationForm(fm(el.dataset.id)); },
  formationSubjects:function(el){ S.formationId=el.dataset.id; S.fSubject=''; go('subjects'); },
  delFormation:function(el){
    var f=fm(el.dataset.id), ids=S.data.subjects.filter(function(s){ return s.formationId===f.id; }).map(function(s){ return s.id; }), set={}; ids.forEach(function(i){ set[i]=1; });
    var nm=S.data.materials.filter(function(m){ return set[m.subjectId]; }).length;
    confirmBox('Excluir formação','Excluir <strong>'+esc(f.name)+'</strong>? '+(ids.length?'As '+plural(ids.length,'disciplina','disciplinas')+' dela'+(nm?' e os '+plural(nm,'material','materiais'):'')+' também serão excluídos. ':'')+'Resumos, flashcards e questões ligados a essas disciplinas ficam sem disciplina. Esta ação não pode ser desfeita.',function(){
      var paths=filePathsOfSubjects(ids);
      API.remove('formations',f.id).then(function(){
        cascadeDeleteSubjects(ids); delFiles(paths);
        S.data.formations=S.data.formations.filter(function(x){ return x.id!==f.id; });
        if(S.formationId===f.id) S.formationId='';
        if(S.page==='subject') S.page='subjects'; render(); toast('Formação excluída.');
      }).catch(oops);
    });
  },
  openSubject:function(el){ go('subject',{sid:el.dataset.id}); },
  newSubject:function(el){ openSubjectForm(null,el&&el.dataset?el.dataset.fid:''); },
  editSubject:function(el){ openSubjectForm(subj(el.dataset.id)); },
  delSubject:function(el){
    var s=subj(el.dataset.id), n=S.data.materials.filter(function(m){ return m.subjectId===s.id; }).length;
    confirmBox('Excluir disciplina','Excluir <strong>'+esc(s.name)+'</strong>? '+(n?'Os '+plural(n,'material','materiais')+' dela também será'+(n===1?'':'ão')+' excluído'+(n===1?'':'s')+'. ':'')+'Resumos, flashcards e questões ligados a ela ficam sem disciplina. Esta ação não pode ser desfeita.',function(){
      var paths=filePathsOfSubjects([s.id]);
      API.remove('subjects',s.id).then(function(){
        cascadeDeleteSubjects([s.id]); delFiles(paths);
        if(S.page==='subject') S.page='subjects'; render(); toast('Disciplina excluída.');
      }).catch(oops);
    });
  },
  newMaterial:function(el){ openMaterialForm(null,el&&el.dataset?el.dataset.sid:''); },
  editMaterial:function(el){ openMaterialForm(byId(S.data.materials,el.dataset.id)); },
  viewMaterial:function(el){ var m=byId(S.data.materials,el.dataset.id); if(m) viewMaterial(m); },
  delMaterial:function(el){
    var m=byId(S.data.materials,el.dataset.id);
    confirmBox('Excluir material','Excluir <strong>'+esc(m.title)+'</strong>? Esta ação não pode ser desfeita.',function(){
      API.remove('materials',m.id).then(function(){
        if(m.file&&m.file.path) delFiles([m.file.path]);
        S.data.materials=S.data.materials.filter(function(x){ return x.id!==m.id; });
        refreshList(); toast('Material excluído.');
      }).catch(oops);
    });
  },
  clearFilters:function(){ S.q=''; S.fSubject=''; S.fType=''; refresh(); },
  newSummary:function(){ openSummaryForm(null); },
  editSummary:function(el){ openSummaryForm(byId(S.data.summaries,el.dataset.id)); },
  delSummary:function(el){ var r=byId(S.data.summaries,el.dataset.id); confirmBox('Excluir resumo','Excluir <strong>'+esc(r.title)+'</strong>?',function(){ API.remove('summaries',r.id).then(function(){ S.data.summaries=S.data.summaries.filter(function(x){ return x.id!==r.id; }); refresh(); toast('Resumo excluído.'); }).catch(oops); }); },
  newCard:function(){ openCardForm(null); },
  editCard:function(el){ openCardForm(byId(S.data.flashcards,el.dataset.id)); },
  delCard:function(el){ var c=byId(S.data.flashcards,el.dataset.id); confirmBox('Excluir flashcard','Excluir este flashcard?',function(){ API.remove('flashcards',c.id).then(function(){ S.data.flashcards=S.data.flashcards.filter(function(x){ return x.id!==c.id; }); refresh(); toast('Flashcard excluído.'); }).catch(oops); }); },
  startStudy:function(){
    var ids=S.data.flashcards.filter(function(c){ return inScopeItem(c)&&(!S.fcSubject||c.subjectId===S.fcSubject); }).map(function(c){ return c.id; });
    if(!ids.length) return; S.study={ids:ids,i:0,flip:false}; refresh();
  },
  endStudy:function(){ S.study=null; refresh(); },
  flip:function(){ S.study.flip=!S.study.flip; refresh(); },
  rate:function(el){
    var c=byId(S.data.flashcards,S.study.ids[S.study.i]), prev=c.known; c.known=el.dataset.k==='1';
    API.patch('flashcards',c.id,{known:c.known}).catch(function(e){ c.known=prev; refresh(); oops(e); });
    S.study.i++; S.study.flip=false; refresh();
  },
  newQuestion:function(){ openQuestionForm(null); },
  editQuestion:function(el){ openQuestionForm(byId(S.data.questions,el.dataset.id)); },
  delQuestion:function(el){ var q=byId(S.data.questions,el.dataset.id); confirmBox('Excluir questão','Excluir esta questão?',function(){ API.remove('questions',q.id).then(function(){ S.data.questions=S.data.questions.filter(function(x){ return x.id!==q.id; }); refresh(); toast('Questão excluída.'); }).catch(oops); }); },
  startQuiz:function(){
    var ids=S.data.questions.filter(function(q){ return inScopeItem(q)&&(!S.qzSubject||q.subjectId===S.qzSubject); }).map(function(q){ return q.id; });
    if(!ids.length) return; S.quiz={ids:ids,i:0,picked:null,score:0}; refresh();
  },
  endQuiz:function(){ S.quiz=null; refresh(); },
  pick:function(el){ var z=S.quiz; if(z.picked!==null) return; z.picked=+el.dataset.i; var q=byId(S.data.questions,z.ids[z.i]); if(z.picked===q.correct) z.score++; refresh(); },
  nextQ:function(){ S.quiz.i++; S.quiz.picked=null; refresh(); },
  exportData:function(){
    var d=S.data, iso=function(t){ return new Date(t).toISOString(); };
    var out={exportadoEm:new Date().toISOString(),conta:{usuario:S.user.username,email:S.user.email},
      formacoes:d.formations.map(function(x){ return {id:x.id,nome:x.name,tipo:x.kind,periodoAtual:x.period,criadoEm:iso(x.created)}; }),
      disciplinas:d.subjects.map(function(x){ return {id:x.id,formacaoId:x.formationId,nome:x.name,periodo:x.period,descricao:x.desc,criadoEm:iso(x.created)}; }),
      materiais:d.materials.map(function(x){ return {id:x.id,disciplinaId:x.subjectId,titulo:x.title,tipo:x.type,descricao:x.desc,link:x.url,lembrete:x.remind||null,estudado:x.done,arquivo:x.file?{nome:x.file.name,tamanhoBytes:x.file.size}:null,criadoEm:iso(x.created)}; }),
      resumos:d.summaries.map(function(x){ return {id:x.id,disciplinaId:x.subjectId||null,titulo:x.title,texto:x.text,criadoEm:iso(x.created)}; }),
      flashcards:d.flashcards.map(function(x){ return {id:x.id,disciplinaId:x.subjectId||null,pergunta:x.front,resposta:x.back,dominado:x.known}; }),
      questoes:d.questions.map(function(x){ return {id:x.id,disciplinaId:x.subjectId||null,enunciado:x.text,alternativas:x.options,corretaIndice:x.correct}; }),
      observacao:'Os arquivos anexados não vão neste JSON. Baixe-os pela própria plataforma (Visualizar material).'};
    var url=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'}));
    var a=document.createElement('a'); a.href=url; a.download='organizaai-meus-dados.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); },2000); toast('Download iniciado.');
  },
  deleteAccount:function(){
    openModal('Excluir minha conta','<form class="form-grid" data-form="deleteaccount" novalidate><div class="alert bad form-alert" role="alert" hidden></div>'+
    '<p>Isto apaga <strong>para sempre</strong> a sua conta, todas as suas formações, disciplinas, materiais, arquivos anexados, resumos, flashcards e questões. Não há como desfazer.</p>'+
    '<div class="field"><label for="delconfirm">Para confirmar, digite <code>EXCLUIR</code></label><input class="input" id="delconfirm" name="confirm" autocomplete="off" autocapitalize="characters"><p class="err" data-err="confirm" hidden></p></div>'+
    '<div class="foot3"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button type="submit" class="btn btn-danger">Excluir minha conta</button></div></form>');
  }
};
var C={
  toggleDone:function(t){
    var m=byId(S.data.materials,t.dataset.id), prev=m.done; m.done=t.checked; refreshList();
    API.patch('materials',m.id,{done:m.done}).catch(function(e){ m.done=prev; refreshList(); oops(e); });
  },
  fcFilter:function(t){ S.fcSubject=t.value; refresh(); },
  qzFilter:function(t){ S.qzSubject=t.value; refresh(); }
};

/* ---------- envio de formulários ---------- */
var EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function validateFormation(f,errs){
  var name=f.elements.name.value.trim().replace(/\s+/g,' '), kind=f.elements.kind.value, period=+f.elements.period.value;
  if(name.length<2) errs.name='Informe o nome do curso (mínimo de 2 letras).';
  if(!KMAX[kind]) errs.kind='Escolha o tipo de formação.';
  else if(!(period>=1&&period<=KMAX[kind])) errs.period='Escolha o período atual.';
  return {name:name,kind:kind,period:period};
}
function signupErr(e){
  var m=String((e&&e.message)||''), c=String((e&&e.code)||'');
  if(c==='user_already_exists'||/already registered/i.test(m)) return 'Este e-mail já está cadastrado. Tente entrar ou recuperar a senha.';
  if(c==='weak_password'||/password/i.test(m)&&/weak|least|short/i.test(m)) return 'Escolha uma senha mais forte (mínimo de 8 caracteres, com letras e números).';
  if(/database error/i.test(m)||c==='unexpected_failure') return 'Não foi possível criar a conta com esses dados. Se o nome de usuário já existir, escolha outro.';
  if(c==='signup_disabled') return 'O cadastro está temporariamente desativado.';
  return errMsg(e,'Não foi possível criar a conta. Tente novamente.');
}
function loginErr(e){
  var m=String((e&&e.message)||''), c=String((e&&(e.code||e.error))||'');
  if(c==='email_not_confirmed'||/not confirmed/i.test(m)) return 'Confirme seu e-mail antes de entrar. Abra a mensagem que enviamos (veja também o spam).';
  if(c==='invalid_credentials'||/invalid login|invalid credentials/i.test(m)) return 'E-mail, nome de usuário ou senha incorretos.';
  return errMsg(e,'Não foi possível entrar agora. Tente novamente.');
}
var F={
  register:function(f){
    var g=function(n){ return f.elements[n].value; };
    var username=g('username').trim(), email=g('email').trim().toLowerCase(), pw=g('password'), pw2=g('confirm'), terms=f.elements.terms.checked, errs={};
    if(!/^[A-Za-z0-9_.]{3,20}$/.test(username)) errs.username='Use de 3 a 20 caracteres: letras, números, ponto ou sublinhado.';
    if(!email) errs.email='Informe seu e-mail.';
    else if(!EMAIL.test(email)||email.length>254) errs.email='Informe um e-mail válido, como nome@exemplo.com.';
    var pe=pwErr(pw); if(pe) errs.password=pe;
    if(!errs.password&&pw!==pw2) errs.confirm='As senhas não coincidem.';
    else if(!pw2&&!errs.password) errs.confirm='Confirme a senha.';
    if(!terms) errs.terms='Aceite os termos e a política de privacidade para criar a conta.';
    formAlert(f,'');
    if(!setErrors(f,errs)) return;
    if(!SB){ formAlert(f,'O servidor não está configurado neste ambiente.'); return; }
    var b=f.querySelector('[type=submit]'); b.disabled=true; b.textContent='Verificando…';
    var back=function(){ b.disabled=false; b.textContent='Continuar'; };
    fnCall('username-available',{username:username}).then(function(j){
      if(j.available===false){ back(); setErrors(f,{username:'Este nome de usuário já está em uso.'}); return; }
      S.reg={username:username,email:email,pw:pw,pw2:pw2,terms:true}; S.regStep=2; render(); window.scrollTo(0,0);
    }).catch(function(e){ back(); formAlert(f,errMsg(e,'Não foi possível verificar o nome de usuário agora. Tente de novo.')); });
  },
  register2:function(f){
    var errs={}, v=validateFormation(f,errs), r=S.reg;
    formAlert(f,'');
    if(!setErrors(f,errs)) return;
    if(!r){ S.regStep=1; render(); return; }
    submitForm(f,'Criando conta…',function(){
      return SB.auth.signUp({email:r.email,password:r.pw,options:{emailRedirectTo:location.origin+location.pathname,data:{username:r.username,accepted_terms:true,first_formation:{name:v.name,kind:v.kind,period:v.period}}}}).then(function(res){
        if(res.error) throw res.error;
        if(res.data.session) return bootSession(res.data.session).then(function(){ toast('Conta criada! Bem-vindo ao OrganizaAí.'); });
        var em=r.email; S.reg=null; S.regStep=1; S.prefill=em;
        toView('login',{type:'ok',msg:'Conta criada! Se o e-mail '+em+' ainda não estava cadastrado, enviamos uma mensagem de confirmação. Abra o link e depois é só entrar.'}); S.prefill=em; render();
      }).catch(function(e){
        var m=signupErr(e);
        if(/já está cadastrado/.test(m)){ S.regStep=1; render(); toast(m,true); return; }
        throw Object.assign(new Error(m),{userMessage:m});
      });
    });
  },
  login:function(f){
    var ident=f.elements.ident.value.trim(), pw=f.elements.password.value, errs={};
    if(!ident) errs.ident='Informe seu e-mail ou nome de usuário.';
    if(!pw) errs.password='Informe sua senha.';
    formAlert(f,''); S.flash=null;
    if(!setErrors(f,errs)) return;
    if(!SB){ formAlert(f,'O servidor não está configurado neste ambiente.'); return; }
    var b=f.querySelector('[type=submit]'); b.disabled=true; b.textContent='Entrando…';
    var p;
    if(ident.indexOf('@')>=0) p=SB.auth.signInWithPassword({email:ident.toLowerCase(),password:pw}).then(function(r){ if(r.error) throw r.error; return r.data.session; });
    else p=fnCall('login',{ident:ident,password:pw}).then(function(j){ return SB.auth.setSession(j.session).then(function(r){ if(r.error) throw r.error; return r.data.session; }); });
    p.then(function(session){ return bootSession(session); }).catch(function(e){
      if(b.isConnected){ b.disabled=false; b.textContent='Entrar'; }
      formAlert(f,loginErr(e));
    });
  },
  forgot:function(f){
    var email=f.elements.email.value.trim().toLowerCase(), errs={};
    if(!email) errs.email='Informe o e-mail da sua conta.'; else if(!EMAIL.test(email)) errs.email='Informe um e-mail válido.';
    formAlert(f,''); if(!setErrors(f,errs)) return;
    if(!SB){ formAlert(f,'O servidor não está configurado neste ambiente.'); return; }
    submitForm(f,'Enviando…',function(){
      return SB.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname}).then(function(r){
        var b=f.querySelector('[type=submit]'); b.disabled=false; b.textContent='Enviar link';
        if(r.error&&(r.error.status===429||/rate/i.test(r.error.message||''))) throw r.error;
        var ok=f.querySelector('.form-ok'); ok.textContent='Se existir uma conta com este e-mail, enviamos o link em instantes. Confira também a caixa de spam.'; ok.hidden=false;
      });
    });
  },
  recover:function(f){
    var pw=f.elements.password.value, pw2=f.elements.confirm.value, errs={}, pe=pwErr(pw);
    if(pe) errs.password=pe; else if(pw!==pw2) errs.confirm='As senhas não coincidem.';
    formAlert(f,''); if(!setErrors(f,errs)) return;
    submitForm(f,'Salvando…',function(){
      return SB.auth.updateUser({password:pw}).then(function(r){
        if(r.error) throw r.error;
        return SB.auth.getSession().then(function(s){ return bootSession(s.data.session); }).then(function(){ toast('Senha alterada com sucesso.'); });
      });
    });
  },
  changepw:function(f){
    var pw=f.elements.password.value, pw2=f.elements.confirm.value, errs={}, pe=pwErr(pw);
    if(pe) errs.password=pe; else if(pw!==pw2) errs.confirm='As senhas não coincidem.';
    formAlert(f,''); if(!setErrors(f,errs)) return;
    submitForm(f,'Salvando…',function(){
      return SB.auth.updateUser({password:pw}).then(function(r){
        if(r.error) throw r.error;
        f.reset(); var b=f.querySelector('[type=submit]'); b.disabled=false; b.textContent='Alterar senha'; toast('Senha alterada com sucesso.');
      });
    });
  },
  deleteaccount:function(f){
    var errs={};
    if(f.elements.confirm.value.trim().toUpperCase()!=='EXCLUIR') errs.confirm='Digite EXCLUIR para confirmar.';
    formAlert(f,''); if(!setErrors(f,errs)) return;
    submitForm(f,'Excluindo…',function(){
      return SB.auth.getSession().then(function(s){
        var tk=s.data&&s.data.session&&s.data.session.access_token; if(!tk) throw {code:'session_expired'};
        return fnCall('delete-account',{},tk);
      }).then(function(){
        var end=function(){ toView('landing'); toast('Sua conta e todos os seus dados foram excluídos.'); };
        SB.auth.signOut({scope:'local'}).then(end,end);
      });
    });
  },
  quicksearch:function(f){ S.q=f.elements.qq.value.trim(); S.fSubject=''; S.fType=''; go('materials'); },
  formation:function(f){
    var id=f.elements.id.value, errs={}, v=validateFormation(f,errs);
    if(!errs.name&&S.data.formations.some(function(x){ return x.id!==id&&norm(x.name)===norm(v.name)&&x.kind===v.kind; })) errs.name='Você já cadastrou esta formação.';
    if(!setErrors(f,errs)) return;
    var x=id?fm(id):null, o={id:x?x.id:uid(),name:v.name,kind:v.kind,period:v.period,created:x?x.created:Date.now()};
    submitForm(f,'Salvando…',function(){
      return API.save('formations',o).then(function(){
        if(x){ x.name=o.name; x.kind=o.kind; x.period=o.period; } else S.data.formations.push(o);
        closeModal(); render(); toast(id?'Formação atualizada.':'Formação cadastrada.');
      });
    });
  },
  subject:function(f){
    var id=f.elements.id.value, fid=f.elements.formation.value, name=f.elements.name.value.trim().replace(/\s+/g,' '), period=+f.elements.period.value, desc=f.elements.desc.value.trim(), errs={};
    var form=fm(fid), old=id?subj(id):null;
    if(!form) errs.formation='Escolha a formação desta disciplina.';
    if(name.length<2) errs.name='Informe o nome da disciplina (mínimo de 2 letras).';
    else if(form&&S.data.subjects.some(function(s){ return s.id!==id&&s.formationId===fid&&norm(s.name)===norm(name)&&s.period===period; })) errs.name='Você já cadastrou esta disciplina neste período desta formação.';
    var max=form?Math.max(KMAX[form.kind],old?old.period:0):12;
    if(!(period>=1&&period<=max)) errs.period='Escolha o período da disciplina.';
    if(!setErrors(f,errs)) return;
    var o={id:old?old.id:uid(),formationId:fid,name:name,period:period,desc:desc,created:old?old.created:Date.now()};
    submitForm(f,'Salvando…',function(){
      return API.save('subjects',o).then(function(){
        if(old){ old.formationId=fid; old.name=name; old.period=period; old.desc=desc; } else S.data.subjects.push(o);
        closeModal(); render(); toast(id?'Disciplina atualizada.':'Disciplina cadastrada.');
      });
    });
  },
  material:function(f){
    var id=f.elements.id.value, title=f.elements.title.value.trim(), sid=f.elements.subject.value, type=f.elements.type.value, desc=f.elements.desc.value.trim(), url=f.elements.url.value.trim(), remind=f.elements.remind.value, errs={};
    var file=f.elements.file.files&&f.elements.file.files[0];
    if(title.length<2) errs.title='Informe o título do material.';
    if(!sid||!subj(sid)) errs.subject='Escolha a disciplina deste material.';
    if(url&&!/^https?:\/\/\S+$/i.test(url)) errs.url='Informe um endereço que comece com http:// ou https://.';
    else if(type==='link'&&!url) errs.url='Informe o endereço do link.';
    if(file&&file.size>MAX_FILE) errs.file='O arquivo tem '+fmtSize(file.size)+'. O limite é 25 MB.';
    else if(file&&!mimeFor(file)) errs.file='Este tipo de arquivo não é aceito. Use PDF, imagem, Word, PowerPoint, Excel, texto ou ZIP.';
    if(!setErrors(f,errs)) return;
    var old=id?byId(S.data.materials,id):null, rm=f.elements.rmfile&&f.elements.rmfile.checked, mid=old?old.id:uid(), oldPath=old&&old.file?old.file.path:null;
    submitForm(f,file?'Enviando arquivo…':'Salvando…',function(){
      var up=file?putFile(mid,file).then(function(r){ return {path:r.path,name:file.name,size:file.size,type:mimeFor(file)||''}; }):Promise.resolve(rm?null:(old?old.file:null));
      return up.then(function(att){
        var o={id:mid,subjectId:sid,title:title,type:type,desc:desc,url:url,remind:remind,done:old?old.done:false,created:old?old.created:Date.now(),file:att};
        return API.save('materials',o).then(function(){ return o; },function(e){ if(file&&att) delFiles([att.path]); throw e; });
      }).then(function(o){
        if(oldPath&&(!o.file||o.file.path!==oldPath)) delFiles([oldPath]);
        if(old){ old.title=o.title; old.subjectId=o.subjectId; old.type=o.type; old.desc=o.desc; old.url=o.url; old.remind=o.remind; old.file=o.file; } else S.data.materials.push(o);
        closeModal(); if(S.page==='materials') render(); else refresh(); toast(old?'Material atualizado.':'Material cadastrado.');
      });
    });
  },
  summary:function(f){
    var id=f.elements.id.value, title=f.elements.title.value.trim(), text=f.elements.text.value.trim(), errs={};
    if(title.length<2) errs.title='Informe o título do resumo.';
    if(text.length<5) errs.text='Escreva o texto do resumo.';
    if(!setErrors(f,errs)) return;
    var sid=f.elements.subject.value, r=id?byId(S.data.summaries,id):null, o={id:r?r.id:uid(),subjectId:sid,title:title,text:text,created:r?r.created:Date.now()};
    submitForm(f,'Salvando…',function(){
      return API.save('summaries',o).then(function(){ if(r){ r.title=title; r.text=text; r.subjectId=sid; } else S.data.summaries.push(o); closeModal(); refresh(); toast('Resumo salvo.'); });
    });
  },
  card:function(f){
    var id=f.elements.id.value, front=f.elements.front.value.trim(), back=f.elements.back.value.trim(), errs={};
    if(front.length<2) errs.front='Escreva a pergunta.';
    if(back.length<1) errs.back='Escreva a resposta.';
    if(!setErrors(f,errs)) return;
    var sid=f.elements.subject.value, c=id?byId(S.data.flashcards,id):null, o={id:c?c.id:uid(),subjectId:sid,front:front,back:back,known:c?c.known:false,created:c?c.created:Date.now()};
    submitForm(f,'Salvando…',function(){
      return API.save('flashcards',o).then(function(){ if(c){ c.front=front; c.back=back; c.subjectId=sid; } else S.data.flashcards.push(o); closeModal(); refresh(); toast('Flashcard salvo.'); });
    });
  },
  question:function(f){
    var id=f.elements.id.value, text=f.elements.text.value.trim(), errs={}, opts=[], correct=-1, i, chosen=f.querySelector('input[name=correct]:checked');
    if(text.length<5) errs.text='Escreva o enunciado.';
    var raw=[0,1,2,3].map(function(n){ return f.elements['o'+n].value.trim(); });
    if(raw.filter(Boolean).length<2) errs.o0='Preencha pelo menos duas alternativas.';
    if(!chosen) errs.correct='Marque qual alternativa é a correta.';
    else if(!raw[+chosen.value]) errs.correct='A alternativa marcada como correta está vazia.';
    if(!setErrors(f,errs)) return;
    for(i=0;i<4;i++){ if(raw[i]){ if(i===+chosen.value) correct=opts.length; opts.push(raw[i]); } }
    var sid=f.elements.subject.value, q=id?byId(S.data.questions,id):null, o={id:q?q.id:uid(),subjectId:sid,text:text,options:opts,correct:correct,created:q?q.created:Date.now()};
    submitForm(f,'Salvando…',function(){
      return API.save('questions',o).then(function(){ if(q){ q.text=text; q.options=opts; q.correct=correct; q.subjectId=sid; } else S.data.questions.push(o); closeModal(); refresh(); toast('Questão salva.'); });
    });
  }
};

/* ---------- eventos ---------- */
document.addEventListener('click',function(e){
  var el=e.target.closest('[data-act]'); if(!el) return;
  var a=e.target.closest('a[href]'); if(a&&a!==el&&el.contains(a)) return;
  var fn=A[el.getAttribute('data-act')]; if(fn) fn(el,e);
});
document.addEventListener('submit',function(e){
  var f=e.target.closest('form[data-form]'); if(!f) return;
  e.preventDefault(); var fn=F[f.getAttribute('data-form')]; if(fn) fn(f);
});
document.addEventListener('input',function(e){ if(e.target.id==='q'){ S.q=e.target.value; updateResults(); } });
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.id==='fSubject'){ S.fSubject=t.value; updateResults(); return; }
  if(t.id==='fType'){ S.fType=t.value; updateResults(); return; }
  if(t.id==='scope'){
    S.formationId=t.value; S.fSubject=''; S.fcSubject=''; S.qzSubject=''; S.study=null; S.quiz=null;
    if(S.page==='subject'){ var cs=subj(S.subjectId); if(!cs||(S.formationId&&cs.formationId!==S.formationId)) S.page='subjects'; }
    render(); return;
  }
  if(t.id==='fkind'){ var fp=$('#fperiod'); if(fp){ var cur=Math.min(+fp.value||1,KMAX[t.value]||12); fp.innerHTML=periodOptions(t.value,cur); } return; }
  if(t.id==='sformation'){
    var fo=fm(t.value), sp=$('#speriod'), isNew=!$('#modal input[name=id]').value;
    if(sp){ var cp=isNew&&fo?fo.period:(+sp.value||1); sp.innerHTML=periodOptions(fo?fo.kind:'graduacao',cp); }
    return;
  }
  if(t.id==='mfile'&&t.files&&t.files[0]){
    var k=fileKind(t.files[0]), ty=$('#mtype');
    if(ty&&k==='image'&&ty.value!=='imagem') ty.value='imagem'; else if(ty&&k==='pdf'&&ty.value!=='pdf') ty.value='pdf';
    return;
  }
  var c=t.getAttribute&&t.getAttribute('data-change'); if(c&&C[c]) C[c](t);
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){ if($('#modal').innerHTML) closeModal(); else if(S.nav) A.closeNav(); return; }
  if(e.key==='Tab'&&$('#modal .modal')){
    var els=[].slice.call(document.querySelectorAll('#modal button,#modal input:not([type=hidden]),#modal select,#modal textarea,#modal a[href]')).filter(function(x){ return !x.disabled&&x.offsetParent!==null; });
    if(!els.length) return;
    var first=els[0], last=els[els.length-1];
    if(e.shiftKey&&document.activeElement===first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey&&document.activeElement===last){ e.preventDefault(); first.focus(); }
  }
});

/* ---------- início ---------- */
window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); S.installEv=e; if(S.view==='app'&&S.page==='account') refresh(); });
window.addEventListener('appinstalled',function(){ S.installEv=null; if(S.page==='account') refresh(); toast('OrganizaAí instalado.'); });
window.addEventListener('offline',function(){ toast('Você está sem internet. Seus dados voltam quando a conexão voltar.',true); });
window.addEventListener('online',function(){ toast('Conexão restabelecida.'); });
if('serviceWorker' in navigator&&location.protocol!=='file:') window.addEventListener('load',function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); });
(function boot(){
  applyTheme(getTheme());
  render();
  if(!SB){ S.view='landing'; render(); return; }
  SB.auth.onAuthStateChange(function(ev){
    // não chamar o Supabase aqui dentro: adia para fora do callback
    if(ev==='PASSWORD_RECOVERY'){ setTimeout(function(){ S.recover=true; S.view='recover'; S.user=null; render(); },0); }
    else if(ev==='SIGNED_OUT'){ setTimeout(function(){ if(S.user&&!S.demo) toView('landing'); },0); }
  });
  SB.auth.getSession().then(function(r){
    if(S.recover) return;
    var session=r&&r.data&&r.data.session;
    if(!session){ S.view='landing'; render(); return; }
    return bootSession(session);
  }).catch(function(e){
    S.view='landing'; render();
    if(!expired(e)) toast(errMsg(e,'Não foi possível carregar seus dados agora. Tente recarregar a página.'),true);
  });
})();

/* ganchos para testes */
window.__oa={S:S,seed:seedData,samplePdfText:samplePdfText};
})();
