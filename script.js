document.addEventListener("DOMContentLoaded",()=>{const menu=document.querySelector(".menu-toggle"),nav=document.querySelector(".nav");if(menu&&nav)menu.addEventListener("click",()=>nav.classList.toggle("open"));const items=document.querySelectorAll(".reveal");if("IntersectionObserver"in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");io.unobserve(e.target)}}),{threshold:.12});items.forEach(x=>io.observe(x))}else items.forEach(x=>x.classList.add("visible"));document.querySelectorAll("a[href]").forEach(a=>a.addEventListener("click",()=>nav&&nav.classList.remove("open")));

// Hide the desktop header while scrolling down on small screens.
let lastY=window.scrollY;
window.addEventListener("scroll",()=>{const header=document.querySelector(".site-header");if(!header||window.innerWidth>680)return;const y=window.scrollY;if(y<20){header.classList.remove("header-hidden")}else if(y>lastY+8){header.classList.add("header-hidden")}else if(y<lastY-8){header.classList.remove("header-hidden")}lastY=y},{passive:true});

// Homepage: reliable one-panel-at-a-time navigation.
if(document.body.classList.contains("home-page")){
  document.documentElement.classList.add("home-snap");

  const main=document.querySelector(".home-page main");
  const sections=Array.from(main?.querySelectorAll(":scope > .stack-section")||[]);
  const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HEADER_HEIGHT=()=>window.innerWidth<=680?64:104;
  const STACK_REVEAL_MS=700;
  let isAnimating=false;
  let unlockTimer=null;
  let wheelDelta=0;
  let wheelTimer=null;
  let touchStartX=0,touchStartY=0,touching=false,touchMoved=false;

  // Calculate each panel's natural document position, independent of sticky positioning.
  const sectionTop=(index)=>{
    const mainTop=main.getBoundingClientRect().top+window.scrollY;
    const previousHeight=sections.slice(0,index).reduce((sum,section)=>sum+section.offsetHeight,0);
    return Math.max(0,mainTop+previousHeight-HEADER_HEIGHT());
  };

  const nearestSection=()=>{
    let nearest=0,distance=Infinity;
    sections.forEach((section,index)=>{
      const d=Math.abs(window.scrollY-sectionTop(index));
      if(d<distance){distance=d;nearest=index;}
    });
    return nearest;
  };

  // Align the target panel with the sticky stack, then animate the incoming panel
  // upward over the previous panel. The visual reveal is exactly 700ms.
  const goToSection=(requestedIndex)=>{
    if(isAnimating||!sections.length)return;
    const index=Math.max(0,Math.min(sections.length-1,requestedIndex));
    const section=sections[index];
    const current=nearestSection();
    if(index===current)return;

    isAnimating=true;
    if(unlockTimer)clearTimeout(unlockTimer);
    window.scrollTo({top:sectionTop(index),left:0,behavior:"auto"});
    section.classList.add("stack-visible");

    if(reducedMotion){
      section.classList.remove("stack-entering","stack-entering-prev");
      isAnimating=false;
      return;
    }

    section.classList.remove("stack-entering","stack-entering-prev");
    void section.offsetWidth;
    section.classList.add(index>current?"stack-entering":"stack-entering-prev");

    const finish=event=>{
      if(event&& !["stackedSectionReveal","stackedSectionRevealPrev"].includes(event.animationName))return;
      section.classList.remove("stack-entering","stack-entering-prev");
      section.removeEventListener("animationend",finish);
      if(unlockTimer)clearTimeout(unlockTimer);
      isAnimating=false;
    };
    section.addEventListener("animationend",finish);
    unlockTimer=setTimeout(()=>finish(),STACK_REVEAL_MS+80);
  };

  if("IntersectionObserver" in window){
    const revealObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting)entry.target.classList.add("stack-visible");
      });
    },{threshold:.12});
    sections.forEach(section=>revealObserver.observe(section));
  }else{
    sections.forEach(section=>section.classList.add("stack-visible"));
  }

  // Desktop mouse wheel and trackpad: consume native scrolling and move one slide.
  document.addEventListener("wheel",event=>{
    if(event.ctrlKey||event.metaKey)return;
    if(event.target.closest("input,textarea,select,[contenteditable='true']"))return;
    event.preventDefault();
    if(isAnimating)return;

    const unit=event.deltaMode===1?16:event.deltaMode===2?window.innerHeight:1;
    wheelDelta+=event.deltaY*unit;
    if(wheelTimer)clearTimeout(wheelTimer);
    wheelTimer=setTimeout(()=>{wheelDelta=0;},140);

    if(Math.abs(wheelDelta)>=28){
      const direction=wheelDelta>0?1:-1;
      wheelDelta=0;
      goToSection(nearestSection()+direction);
    }
  },{passive:false,capture:true});

  // Mobile vertical swipes become a single 700ms slide transition.
  document.addEventListener("touchstart",event=>{
    if(event.touches.length!==1){touching=false;return;}
    if(event.target.closest("a,button,input,textarea,select,.bottom-nav")){touching=false;return;}
    touchStartY=event.touches[0].clientY;
    touchStartX=event.touches[0].clientX;
    touching=true;
    touchMoved=false;
  },{passive:true});

  document.addEventListener("touchmove",event=>{
    if(!touching||event.touches.length!==1)return;
    const dx=event.touches[0].clientX-touchStartX;
    const dy=event.touches[0].clientY-touchStartY;
    if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8){
      touchMoved=true;
      event.preventDefault();
    }
  },{passive:false});

  document.addEventListener("touchend",event=>{
    if(!touching)return;
    const touch=event.changedTouches[0];
    const delta=touchStartY-touch.clientY;
    if(touchMoved&&Math.abs(delta)>42&&!isAnimating){
      goToSection(nearestSection()+(delta>0?1:-1));
    }
    touching=false;
  },{passive:true});

  // Keyboard and accessibility navigation.
  document.addEventListener("keydown",event=>{
    if(event.altKey||event.ctrlKey||event.metaKey)return;
    if(event.target.closest("a,button,input,textarea,select,[contenteditable='true']"))return;
    const next=["ArrowDown","PageDown"," "].includes(event.key);
    const previous=["ArrowUp","PageUp"].includes(event.key);
    if(!next&&!previous)return;
    event.preventDefault();
    goToSection(nearestSection()+(next?1:-1));
  });
}

