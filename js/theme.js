/* Aplica o tema salvo antes da página aparecer, para não piscar. */
(function(){
  try{
    var t=localStorage.getItem('oa-theme');
    if(t==='light'||t==='dark') document.documentElement.setAttribute('data-theme',t);
  }catch(e){}
})();
