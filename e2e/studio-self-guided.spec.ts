import { test, expect } from "@playwright/test";
import { getStudioGuidedStep } from "../lib/studio-guidance";
import { stageSummary, journeyEvents } from "../lib/project-journey";
import { activityFieldFilled, parseCrazyEight, serializeCrazyEight } from "../lib/activity-canvas";

test("guidance selects genuine next steps without inventing progress or forcing stages", () => {
  const base = {
    courseId: "course", challenges: [{ id: "challenge", status: "PUBLISHED" }],
    challengeId: null as string | null, teamId: null as string | null,
    myTeams: [] as {id:string;challengeId:string}[], invitationCount: 0,
    templates: [{ id: "template", mode: "EMPATHIZE" as const }],
    activities: [] as {id:string;mode:"EMPATHIZE";status:string;templateId:string}[],
    mode: "EMPATHIZE" as const,
  };
  expect(getStudioGuidedStep({...base,courseId:""}).kind).toBe("enroll");
  expect(getStudioGuidedStep(base).kind).toBe("choose-challenge");
  expect(getStudioGuidedStep({...base,challenges:[]}).kind).toBe("await-challenge");
  expect(getStudioGuidedStep({...base,challengeId:"challenge"}).kind).toBe("create-team");
  expect(getStudioGuidedStep({...base,challengeId:"challenge",invitationCount:1}).kind).toBe("accept-invitation");
  expect(getStudioGuidedStep({...base,challengeId:"challenge",myTeams:[{id:"team",challengeId:"challenge"}]}).kind).toBe("choose-team");
  expect(getStudioGuidedStep({...base,challengeId:"challenge",teamId:"team"}).kind).toBe("start");
  expect(getStudioGuidedStep({...base,challengeId:"challenge",teamId:"team",activities:[
    {id:"draft",mode:"EMPATHIZE",status:"DRAFT",templateId:"template"},
  ]}).kind).toBe("resume");
  expect(getStudioGuidedStep({...base,challengeId:"challenge",teamId:"team",activities:[
    {id:"complete",mode:"EMPATHIZE",status:"COMPLETED",templateId:"template"},
  ]}).kind).toBe("evidence");
});

