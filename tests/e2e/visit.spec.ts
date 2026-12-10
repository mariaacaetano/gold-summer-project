import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import mysql from "mysql2/promise";
import {randomUUID} from "node:crypto";
import {SMTPServer} from "smtp-server";
import {adminEmail} from "../../lib/admin-mail";
import {dateKey} from "../../lib/rules";
import {shiftCalendarDay} from "../../lib/visit-calendar";
const uri=process.env.GOLD_E2E_DATABASE_URL;
test.skip(!uri,"Configure um banco descartável gold_test_.");
let db:mysql.Connection;
const messages:{recipients:string[];body:string;headers:string}[]=[];
let rejectCustomer=false;
const product=randomUUID(),day=shiftCalendarDay(dateKey(new Date()),1),second=shiftCalendarDay(day,1);
const smtp=new SMTPServer({disabledCommands:["STARTTLS"],allowInsecureAuth:true,
 onAuth(auth,_session,done){done(null,{user:auth.username});},
 onRcptTo(address,_session,done){done(rejectCustomer&&address.address!==adminEmail?new Error("Falha simulada"):undefined);},
 onData(stream,session,done){let source="";stream.on("data",chunk=>source+=chunk.toString());stream.on("end",()=>{
  const [headers,...body]=source.split("\r\n\r\n");messages.push({recipients:session.envelope.rcptTo.map(to=>to.address),headers,body:Buffer.from(body.join("\r\n\r\n"),"base64").toString()});done();
 });},
});
test.beforeAll(async()=>{
 const url=new URL(uri!);if(!["localhost","127.0.0.1"].includes(url.hostname)||!url.pathname.startsWith("/gold_test_"))throw new Error("Banco inválido.");
 db=await mysql.createConnection(uri!);await new Promise<void>(resolve=>smtp.listen(2526,"127.0.0.1",resolve));
 await db.execute("INSERT INTO products(id,sku,name,description,category_id,cents,promo,available,launch,featured,published,material,dimensions,care,warranty) VALUES(?,'VISITA-E2E','Brinco de teste da visita','Teste','brincos',6900,5900,1,0,0,1,'','','','')",[product]);
});
test.beforeEach(async()=>{
 messages.length=0;rejectCustomer=false;
 for(const table of ["visit_requests","attempts","schedule","schedule_events"])await db.query("DELETE FROM "+table);
 for(const date of [day,second])for(const time of ["09:00","14:00"])await db.execute("INSERT INTO schedule(kind,day,time) VALUES('extra',?,?)",[date,time]);
});
test.afterAll(async()=>{
 if(db){await db.execute("DELETE FROM products WHERE id=?",[product]);for(const table of ["visit_requests","attempts","schedule","schedule_events"])await db.query("DELETE FROM "+table);await db.end();}
 await new Promise<void>(resolve=>smtp.close(resolve));
});
for(const width of [1440,390])test("calendário público e solicitação por e-mail pendente em "+width,async({page},testInfo)=>{
 await page.setViewportSize({width,height:1000});
 await page.addInitScript(items=>localStorage.setItem("gold-sacola",JSON.stringify(items)),{[product]:2});
 await page.goto("/gold-em-sua-casa");
 await expect(page.locator("form.visit-request")).toHaveAttribute("method","post");
 await page.getByRole("combobox",{name:"Região",exact:true}).selectOption("paulas");
 const calendar=page.getByRole("region",{name:"Calendário de visitas disponíveis",exact:true});
 await calendar.locator(`[data-date="${day}"]`).click();
 await calendar.locator(`[data-date="${day}"]`).focus();await page.keyboard.press("ArrowRight");
 await expect(calendar.locator(`[data-date="${second}"]`)).toBeFocused();await page.keyboard.press("ArrowLeft");
 await page.getByRole("radio",{name:"09:00",exact:true}).check();
 await page.getByRole("tab",{name:"Lista de horários",exact:true}).click();
 await expect(page.getByRole("combobox",{name:"Data e horário",exact:true})).toHaveValue(day+"/09:00");
 await page.getByRole("combobox",{name:"Data e horário",exact:true}).selectOption(day+"/14:00");
 await page.getByRole("tab",{name:"Calendário",exact:true}).click();
 await expect(page.getByRole("radio",{name:"14:00",exact:true})).toBeChecked();
 await page.getByRole("textbox",{name:"Nome completo",exact:true}).fill("Cliente Teste");
 await page.getByRole("textbox",{name:"Seu e-mail",exact:true}).fill("cliente@example.test");
 await page.getByRole("textbox",{name:"Endereço completo",exact:true}).fill("Rua Teste, 42, Paulas");
 await page.getByRole("checkbox",{name:/Incluir itens da sacola/}).check();
 const summary=page.getByRole("complementary",{name:"Resumo da solicitação",exact:true});
 await expect(summary).toContainText("5,00");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 const audit=await new AxeBuilder({page}).include(".visit-request").withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();
 expect(audit.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
 await page.screenshot({path:testInfo.outputPath("visita-calendario-"+width+".png"),fullPage:true});
 await page.getByRole("button",{name:"Enviar solicitação por e-mail",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"Solicitação enviada à Gold e ao seu e-mail"})).toBeVisible();
 await expect(page.getByRole("button",{name:"Solicitação enviada",exact:true})).toBeDisabled();
 expect(messages.map(message=>message.recipients)).toEqual([[adminEmail],["cliente@example.test"]]);
 for(const message of messages){expect(message.body).toContain("PENDENTE DE CONFIRMAÇÃO");expect(message.body).toContain("Rua Teste, 42, Paulas");expect(message.body).toContain("R$ 118,00");expect(message.body).toContain("Taxa de visita: R$ 5,00");expect(message.body).toContain("Horário: 14:00");expect(message.headers).toContain("<"+adminEmail+">");}
 expect(page.url()).not.toContain("cliente");expect(page.url()).not.toContain("Rua");
 expect(await page.evaluate(()=>Object.keys(localStorage).some(key=>/name|address|email|visit/i.test(key)))).toBe(false);
 const [[blocked]]=await db.query<mysql.RowDataPacket[]>("SELECT COUNT(*) AS n FROM schedule_events WHERE kind='blocked'");expect(blocked.n).toBe(0);
 await page.screenshot({path:testInfo.outputPath("visita-enviada-"+width+".png"),fullPage:true});
 await page.getByRole("button",{name:"Fazer outra solicitação",exact:true}).click();await expect(page.getByRole("textbox",{name:"Nome completo",exact:true})).toBeEnabled();
});
test("horário bloqueado antes do envio e recuperação de falha parcial",async({page})=>{
 await page.goto("/gold-em-sua-casa");
 await page.getByRole("combobox",{name:"Região",exact:true}).selectOption("paulas");
 await page.locator(`.visit-calendar [data-date="${day}"]`).click();
 await page.getByRole("radio",{name:"09:00",exact:true}).check();
 await page.getByRole("textbox",{name:"Nome completo",exact:true}).fill("Cliente Teste");
 await page.getByRole("textbox",{name:"Seu e-mail",exact:true}).fill("cliente@example.test");
 await page.getByRole("textbox",{name:"Endereço completo",exact:true}).fill("Rua Teste, 42, Paulas");
 await db.execute("INSERT INTO schedule(kind,day,time) VALUES('blocked',?,'09:00')",[day]);
 await page.getByRole("button",{name:"Enviar solicitação por e-mail",exact:true}).click();
 await expect(page.locator(".visit-feedback[role=alert]")).toContainText("Esse horário não está mais disponível");
 await expect(page.getByRole("radio",{name:"09:00",exact:true})).toHaveCount(0);expect(messages).toHaveLength(0);
 await page.getByRole("radio",{name:"14:00",exact:true}).check();rejectCustomer=true;
 await page.getByRole("button",{name:"Enviar solicitação por e-mail",exact:true}).click();
 await expect(page.locator(".visit-feedback[role=alert]")).toContainText("A Gold recebeu sua solicitação");expect(messages).toHaveLength(1);
 rejectCustomer=false;await page.getByRole("button",{name:"Enviar solicitação por e-mail",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"Solicitação enviada à Gold"})).toBeVisible();
 expect(messages.map(message=>message.recipients)).toEqual([[adminEmail],["cliente@example.test"]]);
});
