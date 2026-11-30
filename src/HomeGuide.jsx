import React,{useLayoutEffect,useRef,useState} from "react";
import {BookOpen,Bookmark,Copy,FileText,FolderOpen,GraduationCap,Layers,Share2,X} from "lucide-react";
import {gsap} from "gsap";
import {ScrollTrigger} from "gsap/ScrollTrigger";
import {subjectName} from "./subject-names.mjs";
import {formatTitle} from "./library-data.mjs";
import "./home-guide.css";

const steps=[
  ["Regulation","Match your syllabus","Start with the regulation printed on your syllabus. R23 materials are available now.","R23",Layers],
  ["Type","Choose your material type","Study materials are available now. CSE syllabi include unit topics. Tenglish PDFs are planned.","Study materials",FileText],
  ["Year","Choose your academic year","Each year shows how many PDFs you can browse. Upcoming collections are marked on the selector.","Year 3",GraduationCap],
  ["Semester","Pick your semester","Choose the semester you are preparing for to see its available branches.","Semester 1",BookOpen],
  ["Branch","Find your branch","The branch list follows your year and semester selection.","B.Tech",FolderOpen],
  ["Subject","Open your subject","Choose the subject on your timetable to reach its unit notes and papers.","Subject PDFs",FileText],
  ["Read","Read and revisit","Open the PDF preview, or bookmark a material to find it again in Saved on this device.","Saved",Bookmark]
];
const codes=["C","DS","DBMS","OS","CN"];