test("student explores a real Studio task from existing team to persisted evidence, mobile-first", async ({page}) => {
  test.skip(!!process.env.E2E_BASE_URL, "Local API fixtures only");
  await page.setViewportSize({width:320,height:840});
  await page.addInitScript(() => localStorage.setItem("sb-example-auth-token",JSON.stringify({
    access_token:"fixture-token",refresh_token:"fixture-refresh",
    expires_at:Math.floor(Date.now()/1000)+3600,
    user:{id:"student-1",email:"student@example.test"},
  })));
  const course={id:"course",title:"Design Thinking Foundations",status:"PUBLISHED",createdById:"teacher"};
  const challenge={id:"challenge",courseId:"course",title:"Study spaces",brief:"Find quiet study spaces",
    status:"PUBLISHED",milestones:[]};
  const team={id:"team",title:"Team Green",ownerId:"student-1",challengeId:"challenge",currentStage:"EMPATHIZE",
    members:[{id:"member",userId:"student-1",role:"OWNER",
      user:{id:"student-1",fullName:"Learner One",email:"student@example.test"}}],
    tasks:[],challenge};
  const template={id:"template",name:"Interview Guide",slug:"interview-guide",mode:"EMPATHIZE",
    description:"Talk to real users",instructions:"Ask about a real recent experience",
    fields:[{key:"question",label:"First interview question",type:"textarea"}]};
  type Activity={id:string;templateId:string;template:typeof template;mode:"EMPATHIZE";status:"DRAFT"|"COMPLETED";content:Record<string,string>;createdAt:string;updatedAt:string};
  const activities:Activity[]=[];
  let created=0, completed=0, failedOnce=false;
  await page.route("http://localhost:4000/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    const method=route.request().method();
    let result:unknown=[];
    if(path==="/auth/me")result={id:"student-1",fullName:"Learner One",role:"STUDENT"};
    else if(path==="/courses")result=[course];
    else if(path==="/courses/my-enrollments")result=[{course}];
    else if(path==="/activity-templates")result=[template];
    else if(path==="/teams/my")result=[team];
    else if(path==="/team-invitations/my")result=[];
    else if(path==="/courses/course/challenges")result=[challenge];
    else if(path==="/challenges/challenge")result=challenge;
    else if(path==="/challenges/challenge/teams")result=[team];
    else if(path==="/challenges/challenge/activities")result=[];
    else if(path==="/teams/team")result=team;
    else if(path==="/projects/team/versioned-evidence")result=[{id:"e-1",title:"Interview evidence",activeVersion:1,sprintStage:{stage:"EMPATHIZE"},versions:[{id:"v-1",version:1,title:"Interview evidence",createdAt:"2026-11-22T00:00:00Z"}]}];
    else if(path==="/projects/team/snapshot-submissions")result=[{id:"s-1",version:1,scopeKey:"PROJECT",status:"REVIEWED",submittedAt:"2026-11-23T00:00:00Z",assessments:[{id:"a-1",decision:"REVISION_REQUESTED",feedback:"Add observation evidence.",totalScore:70}]}];
    else if(path==="/projects/team/iteration-notes")return route.fulfill({status:503,json:{message:"Temporary unavailable"}});
    else if(path==="/projects/team/activities"&&method==="GET")result=activities;
    else if(path==="/projects/team/activities"&&method==="POST"){
      created++;
      const a:Activity={id:"activity-1",templateId:"template",template,mode:"EMPATHIZE",
        status:"DRAFT",content:{},createdAt:"2026-11-21T00:00:00Z",updatedAt:"2026-11-21T00:00:00Z"};
      activities.push(a);result=a;
    }else if(path==="/project-activities/activity-1"&&method==="PATCH"){
      const body=route.request().postDataJSON();
      if (!failedOnce) { failedOnce=true; return route.fulfill({status:503,json:{message:"Temporary failure"}}); }
      const a=activities[0];
      a.content=body.content;a.status=body.status;
      if(body.status==="COMPLETED")completed++;
      result=a;
    }else if(path.startsWith("/projects/team/discussion"))result=[];
    await route.fulfill({json:result,headers:{"Access-Control-Allow-Origin":"*"}});
  });
  await page.goto("/studio?course=course");
  const guide=page.getByTestId("studio-guided-journey");
  await expect(guide).toContainText("Khám phá một thử thách thực tế");
  await expect(guide.getByRole("button",{name:"Xem thử thách"})).toBeVisible();
  await expect(page.getByText("Hai nhóm, hai cách tiếp cận.")).toBeHidden();
  await guide.getByRole("button",{name:"Xem thử thách"}).click();
  await expect(guide).toContainText("Tiếp tục cùng nhóm của bạn");
  await guide.getByRole("button",{name:"Mở không gian nhóm"}).click();
  await expect(guide).toContainText("Thử một phương pháp nhỏ");
  const journey=page.getByTestId("visual-project-journey");
  await expect(journey.getByRole("status")).toContainText("Unavailable does not mean zero");
  await expect(journey.getByRole("button",{name:/MODE \/ 01.*Empathize/})).toContainText("1 evidence items");
  await expect(journey.getByRole("region",{name:"Selected mode records"})).toContainText("Interview evidence");
  await journey.getByText("Project submissions & lecturer feedback",{exact:true}).click();
  await expect(journey.getByText("Add observation evidence.")).toBeVisible();
  await journey.getByText("Project submissions & lecturer feedback",{exact:true}).click();
  await journey.getByRole("button",{name:/MODE \/ 03.*Ideate/}).click();
  await expect(journey.getByRole("region",{name:"Selected mode records"})).toContainText("No saved evidence in this mode");
  await journey.getByRole("button",{name:/MODE \/ 01.*Empathize/}).click();
  await expect(page.getByText("Taskboard")).toBeHidden();
  await expect(guide.getByTestId("studio-extra-guidance")).not.toHaveAttribute("open");
  await guide.getByRole("button",{name:"Bắt đầu hoạt động"}).click();
  await expect(page.getByLabel("First interview question")).toBeVisible();
  expect(created).toBe(1);
  await page.getByLabel("First interview question").fill("When did you last have trouble finding a quiet place?");
  await expect(page.getByText("1 of 1 fields filled")).toBeVisible();
  await page.getByRole("button",{name:"Complete activity"}).click();
  await expect(page.getByRole("alert").filter({hasText:"Could not confirm the save"})).toBeVisible();
  await expect(page.getByLabel("First interview question")).toHaveValue("When did you last have trouble finding a quiet place?");
  expect(completed).toBe(0);
  await page.getByRole("button",{name:"Complete activity"}).click();
  await expect(guide).toContainText("Bạn đã hoàn thành một hoạt động");
  await expect(guide.getByRole("link",{name:"Lưu minh chứng"}))
    .toHaveAttribute("href","/evidence?projectId=team");
  expect(completed).toBe(1);
  await expect(journey.getByRole("button",{name:/MODE \/ 01.*Empathize/})).toContainText("1 completed");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test("guide is voluntary and advanced methods remain discoverable", async ({page}) => {
  test.skip(!!process.env.E2E_BASE_URL, "Local API fixtures only");
  await page.addInitScript(() => localStorage.setItem("sb-example-auth-token",JSON.stringify({
    access_token:"fixture-token",refresh_token:"fixture-refresh",
    expires_at:Math.floor(Date.now()/1000)+3600,
    user:{id:"student-1",email:"student@example.test"},
  })));
  await page.route("http://localhost:4000/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    let result:unknown=[];
    if(path==="/auth/me")result={id:"student-1",fullName:"Learner",role:"STUDENT"};
    if(path==="/courses")result=[{id:"course",title:"Course",status:"PUBLISHED",createdById:"teacher"}];
    if(path==="/courses/my-enrollments")result=[{course:{id:"course",title:"Course",status:"PUBLISHED",createdById:"teacher"}}];
    await route.fulfill({json:result});
  });
  await page.goto("/studio");
  const guide=page.getByTestId("studio-guided-journey");
  await expect(guide).toContainText("Chưa có thử thách để tham gia");
  await guide.getByRole("button",{name:"Thu gọn hướng dẫn"}).click();
  await expect(guide.getByRole("button",{name:"Mở gợi ý"})).toBeVisible();
  await guide.getByRole("button",{name:"Mở gợi ý"}).click();
  const extra=guide.getByTestId("studio-extra-guidance");
  await extra.locator("summary").click();
  await expect(extra).toHaveAttribute("open");
  await extra.getByRole("button",{name:"Ideate"}).click();
  await expect(extra.getByRole("button",{name:"Ideate"})).toHaveAttribute("aria-pressed","true");
});


