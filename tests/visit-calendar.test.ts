import {describe,expect,it} from "vitest";
import {daySchedule,openSlots,dateKey} from "../lib/rules";
import {calendarDate,calendarDays,shiftCalendarDay,shiftCalendarMonth,scheduleBatchSchema,visitTimeBlocks} from "../lib/visit-calendar";
import type {ScheduleRule} from "../lib/rules";
describe("Calendário de visitas",()=>{
  it("gera seis semanas completas, incluindo fevereiro bissexto",()=>{
    const days=calendarDays("2024-02");
    expect(days).toHaveLength(42);
    expect(days[0]).toBe("2024-01-28");
    expect(days.at(-1)).toBe("2024-03-09");
    expect(days).toContain("2024-02-29");
    expect(calendarDate(days[0]).getUTCDay()).toBe(0);
  });
  it("navega meses sem pular fevereiro e atravessa o ano",()=>{
    expect(shiftCalendarMonth("2026-01-31",1)).toBe("2026-02-28");
    expect(shiftCalendarMonth("2024-01-31",1)).toBe("2024-02-29");
    expect(shiftCalendarMonth("2026-12-31",1)).toBe("2027-01-31");
    expect(shiftCalendarDay("2026-12-31",1)).toBe("2027-01-01");
  });
  it("mantém os dias adjacentes válidos no limite do seletor de ano",()=>{
    expect(calendarDays("9999-12").every(day=>!Number.isNaN(calendarDate(day).getTime()))).toBe(true);
  });
  it("combina regras semanais e especiais sem duplicar horários",()=>{
    const rules=[{kind:"recurring",day:"1",time:"09:00"},{kind:"extra",day:"2026-12-07",time:"09:00"},{kind:"extra",day:"2026-12-07",time:"14:00"}];
    const result=daySchedule(rules,"2026-12-07",new Date("2026-12-07T10:00:00Z"));
    expect(result.times).toEqual(["09:00","14:00"]);
    expect(result.available).toEqual(["09:00","14:00"]);
    expect(result.matching).toHaveLength(3);
  });
  it("bloqueios prevalecem e sua remoção restaura a disponibilidade",()=>{
    const base=[{kind:"recurring",day:"1",time:"09:00"},{kind:"extra",day:"2026-12-07",time:"14:00"}];
    const now=new Date("2026-12-07T10:00:00Z");
    expect(daySchedule([...base,{kind:"blocked",day:"2026-12-07",time:"14:00"}],"2026-12-07",now).available).toEqual(["09:00"]);
    const full=daySchedule([...base,{kind:"blocked",day:"2026-12-07",time:"*"}],"2026-12-07",now);
    expect(full.blocked).toBe(true);expect(full.available).toEqual([]);expect(full.baseTimes).toEqual(["09:00","14:00"]);
    expect(daySchedule(base,"2026-12-07",now).available).toEqual(["09:00","14:00"]);
  });
  it("separa histórico de disponibilidade e usa o dia de São Paulo",()=>{
    const now=new Date("2026-12-07T01:00:00Z");
    expect(dateKey(now)).toBe("2026-12-06");
    const plan=daySchedule([{kind:"extra",day:"2026-12-06",time:"21:00"}],"2026-12-06",now);
    expect(plan.baseTimes).toEqual(["21:00"]);expect(plan.available).toEqual([]);
    const yesterday=daySchedule([{kind:"extra",day:"2026-12-05",time:"23:00"}],"2026-12-05",now);
    expect(yesterday.available).toEqual([]);
  });
  it("mantém a janela pública de trinta dias",()=>{
    const now=new Date("2026-12-07T10:00:00Z");
    const rules=[{kind:"extra",day:"2026-12-08",time:"14:00"},{kind:"extra",day:"2027-01-06",time:"14:00"}];
    expect(openSlots(rules,now)).toEqual([{day:"2026-12-08",time:"14:00"}]);
  });
  it("repete diariamente com início e fim inclusivos, sem expandir a série",()=>{
    const rules:ScheduleRule[]=[{kind:"extra",day:"2026-12-10",time:"07:00",recurrence:"daily",until_day:"2026-12-12"}];
    const now=new Date("2026-12-08T10:00:00Z");
    expect(daySchedule(rules,"2026-12-09",now).available).toEqual([]);
    for(const day of ["2026-12-10","2026-12-11","2026-12-12"])expect(daySchedule(rules,day,now).available).toEqual(["07:00"]);
    expect(daySchedule(rules,"2026-12-13",now).available).toEqual([]);
    expect(openSlots(rules,now)).toHaveLength(3);
  });
  it("repete de segunda a sexta, incluindo início no fim de semana",()=>{
    const rules:ScheduleRule[]=[{kind:"extra",day:"2026-12-12",time:"21:00",recurrence:"weekdays"}];
    const now=new Date("2026-12-08T10:00:00Z");
    for(const day of ["2026-12-11","2026-12-12","2026-12-13","2026-12-19"])expect(daySchedule(rules,day,now).times).toEqual([]);
    for(const day of ["2026-12-14","2026-12-18","2027-01-01"])expect(daySchedule(rules,day,now).times).toEqual(["21:00"]);
  });
  it("repete semanalmente no mesmo dia, respeitando a virada de ano",()=>{
    const rules:ScheduleRule[]=[{kind:"extra",day:"2026-12-24",time:"15:30",recurrence:"weekly",until_day:"2027-01-07"}];
    const now=new Date("2026-12-08T10:00:00Z");
    for(const day of ["2026-12-24","2026-12-31","2027-01-07"])expect(daySchedule(rules,day,now).times).toEqual(["15:30"]);
    for(const day of ["2026-12-17","2026-12-25","2027-01-14"])expect(daySchedule(rules,day,now).times).toEqual([]);
  });
  it("combina séries e regras antigas e aplica bloqueios recorrentes e pontuais",()=>{
    const rules:ScheduleRule[]=[
      {kind:"recurring",day:"1",time:"09:00"},
      {kind:"extra",day:"2026-12-10",time:"09:00",recurrence:"daily"},
      {kind:"blocked",day:"2026-12-14",time:"09:00",recurrence:"weekly",until_day:"2026-12-21"},
      {kind:"blocked",day:"2026-12-15",time:"*",recurrence:"none"},
    ];
    const now=new Date("2026-12-08T10:00:00Z");
    expect(daySchedule(rules,"2026-12-14",now).available).toEqual([]);
    expect(daySchedule(rules,"2026-12-15",now).blocked).toBe(true);
    expect(daySchedule(rules,"2026-12-16",now).available).toEqual(["09:00"]);
    expect(daySchedule(rules,"2026-12-28",now).available).toEqual(["09:00"]);
    expect(daySchedule(rules.filter(rule=>rule.kind!=="blocked"),"2026-12-14",now).available).toEqual(["09:00"]);
  });
  it("gera blocos até 21h e valida lotes antes de salvar",()=>{
    expect(visitTimeBlocks).toHaveLength(29);
    expect(visitTimeBlocks[0]).toBe("07:00");expect(visitTimeBlocks.at(-1)).toBe("21:00");
    const data={kind:"extra",day:"2026-12-10",times:["09:30","09:00","09:30"],recurrence:"daily",until_day:"2026-12-12"};
    expect(scheduleBatchSchema.parse(data).times).toEqual(["09:00","09:30"]);
    for(const changes of [{times:[]},{times:["25:00"]},{times:["*"]},{until_day:"2026-12-09"},{day:"2026-02-30"},{recurrence:"none"},{recurrence:"monthly"}])expect(scheduleBatchSchema.safeParse({...data,...changes}).success).toBe(false);
    expect(scheduleBatchSchema.safeParse({...data,kind:"blocked",times:["*"],until_day:""}).success).toBe(true);
    expect(scheduleBatchSchema.safeParse({...data,kind:"blocked",times:["*","09:00"]}).success).toBe(false);
  });
});
