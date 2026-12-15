import type { JourneyMode } from '@/components/non-linear-modes';

export type Stage = 'EMPATHIZE' | 'DEFINE' | 'IDEATE' | 'PROTOTYPE' | 'TEST';
export const JOURNEY_MODES: Record<JourneyMode, Stage> = {
  empathy:'EMPATHIZE', framing:'DEFINE', ideation:'IDEATE', prototyping:'PROTOTYPE', iteration:'TEST',
};
export type JourneyActivity = { id:string; mode:Stage; status:string; updatedAt:string; template:{name:string} };
export type JourneyEvidence = { id:string; title:string; activeVersion:number; sprintStage:{stage:Stage}; versions:{id:string;version:number;title:string;createdAt:string}[] };
export type JourneySnapshot = { id:string; version:number; scopeKey:string; status:string; submittedAt:string; assessments?:{id:string;decision:string;feedback?:string|null;totalScore:number}[] };
export type JourneyNote = { id:string; mode?:Stage|null; reason:string; nextDecision:string; createdAt:string };
export type JourneyEvent = { id:string; title:string; detail:string; at:string; stage:Stage|null };

export function stageSummary(stage:Stage, activities:readonly JourneyActivity[], evidence:readonly JourneyEvidence[]|null) {
  const records = activities.filter(item => item.mode === stage);
  return { drafts:records.filter(item=>item.status==='DRAFT').length,
    completed:records.filter(item=>item.status==='COMPLETED').length,
    evidence:evidence===null?null:evidence.filter(item=>item.sprintStage?.stage===stage).length };
}

/** A recorded-events summary, not a reconstruction of past activity states. */
export function journeyEvents(activities:readonly JourneyActivity[], evidence:readonly JourneyEvidence[]|null, snapshots:readonly JourneySnapshot[]|null, notes:readonly JourneyNote[]|null):JourneyEvent[] {
  const events:JourneyEvent[] = [
    ...activities.map(a=>({id:'activity:'+a.id,title:a.template.name,detail:'Last recorded activity update · '+a.status,at:a.updatedAt,stage:a.mode})),
    ...(evidence??[]).flatMap(e=>e.versions.map(v=>({id:'version:'+v.id,title:v.title,detail:'Evidence version '+v.version,at:v.createdAt,stage:e.sprintStage?.stage??null}))),
    ...(snapshots??[]).map(s=>({id:'snapshot:'+s.id,title:s.scopeKey+' · v'+s.version,detail:'Snapshot submitted',at:s.submittedAt,stage:null})),
    ...(notes??[]).map(n=>({id:'note:'+n.id,title:'Iteration note',detail:n.nextDecision,at:n.createdAt,stage:n.mode??null})),
  ];
  return events.filter(e=>Number.isFinite(Date.parse(e.at))).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id));
}