export function HomeGuide({catalog,onBrowse,onSaved,onSelectSubject}){
  const [slide,setSlide]=useState(0),[layer,setLayer]=useState(0);
  const rail=useRef(null),area=useRef(null);
  const subjectFiles=catalog.filter(f=>f.paths.some(p=>p[3]===codes[layer]));
  // Pop the selected plate out of the stack whenever the subject changes
  useLayoutEffect(()=>{
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const plates=area.current.querySelectorAll(".plate-pop");
    plates.forEach((p,i)=>gsap.to(p,{x:i===layer?40:0,y:i===layer?-30:0,duration:.6,ease:"back.out(1.6)",overwrite:"auto"}));
    const detail=area.current.querySelector(".subject-detail");
    if(detail)gsap.from(detail.querySelectorAll("h3,p,li,a"),{y:14,opacity:0,stagger:.05,duration:.45,ease:"power3.out",overwrite:"auto"});
  },[layer]);
  useLayoutEffect(()=>{
    const media=gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)",()=>{
      // Scroll: plates start collapsed into one sheet, then fan out into layers while the stack turns
      const plates=area.current.querySelectorAll(".layer-shift");
      const st={trigger:".layer-explorer",start:"top 90%",end:"center 45%",scrub:.8};
      gsap.fromTo(plates,{y:i=>i*-34,opacity:i=>i?0:1},{y:i=>i*6,opacity:1,stagger:.04,ease:"power1.out",scrollTrigger:st});
      gsap.fromTo(area.current.querySelector(".plate-art"),{rotate:-8,scale:.86},{rotate:0,scale:1,ease:"none",scrollTrigger:st});
      gsap.from(area.current.querySelectorAll(".layer-explorer .section-label,.layer-explorer h2,.layer-tabs button,.subject-detail"),{y:30,opacity:0,stagger:.06,duration:.7,ease:"power3.out",scrollTrigger:{trigger:".layer-explorer",start:"top 75%",once:true}});
      const cards=area.current.querySelectorAll(".stack-feature");
      gsap.to(cards[0],{yPercent:24,scale:.96,ease:"none",scrollTrigger:{trigger:cards[1],start:"top 90%",end:"top 45%",scrub:true}});
    },area);
    media.add("(min-width: 760px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)",()=>{
      const viewport=rail.current, guide=viewport.closest("section");
      const anim=gsap.to(viewport,{scrollLeft:()=>viewport.scrollWidth-viewport.clientWidth,ease:"none",
        onUpdate:()=>setSlide(Math.round(viewport.scrollLeft/Math.max(1,viewport.scrollWidth-viewport.clientWidth)*(steps.length-1))),
        scrollTrigger:{trigger:guide,start:"top 82px",end:()=>"+="+Math.round(window.innerHeight*2.2),pin:true,scrub:true,invalidateOnRefresh:true}});
      return ()=>{anim.kill();viewport.scrollLeft=0;};
    },area);
    return ()=>media.revert();
  },[]);
  return <div className="home-guide" ref={area}>
    <section aria-labelledby="guide-heading"><div className="shell"><p className="section-label">LIBRARY GUIDE</p><div className="guide-title"><h2 id="guide-heading">From syllabus <em>to study notes.</em></h2><span>Step {slide+1} / {steps.length}</span></div></div>
      <div className="guide-rail" ref={rail} aria-label="Study material selection guide">
        {steps.map(([name,title,body,example,Icon],i)=><article key={name} className={"guide-slide "+(i===slide?"current":"")}><div className="slide-copy"><span className="section-label">{name}</span><h3>{title}</h3><p>{body}</p></div><div className="diagram"><Icon size={38}/><strong>{example}</strong></div></article>)}
      </div>
      <div className="shell guide-meter" aria-hidden="true"><i style={{width:((slide+1)/steps.length*100)+"%"}}/></div>
    </section>
    <section className="shell feature-stack" aria-label="Library highlights">
      <article className="stack-feature"><div><p className="section-label">COURSE COLLECTION</p><h2>Browse by semester.</h2><p>Follow your syllabus from regulation to subject. Each PDF shows its year, semester, and branch.</p><button onClick={onBrowse}>Choose my course</button></div><div className="feature-number"><strong>{catalog.length}</strong><span>PDFs in the catalog</span></div></article>
      <article className="stack-feature cool"><div><p className="section-label">REVISION</p><h2>Keep your revision list.</h2><p>Tap the bookmark on a PDF to keep it on this device. Open Saved when you want to read it again.</p><button onClick={onSaved}>Open saved materials</button></div><div className="feature-number"><Bookmark size={50}/><span>Saved on this device</span></div></article>
    </section>
    <section className="shell layer-explorer" aria-labelledby="layer-heading">
      <div className="plate-art">{codes.map((code,i)=>{
        const files=catalog.filter(f=>f.paths.some(p=>p[3]===code));
        return <div className="layer-shift" key={code} style={{top:(6+i*11)+"%",zIndex:i===layer?10:5-i}}>
          <div className="plate-pop">
          <button type="button" tabIndex={-1} aria-hidden="true" className={"layer-plate "+(i===layer?"lit":"")} onClick={()=>setLayer(i)}>
            <span className="plate-head"><span className="plate-code">{code}</span><span className="plate-name">{subjectName(code)}</span></span>
            <span className="plate-lines">{files.slice(0,3).map(f=><i key={f.id}>{formatTitle(f.name)}</i>)}</span>
            <span className="plate-count">{files.length} PDFs</span>
          </button>
          </div>
        </div>;})}</div>
      <div><p className="section-label">SUBJECT EXPLORER</p><h2 id="layer-heading">Inside the <em>computing collection.</em></h2><div className="layer-tabs" aria-label="Computing subjects">{codes.map((c,i)=><button key={c} aria-pressed={layer===i} onClick={()=>setLayer(i)}>{c}</button>)}</div>
      <article className="subject-detail" aria-live="polite"><h3>{subjectName(codes[layer])}</h3><p>{subjectFiles.length} PDFs in this collection</p>
        <ul className="topic-list" aria-label="Topics in this subject">{subjectFiles.slice(0,6).map(f=><li key={f.id}><FileText size={14} aria-hidden="true"/>{formatTitle(f.name)}</li>)}</ul>
        <a href={"/subjects/"+codes[layer].toLowerCase()+"/"} onClick={e=>{if(onSelectSubject){e.preventDefault();onSelectSubject(codes[layer]);}}}>View all {subjectFiles.length} materials</a></article></div>
    </section>
  </div>;
}

export function ShareLibrary(){
  const [open,setOpen]=useState(false),[status,setStatus]=useState(""),input=useRef(null),trigger=useRef(null),close=useRef(null);
  const url=window.location.origin+"/";
  function dismiss(){setOpen(false);trigger.current?.focus();}
  useLayoutEffect(()=>{if(open)close.current?.focus();},[open]);
  async function copy(){
    try{await navigator.clipboard.writeText(url);setStatus("Link copied");}
    catch{input.current?.focus();input.current?.select();setStatus("Select and copy the library link.");}
  }
  return <aside className="share-tool" onKeyDown={e=>{if(e.key==="Escape"&&open)dismiss();}}>
    {open&&<section className="share-box" aria-labelledby="share-title"><div className="share-head"><span className="section-label">CLASS LINK</span><button ref={close} onClick={dismiss} aria-label="Close share panel"><X size={17}/></button></div><h3 id="share-title">Share with your class</h3><p>Send the public library link to your study group.</p><input ref={input} readOnly value={url} aria-label="Public library link" onFocus={e=>e.target.select()}/><button className="copy-link" onClick={copy}><Copy size={16}/> Copy library link</button><span role="status">{status}</span></section>}
    <button ref={trigger} className="share-trigger" aria-expanded={open} onClick={()=>{setStatus("");setOpen(!open);}}><Share2 size={15}/> Share library</button>
  </aside>;
}
