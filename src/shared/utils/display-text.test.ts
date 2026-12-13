import { describe, expect, it } from "vitest";

import {
  CANONICAL_DISPLAY_TERMS,
  formatDisplayName,
  formatPersonName,
  isPersonNameParticle,
} from "./display-text";

describe("formatDisplayName", () => {
  it("turns ALL-CAPS text into Spanish sentence case", () => {
    expect(formatDisplayName("PLAN MENSUAL")).toBe("Plan mensual");
  });

  it("turns all-lowercase text into sentence case keeping accents", () => {
    expect(formatDisplayName("proteína")).toBe("Proteína");
    expect(formatDisplayName("ÑANDÚ")).toBe("Ñandú");
    expect(formatDisplayName("CAMISETA DEPORTIVA ÉLITE")).toBe("Camiseta deportiva élite");
  });

  it("keeps words with an uppercase letter right after a lowercase one as typed", () => {
    expect(formatDisplayName("CrossFit")).toBe("CrossFit");
    expect(formatDisplayName("Cuerda CrossFit")).toBe("Cuerda CrossFit");
    expect(formatDisplayName("BATIDO McDonald")).toBe("Batido McDonald");
    expect(formatDisplayName("funda iPhone")).toBe("Funda iPhone");
    expect(formatDisplayName("CUPÓN eBay")).toBe("Cupón eBay");
  });

  it("does not capitalize an intentionally mixed first word", () => {
    expect(formatDisplayName("iPhone 15")).toBe("iPhone 15");
    expect(formatDisplayName("eBay PROMO")).toBe("eBay promo");
  });

  it("decides the case word by word when the text mixes cases", () => {
    expect(formatDisplayName("plan MENSUAL")).toBe("Plan mensual");
    expect(formatDisplayName("Plan Mensual")).toBe("Plan mensual");
    expect(formatDisplayName("Plan mensual")).toBe("Plan mensual");
    expect(formatDisplayName("proteína WHEY")).toBe("Proteína whey");
    expect(formatDisplayName("Proteína ON Gold")).toBe("Proteína on gold");
    expect(formatDisplayName("Ropa Deportiva")).toBe("Ropa deportiva");
  });

  it("keeps canonical terms in mixed-case text", () => {
    expect(formatDisplayName("Plan VIP")).toBe("Plan VIP");
    expect(formatDisplayName("plan vip trimestral")).toBe("Plan VIP trimestral");
    expect(formatDisplayName("Plan Vip Trimestral")).toBe("Plan VIP trimestral");
    expect(formatDisplayName("clase de Crossfit")).toBe("Clase de CrossFit");
  });

  it("lowercases hyphenated words that are not intentionally mixed", () => {
    expect(formatDisplayName("PRE-ENTRENO")).toBe("Pre-entreno");
    expect(formatDisplayName("Pre-Entreno Citrus")).toBe("Pre-entreno citrus");
  });

  it("collapses inner whitespace and trims", () => {
    expect(formatDisplayName("  PLAN \t  MENSUAL \n ")).toBe("Plan mensual");
    expect(formatDisplayName("  Plan   VIP ")).toBe("Plan VIP");
  });

  it("returns an empty string for empty, blank or missing input", () => {
    expect(formatDisplayName("")).toBe("");
    expect(formatDisplayName("   \t\n")).toBe("");
    expect(formatDisplayName(undefined)).toBe("");
    expect(formatDisplayName(null)).toBe("");
  });

  it("restores the canonical form of known acronyms and brands as whole words", () => {
    expect(formatDisplayName("PLAN VIP")).toBe("Plan VIP");
    expect(formatDisplayName("clase de crossfit")).toBe("Clase de CrossFit");
    expect(formatDisplayName("TRX Y HIIT")).toBe("TRX y HIIT");
    expect(formatDisplayName("vip anual")).toBe("VIP anual");
  });

  it("does not touch acronyms embedded inside longer words", () => {
    expect(formatDisplayName("VIPERA")).toBe("Vipera");
    expect(formatDisplayName("CROSSFITERO")).toBe("Crossfitero");
  });

  it("exposes a single editable list of canonical terms", () => {
    expect(CANONICAL_DISPLAY_TERMS).toEqual([
      "VIP",
      "TRX",
      "HIIT",
      "CrossFit",
      "BCAA",
      "EAA",
      "ZMA",
      "MCT",
      "CLA",
    ]);
  });

  it("keeps supplement acronyms uppercase", () => {
    expect(formatDisplayName("bcaa 2:1:1 en polvo")).toBe("BCAA 2:1:1 en polvo");
    expect(formatDisplayName("EAA Y ZMA")).toBe("EAA y ZMA");
    expect(formatDisplayName("aceite mct")).toBe("Aceite MCT");
    expect(formatDisplayName("CLA 1000")).toBe("CLA 1000");
    expect(formatDisplayName("CLASE DE YOGA")).toBe("Clase de yoga");
  });

  it("lowercases letters glued to digits (multipliers and units)", () => {
    expect(formatDisplayName("PROMO 2X1")).toBe("Promo 2x1");
    expect(formatDisplayName("MANCUERNA 10KG")).toBe("Mancuerna 10kg");
  });

  it("does not capitalize when a digit comes before the first letter", () => {
    expect(formatDisplayName("3 MESES")).toBe("3 meses");
    expect(formatDisplayName("1 MES")).toBe("1 mes");
    expect(formatDisplayName("12 SESIONES TRX")).toBe("12 sesiones TRX");
    expect(formatDisplayName("10KG MANCUERNA")).toBe("10kg mancuerna");
    expect(formatDisplayName("2X1")).toBe("2x1");
    expect(formatDisplayName("3 Meses VIP")).toBe("3 meses VIP");
    expect(formatDisplayName("2X1 EN PROTE\u00cdNA")).toBe("2x1 en prote\u00edna");
  });

  it("capitalizes the first cased letter, skipping letters without case", () => {
    expect(formatDisplayName("\u00baPLAN ESPECIAL")).toBe("\u00baPlan especial");
    expect(formatDisplayName("\u65e5\u672c KARATE")).toBe("\u65e5\u672c Karate");
    expect(formatDisplayName("4\u00baC AGUA")).toBe("4\u00bac agua");
  });

  it("returns digit-only and symbol-only text unchanged", () => {
    expect(formatDisplayName("2024")).toBe("2024");
    expect(formatDisplayName(" 10 - 20 ")).toBe("10 - 20");
  });

  it("capitalizes the first letter even after emoji or punctuation", () => {
    expect(formatDisplayName("💪 PLAN FUERTE")).toBe("💪 Plan fuerte");
    expect(formatDisplayName("¿nuevo plan?")).toBe("¿Nuevo plan?");
    expect(formatDisplayName("💪🔥")).toBe("💪🔥");
  });

  it("keeps the first letter when its uppercase form has more than one character", () => {
    expect(formatDisplayName("\u00dfauna")).toBe("\u00dfauna");
    expect(formatPersonName("\ufb01lipo p\u00e9rez")).toBe("\ufb01lipo P\u00e9rez");
  });

  it("normalizes combining accents to NFC before casing", () => {
    const decomposed = "PROTEI\u0301NA";
    expect(decomposed).not.toBe(decomposed.normalize("NFC"));
    const result = formatDisplayName(decomposed);
    expect(result).toBe("Proteína");
    expect(result).toBe(result.normalize("NFC"));
  });

  it("never throws on non-string input coming from loose data", () => {
    expect(formatDisplayName(42 as unknown as string)).toBe("");
  });
});

