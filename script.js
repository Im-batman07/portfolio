document.addEventListener("DOMContentLoaded",()=>{const menu=document.querySelector(".menu-toggle"),nav=document.querySelector(".nav");if(menu&&nav)menu.addEventListener("click",()=>nav.classList.toggle("open"));const items=document.querySelectorAll(".reveal");if("IntersectionObserver"in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");io.unobserve(e.target)}}),{threshold:.12});items.forEach(x=>io.observe(x))}else items.forEach(x=>x.classList.add("visible"));document.querySelectorAll("a[href]").forEach(a=>a.addEventListener("click",()=>nav&&nav.classList.remove("open")));

// Hide the desktop header while scrolling down on small screens.
let lastY=window.scrollY;
window.addEventListener("scroll",()=>{const header=document.querySelector(".site-header");if(!header||window.innerWidth>680)return;const y=window.scrollY;if(y<20){header.classList.remove("header-hidden")}else if(y>lastY+8){header.classList.add("header-hidden")}else if(y<lastY-8){header.classList.remove("header-hidden")}lastY=y},{passive:true});

// Homepage: reliable one-panel-at-a-time navigation.
if(document.body.classList.contains("home-page")){
  const isMobile=window.matchMedia("(max-width:680px)").matches;
  if(!isMobile)document.documentElement.classList.add("home-snap");

  const main=document.querySelector(".home-page main");
  const sections=Array.from(main?.querySelectorAll(":scope > .stack-section")||[]);
  const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HEADER_HEIGHT=()=>window.innerWidth<=680?64:104;
  const STACK_REVEAL_MS=700;
  let isAnimating=false;
  let wheelDelta=0;
  let wheelTimer=null;

  // Sticky sections remain in normal document flow; calculate their snap positions
  // from the main container and the full heights of all sections before them.
  const sectionTop=(index)=>{
    const mainTop=main.getBoundingClientRect().top+window.scrollY;
    const precedingHeight=sections.slice(0,index).reduce((total,section)=>total+section.offsetHeight,0);
    return Math.max(0,mainTop+precedingHeight-HEADER_HEIGHT());
  };

  const nearestSection=()=>{
    let nearest=0;
    let minDistance=Infinity;
    sections.forEach((section,index)=>{
      const distance=Math.abs(window.scrollY-sectionTop(index));
      if(distance<minDistance){minDistance=distance;nearest=index;}
    });
    return nearest;
  };

  // Bring the next/previous section in as a fixed overlay. The current panel
  // stays underneath during the reveal, so there is no instant scroll jump.
  const goToSection=(requestedIndex)=>{
    if(isAnimating||!sections.length)return;
    const index=Math.max(0,Math.min(sections.length-1,requestedIndex));
    const current=nearestSection();
    if(index===current)return;

    const section=sections[index];
    const target=sectionTop(index);
    const direction=index>current?"next":"prev";
    const animationClass=direction==="next"?"stack-transition-next":"stack-transition-prev";

    if(reducedMotion){
      window.scrollTo({top:target,left:0,behavior:"auto"});
      section.classList.add("stack-visible");
      return;
    }

    isAnimating=true;
    const placeholder=document.createElement("div");
    placeholder.className="stack-section-placeholder";
    placeholder.setAttribute("aria-hidden","true");
    placeholder.style.height=section.offsetHeight+"px";
    section.parentNode.insertBefore(placeholder,section);

    section.classList.add("stack-visible");
    section.classList.remove("stack-transition-next","stack-transition-prev");
    void section.offsetWidth;
    section.classList.add(animationClass);

    let finished=false;
    const finish=()=>{
      if(finished)return;
      finished=true;
      section.removeEventListener("animationend",onAnimationEnd);

      // While the panel is still fixed over the old slide, align the document
      // behind it. Then restore its natural sticky position without a visual flash.
      window.scrollTo({top:target,left:0,behavior:"auto"});
      section.classList.remove("stack-transition-next","stack-transition-prev");
      placeholder.remove();
      isAnimating=false;
    };
    const onAnimationEnd=event=>{
      if(event.target===section&&["stackOverlayEnter","stackOverlayEnterPrev"].includes(event.animationName))finish();
    };
    section.addEventListener("animationend",onAnimationEnd);
    window.setTimeout(finish,STACK_REVEAL_MS+100);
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

  // Desktop only: one wheel gesture advances one stacked section.
  // Mobile keeps the browser's native continuous touch scrolling.
  if(!isMobile){
    // Desktop mouse wheel and trackpad: consume native scrolling and move one slide.
    document.addEventListener("wheel",event=>{
      if(window.innerWidth<=680||event.ctrlKey||event.metaKey)return;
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
  
  
    // Keyboard and accessibility navigation.
    document.addEventListener("keydown",event=>{
      if(window.innerWidth<=680||event.altKey||event.ctrlKey||event.metaKey)return;
      if(event.target.closest("a,button,input,textarea,select,[contenteditable='true']"))return;
      const next=["ArrowDown","PageDown"," "].includes(event.key);
      const previous=["ArrowUp","PageUp"].includes(event.key);
      if(!next&&!previous)return;
      event.preventDefault();
      goToSection(nearestSection()+(next?1:-1));
    });
  }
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