test("Crazy 8s text sketches preserve legacy idea pools and use the existing string field", () => {
  const empty = parseCrazyEight("")!;
  expect(empty).toHaveLength(8);
  expect(activityFieldFilled("idea-cards", "ideas", serializeCrazyEight(empty))).toBe(false);
  const ideas = Array.from({length:8}, (_, index) => "Idea " + (index+1));
  const serialized = serializeCrazyEight(ideas);
  expect(parseCrazyEight(serialized)).toEqual(ideas);
  expect(activityFieldFilled("idea-cards", "ideas", serialized)).toBe(true);
  expect(parseCrazyEight("Legacy brainstorm notes")).toBeNull();
  expect(activityFieldFilled("idea-cards", "ideas", "Legacy brainstorm notes")).toBe(true);
  expect(serializeCrazyEight(Array(8).fill("x".repeat(600))).length).toBeLessThan(5000);
});


test("journey counts never infer evidence or stage completion from missing records",()=>{
  const acts=[{id:"a",mode:"EMPATHIZE" as const,status:"DRAFT",updatedAt:"2026-11-21T00:00:00Z",template:{name:"Interview"}}];
  expect(stageSummary("EMPATHIZE",acts,null)).toEqual({drafts:1,completed:0,evidence:null});
  expect(stageSummary("TEST",acts,[])).toEqual({drafts:0,completed:0,evidence:0});
  const events=journeyEvents(acts,[{id:"e",title:"Observation",activeVersion:2,sprintStage:{stage:"EMPATHIZE"},versions:[
    {id:"v1",version:1,title:"First",createdAt:"2026-11-22T00:00:00Z"},
    {id:"v2",version:2,title:"Second",createdAt:"2026-11-24T00:00:00Z"},
  ]}],[{id:"s",version:1,scopeKey:"PROJECT",status:"SUBMITTED",submittedAt:"2026-11-23T00:00:00Z"}],
  [{id:"bad",reason:"unknown",nextDecision:"unknown",createdAt:"invalid"}]);
  expect(events.map(e=>e.id)).toEqual(["version:v2","snapshot:s","version:v1","activity:a"]);
  expect(events[1].stage).toBeNull();
});
