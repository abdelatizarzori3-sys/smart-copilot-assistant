"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
type Message = { role: "user" | "assistant"; content: string };
const suggestions = ["Research a topic in depth", "Write a professional email", "Build and debug code", "Plan my next project"];
export default function Home() {
 const [messages,setMessages]=useState<Message[]>([]);
 const [prompt,setPrompt]=useState("");
 const [busy,setBusy]=useState(false);
 const [conversationId,setConversationId]=useState<string|null>(null);
 const [language,setLanguage]=useState<"EN"|"AR">("EN");
 const [notice,setNotice]=useState("");
 const [tab,setTab]=useState("Home");
 const end=useRef<HTMLDivElement>(null);
 const ar=language==="AR";
 useEffect(()=>{end.current?.scrollIntoView({behavior:"smooth"});},[messages,busy]);
 async function send(e?:FormEvent, text?:string){
  e?.preventDefault(); const value=(text??prompt).trim(); if(!value||busy)return;
  setPrompt("");setNotice("");const next=[...messages,{role:"user" as const,content:value}];setMessages(next);setBusy(true);
  try{const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:next.slice(-16),conversationId})});const data=await res.json();if(!res.ok)throw new Error(data.error||"Request failed");setMessages([...next,{role:"assistant",content:data.answer}]);setConversationId(data.conversationId);}
  catch(err){setNotice(err instanceof Error?err.message:"Could not connect to ONE AI.");}
  finally{setBusy(false);}
 }
 return <main className="shell" dir={ar?"rtl":"ltr"}>
  <aside className="sidebar">
   <div className="brand"><span className="brand-mark">✳</span><span>ONE <b>AI</b><small>YOUR WORLD, ONE ASSISTANT</small></span></div>
   <div className="workspace"><span className="avatar">A</span><span>Personal workspace<small>Free plan</small></span><span className="dots">···</span></div>
   <div className="nav-label">WORKSPACE</div>
   {["Home","Chat","Explore","AI Agents","Workspace","History"].map((n,i)=><button key={n} onClick={()=>setTab(n)} className={"nav-item "+(tab===n?"selected":"")}><span>{["⌂","◌","⌕","✧","▤","◷"][i]}</span>{n}</button>)}
   <div className="side-bottom"><button className="nav-item"><span>⚙</span>Settings</button><div className="upgrade"><div className="glow-dot">✦</div><b>Unlock more with Pro</b><p>More intelligence. More possibilities.</p><button onClick={()=>setNotice("Plans will be available soon.")}>Explore plans ↗</button></div><div className="profile"><span className="avatar">A</span><span>My account<small>Personal plan</small></span><span className="dots">···</span></div></div>
  </aside>
  <section className="main">
   <header className="topbar"><div className="crumb">Workspace <span>/</span> {tab}</div><div className="top-actions"><button className="icon-btn" onClick={()=>setLanguage(ar?"EN":"AR")}>{language==="EN"?"عربي":"EN"}</button><button className="icon-btn">◐</button><button className="avatar">A</button></div></header>
   <div className="content">
    <div className="eyebrow"><span className="live-dot"/> YOUR INTELLIGENT WORKSPACE</div>
    <h1>{ar?"مرحباً، كيف يمكنني مساعدتك؟":"Your world, in one assistant."}</h1>
    <p className="subtitle">{ar?"فكّر، ابحث، اكتب، وابنِ — كل ذلك من مساحة عمل واحدة.":"Think, research, write and build — all from one intelligent workspace."}</p>
    {messages.length===0?<><div className="orb-wrap"><div className="orb"><div className="orb-core"/></div><div className="orb-caption">ONE AI <span>•</span> READY WHEN YOU ARE</div></div><div className="suggestions">{suggestions.map((s,i)=><button className="suggestion" key={s} onClick={()=>send(undefined,s)}><span className="suggest-icon">{["⌕","✎","⌘","✧"][i]}</span><span>{ar?["ابحث بعمق في موضوع","اكتب رسالة احترافية","أنشئ وصحح الأكواد","خطط لمشروعي القادم"][i]:s}</span><b>↗</b></button>)}</div></>:<div className="chat-thread">{messages.map((m,i)=><div className={"message "+m.role} key={i}><div className="message-avatar">{m.role==="user"?"A":"✳"}</div><div className="message-body"><small>{m.role==="user"?"YOU":"ONE AI"}</small><p>{m.content}</p></div></div>)}{busy&&<div className="message assistant"><div className="message-avatar">✳</div><div className="message-body"><small>ONE AI</small><p className="typing"><i/><i/><i/></p></div></div>}<div ref={end}/></div>}
    {notice&&<div className="notice"><span>ⓘ</span>{notice}</div>}
    <form className="composer" onSubmit={send}><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder={ar?"اسأل أي شيء...":"Ask anything. What would you like to work on?"} rows={2} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}}/><div className="composer-footer"><div className="composer-tools"><button type="button" title="Attach">＋ <span>Attach</span></button><button type="button" title="Web search">◎ <span>Web search</span></button><button type="button" title="Research">⌕ <span>Research</span></button><button type="button" title="Connect apps">⌘ <span>Connect apps</span></button></div><button className="send" type="submit" disabled={busy||!prompt.trim()}>{busy?"…":"↑"}</button></div></form>
    <div className="disclaimer">ONE AI can make mistakes. Verify important information before acting.</div>
    <div className="footer-stats"><span>✳ Secure workspace</span><span>•</span><span>Built for every idea</span><span className="version">ONE AI · 1.0</span></div>
   </div>
  </section>
 </main>;
}
