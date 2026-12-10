import {beforeEach,afterEach,describe,expect,it,vi} from "vitest";
const mocks=vi.hoisted(()=>({requireAdmin:vi.fn(),execute:vi.fn(),transaction:vi.fn(),revalidatePath:vi.fn()}));
vi.mock("@/lib/auth",()=>({requireAdmin:mocks.requireAdmin}));
vi.mock("next/cache",()=>({revalidatePath:mocks.revalidatePath}));
vi.mock("@/lib/admin-data",async importOriginal=>({...await importOriginal<typeof import("../lib/admin-data")>(),transaction:mocks.transaction}));
import {saveScheduleBlocks,deleteSchedule} from "../app/admin/manage";
const form=(changes:Record<string,string|string[]|undefined>={})=>{
 const data=new FormData();
 for(const [key,value] of Object.entries({kind:"extra",day:"2026-12-09",times:["07:00","21:00"],recurrence:"daily",until_day:"2026-12-11",...changes}))if(value!==undefined)for(const item of Array.isArray(value)?value:[value])data.append(key,item);
 return data;
};
beforeEach(()=>{
 vi.useFakeTimers();vi.setSystemTime(new Date("2026-12-08T10:00:00Z"));
 mocks.requireAdmin.mockReset().mockResolvedValue({id:1});
 mocks.execute.mockReset().mockResolvedValue([{},[]]);
 mocks.transaction.mockReset().mockImplementation(async work=>work({execute:mocks.execute}));
 mocks.revalidatePath.mockClear();
});
afterEach(()=>vi.useRealTimers());
describe("Ações de blocos de agenda",()=>{
 it("exige autenticação antes de abrir uma transação",async()=>{
  mocks.requireAdmin.mockRejectedValueOnce(new Error("Sem sessão"));
  await expect(saveScheduleBlocks({message:""},form())).rejects.toThrow("Sem sessão");
  expect(mocks.transaction).not.toHaveBeenCalled();expect(mocks.execute).not.toHaveBeenCalled();
 });
 it.each([{times:["07:00","25:00"]},{times:[]},{until_day:"2026-12-08"},{kind:"extra",times:["*"]},{recurrence:"other"}])("rejeita todo o lote inválido antes de inserir: %o",async changes=>{
  expect((await saveScheduleBlocks({message:""},form(changes))).ok).not.toBe(true);
  expect(mocks.execute).not.toHaveBeenCalled();expect(mocks.revalidatePath).not.toHaveBeenCalled();
 });
 it.each([{day:"2026-12-07"},{day:"2026-12-08",times:["07:00"]}])("impede datas e horários passados no servidor: %o",async changes=>{
  expect((await saveScheduleBlocks({message:""},form(changes))).ok).not.toBe(true);
  expect(mocks.execute).not.toHaveBeenCalled();
 });
 it("salva os blocos e uma auditoria em uma única transação, preservando os limites",async()=>{
  expect((await saveScheduleBlocks({message:""},form())).ok).toBe(true);
  expect(mocks.transaction).toHaveBeenCalledTimes(1);
  const calls=mocks.execute.mock.calls;
  expect(calls).toHaveLength(3);
  expect(calls[0][1].slice(1)).toEqual(["extra","2026-12-09","07:00","daily","2026-12-11"]);
  expect(calls[1][1].slice(1)).toEqual(["extra","2026-12-09","21:00","daily","2026-12-11"]);
  expect(calls[2][0]).toContain("INSERT INTO audit");expect(mocks.revalidatePath).toHaveBeenCalled();
 });
 it("remove a série pelo identificador validado, sem atingir as regras antigas",async()=>{
  const data=new FormData();data.set("id","44b1f8a9-e530-4c58-a35d-115067d461da");
  expect((await deleteSchedule({message:""},data)).ok).toBe(true);
  expect(mocks.execute.mock.calls[0]).toEqual(["DELETE FROM schedule_events WHERE id=?",[data.get("id")]]);
 });
});
