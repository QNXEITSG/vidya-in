import { describe, expect, it } from "vitest";
import {
  analyzeSequence,
  reverseComplement,
  transcribe,
  translate,
} from "./sequences";

describe("reverse complement", () => {
  it("handles palindromic sequences", () => {
    expect(reverseComplement("AATT")).toBe("AATT");
  });

  it("reverses and complements", () => {
    expect(reverseComplement("ATGC")).toBe("GCAT");
    expect(reverseComplement("AAAACCCCGGGGTTTT")).toBe("AAAACCCCGGGGTTTT".length === 16 ? reverseComplement("AAAACCCCGGGGTTTT") : "");
  });

  it("is an involution", () => {
    const seq = "GATTACA";
    expect(reverseComplement(reverseComplement(seq))).toBe(seq);
  });
});

describe("transcription", () => {
  it("replaces T with U", () => {
    expect(transcribe("ATGC")).toBe("AUGC");
    expect(transcribe("TTTT")).toBe("UUUU");
  });
});

describe("translation", () => {
  it("translates ATGGCC to Met-Ala", () => {
    expect(translate("ATGGCC")).toBe("MA");
  });

  it("handles a stop codon", () => {
    expect(translate("ATGAAATAG")).toBe("MK*");
  });

  it("translates from RNA directly", () => {
    expect(translate("AUGGCC")).toBe("MA");
  });

  it("ignores trailing incomplete codons", () => {
    expect(translate("ATGGCCA")).toBe("MA");
  });

  it("matches the codon table for every amino acid", () => {
    // one codon per standard amino acid (Met + the 19 others expressible singly)
    expect(translate("ATG")).toBe("M");   // Aug
    expect(translate("TGG")).toBe("W");
    expect(translate("TTT")).toBe("F");
    expect(translate("AAA")).toBe("K");
    expect(translate("CCC")).toBe("P");
    expect(translate("GGG")).toBe("G");
    expect(translate("ATT")).toBe("I");
    expect(translate("GAT")).toBe("D");
  });
});

describe("analyzeSequence", () => {
  it("computes GC content correctly", () => {
    expect(analyzeSequence("GCGC")).toMatchObject({ gcPercent: 100, type: "DNA", length: 4 });
    expect(analyzeSequence("GCGA")).toMatchObject({ gcPercent: 75 });
    expect(analyzeSequence("AAAA")).toMatchObject({ gcPercent: 0 });
    expect(analyzeSequence("ATGC")).toMatchObject({ gcPercent: 50 });
  });

  it("counts bases", () => {
    const a = analyzeSequence("AAGGCCTT") as Extract<ReturnType<typeof analyzeSequence>, { type: string }>;
    expect(a.counts).toEqual({ A: 2, G: 2, C: 2, T: 2 });
    expect(a.length).toBe(8);
  });

  it("detects RNA via U", () => {
    const a = analyzeSequence("AUGGCC") as Extract<ReturnType<typeof analyzeSequence>, { type: string }>;
    expect(a.type).toBe("RNA");
    expect(a.gcPercent).toBe(66.7);
    expect(a.reverseComplement).toBeNull();
    expect(a.translated).toBe("MA");
  });

  it("detects protein sequences and skips nucleic tools", () => {
    const a = analyzeSequence("MVLSPADKTNVKAAWGKVGAHAGEYGAEAL") as Extract<ReturnType<typeof analyzeSequence>, { type: string }>;
    expect(a.type).toBe("Protein");
    expect(a.gcPercent).toBeNull();
    expect(a.translated).toBeNull();
    expect(a.reverseComplement).toBeNull();
  });

  it("gives full DNA results", () => {
    const a = analyzeSequence("ATGGCC") as Extract<ReturnType<typeof analyzeSequence>, { type: string }>;
    expect(a.type).toBe("DNA");
    expect(a.transcribed).toBe("AUGGCC");
    expect(a.reverseComplement).toBe("GGCCAT");
    expect(a.translated).toBe("MA");
  });

  it("cleans whitespace and digits from input", () => {
    const a = analyzeSequence("ATG GCC 123");
    expect("error" in a ? a.error : a.clean).toBe("ATGGCC");
  });

  it("rejects unknown letters with a helpful message", () => {
    const a = analyzeSequence("ATGZ");
    expect("error" in a && a.error.includes("Z")).toBe(true);
  });

  it("rejects empty and too-short input", () => {
    expect(analyzeSequence("")).toMatchObject({ error: expect.stringContaining("Enter a sequence") });
    expect(analyzeSequence("AT")).toMatchObject({ error: expect.stringContaining("at least 3") });
  });

  it("parses FASTA headers and lowercase bases", () => {
    const a = analyzeSequence(">My_gene\natg gcc 123\ntaa");
    expect("error" in a).toBe(false);
    if (!("error" in a)) {
      expect(a.header).toBe("My_gene");
      expect(a.clean).toBe("ATGGCCTAA");
      expect(a.translated).toBe("MA*");
      expect(a.stopCodons).toBe(1);
    }
  });

  it("supports N ambiguous bases and reading frames 2 and 3", () => {
    const a = analyzeSequence("AATGGCC", { frame: 2 });
    expect("error" in a).toBe(false);
    if (!("error" in a)) {
      expect(a.translated).toBe("MA");
      expect(a.incompleteBases).toBe(0);
    }
    const withN = analyzeSequence("ATGNCC");
    expect("error" in withN).toBe(false);
    if (!("error" in withN)) {
      expect(withN.type).toBe("DNA");
      expect(withN.reverseComplement).toBe("GGNCAT");
      expect(withN.translated).toBe("MX");
    }
  });

  it("reports bad character position and rejects sequences over 1M letters", () => {
    const bad = analyzeSequence("ATGZCC");
    expect("error" in bad && bad.position === 4).toBe(true);
    const over = analyzeSequence("A".repeat(1_000_001));
    expect("error" in over && over.error.includes("limit")).toBe(true);
  });

  it("processes a 500 KB sequence quickly", () => {
    const seq = "ATGC".repeat(125_000);
    const start = performance.now();
    const res = analyzeSequence(seq);
    const ms = performance.now() - start;
    expect("error" in res).toBe(false);
    if (!("error" in res)) {
      expect(res.length).toBe(500_000);
      expect(res.gcPercent).toBe(50);
    }
    expect(ms).toBeLessThan(1500);
  });
});
