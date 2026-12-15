import {test,expect} from '@playwright/test';
import {emptyCritique,formatCritique} from '../lib/gallery-critique';

test('structured feedback stays within the existing comment contract',()=>{
 expect(formatCritique(emptyCritique())).toBe('');
 expect(formatCritique({like:' Clear poster ',wish:'',whatIf:'Try a paper prototype'})).toBe('I like: Clear poster\n\nWhat if: Try a paper prototype');
 expect(formatCritique({like:'x'.repeat(600),wish:'y'.repeat(600),whatIf:'z'.repeat(600)}).length).toBeLessThan(2000);
});

test('Gallery Walk confirms uncertain critique against server records',async({page})=>{
 test.skip(!!process.env.E2E_BASE_URL,'Local fixtures only');
 await page.setViewportSize({width:320,height:840});
 await page.addInitScript(()=>localStorage.setItem('sb-example-auth-token',JSON.stringify({access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'student',email:'student@example.test'}})));
 const viewer={id:'student',fullName:'Fixture Student',role:'STUDENT'};
 const project={id:'project',title:'Quiet Study',description:'Explore student study spaces',currentStage:'IDEATE',course:{id:'course',title:'Design Thinking'}};
 const comments:{id:string;content:string;author:typeof viewer;createdAt:string}[]=[];
 let writes=0;
 await page.route('http://localhost:4000/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  let result:unknown=[];
  if(path==='/auth/me')result=viewer;
  else if(path==='/projects')result=[{id:'project',title:'Quiet Study',ownerId:'student',status:'APPROVED',courseId:'course'}];
  else if(path==='/community/feed')result=[{id:'post',caption:'Try our concept',publishedAt:'2026-11-30T00:00:00Z',author:viewer,project,comments:[],reactions:[],_count:{comments:comments.length,reactions:0}}];
  else if(path==='/community/posts/post/comments'){
    if(route.request().method()==='POST'){writes++;comments.push({id:'comment',content:route.request().postDataJSON().content,author:viewer,createdAt:'2026-12-01T00:00:00Z'});return route.fulfill({status:503,json:{message:'Response lost'}});}
    result=comments;
  }
  await route.fulfill({json:result,headers:{'Access-Control-Allow-Origin':'*'}});
 });
 await page.goto('/community');
 await expect(page.getByRole('heading',{name:'Gallery Walk · Shared projects'})).toBeVisible();
 await page.getByRole('button',{name:/Open critique/}).click();
 const panel=page.getByRole('region',{name:'Gallery Walk peer feedback'});
 await expect(panel.getByText('No feedback yet.')).toBeVisible();
 await panel.getByRole('textbox',{name:/I like/}).fill('The problem is grounded in observations.');
 await panel.getByRole('textbox',{name:/What if/}).fill('Try a paper prototype.');
 await panel.getByRole('button',{name:'Post peer feedback'}).click();
 await expect(panel.getByRole('alert')).toContainText('Could not confirm');
 await expect(panel.getByRole('textbox',{name:/What if/})).toHaveValue('Try a paper prototype.');
 await expect(panel.getByRole('button',{name:'Post peer feedback'})).toBeDisabled();
 await panel.getByRole('button',{name:'Check feedback before retrying'}).click();
 await expect(panel.getByRole('status').filter({hasText:'found on the server'})).toBeVisible();
 expect(writes).toBe(1);
 await expect(panel.getByRole('link',{name:/Reflect on feedback/})).toHaveAttribute('href','/evidence?projectId=project#iteration-notes');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