// Inject one consistent icon-based liquid-glass navigation on every page.
const path=location.pathname.split("/").pop()||"index.html";
const links=[
 {href:"index.html",label:"Home",icon:'<svg viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/><path d="M9.5 20v-6h5v6"/></svg>'},
 {href:"projects.html",label:"Work",icon:'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>'},
 {href:"certificates.html",label:"Certs",icon:'<svg viewBox="0 0 24 24"><path d="M6 3.5h12v17H6z"/><path d="M9 7h6M9 11h6M9 15h3"/><path d="m14 17 2 2 3-4"/></svg>'},
 {href:"skills.html",label:"Skills",icon:'<svg viewBox="0 0 24 24"><path d="m8 16 4-4 4 4"/><path d="m8 8 4 4 4-4"/><path d="M4 4h16v16H4z"/></svg>'},
 {href:"contact.html",label:"Contact",icon:'<svg viewBox="0 0 24 24"><path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/></svg>'}
];
if(!document.querySelector(".bottom-nav")){const bar=document.createElement("nav");bar.className="bottom-nav";bar.setAttribute("aria-label","Mobile navigation");bar.innerHTML=links.map(l=>'<a href="'+l.href+'" class="'+(path===l.href?"active":"")+'" aria-label="'+l.label+'">'+l.icon+"<span>"+l.label+"</span></a>").join("");document.body.appendChild(bar);}
});