import {beforeAll,afterAll,beforeEach,describe,expect,it} from "vitest";
import {randomUUID} from "node:crypto";
import mysql from "mysql2/promise";
import {SMTPServer} from "smtp-server";
import {visitRequestSchema,visitRequestMessage,submitVisitRequest} from "../lib/visit-request";
import {dateKey,openSlots} from "../lib/rules";
import {shiftCalendarDay} from "../lib/visit-calendar";
import {database} from "../lib/db";
import {adminEmail} from "../lib/admin-mail";
import {hash} from "../lib/credentials";
const input=()=>({id:randomUUID(),name:"Cliente Teste",email:"cliente@example.test",address:"Rua Teste, 42, Centro",region:"paulas",day:shiftCalendarDay(dateKey(new Date()),1),time:"18:00",items:{},company:""});
describe("Dados da solicitação de visita",()=>{
 it("rejeita e-mail inválido, cabeçalhos, endereço curto e campo antispam",()=>{
  for(const data of [{email:"cliente\r\nBcc:outro@example.test"},{name:"Nome\nOutro"},{address:"Rua"},{company:"empresa"},{items:{produto:100}},{day:"2026-02-30"}])expect(visitRequestSchema.safeParse({...input(),...data}).success).toBe(false);
 });
 it("normaliza o e-mail e ignora valores de taxa e preço fornecidos pelo cliente",()=>{
  const parsed=visitRequestSchema.parse({...input(),email:"CLIENTE@EXAMPLE.TEST",fee:0,total:1});
  expect(parsed.email).toBe("cliente@example.test");expect(parsed).not.toHaveProperty("fee");expect(parsed).not.toHaveProperty("total");
 });
 it("explica a pendência e apresenta taxa e subtotal separadamente",()=>{
  const data=input(),message=visitRequestMessage(data,{day:data.day,time:data.time,region:"Paulas",feeMin:500,feeMax:500,items:[{name:"Brinco",sku:"BR-01",quantity:2,cents:5900,available:true},{name:"Peça",sku:"P-01",quantity:1,cents:1000,available:false}],total:11800,link:"https://example.test/solicitacao?r=paulas"});
  expect(message.text).toContain("PENDENTE DE CONFIRMAÇÃO");expect(message.text).toContain("Taxa de visita: R$ 5,00");expect(message.text).toContain("R$ 118,00");expect(message.text).toContain("indisponível, consultar a Gold");
 });
});
const uri=process.env.GOLD_E2E_DATABASE_URL;
describe.skipIf(!uri)("Envio de solicitações com MySQL e SMTP descartáveis",()=>{
 let db:mysql.Connection;
 let rejectCustomer=false;
 const messages:{to:string[];source:string}[]=[];
 const product=randomUUID();
 const smtp=new SMTPServer({disabledCommands:["STARTTLS"],allowInsecureAuth:true,
  onAuth(auth,_session,done){done(null,{user:auth.username});},
  onRcptTo(address,_session,done){done(rejectCustomer&&address.address!==adminEmail?new Error("Falha simulada"):undefined);},
  onData(stream,session,done){let source="";stream.on("data",chunk=>{source+=chunk.toString();});stream.on("end",()=>{messages.push({to:session.envelope.rcptTo.map(to=>to.address),source});setTimeout(()=>done(),20);});},
 });
 beforeAll(async()=>{
  const url=new URL(uri!);if(!["localhost","127.0.0.1"].includes(url.hostname)||!url.pathname.startsWith("/gold_test_"))throw new Error("Banco inválido.");
  process.env.DATABASE_URL=uri;process.env.APP_URL="http://localhost:3099";
  db=await mysql.createConnection(uri!);
  await new Promise<void>(resolve=>smtp.listen(0,"127.0.0.1",resolve));
  const address=smtp.server.address();if(!address||typeof address==="string")throw new Error("SMTP local indisponível");
  Object.assign(process.env,{SMTP_HOST:"127.0.0.1",SMTP_PORT:String(address.port),SMTP_USER:"test",SMTP_PASSWORD:"test"});
  await db.execute("INSERT INTO products(id,sku,name,description,category_id,cents,promo,available,launch,featured,published,material,dimensions,care,warranty) VALUES(?,'VISIT-TEST','Brinco Teste','Teste','brincos',6900,5900,1,0,0,1,'','','','')",[product]);
 });
 beforeEach(async()=>{
  rejectCustomer=false;messages.length=0;
  for(const table of ["visit_requests","attempts","schedule","schedule_events"])await db.query("DELETE FROM "+table);
  await db.execute("INSERT INTO schedule(kind,day,time) VALUES('extra',?,'18:00')",[input().day]);
 });
 afterAll(async()=>{
  if(db){await db.execute("DELETE FROM products WHERE id=?",[product]);for(const table of ["visit_requests","attempts","schedule","schedule_events"])await db.query("DELETE FROM "+table);await db.end();}
  await database().end();await new Promise<void>(resolve=>smtp.close(resolve));
 });
 it("envia do e-mail da Gold para a cliente e a Gold, sem reservar o horário",async()=>{
  const data={...input(),items:{[product]:2}};
  expect((await submitVisitRequest(data,"127.0.0.1")).ok).toBe(true);
  expect(messages.map(message=>message.to)).toEqual([[adminEmail],[data.email]]);
  for(const message of messages){
   expect(message.source).toContain("<"+adminEmail+">");
   const body=Buffer.from(message.source.split("\r\n\r\n").slice(1).join("\r\n\r\n"),"base64").toString();
   expect(body).toContain(data.address);expect(body).toContain("R$ 118,00");expect(body).toContain("Taxa de visita: R$ 5,00");
  }
  expect(messages[0].source).toContain("Reply-To: Cliente Teste <cliente@example.test>");
  expect(messages[1].source).toContain("Reply-To: goldsummerstore@gmail.com");
  const [[record]]=await db.query<mysql.RowDataPacket[]>("SELECT * FROM visit_requests WHERE id=?",[data.id]);
  expect(record.gold_sent).toBe(1);expect(record.customer_sent).toBe(1);
  expect(JSON.stringify(record)).not.toContain(data.email);expect(JSON.stringify(record)).not.toContain(data.address);
  expect(openSlots([{kind:"extra",day:data.day,time:data.time}])).toContainEqual({day:data.day,time:data.time});
  const [[blocked]]=await db.query<mysql.RowDataPacket[]>("SELECT COUNT(*) AS n FROM schedule_events WHERE kind='blocked'");expect(blocked.n).toBe(0);
 });
 it("não envia de novo ao repetir o mesmo formulário",async()=>{
  const data=input();expect((await submitVisitRequest(data,"127.0.0.1")).ok).toBe(true);
  expect((await submitVisitRequest(data,"127.0.0.1")).ok).toBe(true);expect(messages).toHaveLength(2);
  expect((await submitVisitRequest({...data,address:"Outro endereço, 99"},"127.0.0.1")).ok).not.toBe(true);expect(messages).toHaveLength(2);
 });
 it("um envio concorrente com a mesma referência não duplica e-mails",async()=>{
  const data=input();const states=await Promise.all([submitVisitRequest(data,"127.0.0.1"),submitVisitRequest(data,"127.0.0.1")]);
  expect(states.some(state=>state.ok)).toBe(true);expect(messages).toHaveLength(2);
 });
 it("reenvia apenas a cópia que falhou",async()=>{
  const data=input();rejectCustomer=true;
  const first=await submitVisitRequest(data,"127.0.0.1");expect(first.ok).not.toBe(true);expect(first.code).toBe("partial");expect(messages).toHaveLength(1);
  rejectCustomer=false;expect((await submitVisitRequest(data,"127.0.0.1")).ok).toBe(true);
  expect(messages.map(message=>message.to)).toEqual([[adminEmail],[data.email]]);
 });
 it("valida bloqueios e regiões novamente antes de enviar",async()=>{
  const data=input();await db.execute("INSERT INTO schedule(kind,day,time) VALUES('blocked',?,'18:00')",[data.day]);
  expect((await submitVisitRequest(data,"127.0.0.1")).code).toBe("unavailable");
  expect((await submitVisitRequest({...data,id:randomUUID(),region:"regiao-inexistente"},"127.0.0.1")).ok).not.toBe(true);expect(messages).toHaveLength(0);
 });
 it("limita os envios por e-mail, sem afetar o acesso administrativo",async()=>{
  for(let i=0;i<5;i++)expect((await submitVisitRequest(input(),"127.0.0.1")).ok).toBe(true);
  const result=await submitVisitRequest(input(),"127.0.0.1");expect(result.ok).not.toBe(true);expect(result.message).toContain("Muitas solicitações");expect(messages).toHaveLength(10);
  const [[adminBucket]]=await db.query<mysql.RowDataPacket[]>("SELECT COUNT(*) AS n FROM attempts WHERE bucket=?",[hash("gold-email-send:"+adminEmail)]);expect(adminBucket.n).toBe(0);
 });
});
