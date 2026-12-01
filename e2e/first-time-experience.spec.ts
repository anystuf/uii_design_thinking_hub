import { expect, test } from '@playwright/test';
import { classroomEntry, classroomDestination, learningReturnPath } from '../lib/classroom-entry';
import { authRedirectUrl } from '../lib/auth-redirect';
import { FIRST_FINDINGS_TITLE } from '../lib/first-findings';
import { deterministicGuide } from '../lib/uii-assistant-knowledge';

test('only fixed classroom intents survive auth; never arbitrary return URLs or roles',()=>{
 expect(classroomEntry('?entry=pilot')).toBe('pilot');
 expect(classroomDestination('pilot')).toBe('/classroom?pilot=first-findings');
 expect(classroomEntry('?entry=https://outside.example&role=ADMIN')).toBeNull();
 expect(learningReturnPath('/learn','?entry=classroom&role=ADMIN&next=//outside.example')).toBe('/learn?entry=classroom');
 expect(authRedirectUrl('https://uii-design-thinking-hub-preview.vercel.app',learningReturnPath('/learn','?entry=pilot'))).toBe('https://uii-design-thinking-hub-staging.vercel.app/learn?entry=pilot');
 expect(deterministicGuide('What should I do first?','GUEST','/classroom').links[0].href).toBe('/classroom');
 expect(deterministicGuide('Why Design Thinking?','GUEST','/').text).toContain('understand real needs');
});

test('public learning topics survive auth without preserving untrusted query values',()=>{
 for(const topic of ['foundations','empathy','framing','ideation','prototyping','iteration']){
  const path=learningReturnPath('/learn','?topic='+topic+'&role=ADMIN&next=//outside.example');
  expect(path).toBe('/learn?topic='+topic);
  expect(authRedirectUrl('https://uii-dt-thanh-pilot.vercel.app',path)).toBe('https://uii-dt-thanh-pilot.vercel.app/learn?topic='+topic);
 }
 expect(learningReturnPath('/learn','?topic=https://outside.example')).toBe('/learn');
 expect(learningReturnPath('/learn','?entry=pilot&topic=empathy')).toBe('/learn?entry=pilot');
 expect(learningReturnPath('/dashboard','?topic=empathy')).toBe('/dashboard');
});

test('first-time visitor can understand the purpose and find the classroom entry at 320px',async({page})=>{
 test.skip(!!process.env.E2E_BASE_URL,'Local fixture only');
 await page.setViewportSize({width:320,height:844});
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'What brings you here?'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'What if we are solving the wrong problem?'})).toBeVisible();
 const challenge=page.getByRole('group',{name:'What would you do first?'});
 await challenge.getByRole('radio',{name:'Build a room-booking app.'}).check();
 await expect(page.getByRole('status').filter({hasText:'That is one possible solution.'})).toBeVisible();
 await challenge.getByRole('radio',{name:'Talk to students about their actual experiences.'}).check();
 await expect(page.getByRole('status').filter({hasText:'Start with evidence.'})).toBeVisible();
 await expect(page.getByRole('link',{name:'Explore Empathize',exact:true})).toHaveAttribute('href','/demo?course=empathy');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('link',{name:/I am here for my class/}).click();
 await expect(page).toHaveURL(/\/learn\?entry=classroom$/);
 await expect(page.getByRole('heading',{name:'Continue to your classroom'})).toBeVisible();
});

test('homepage connects all five modes to the live learning workspace',async({page})=>{
 test.skip(!!process.env.E2E_BASE_URL,'Local fixture only');
 await page.goto('/');
 const nav=page.getByRole('navigation',{name:'Live learning topics'});
 for(const [label,topic] of [['Empathize','empathy'],['Define','framing'],['Ideate','ideation'],['Prototype','prototyping'],['Test','iteration']]){
  await expect(nav.getByRole('link',{name:label,exact:true})).toHaveAttribute('href','/learn?topic='+topic);
 }
 await nav.getByRole('link',{name:'Empathize',exact:true}).click();
 await expect(page).toHaveURL(url=>url.pathname==='/learn' && url.searchParams.get('topic')==='empathy');
 await expect(page.getByRole('heading',{name:'Continue exploring Empathize'})).toBeVisible();
});

test('pilot invitation preserves intent in Google redirect',async({page})=>{
 test.skip(!!process.env.E2E_BASE_URL,'Local OAuth fixture only');
 await page.route('https://example.supabase.co/auth/v1/authorize?**',route=>route.fulfill({body:'OAuth fixture'}));
 await page.goto('/pilot');
 await page.getByRole('link',{name:/Sign in with a test account/}).click();
 await expect(page.getByRole('heading',{name:'Continue to the classroom pilot'})).toBeVisible();
 const req=page.waitForRequest(url=>url.url().startsWith('https://example.supabase.co/auth/v1/authorize?'));
 await page.getByRole('button',{name:'Continue with Google'}).click();
 expect(new URL((await req).url()).searchParams.get('redirect_to')).toBe('http://localhost:3100/learn?entry=pilot');
});

for(const variant of ['empty','ready','saved','submitted'] as const){
 test('pilot onboarding recommends verified next action: '+variant,async({page})=>{
  test.skip(!!process.env.E2E_BASE_URL,'Synthetic local fixture only');
  await page.addInitScript(()=>localStorage.setItem('sb-example-auth-token',JSON.stringify({access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'fixture-student',email:'student@example.test'}})));
  let writes=0;
  await page.route('http://localhost:4000/**',async route=>{
   if(!['GET','OPTIONS'].includes(route.request().method())) writes++;
   const path=new URL(route.request().url()).pathname;
   let data:unknown=[];
   if(path==='/auth/me') data={id:'fixture-student',role:'STUDENT',fullName:'Fixture student'};
   if(path==='/courses/my-enrollments'&&variant!=='empty')data=[{id:'enrollment',courseId:'course',course:{id:'course',title:'Pilot course',status:'PUBLISHED'}}];
   if(path==='/teams/my'&&variant!=='empty')data=[{id:'team',title:'Authorized test team',currentStage:'DEFINE'}];
   if(path==='/projects/team/versioned-evidence'&&(variant==='saved'||variant==='submitted'))data=[{id:'evidence',title:FIRST_FINDINGS_TITLE,versions:[{id:'version'}]}];
   if(path==='/projects/team/snapshot-submissions'&&variant==='submitted')data=[{id:'submission',version:1,status:'SUBMITTED',submittedAt:'2026-12-01T00:00:00Z'}];
   await route.fulfill({json:data});
  });
  await page.goto('/learn?entry=pilot');
  await expect(page).toHaveURL(/\/classroom\?pilot=first-findings$/);
  const next=page.getByRole('region',{name:'Your next step'});
  const expected={empty:'Enroll in course',ready:'Start First Findings',saved:'Prepare your one-slide summary',submitted:'View submitted work'};
  await expect(next.getByRole('heading',{name:expected[variant],exact:true})).toBeVisible();
  const href={empty:'/learn',ready:'/classroom/first-findings?projectId=team',saved:'/evidence?projectId=team',submitted:'/evidence?projectId=team'};
  await expect(next.getByRole('link')).toHaveAttribute('href',href[variant]);
  expect(writes).toBe(0);
 });
}
