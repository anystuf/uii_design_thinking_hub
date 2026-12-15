"use client";

import Link from "next/link";
import {useCallback,useEffect,useRef,useState,type FormEvent} from "react";
import type {Session} from "@supabase/supabase-js";
import {ArrowRight,Check,Heart,MessageCircle,Plus,RefreshCcw,ShieldCheck,Users} from "lucide-react";
import {WorkspaceNav} from "@/components/workspace-nav";
import {WorkspaceLoading} from "@/components/workspace-loading";
import {SampleTeamGallery} from "@/components/learning-stage-workbench";
import {CommunityQaBoard} from "@/components/community-qa-board";
import {GalleryCritique} from "@/components/gallery-critique";
import {getSupabaseBrowserClient} from "@/lib/supabase-browser";
import {authenticatedApi,workspaceProfile} from "@/lib/authenticated-api";
import {withAuthDeadline} from "@/lib/auth-timeout";
import type {ThinkingStage} from "@/lib/stage-experience";

type Role="STUDENT"|"LECTURER"|"MENTOR"|"ADMIN";
type Viewer={id:string;fullName:string;role:Role};
type Member={id:string;fullName:string;role:Role};
type Comment={id:string;content:string;author:Member;createdAt:string;replies?:Comment[];parentId?:string|null};
type CommunityPost={
 id:string;caption?:string|null;publishedAt:string;author:Member;
 project:{id:string;title:string;description?:string|null;currentStage:ThinkingStage;course:{id:string;title:string}};
 comments:Comment[];reactions:{userId:string;type:string}[];_count:{comments:number;reactions:number};
};
type Project={id:string;title:string;ownerId:string;status:string;courseId:string};

const colors=["#d5ebdf","#ffe6ca","#c8ecf2","#f7dae8"];
const btn="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#173445] px-4 text-sm font-black text-white hover:bg-[#355868] disabled:opacity-50";

