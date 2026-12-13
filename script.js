document.addEventListener("DOMContentLoaded",()=>{const menu=document.querySelector(".menu-toggle"),nav=document.querySelector(".nav");if(menu&&nav)menu.addEventListener("click",()=>nav.classList.toggle("open"));const items=document.querySelectorAll(".reveal");if("IntersectionObserver"in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");io.unobserve(e.target)}}),{threshold:.12});items.forEach(x=>io.observe(x))}else items.forEach(x=>x.classList.add("visible"));document.querySelectorAll("a[href]").forEach(a=>a.addEventListener("click",()=>nav&&nav.classList.remove("open")));

// Hide the desktop header while scrolling down on small screens.
let lastY=window.scrollY;
window.addEventListener("scroll",()=>{const header=document.querySelector(".site-header");if(!header||window.innerWidth>680)return;const y=window.scrollY;if(y<20){header.classList.remove("header-hidden")}else if(y>lastY+8){header.classList.add("header-hidden")}else if(y<lastY-8){header.classList.remove("header-hidden")}lastY=y},{passive:true});

// Homepage slide-by-slide navigation and stacked section reveal.
if(document.body.classList.contains("home-page")){
  document.documentElement.classList.add("home-snap");
  const main=document.querySelector(".home-page main");
  const stackSections=Array.from(document.querySelectorAll("main > .stack-section"));
  const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let slideLock=false;
  let lockTimer=null;

  const headerOffset=()=>window.innerWidth<=900?64:76;
  const targetTop=(section)=>main.getBoundingClientRect().top+window.scrollY+section.offsetTop-headerOffset();

  const currentSlideIndex=()=>{
    const scrollY=window.scrollY;
    let bestIndex=0,bestDistance=Infinity;
    stackSections.forEach((section,index)=>{
      const distance=Math.abs(scrollY-targetTop(section));
      if(distance<bestDistance){bestDistance=distance;bestIndex=index;}
    });
    return bestIndex;
  };

  const goToSlide=(index)=>{
    const bounded=Math.max(0,Math.min(stackSections.length-1,index));
    const section=stackSections[bounded];
    if(!section)return;
    slideLock=true;
    if(lockTimer)clearTimeout(lockTimer);
    window.scrollTo({top:targetTop(section),behavior:reducedMotion?"auto":"smooth"});
    section.classList.add("stack-visible");
    lockTimer=setTimeout(()=>{slideLock=false;},reducedMotion?80:950);
  };

  if("IntersectionObserver" in window){
    const stackObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting)entry.target.classList.add("stack-visible");
      });
    },{threshold:.16,rootMargin:"-5% 0px -5% 0px"});
    stackSections.forEach(section=>stackObserver.observe(section));
  }else{
    stackSections.forEach(section=>section.classList.add("stack-visible"));
  }

  // Mouse wheel / trackpad: one gesture advances exactly one full panel.
  document.addEventListener("wheel",event=>{
    if(event.ctrlKey||event.metaKey||Math.abs(event.deltaY)<12)return;
    event.preventDefault();
    if(slideLock)return;
    goToSlide(currentSlideIndex()+(event.deltaY>0?1:-1));
  },{passive:false});

  // Touch: convert a vertical swipe into one slide step, not free scrolling.
  let touchStartY=0,touchStartX=0,touchActive=false,touchMoved=false;
  document.addEventListener("touchstart",event=>{
    const target=event.target;
    if(target.closest("a,button,input,textarea,select,.bottom-nav")){touchActive=false;return;}
    const touch=event.touches[0];
    touchStartY=touch.clientY;touchStartX=touch.clientX;
    touchActive=true;touchMoved=false;
  },{passive:true});
  document.addEventListener("touchmove",event=>{
    if(!touchActive)return;
    const touch=event.touches[0];
    const dy=touchStartY-touch.clientY,dx=touchStartX-touch.clientX;
    if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>12){
      touchMoved=true;
      event.preventDefault();
    }
  },{passive:false});
  document.addEventListener("touchend",event=>{
    if(!touchActive)return;
    const touch=event.changedTouches[0];
    const delta=touchStartY-touch.clientY;
    if(touchMoved&&Math.abs(delta)>48&&!slideLock){
      goToSlide(currentSlideIndex()+(delta>0?1:-1));
    }
    touchActive=false;
  },{passive:true});

  // Keyboard support for full-panel navigation.
  document.addEventListener("keydown",event=>{
    const target=event.target;
    if(target.closest("a,button,input,textarea,select,[contenteditable='true']"))return;
    const down=["ArrowDown","PageDown"," "].includes(event.key);
    const up=["ArrowUp","PageUp"].includes(event.key);
    if(!down&&!up)return;
    event.preventDefault();
    if(!slideLock)goToSlide(currentSlideIndex()+(down?1:-1));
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