describe("formatPersonName", () => {
  it("turns ALL-CAPS names into title case with lowercase particles", () => {
    expect(formatPersonName("MARÍA DE LA CRUZ")).toBe("María de la Cruz");
    expect(formatPersonName("juan pablo de los ríos y vélez")).toBe(
      "Juan Pablo de los Ríos y Vélez",
    );
  });

  it("capitalizes a particle when it starts the name", () => {
    expect(formatPersonName("DE LA HOZ")).toBe("De la Hoz");
    expect(formatPersonName("van gogh")).toBe("Van Gogh");
  });

  it("capitalizes a particle when it is the last word (an initial or a surname)", () => {
    expect(formatPersonName("PEDRO E")).toBe("Pedro E");
    expect(formatPersonName("ana de")).toBe("Ana De");
    expect(formatPersonName("LA")).toBe("La");
  });

  it("keeps a middle E without a dot lowercase, read as the conjunction", () => {
    expect(formatPersonName("JUAN E ISABEL")).toBe("Juan e Isabel");
  });

  it("handles hyphenated and apostrophe names", () => {
    expect(formatPersonName("ANA-MARÍA")).toBe("Ana-María");
    expect(formatPersonName("O'BRIEN")).toBe("O'Brien");
    expect(formatPersonName("d’angelo")).toBe("D’Angelo");
  });

  it("treats the dot as a separator between initials", () => {
    expect(formatPersonName("J.R.R. TOLKIEN")).toBe("J.R.R. Tolkien");
    expect(formatPersonName("j.p. morgan")).toBe("J.P. Morgan");
    expect(formatPersonName("JUAN E. P\u00c9REZ")).toBe("Juan E. P\u00e9rez");
  });

  it("keeps words with an uppercase letter right after a lowercase one as typed", () => {
    expect(formatPersonName("McDonald")).toBe("McDonald");
    expect(formatPersonName("ANA McDonald")).toBe("Ana McDonald");
    expect(formatPersonName("ronald MacArthur")).toBe("Ronald MacArthur");
  });

  it("capitalizes each word on its own when the name mixes cases", () => {
    expect(formatPersonName("juan PÉREZ")).toBe("Juan Pérez");
    expect(formatPersonName("Juan pérez")).toBe("Juan Pérez");
    expect(formatPersonName("MARÍA de LA cruz")).toBe("María de la Cruz");
    expect(formatPersonName("María De La Cruz")).toBe("María de la Cruz");
    expect(formatPersonName("De La Hoz")).toBe("De la Hoz");
    expect(formatPersonName("J.R.R. Tolkien")).toBe("J.R.R. Tolkien");
    expect(formatPersonName("ana-MARÍA o'BRIEN")).toBe("Ana-María O'Brien");
    expect(formatPersonName("O'Brien")).toBe("O'Brien");
    expect(formatPersonName("d’Angelo")).toBe("D’Angelo");
  });

  it("collapses whitespace and handles empty input", () => {
    expect(formatPersonName("  ANA    PÉREZ ")).toBe("Ana Pérez");
    expect(formatPersonName("  ")).toBe("");
    expect(formatPersonName(undefined)).toBe("");
  });

  it("does not apply product acronyms to people", () => {
    expect(formatPersonName("TRX VIP")).toBe("Trx Vip");
  });

  it("handles NFC, digits and emoji without throwing", () => {
    const decomposedName = "JOSE\u0301 PE\u0301REZ";
    expect(decomposedName).not.toBe(decomposedName.normalize("NFC"));
    expect(formatPersonName(decomposedName)).toBe("Jos\u00e9 P\u00e9rez");
    expect(formatPersonName("12345")).toBe("12345");
    expect(formatPersonName("ana 💪")).toBe("Ana 💪");
  });
});

describe("isPersonNameParticle", () => {
  it("recognizes Spanish name particles in any case", () => {
    expect(isPersonNameParticle("de")).toBe(true);
    expect(isPersonNameParticle("De")).toBe(true);
    expect(isPersonNameParticle("LOS")).toBe(true);
    expect(isPersonNameParticle("Juan")).toBe(false);
    expect(isPersonNameParticle("")).toBe(false);
  });
});
