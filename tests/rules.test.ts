import { describe, expect, it } from "vitest";
import {
  decodeSelection,
  encodeSelection,
  openSlots,
  price,
} from "../lib/rules";
import {
  passwordHash,
  passwordMatches,
  seal,
  unseal,
} from "../lib/credentials";
describe("Links compartilhados", () => {
  it("preserva os identificadores e as quantidades", () =>
    expect(
      decodeSelection(encodeSelection({ "anel-1": 2, "brinco-0": 99 })),
    ).toEqual({ "anel-1": 2, "brinco-0": 99 }));
  it.each([
    "2:anel.1",
    "1:anel.0",
    "1:anel.100",
    "1:anel.2,anel.4",
    "1:<x>.1",
    "1:anel.4.500",
    "1:anel.1e1",
    "1:",
    undefined,
  ])("rejeita %s", (s) => expect(decodeSelection(s)).toBeNull());
  it("limita quantidade de itens", () =>
    expect(
      decodeSelection(
        "1:" + Array.from({ length: 26 }, (_, i) => "p" + i + ".1").join(","),
      ),
    ).toBeNull());
  it("formata centavos em BRL", () =>
    expect(price(12345).replace(/\s/g, " ")).toBe("R$ 123,45"));
});
describe("Agenda em São Paulo", () => {
  const now = new Date("2026-12-06T16:00:00Z");
  it("ignora o passado, deduplica e aplica bloqueio parcial e integral", () => {
    const all = openSlots(
      [
        { kind: "recurring", day: "0", time: "12:00" },
        { kind: "recurring", day: "0", time: "15:00" },
        { kind: "extra", day: "2026-12-06", time: "15:00" },
        { kind: "extra", day: "2026-12-06", time: "16:00" },
        { kind: "blocked", day: "2026-12-06", time: "16:00" },
        { kind: "blocked", day: "2026-12-13", time: "*" },
      ],
      now,
    );
    expect(all.filter((x) => x.day === "2026-12-06")).toEqual([
      { day: "2026-12-06", time: "15:00" },
    ]);
    expect(all.some((x) => x.day === "2026-12-13")).toBe(false);
  });
});
describe("Credenciais", () => {
  it("verifica senhas com salt e rejeita senhas incorretas", async () => {
    const digest = await passwordHash("uma senha local de teste");
    expect(await passwordMatches("uma senha local de teste", digest)).toBe(
      true,
    );
    expect(await passwordMatches("outra senha", digest)).toBe(false);
  });
  it("protege integridade do segredo TOTP", () => {
    const previous = process.env.TOTP_KEY;
    process.env.TOTP_KEY = "13".repeat(32);
    try {
      const payload = seal("TESTETOTP");
      expect(unseal(payload)).toBe("TESTETOTP");
      const [iv, tag, data] = payload.split(":");
      const damaged = (data.startsWith("00") ? "ff" : "00") + data.slice(2);
      expect(() => unseal([iv, tag, damaged].join(":"))).toThrow();
    } finally {
      if (previous) process.env.TOTP_KEY = previous;
      else delete process.env.TOTP_KEY;
    }
  });
});
