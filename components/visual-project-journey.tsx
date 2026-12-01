'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { NonLinearModes, type JourneyMode } from '@/components/non-linear-modes';
import { authenticatedApi } from '@/lib/authenticated-api';
import { JOURNEY_MODES, stageSummary, journeyEvents, type Stage, type JourneyActivity, type JourneyEvidence, type JourneySnapshot, type JourneyNote } from '@/lib/project-journey';

type Records = { evidence:JourneyEvidence[]|null; snapshots:JourneySnapshot[]|null; notes:JourneyNote[]|null };
const empty: Records = {evidence:null,snapshots:null,notes:null};
const names:Record<Stage,string> = {EMPATHIZE:'Empathize',DEFINE:'Define',IDEATE:'Ideate',PROTOTYPE:'Prototype',TEST:'Test'};
const date = (value:string) => Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString('en-GB') : 'Date unavailable';

export function VisualProjectJourney({projectId,token,activities,stage,onSelect,disabled}:{
  projectId:string; token:string; activities:readonly JourneyActivity[]; stage:Stage; onSelect:(stage:Stage)=>void; disabled:boolean;
}) {
  const [records,setRecords]=useState<Records>(empty);
  const [loading,setLoading]=useState(true);
  const [refresh,setRefresh]=useState(0);
  const [showTimeline,setShowTimeline]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true); setRecords(empty);
    const path='/projects/'+encodeURIComponent(projectId);
    const load=<T,>(suffix:string)=>authenticatedApi<T[]>(path+suffix,token,{signal:controller.signal}).then(value=>{
      if(!Array.isArray(value)) throw new Error('Unexpected response'); return value;
    });
    void Promise.allSettled([load<JourneyEvidence>('/versioned-evidence'),load<JourneySnapshot>('/snapshot-submissions'),load<JourneyNote>('/iteration-notes')]).then(([e,s,n])=>{
      if(controller.signal.aborted)return;
      setRecords({evidence:e.status==='fulfilled'?e.value:null,snapshots:s.status==='fulfilled'?s.value:null,notes:n.status==='fulfilled'?n.value:null});
      setLoading(false);
    });
    return ()=>controller.abort();
  },[projectId,token,refresh]);
  const modeKeys=Object.keys(JOURNEY_MODES) as JourneyMode[];
  const currentMode=modeKeys.find(key=>JOURNEY_MODES[key]===stage);
  const summaries=Object.fromEntries(modeKeys.map(key=>{
    const counts=stageSummary(JOURNEY_MODES[key],activities,records.evidence);
    return [key,counts.drafts+' drafts · '+counts.completed+' completed · '+(counts.evidence===null?'evidence '+(loading?'loading':'unavailable'):counts.evidence+' evidence items')];
  }));
  const selectedActivities=activities.filter(item=>item.mode===stage);
  const selectedEvidence=records.evidence?.filter(item=>item.sprintStage?.stage===stage);
  const timeline=journeyEvents(activities,records.evidence,records.snapshots,records.notes);
  const missing=Object.values(records).some(value=>value===null);
  const href='/evidence?projectId='+encodeURIComponent(projectId);
  return <section aria-labelledby="project-journey-heading" data-testid="visual-project-journey" className="min-w-0 space-y-4 rounded-2xl border border-[#d2dcd6] bg-[#faf8f1] p-4 text-[#173445] sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-widest text-[#476c5f]">UII · Your team&apos;s real work</p><h3 id="project-journey-heading" className="mt-1 text-xl font-black tracking-tight">Visual Project Journey</h3><p className="mt-1 text-sm leading-6 text-[#46616b]">One journey. No fixed path. Select any mode to inspect saved work. Counts are records, not grades or percentage completion.</p></div>
      <button type="button" disabled={loading||disabled} onClick={()=>setRefresh(value=>value+1)} className="min-h-11 rounded-xl border border-[#b4c6bd] bg-white px-3 text-sm font-bold disabled:opacity-60">Refresh records</button>
    </div>
    <p role="status" className="text-sm text-[#46616b]">{loading?'Loading evidence, reviews and iteration notes…':missing?'Some records could not be loaded. Unavailable does not mean zero. Refresh to retry.':'Evidence, submissions and notes loaded from the server.'}</p>
    <NonLinearModes compact onSelect={key=>onSelect(JOURNEY_MODES[key])} selectedMode={currentMode} summaries={summaries} disabled={disabled}/>
    <section aria-label="Selected mode records" className="space-y-3 rounded-xl border border-[#d2dcd6] bg-white p-4">
      <h4 className="font-black">{names[stage]} · Saved work</h4>
      <p className="text-xs text-[#46616b]">Only saved activity records appear here. Unsaved edits are not counted.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0"><h5 className="text-sm font-bold">Activities</h5>{selectedActivities.length?<ul className="mt-2 space-y-2">{selectedActivities.map(item=><li key={item.id} className="break-words rounded-lg bg-[#f4f7f5] p-2 text-sm">{item.template.name}<span className="block text-xs text-[#46616b]">{item.status} · {date(item.updatedAt)}</span></li>)}</ul>:<p className="mt-2 text-sm text-[#46616b]">No saved activities in this mode.</p>}</div>
        <div className="min-w-0"><h5 className="text-sm font-bold">Evidence</h5>{selectedEvidence===undefined?<p className="mt-2 text-sm text-[#46616b]">{loading?'Loading…':'Evidence unavailable.'}</p>:selectedEvidence.length?<ul className="mt-2 space-y-2">{selectedEvidence.map(item=><li key={item.id} className="break-words rounded-lg bg-[#f4f7f5] p-2 text-sm">{item.title}<span className="block text-xs text-[#46616b]">Active version {item.activeVersion} · {item.versions.length} stored versions</span></li>)}</ul>:<p className="mt-2 text-sm text-[#46616b]">No saved evidence in this mode.</p>}</div>
      </div>
      <Link href={href} className="inline-flex min-h-11 items-center font-bold underline focus-visible:outline-2">Open Evidence &amp; Feedback →</Link>
    </section>
    <details className="rounded-xl border border-[#d2dcd6] bg-white p-3"><summary className="min-h-11 cursor-pointer font-bold">Project submissions &amp; lecturer feedback</summary><p className="text-xs text-[#46616b]">Assessments belong to submitted snapshots, not automatically to an entire Design Thinking mode.</p>
      {records.snapshots===null?<p className="mt-2 text-sm">{loading?'Loading submissions…':'Submissions unavailable.'}</p>:records.snapshots.length===0?<p className="mt-2 text-sm">No submitted snapshots.</p>:<ul className="mt-3 space-y-3">{records.snapshots.slice(0,5).map(item=><li key={item.id} className="break-words rounded-xl bg-[#f4f7f5] p-3 text-sm"><p className="font-bold">{item.scopeKey} · v{item.version} · {item.status}</p><p className="text-xs">{date(item.submittedAt)}</p>{item.assessments?.length?item.assessments.map(a=><div key={a.id} className="mt-2 border-t pt-2"><p className="font-bold">{a.decision.replaceAll('_',' ')} · {a.totalScore}/100</p>{a.feedback&&<p className="mt-1 whitespace-pre-wrap break-words">{a.feedback}</p>}</div>):<p className="mt-2 text-xs">No assessment returned for this snapshot.</p>}</li>)}</ul>}
      <Link href={href} className="mt-2 inline-flex min-h-11 items-center text-sm font-bold underline">View full submission history</Link>
    </details>
    <section className="rounded-xl border border-[#d2dcd6] bg-white p-3"><h4 className="font-bold">Gallery Walk · Peer feedback</h4><p className="mt-1 text-sm text-[#46616b]">Read critique on shared presentations, then record your next decision privately. Sharing requires lecturer approval and owner consent.</p><div className="flex flex-wrap gap-4"><Link href="/community#gallery-walk" className="inline-flex min-h-11 items-center text-sm font-bold underline">Explore Gallery Walk</Link><Link href={href+"#iteration-notes"} className="inline-flex min-h-11 items-center text-sm font-bold underline">Record an iteration</Link></div></section>
    <details className="rounded-xl border border-[#d2dcd6] bg-white p-3"><summary className="min-h-11 cursor-pointer font-bold">Iteration notes</summary>{records.notes===null?<p className="text-sm">{loading?'Loading notes…':'Notes unavailable.'}</p>:records.notes.length===0?<p className="text-sm">No iteration notes recorded.</p>:<ul className="space-y-2">{records.notes.slice(0,5).map(n=><li key={n.id} className="break-words rounded-lg bg-[#f4f7f5] p-3 text-sm"><p className="font-bold">{n.mode?names[n.mode]:'Project'} · {date(n.createdAt)}</p><p className="mt-1">{n.reason}</p><p className="mt-1 font-semibold">Next decision: {n.nextDecision}</p></li>)}</ul>}</details>
    <details className="rounded-xl border border-[#d2dcd6] bg-white p-3"><summary className="min-h-11 cursor-pointer font-bold">Recorded timeline</summary><p className="text-xs text-[#46616b]">Newest first. Includes last saved activity updates, evidence versions, submissions and iteration notes; not a full edit history.</p>{timeline.length?<ol className="mt-3 space-y-2 border-l-2 border-[#a3c6b4] pl-3">{timeline.slice(0,showTimeline?timeline.length:10).map(event=><li key={event.id} className="break-words rounded-lg bg-[#f4f7f5] p-3 text-sm"><time dateTime={event.at} className="text-xs text-[#46616b]">{date(event.at)}</time><p className="font-bold">{event.stage?names[event.stage]+' · ':''}{event.title}</p><p>{event.detail}</p></li>)}</ol>:<p className="mt-2 text-sm">{loading||missing?'No dated records available yet.':'No dated records returned.'}</p>}{timeline.length>10&&<button type="button" onClick={()=>setShowTimeline(value=>!value)} className="min-h-11 text-sm font-bold underline">{showTimeline?'Show recent 10':'Show all '+timeline.length+' events'}</button>}</details>
  </section>;
}
