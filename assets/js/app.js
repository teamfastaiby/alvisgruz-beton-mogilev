(function(){
  "use strict";
  var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $=function(s,c){return (c||document).querySelector(s)};
  var $$=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};
  var CFG=window.ALVIS_PAY||{prices:{},payLink:"",eripCode:"",providerName:"",currency:"BYN"};
  var PH="+375 (33) 644-44-42", WANUM="375336444442";

  function money(n){
    if(!n) return "по счёту";
    return n.toLocaleString("ru-RU",{maximumFractionDigits:0})+" "+CFG.currency;
  }

  /* появление блоков */
  if(!reduce && "IntersectionObserver" in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target);} });
    },{threshold:.12,rootMargin:"0px 0px -8% 0px"});
    $$(".r").forEach(function(e){io.observe(e)});
  } else { $$(".r").forEach(function(e){e.classList.add("in")}); }

  /* мобильное меню */
  var bg=$(".burger");
  if(bg){
    bg.addEventListener("click",function(){
      var n=$(".nav");
      if(!n) return;
      var open=n.classList.toggle("nav--open");
      n.style.cssText=open?"display:flex;position:fixed;top:66px;left:12px;right:12px;flex-direction:column;gap:14px;background:#FFFDF8;border:1px solid rgba(25,28,36,.14);border-radius:14px;padding:20px;box-shadow:0 30px 70px -30px rgba(25,28,36,.45);z-index:75":"";
      $$("a",n).forEach(function(a){a.addEventListener("click",function(){n.classList.remove("nav--open");n.style.cssText=""})});
    });
  }

  /* ---------- калькулятор бетона ---------- */
  var calc=$("#calcForm");
  if(calc){
    var g="M300";
    var grades=$$(".grade");
    grades.forEach(function(b){
      b.addEventListener("click",function(){
        grades.forEach(function(x){x.classList.remove("on")});
        b.classList.add("on"); g=b.getAttribute("data-g"); recalc();
      });
    });
    var fL=$("#cL"),fW=$("#cW"),fH=$("#cH");
    [fL,fW,fH].forEach(function(f){ if(f) f.addEventListener("input",recalc); });

    function vol(){
      var L=parseFloat(fL.value.replace(",","."))||0;
      var W=parseFloat(fW.value.replace(",","."))||0;
      var H=parseFloat(fH.value.replace(",","."))||0;
      return Math.max(0,L*W*H);
    }
    function recalc(){
      var v=vol(), price=CFG.prices&&CFG.prices[g]||0;
      var sum=price?v*price:0;
      var rv=$("#rVol"), rg=$("#rGrade"), rs=$("#rSum"), rn=$("#rNote");
      if(rv) rv.textContent=(v?v.toFixed(2).replace(/\.?0+$/,"").replace(".",","):"0")+" м³";
      if(rg) rg.textContent=g;
      if(rs) rs.textContent=money(sum);
      if(rn){
        rn.textContent = sum
          ? "Расчёт ориентировочный: точную сумму и график подачи подтвердит менеджер."
          : "Цену считаем по объёму, марке и адресу: менеджер пришлёт счёт и ссылку на оплату.";
      }
      var go=$("#rGo");
      if(go) go.disabled = v<=0;
    }
    var go=$("#rGo");
    if(go) go.addEventListener("click",function(){
      var v=vol(), price=CFG.prices&&CFG.prices[g]||0;
      var order={v:v,g:g,price:price,sum:v*price,addr:($("#cAddr")&&$("#cAddr").value)||"",date:($("#cDate")&&$("#cDate").value)||""};
      try{ localStorage.setItem("alvis_order",JSON.stringify(order)); }catch(e){}
      location.href="checkout.html?v="+encodeURIComponent(v.toFixed(2))+"&g="+encodeURIComponent(g);
    });
    recalc();
  }

  /* ---------- страница оплаты / checkout ---------- */
  var co=$("#checkout");
  if(co){
    var q=new URLSearchParams(location.search);
    var order=null;
    try{ order=JSON.parse(localStorage.getItem("alvis_order")||"null"); }catch(e){}
    var v=q.get("v")?parseFloat(q.get("v")):(order?order.v:0);
    var grade=q.get("g")||(order?order.g:"M300");
    var price=CFG.prices&&CFG.prices[grade]||0;
    var sum=v*price;
    var setTxt=function(id,t){var e=$(id); if(e) e.textContent=t;};
    setTxt("#oVol", (v?v.toFixed(2).replace(/\.?0+$/,"").replace(".",","):"—")+" м³");
    setTxt("#oGrade", grade);
    setTxt("#oSum", money(sum));
    setTxt("#oAddr", (order&&order.addr)||"—");
    var cardBtn=$("#payCard");
    if(cardBtn){
      if(CFG.payLink){
        cardBtn.textContent="Оплатить картой онлайн";
        cardBtn.addEventListener("click",function(){
          var url=CFG.payLink;
          if(sum) url += (url.indexOf("?")>-1?"&":"?")+"amount="+Math.round(sum*100)+"&currency="+CFG.currency+"&order="+encodeURIComponent(grade+" "+v.toFixed(2)+"м3");
          window.location.href=url;
        });
      } else {
        cardBtn.textContent="Оплата картой подключается";
        cardBtn.classList.add("btn--ghost");
        cardBtn.addEventListener("click",function(){
          var n=$("#payNote"); if(n) n.classList.add("on");
        });
      }
    }
    var eripBtn=$("#payErip");
    if(eripBtn) eripBtn.addEventListener("click",function(){
      var box=$("#eripBox"); if(!box) return;
      box.textContent = CFG.eripCode
        ? "Код ЕРИП: "+CFG.eripCode+" · сумма "+(sum?money(sum):"по счёту")+". Откройте приложение банка → Платежи → ЕРИП → введите код."
        : "Код ЕРИП уточняйте у менеджера: он пришлёт код и сумму под ваш заказ.";
      box.classList.add("on");
    });
    var inv=$("#payInvoice");
    if(inv) inv.addEventListener("click",function(){
      var text="Здравствуйте! Хочу оплатить бетон по счёту.%0AМарка: "+grade+"%0AОбъём: "+(v?v.toFixed(2)+" м³":"—")+"%0AАдрес: "+encodeURIComponent((order&&order.addr)||"—");
      window.open("https://wa.me/"+WANUM+"?text="+text,"_blank");
    });
  }

  /* ---------- форма заявки ---------- */
  $$("form[data-wa]").forEach(function(f){
    f.addEventListener("submit",function(e){
      e.preventDefault();
      var d=new FormData(f), lines=["Заявка с сайта «АлвисГруз — бетон»"];
      d.forEach(function(v,k){ if(String(v).trim()) lines.push(k+": "+v); });
      window.open("https://wa.me/"+WANUM+"?text="+encodeURIComponent(lines.join("\n")),"_blank");
      var ok=$(".form__ok",f); if(ok) ok.classList.add("on");
      f.reset();
    });
  });

  var y=$("#yr"); if(y) y.textContent=new Date().getFullYear();
})();
