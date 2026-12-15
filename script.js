document.addEventListener("DOMContentLoaded",()=>{const menu=document.querySelector(".menu-toggle"),nav=document.querySelector(".nav");if(menu&&nav)menu.addEventListener("click",()=>nav.classList.toggle("open"));const items=document.querySelectorAll(".reveal");if("IntersectionObserver"in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");io.unobserve(e.target)}}),{threshold:.12});items.forEach(x=>io.observe(x))}else items.forEach(x=>x.classList.add("visible"));document.querySelectorAll("a[href]").forEach(a=>a.addEventListener("click",()=>nav&&nav.classList.remove("open")));

// Hide the desktop header while scrolling down on small screens.
let lastY=window.scrollY;
window.addEventListener("scroll",()=>{const header=document.querySelector(".site-header");if(!header||window.innerWidth>680)return;const y=window.scrollY;if(y<20){header.classList.remove("header-hidden")}else if(y>lastY+8){header.classList.add("header-hidden")}else if(y<lastY-8){header.classList.remove("header-hidden")}lastY=y},{passive:true});

// Homepage: reliable one-panel-at-a-time navigation.
if(document.body.classList.contains("home-page")){
  const mobileQuery=window.matchMedia("(max-width:680px)");
  const isMobile=mobileQuery.matches;
  const syncScrollMode=()=>{
    if(mobileQuery.matches){
      document.documentElement.classList.remove("home-snap");
      document.documentElement.style.scrollSnapType="none";
      document.documentElement.style.scrollBehavior="auto";
      document.body.style.overflowY="visible";
      document.body.style.touchAction="pan-y";
    }else{
      document.documentElement.style.removeProperty("scroll-snap-type");
      document.documentElement.style.removeProperty("scroll-behavior");
      document.body.style.removeProperty("overflow-y");
      document.body.style.removeProperty("touch-action");
      document.documentElement.classList.add("home-snap");
    }
  };
  syncScrollMode();
  mobileQuery.addEventListener("change",syncScrollMode);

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

  // Use a temporary viewport overlay for the incoming slide. This keeps the
  // current slide visible underneath for the entire reveal, avoiding a flash/jump.
  const goToSection=(requestedIndex)=>{
    if(isAnimating||!sections.length)return;
    const index=Math.max(0,Math.min(sections.length-1,requestedIndex));
    const current=nearestSection();
    if(index===current)return;
    const section=sections[index];
    const target=sectionTop(index);

    if(reducedMotion){
      window.scrollTo({top:target,left:0,behavior:"auto"});
      section.classList.add("stack-visible");
      return;
    }

    isAnimating=true;
    const overlay=document.createElement("div");
    overlay.className="stack-transition-overlay "+(index>current?"from-below":"from-above");
    overlay.setAttribute("aria-hidden","true");

    const preview=section.cloneNode(true);

    // Copy the live rendered styles so selectors scoped to main > section
    // still look identical when the slide is temporarily displayed in an overlay.
    const sourceNodes=[section,...section.querySelectorAll("*")];
    const previewNodes=[preview,...preview.querySelectorAll("*")];
    sourceNodes.forEach((source,nodeIndex)=>{
      const computed=getComputedStyle(source);
      const targetNode=previewNodes[nodeIndex];
      for(let propertyIndex=0;propertyIndex<computed.length;propertyIndex++){
        const property=computed[propertyIndex];
        targetNode.style.setProperty(property,computed.getPropertyValue(property),computed.getPropertyPriority(property));
      }
    });

    preview.classList.remove("stack-entering","stack-entering-prev","stack-transition-next","stack-transition-prev");
    preview.classList.add("stack-transition-preview","stack-visible","visible");
    preview.querySelectorAll(".reveal").forEach(item=>item.classList.add("visible"));
    preview.querySelectorAll("[id]").forEach(item=>item.removeAttribute("id"));
    preview.removeAttribute("id");
    preview.style.setProperty("position","relative","important");
    preview.style.setProperty("top","auto","important");
    preview.style.setProperty("left","auto","important");
    preview.style.setProperty("right","auto","important");
    preview.style.setProperty("bottom","auto","important");
    preview.style.setProperty("width","100%","important");
    preview.style.setProperty("max-width","none","important");
    preview.style.setProperty("height","100%","important");
    preview.style.setProperty("min-height","100%","important");
    preview.style.setProperty("margin","0","important");
    preview.style.setProperty("transform","none","important");
    preview.style.setProperty("opacity","1","important");
    preview.style.setProperty("overflow-y","auto","important");
    overlay.appendChild(preview);
    document.body.appendChild(overlay);

    let finished=false;
    const finish=()=>{
      if(finished)return;
      finished=true;
      overlay.removeEventListener("animationend",onAnimationEnd);
      // Reveal the real target slide behind the overlay before removing the overlay.
      section.classList.add("stack-visible");
      window.scrollTo({top:target,left:0,behavior:"auto"});
      overlay.remove();
      isAnimating=false;
    };
    const onAnimationEnd=event=>{
      if(event.target===overlay&&event.animationName==="stackSlideOverlayIn")finish();
    };
    overlay.addEventListener("animationend",onAnimationEnd);
    window.setTimeout(finish,STACK_REVEAL_MS+120);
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
 
// Destination-aware skeleton loader: fetch the clicked page and render a
// shimmer version of its real header + main layout before navigating to it.
const portfolioPages=new Set(["index.html","projects.html","certificates.html","skills.html","contact.html"]);
let pageSkeletonActive=false;

const buildPageSkeleton=async destination=>{
  const response=await fetch(destination.href,{credentials:"same-origin",cache:"force-cache"});
  if(!response.ok)throw new Error("Unable to load destination page for skeleton.");
  const markup=await response.text();
  const parsed=new DOMParser().parseFromString(markup,"text/html");
  const targetBody=parsed.body;
  const targetHeader=targetBody.querySelector(".site-header");
  const targetMain=targetBody.querySelector("main");
  if(!targetMain)throw new Error("Destination page has no main content.");

  const overlay=document.createElement("div");
  overlay.className="page-skeleton-overlay "+(targetBody.classList.contains("home-page")?"home-page":"inner-page");
  overlay.setAttribute("aria-hidden","true");

  if(targetHeader)overlay.appendChild(targetHeader.cloneNode(true));
  const mainClone=targetMain.cloneNode(true);
  overlay.appendChild(mainClone);

  // Hide real copy while retaining the actual text wrapping and component geometry.
  const textSelectors="h1,h2,h3,h4,p,small,strong,b,em,label,.section-label,.showcase-kicker,.showcase-role,.metric-index,.project-number,.cert-brand,.cert-meta,.availability,.text-link";
  mainClone.querySelectorAll(textSelectors).forEach(node=>{
    if(node.textContent.trim())node.classList.add("skeleton-text");
  });

  // Replace image/video pixels with shimmer blocks while retaining their classes
  // so the destination page's original sizing rules continue to shape the placeholder.
  mainClone.querySelectorAll("img,video").forEach(node=>{
    const placeholder=document.createElement("div");
    placeholder.className=(node.className||"")+" skeleton-media";
    placeholder.setAttribute("aria-hidden","true");
    placeholder.style.width=node.style.width||"100%";
    placeholder.style.height=node.style.height||"100%";
    placeholder.style.aspectRatio=node.style.aspectRatio||"auto";
    node.replaceWith(placeholder);
  });
  mainClone.querySelectorAll("iframe").forEach(frame=>{
    const placeholder=document.createElement("div");
    placeholder.className="skeleton-iframe";
    const frameHeight=window.innerWidth<=430?"860px":"820px";
    placeholder.style.minHeight=frameHeight;
    placeholder.style.height=frameHeight;
    frame.replaceWith(placeholder);
  });

  // Preserve each page's actual card grid, borders and spacing.
  mainClone.querySelectorAll(".project-card,.project-large,.cert-card,.skill-box,.hobby-list>div,.form-card,.cta-contact-card,.stats-metric,.contact-item").forEach(node=>node.classList.add("skeleton-card"));
  mainClone.querySelectorAll(".button,.header-cta,.circle-link,.nav a,.aside-contact,.tags a").forEach(node=>node.classList.add("skeleton-control"));
  mainClone.querySelectorAll("input,textarea,select,button").forEach(node=>node.classList.add("skeleton-control"));

  document.body.appendChild(overlay);
  return overlay;
};

document.addEventListener("click",async event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const anchor=event.target.closest("a[href]");
  if(!anchor||anchor.target==="_blank"||anchor.hasAttribute("download"))return;
  let destination;
  try{destination=new URL(anchor.href,window.location.href)}catch{return}
  if(destination.origin!==window.location.origin)return;
  const file=destination.pathname.split("/").pop()||"index.html";
  if(!portfolioPages.has(file)||destination.pathname===window.location.pathname)return;

  event.preventDefault();
  if(pageSkeletonActive)return;
  pageSkeletonActive=true;
  try{
    const overlay=await buildPageSkeleton(destination);
    const minimumDisplay=window.matchMedia("(prefers-reduced-motion: reduce)").matches?80:420;
    window.setTimeout(()=>window.location.assign(destination.href),minimumDisplay);
  }catch(error){
    // If fetching the next page is unavailable (for example, local file preview),
    // fall back to normal navigation rather than trapping the visitor.
    window.location.assign(destination.href);
  }
},true);

});