export const CRITIQUE_PROMPTS = [
  {key:'like',label:'I like',hint:'Name something specific that works well.'},
  {key:'wish',label:'I wish',hint:'Describe an observed gap or a concrete improvement.'},
  {key:'whatIf',label:'What if',hint:'Suggest an alternative or a small experiment.'},
] as const;
export type CritiqueKey = typeof CRITIQUE_PROMPTS[number]['key'];
export type CritiqueDraft = Record<CritiqueKey,string>;
export const emptyCritique = ():CritiqueDraft => ({like:'',wish:'',whatIf:''});
export function formatCritique(draft:CritiqueDraft):string {
  return CRITIQUE_PROMPTS.filter(p=>draft[p.key].trim()).map(p=>p.label+': '+draft[p.key].trim()).join('\n\n');
}