export default function CommunityPage(){
 const [session,setSession]=useState<Session|null>(null);
 const [authReady,setAuthReady]=useState(false);
 const [viewer,setViewer]=useState<Viewer|null>(null);
 const [feed,setFeed]=useState<CommunityPost[]>([]);
 const [projects,setProjects]=useState<Project[]>([]);
 const [activePost,setActivePost]=useState("");
 const [courseFilter,setCourseFilter]=useState("");
 const [onlyMine,setOnlyMine]=useState(false);
 const [feedLoaded,setFeedLoaded]=useState(false);
 const [caption,setCaption]=useState("");
 const [projectId,setProjectId]=useState("");
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [showPublish,setShowPublish]=useState(false);
 const [consent,setConsent]=useState(false);
 const activeToken=useRef("");
 const token=session?.access_token||"";
 // The seeded showcase record is not a genuine submission by a live student.
 // Do not mix it into the "real" community activity count or feed.
 const genuinePosts=feed.filter(post=>
   post.project.id!=="44444444-4444-4444-8444-444444444444" &&
   !/^SAMPLE[.:\s-]/i.test(post.project.course?.title||"")
 );
 const courseOptions=Array.from(new Map(genuinePosts.map(post=>[post.project.course.id,post.project.course.title])));
 const shownPosts=genuinePosts.filter(post=>(!courseFilter||post.project.course.id===courseFilter)&&(!onlyMine||projects.some(p=>p.id===post.project.id)));
 const shareable=projects.filter(p=>(p.status==="APPROVED"||p.status==="PUBLISHED")&&p.ownerId===viewer?.id);

 useEffect(()=>{
   let active=true;
   try {
     const auth=getSupabaseBrowserClient().auth;
     void withAuthDeadline(()=>auth.getSession()).then(({data})=>{if(active){setSession(data.session);setAuthReady(true);}})
       .catch(()=>{if(active)setAuthReady(true);});
     const {data:{subscription}}=auth.onAuthStateChange((_event,next)=>{if(active)setSession(next);});
     return()=>{active=false;subscription.unsubscribe();};
   }catch{setAuthReady(true);}
 },[]);
 const reload=useCallback(async()=>{
   if(!token)return;
   const [list,mine,me]=await Promise.all([
     authenticatedApi<CommunityPost[]>("/community/feed",token),
     authenticatedApi<Project[]>("/projects",token),
     workspaceProfile<Viewer>(token)
   ]);
   if(activeToken.current!==token)return;
   setViewer(me);setFeed(list);setProjects(mine);setFeedLoaded(true);
 },[token]);
 useEffect(()=>{
   let active=true;
   activeToken.current=token;setConsent(false);setActivePost("");setFeedLoaded(false);setFeed([]);setProjects([]);setViewer(null);setCourseFilter("");setOnlyMine(false);setShowPublish(false);setCaption("");setProjectId("");
   if(!token){setLoading(false);return;}
   setLoading(true);setError("");
   void Promise.all([
     authenticatedApi<CommunityPost[]>("/community/feed",token),
     authenticatedApi<Project[]>("/projects",token),
     workspaceProfile<Viewer>(token),
   ]).then(([posts,mine,me])=>{if(active){setFeed(posts);setProjects(mine);setViewer(me);setFeedLoaded(true);}})
     .catch(e=>{if(active)setError(e instanceof Error?e.message:"Could not open Community.");})
     .finally(()=>{if(active)setLoading(false);});
   return()=>{active=false;};
 },[token]);
 async function like(post:CommunityPost){
   if(!token||busy)return;
   setBusy(true);setError("");
   const mine=post.reactions.some(r=>r.userId===viewer?.id&&r.type==="LIKE");
   try{
     await authenticatedApi("/community/posts/"+post.id+"/reactions"+(mine?"/LIKE":""),token,{method:mine?"DELETE":"POST",...(mine?{}:{body:JSON.stringify({type:"LIKE"})})});
     await reload();
   }catch(e){setError(e instanceof Error?e.message:"Could not update the reaction.");}
   finally{setBusy(false);}
 }
 async function publish(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(!token||!projectId||busy||!consent||!shareable.some(p=>p.id===projectId))return;
   setBusy(true);setError("");setNotice("");
   try{
     await authenticatedApi("/community/posts",token,{method:"POST",body:JSON.stringify({projectId,caption:caption.trim(),visibility:"COMMUNITY"})});
     await reload();
     setCaption("");setConsent(false);setShowPublish(false);setNotice("Project shared to Community.");
   }catch(e){setError(e instanceof Error?e.message:"Could not publish. The project needs approval and you must be its owner.");}
   finally{setBusy(false);}
 }
 return <div className="uii-workspace min-h-screen">
   <WorkspaceNav title="Community" role={viewer?.role} guest={authReady&&!session}/>
   <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-7 sm:py-9">
     <header className="overflow-hidden rounded-[31px] bg-[#d5edc4] p-6 sm:p-10">
       <p className="text-xs font-black uppercase tracking-[.15em] text-[#99503b]">UII COMMUNITY · GALLERY WALK</p>
       <h1 className="mt-3 max-w-3xl text-3xl font-black tracking-[-.045em] text-[#163844] sm:text-5xl">Present. Explore. Critique. Improve.</h1>
       <p className="mt-3 max-w-3xl text-sm leading-7 text-[#3d5960]">Explore approved team presentations and leave constructive feedback. Return to your project to decide what to improve. Questions and answers are also available below.</p>
       <div className="mt-5 flex flex-wrap gap-2">
         <a href="#gallery-walk" className={btn}>Explore Gallery Walk <ArrowRight size={16}/></a>
         <Link href="/studio" className={btn}><Users size={17}/> Open your team in Studio <ArrowRight size={16}/></Link>
         <Link href="/learn" className="inline-flex min-h-11 items-center rounded-full border border-[#53716d] bg-white/80 px-4 text-sm font-black text-[#173445]">Back to Courses</Link>
       </div>
     </header>
     {!authReady&&<WorkspaceLoading label="Verifying your account…"/>}
     {authReady&&!session&&<section className="rounded-2xl border border-[#dce4d9] bg-white p-6">
       <p className="text-sm leading-7">Sign in to view approved posts and join discussions. Two fictional examples remain visible below.</p>
       <Link href="/learn" className="mt-3 inline-flex min-h-11 items-center rounded-full bg-[#173445] px-4 text-sm font-bold text-white">Sign in to participate <ArrowRight size={17}/></Link>
     </section>}
     {viewer&&<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce6e0] bg-white p-4">
       <div><p className="text-sm font-black">Hello {viewer.fullName}</p><p className="mt-1 text-xs text-[#5b7177]">Public questions appear below; private team discussions remain in Studio.</p></div>
       <div className="flex flex-wrap gap-2">
         <button type="button" disabled={busy} onClick={()=>{void reload().catch(e=>setError(e instanceof Error?e.message:"Could not load posts."));}} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#cbdcd6] px-4 text-xs font-black"><RefreshCcw size={16}/> Refresh</button>
         {shareable.length>0&&<button type="button" aria-expanded={showPublish} onClick={()=>setShowPublish(x=>!x)} className={btn}><Plus size={16}/> Share an approved project</button>}
       </div>
     </div>}
     {showPublish&&viewer&&<form onSubmit={e=>void publish(e)} className="space-y-3 rounded-2xl border border-[#d8e6dd] bg-white p-5">
       <h2 className="text-lg font-black text-[#173445]">Share your team’s project in Community</h2>
       <p className="text-xs leading-6 text-[#647779]">Only the project owner may choose to share a lecturer-approved project. Administrators cannot publish on an owner’s behalf. Posts are visible to signed-in members. Never publish identifying details about interviewees.</p>
       <label htmlFor="share-project" className="block text-sm font-bold">Approved project</label>
       <select id="share-project" required value={projectId} onChange={e=>{setProjectId(e.target.value);setConsent(false);}} className="min-h-11 w-full rounded-xl border bg-white px-3">
         <option value="">Select project</option>{shareable.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}
       </select>
       <label htmlFor="share-caption" className="block text-sm font-bold">Project overview and feedback request</label>
       <textarea id="share-caption" required maxLength={2000} rows={4} value={caption} onChange={e=>setCaption(e.target.value)}
         placeholder="Which assumption is your team testing? Invite constructive questions…" className="w-full resize-y rounded-xl border p-3 text-base"/>
       <label className="flex min-h-11 items-start gap-2 text-sm"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1"/>I confirm my team agrees to share this presentation with signed-in Community members and it contains no private interview data.</label>
       <button disabled={busy||!projectId||!caption.trim()||!consent} className={btn}>Publish to Community <ArrowRight size={16}/></button>
     </form>}
     {error&&<p role="alert" className="rounded-xl border border-[#eab9b0] bg-[#fff2ec] p-4 text-sm text-[#933d31]">{error}</p>}
     {notice&&<p role="status" className="rounded-xl border border-[#cce8d4] bg-[#e9f6ed] p-4 text-sm text-[#215944]"><Check size={17} className="mr-2 inline"/>{notice}</p>}
     {viewer&&<section id="gallery-walk" aria-labelledby="real-feed-heading" className="scroll-mt-20">
       <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
         <div><p className="text-xs font-black uppercase tracking-[.15em] text-[#aa4831]">PROJECT SHOWCASE · VERIFIED RECORDS</p>
           <h2 id="real-feed-heading" className="mt-1 text-xl font-black text-[#173445] sm:text-2xl">Gallery Walk · Shared projects</h2></div>
         <span className="rounded-full bg-[#f0f6ed] px-3 py-2 text-xs font-bold text-[#43605a]">{feedLoaded ? genuinePosts.length+" published projects" : "Project count unavailable"}</span>
       </div>
       {loading&&<WorkspaceLoading label="Loading community projects…"/>}
       {!loading&&feedLoaded&&genuinePosts.length===0&&<p className="rounded-2xl border border-[#dce9dd] bg-white p-5 text-sm leading-7 text-[#567077]">No approved projects have been shared yet. The two examples below are fictional.</p>}
       {feedLoaded&&<div className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-[#dce6de] bg-white p-3"><label className="min-w-0 flex-1 text-sm font-bold">Filter by course<select value={courseFilter} onChange={e=>{if(activePost&&!window.confirm("Change filter and discard any unposted feedback?"))return;setActivePost("");setCourseFilter(e.target.value);}} className="mt-1 min-h-11 w-full rounded-lg border px-2"><option value="">All shared courses</option>{courseOptions.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label><label className="flex min-h-11 items-center gap-2 text-sm font-bold"><input type="checkbox" checked={onlyMine} onChange={e=>{if(activePost&&!window.confirm("Change filter and discard any unposted feedback?"))return;setActivePost("");setOnlyMine(e.target.checked);}}/> My accessible projects</label><p role="status" className="w-full text-xs text-[#46616b]">{shownPosts.length} matching presentations · Visible to signed-in Community members, not restricted to this course.</p></div>}
       <div className="grid gap-4 lg:grid-cols-2">{shownPosts.map((post,index)=>(
         <article key={post.id} className="overflow-hidden rounded-[24px] border border-[#dce5dd] bg-white shadow-sm">
           <div className="p-5 sm:p-6" style={{backgroundColor:colors[index%colors.length]}}>
             <div className="flex flex-wrap items-center gap-2 text-[11px] font-black uppercase tracking-wide text-[#7b4336]"><span>PUBLISHED · REAL PROJECT</span><span>• {post.project.currentStage}</span></div>
             <h3 className="mt-2 text-xl font-black tracking-tight text-[#173445]">{post.project.title}</h3>
             <p className="mt-2 text-sm leading-6 text-[#365660]">{post.project.description||"This project is being presented by the team."}</p>
           </div>
           <div className="space-y-3 p-5">
             <p className="text-xs font-bold text-[#566d74]">Posted by {post.author?.fullName} · {post.project.course?.title}</p>
             {post.caption&&<p className="whitespace-pre-wrap break-words text-sm leading-7">{post.caption}</p>}
             <div className="flex flex-wrap items-center gap-2">
               <button type="button" disabled={busy} onClick={()=>void like(post)} aria-pressed={post.reactions.some(x=>x.userId===viewer.id&&x.type==="LIKE")}
                 className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#d5e1db] px-3 text-xs font-black text-[#193e47]">
                 <Heart size={16} fill={post.reactions.some(x=>x.userId===viewer.id&&x.type==="LIKE")?"#db6a61":"none"}/> {post._count.reactions} reactions
               </button>
               <button type="button" disabled={busy} onClick={()=>{if(activePost===post.id){if(window.confirm("Close feedback? Any unposted draft will be discarded."))setActivePost("");}else{if(!activePost||window.confirm("Switch presentation? Any unposted draft will be discarded."))setActivePost(post.id);}}} aria-expanded={activePost===post.id}
                 className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#d5e1db] px-3 text-xs font-black">
                 <MessageCircle size={16}/> {post._count.comments} feedback · {activePost===post.id?"Close":"Open critique"}
               </button>
               {projects.some(p=>p.id===post.project.id)&&<Link className="inline-flex min-h-11 items-center gap-1 text-xs font-black text-[#173445] underline" href={"/evidence?projectId="+encodeURIComponent(post.project.id)}>Open project evidence <ArrowRight size={14}/></Link>}
             </div>
             {activePost===post.id&&<GalleryCritique key={viewer.id+":"+post.id} postId={post.id} projectId={post.project.id} token={token} viewer={viewer} canReflect={projects.some(p=>p.id===post.project.id)} onCount={count=>setFeed(old=>old.map(item=>item.id===post.id?{...item,_count:{...item._count,comments:count}}:item))}/>}
           </div>
         </article>
       ))}</div>
     </section>}
     {viewer&&<CommunityQaBoard token={token} viewer={viewer}/>}
     <section aria-labelledby="samples-heading" className="space-y-4">
       <div><p className="text-xs font-black uppercase tracking-[.14em] text-[#aa4d34]">HOW IT WORKS · DEMO ONLY</p>
         <h2 id="samples-heading" className="mt-1 text-xl font-black text-[#173445] sm:text-2xl">Imagine two teams learning Design Thinking together</h2></div>
       <SampleTeamGallery stage="EMPATHIZE"/>
       <div className="rounded-2xl border border-[#dce6df] bg-[#e7f3ed] p-4 text-xs leading-6 text-[#466268]">
         <p className="flex items-center gap-2 font-black text-[#214e4c]"><ShieldCheck size={16}/> Privacy and resources</p>
         UII stores small feedback interactions and project links on its existing backend. It never automatically publishes personal social profiles. External Miro or Padlet boards may be embedded only with the owner’s permission, and participant data must not be made public without consent.
       </div>
     </section>
   </main>
 </div>;
}
