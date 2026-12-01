'use client';
import Link from 'next/link';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {authenticatedApi} from '@/lib/authenticated-api';
import {CRITIQUE_PROMPTS,emptyCritique,formatCritique} from '@/lib/gallery-critique';

type Comment={id:string;content:string;author:{id:string;fullName:string;role:string};createdAt:string;replies?:Comment[]};
export function GalleryCritique({postId,projectId,token,viewer,canReflect,onCount}:{
  postId:string;projectId:string;token:string;viewer:{id:string;role:string};canReflect:boolean;onCount:(count:number)=>void;
}){
 const [comments,setComments]=useState<Comment[]|null>(null);
 const [draft,setDraft]=useState(emptyCritique);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [uncertain,setUncertain]=useState<{content:string;priorIds:string[]}|null>(null);
 const mounted=useRef(false); const lock=useRef(false);
 const base='/community/posts/'+encodeURIComponent(postId)+'/comments';
 const content=formatCritique(draft);
 useEffect(()=>{
   mounted.current=true;
   const abort=new AbortController();
   setBusy(true);
   void authenticatedApi<Comment[]>(base,token,{signal:abort.signal}).then(items=>{
     if(!abort.signal.aborted){if(!Array.isArray(items))throw new Error('Invalid response');setComments(items);}
   }).catch(()=>{if(!abort.signal.aborted)setError('Could not load feedback. Refresh to retry.');}).finally(()=>{if(!abort.signal.aborted)setBusy(false);});
   return()=>{mounted.current=false;abort.abort();};
 },[base,token]);
 async function refresh(){
   if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');
   try{
     const items=await authenticatedApi<Comment[]>(base,token);
     if(!Array.isArray(items))throw new Error('Invalid response');
     if(!mounted.current)return;
     setComments(items);onCount(items.length+items.reduce((n,c)=>n+(c.replies?.length??0),0));
     if(uncertain){
       const match=items.some(c=>c.author?.id===viewer.id&&c.content===uncertain.content&&!uncertain.priorIds.includes(c.id));
       if(match){setDraft(emptyCritique());setNotice('Your feedback was found on the server.');}
       else setNotice('No matching new comment was found. Review the list before choosing to post again.');
       setUncertain(null);
     }
   }catch{if(mounted.current)setError('Could not verify feedback. Your draft remains in this panel.');}
   finally{lock.current=false;if(mounted.current)setBusy(false);}
 }
 async function send(event:FormEvent){
   event.preventDefault();if(lock.current||busy||uncertain||!comments||!content||content.length>2000)return;
   lock.current=true;setBusy(true);setError('');setNotice('');
   try{
     const saved=await authenticatedApi<Comment>(base,token,{method:'POST',body:JSON.stringify({content})});
     if(!saved?.id||saved.content!==content||saved.author?.id!==viewer.id)throw new Error('Unverified response');
     if(!mounted.current)return;
     const next=[...comments.filter(c=>c.id!==saved.id),saved];setComments(next);onCount(next.length+next.reduce((n,c)=>n+(c.replies?.length??0),0));setDraft(emptyCritique());setNotice('Feedback posted to the signed-in Community.');
   }catch{if(mounted.current){setUncertain({content,priorIds:comments.map(c=>c.id)});setError('Could not confirm the post. Your draft remains here. Check feedback before retrying.');}}
   finally{lock.current=false;if(mounted.current)setBusy(false);}
 }
 async function remove(id:string){
   if(lock.current||busy||!window.confirm('Remove this feedback from Community?'))return;
   lock.current=true;setBusy(true);setError('');setNotice('');
   try{
     await authenticatedApi('/community/comments/'+encodeURIComponent(id),token,{method:'DELETE'});
     const items=await authenticatedApi<Comment[]>(base,token);
     if(!mounted.current)return;setComments(items);onCount(items.length+items.reduce((n,c)=>n+(c.replies?.length??0),0));setNotice('Feedback list refreshed after removal.');
   }catch{if(mounted.current)setError('Could not confirm removal. Refresh the feedback list.');}
   finally{lock.current=false;if(mounted.current)setBusy(false);}
 }
 return <section aria-label="Gallery Walk peer feedback" className="space-y-3 rounded-2xl border border-[#dce6de] bg-[#f7f9f4] p-3 sm:p-4">
   <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-black text-[#173445]">Gallery Walk critique</h4><button type="button" disabled={busy} onClick={()=>void refresh()} className="min-h-11 rounded-lg border bg-white px-3 text-sm font-bold disabled:opacity-50">{uncertain?'Check feedback before retrying':'Refresh feedback'}</button></div>
   <p className="text-sm leading-6 text-[#46616b]">Feedback is visible to signed-in Community members. Comment on the shared presentation, not private team data. This is peer critique, not a lecturer grade.</p>
   {error&&<p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
   {notice&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
   {comments===null?<p role="status" className="text-sm">{busy?'Loading feedback…':'Feedback unavailable.'}</p>:comments.length===0?<p className="text-sm">No feedback yet.</p>:<ul className="space-y-2">{comments.map(c=><li key={c.id} className="min-w-0 break-words rounded-xl bg-white p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold">{c.author?.fullName} · {c.author?.role}</p>{(viewer.id===c.author?.id||viewer.role==='ADMIN')&&<button type="button" disabled={busy} onClick={()=>void remove(c.id)} className="min-h-11 text-xs font-bold text-rose-800 underline">Remove feedback</button>}</div>
    <p className="whitespace-pre-wrap break-words text-sm leading-6">{c.content}</p>
    {c.replies?.map(reply=><div key={reply.id} className="mt-2 rounded-lg bg-[#e7f5ed] p-2 text-sm"><strong>{reply.author?.fullName}: </strong>{reply.content}</div>)}
   </li>)}</ul>}
   <form onSubmit={event=>void send(event)} className="space-y-3">
     <fieldset disabled={busy||!!uncertain} className="min-w-0 space-y-2"><legend className="text-sm font-bold">Leave constructive feedback</legend><p className="text-xs">Fill at least one prompt. Be specific, kind and actionable.</p>
       {CRITIQUE_PROMPTS.map((prompt,index)=><label key={prompt.key} className="block min-w-0 rounded-xl p-3 text-sm font-bold" style={{backgroundColor:['#dcefc9','#fee0c6','#e4e3fb'][index]}}>{prompt.label}<span className="mt-1 block text-xs font-normal">{prompt.hint}</span><textarea rows={2} maxLength={600} value={draft[prompt.key]} onChange={event=>setDraft(old=>({...old,[prompt.key]:event.target.value}))} className="mt-2 w-full rounded-lg border border-[#b8c9c2] bg-white p-2 text-base font-normal"/></label>)}
     </fieldset>
     <p className="text-xs text-[#46616b]">{content.length}/2000 characters · {uncertain?'Check the server before posting again.':'Your draft is not posted until confirmed.'}</p>
     <button disabled={busy||!!uncertain||comments===null||!content||content.length>2000} className="min-h-11 rounded-full bg-[#173445] px-4 text-sm font-bold text-white disabled:opacity-50">{busy?'Working…':'Post peer feedback'}</button>
   </form>
   {canReflect&&<Link href={'/evidence?projectId='+encodeURIComponent(projectId)+'#iteration-notes'} className="inline-flex min-h-11 items-center text-sm font-bold underline">Reflect on feedback in private iteration notes →</Link>}
 </section>;
}
