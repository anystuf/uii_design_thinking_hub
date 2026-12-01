'use client';

import Link from 'next/link';
import {useState} from 'react';
import {ArrowRight, HeartHandshake, Lightbulb, RotateCcw} from 'lucide-react';

const options = [
  {label:'Build a room-booking app.',feedback:'An app might help, but we do not yet know whether the difficulty is finding available seats, noise, opening hours, or something else.'},
  {label:'Add more study rooms.',feedback:'More rooms might help, but first find out whether existing spaces are accessible and suitable for the people using them.'},
  {label:'Talk to students about their actual experiences.',feedback:'Listening and observing can reveal needs you did not expect. Use what you learn to frame the problem before selecting a solution.'},
] as const;

export function WhyDesignThinking(){
  const [choice,setChoice]=useState<number|null>(null);
  return <section id="why" aria-labelledby="why-title" className="scroll-mt-36 border-b border-[#dce6de] bg-[#faf8f1] px-5 py-12 sm:px-9 lg:py-20 xl:px-14">
    <div className="mx-auto grid max-w-[1390px] items-start gap-8 lg:grid-cols-2 lg:gap-14">
      <div className="space-y-5">
        <p className="text-xs font-black uppercase tracking-widest text-[#954020]">Why Design Thinking?</p>
        <h2 id="why-title" className="text-[clamp(2rem,4.2vw,4.35rem)] font-black leading-[1.08] tracking-[-.045em] text-[#173445]">What if we are solving the wrong problem?</h2>
        <p className="max-w-xl text-base leading-7 text-[#405861]">A great idea is not enough. Design Thinking helps you understand what people need, explore alternatives and test your assumptions before investing time and resources in a solution.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-[#f8e7dc] p-4"><Lightbulb aria-hidden="true" className="mb-3"/><h3 className="font-black">Starting with an idea</h3><p className="mt-2 text-sm leading-6">Guess a need → build a solution → discover whether it fits.</p></div>
          <div className="rounded-2xl bg-[#dcefc9] p-4"><HeartHandshake aria-hidden="true" className="mb-3"/><h3 className="font-black">Starting with people</h3><p className="mt-2 text-sm leading-6">Understand a need → explore alternatives → test and improve.</p></div>
        </div>
        <p className="font-bold leading-7 text-[#173445]">Solve the right problem before solving the problem right.</p>
        <p className="text-sm leading-6 text-[#405861]">Useful in engineering, business, public services and everyday life. It complements technical expertise; it does not guarantee a successful solution.</p>
      </div>
      <div className="min-w-0 rounded-[24px] border border-[#c6d8d1] bg-white p-5 shadow-sm sm:p-7">
        <p className="text-xs font-black tracking-widest text-[#954020]">TRY IT · EXAMPLE SCENARIO</p>
        <h3 className="mt-3 text-xl font-black leading-tight">Students struggle to find a quiet place to study.</h3>
        <fieldset className="mt-4 min-w-0 space-y-2"><legend className="mb-3 text-sm font-bold">What would you do first?</legend>
          {options.map((option,i)=><label key={option.label} className={'flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-6 '+(choice===i?'border-[#173445] bg-[#eaf5ed]':'border-[#d5dfd9] bg-[#faf8f1]')}>
            <input type="radio" name="why-first-action" checked={choice===i} onChange={()=>setChoice(i)} className="mt-1.5 size-4 shrink-0 accent-[#173445]"/><span>{option.label}</span>
          </label>)}
        </fieldset>
        {choice!==null&&<div className="mt-4 rounded-xl bg-[#eaf5ed] p-4" role="status"><p className="font-black">{choice===2?'Start with evidence.':'That is one possible solution.'}</p><p className="mt-2 text-sm leading-6">{options[choice].feedback}</p></div>}
        <div className="mt-4 flex flex-wrap items-center gap-3"><Link href="/demo?course=empathy" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#173445] px-4 text-sm font-bold text-white">Explore Empathize <ArrowRight size={16} aria-hidden="true"/></Link>{choice!==null&&<button type="button" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold underline" onClick={()=>setChoice(null)}><RotateCcw size={15} aria-hidden="true"/>Try again</button>}</div>
        <p className="mt-4 text-xs leading-5 text-[#506468]">Optional practice. No account needed, no score, and no student data saved.</p>
      </div>
    </div>
  </section>;
}
