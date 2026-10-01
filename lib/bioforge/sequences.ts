/**
 * BIO FORGE sequence core — deterministic, dependency-free bioinformatics
 * primitives. Strict alphabets: DNA (ACGT), RNA (ACGU), protein (the 20
 * standard amino acids). Everything here is pure and unit-tested against
 * known-correct textbook examples.
 */

export type SeqType = "DNA" | "RNA" | "Protein";

export const DNA_ALPHABET = "ACGT";
export const RNA_ALPHABET = "ACGU";
export const PROTEIN_ALPHABET = "ACDEFGHIKLMNPQRSTVWY";

/** Uppercase and strip whitespace/digits/punctuation — letters only survive. */
export function cleanSequence(raw: string): string {
  return (raw || "").toUpperCase().replace(/[^A-Z]/g, "");
}

export function detectType(seq: string): SeqType | null {
  if (!seq) return null;
  if ([...seq].every((c) => DNA_ALPHABET.includes(c))) return "DNA";
  if ([...seq].every((c) => RNA_ALPHABET.includes(c))) return "RNA";
  if ([...seq].every((c) => PROTEIN_ALPHABET.includes(c))) return "Protein";
  return null;
}

export type SequenceAnalysis = {
  type: SeqType;
  clean: string;
  length: number;
  counts: Record<string, number>;
  gcPercent: number | null; // DNA/RNA only
  reverseComplement: string | null; // DNA only
  transcribed: string | null; // DNA only (mRNA)
  translated: string | null; // DNA/RNA only (protein, frame 1)
};

export function analyzeSequence(raw: string): SequenceAnalysis | { error: string } {
  const clean = cleanSequence(raw);
  if (!clean) return { error: "Enter a sequence (letters only)." };
  if (clean.length < 3) return { error: "Enter at least 3 letters." };
  const type = detectType(clean);
  if (!type) {
    const bad = [...new Set([...clean].filter((c) =>
      !DNA_ALPHABET.includes(c) && !RNA_ALPHABET.includes(c) && !PROTEIN_ALPHABET.includes(c),
    ))].join(", ");
    return { error: `Unsupported letters for DNA, RNA or protein: ${bad}. Allowed: DNA = A C G T · RNA = A C G U · Protein = the 20 standard amino-acid letters.` };
  }

  const counts: Record<string, number> = {};
  for (const c of clean) counts[c] = (counts[c] ?? 0) + 1;

  const isNucleic = type === "DNA" || type === "RNA";
  const gc = isNucleic
    ? Math.round(((counts.G ?? 0) + (counts.C ?? 0)) / clean.length * 1000) / 10
    : null;

  return {
    type,
    clean,
    length: clean.length,
    counts,
    gcPercent: gc,
    reverseComplement: type === "DNA" ? reverseComplement(clean) : null,
    transcribed: type === "DNA" ? transcribe(clean) : null,
    translated: isNucleic ? translate(clean) : null,
  };
}

/** DNA only: A↔T, C↔G, reversed. */
export function reverseComplement(dna: string): string {
  const map: Record<string, string> = { A: "T", T: "A", C: "G", G: "C" };
  return [...dna].reverse().map((c) => map[c] ?? c).join("");
}

/** DNA → mRNA: every T becomes U. */
export function transcribe(dna: string): string {
  return dna.replace(/T/g, "U");
}

/** The standard genetic code (RNA codons). Stop codons map to "*". */
const CODON_TABLE: Record<string, string> = {
  UUU: "F", UUC: "F", UUA: "L", UUG: "L",
  CUU: "L", CUC: "L", CUA: "L", CUG: "L",
  AUU: "I", AUC: "I", AUA: "I", AUG: "M",
  GUU: "V", GUC: "V", GUA: "V", GUG: "V",
  UCU: "S", UCC: "S", UCA: "S", UCG: "S",
  CCU: "P", CCC: "P", CCA: "P", CCG: "P",
  ACU: "T", ACC: "T", ACA: "T", ACG: "T",
  GCU: "A", GCC: "A", GCA: "A", GCG: "A",
  UAU: "Y", UAC: "Y", UAA: "*", UAG: "*",
  CAU: "H", CAC: "H", CAA: "Q", CAG: "Q",
  AAU: "N", AAC: "N", AAA: "K", AAG: "K",
  GAU: "D", GAC: "D", GAA: "E", GAG: "E",
  UGU: "C", UGC: "C", UGA: "*", UGG: "W",
  CGU: "R", CGC: "R", CGA: "R", CGG: "R",
  AGU: "S", AGC: "S", AGA: "R", AGG: "R",
  GGU: "G", GGC: "G", GGA: "G", GGG: "G",
};

/** DNA/RNA → protein, read in frame 1 from the start of the sequence.
 *  Trailing letters that cannot form a full codon are ignored. */
export function translate(seq: string): string {
  const rna = seq.replace(/T/g, "U");
  let protein = "";
  for (let i = 0; i + 3 <= rna.length; i += 3) {
    protein += CODON_TABLE[rna.slice(i, i + 3)] ?? "X";
  }
  return protein;
}

export function aminoAcidName(letter: string): string {
  const NAMES: Record<string, string> = {
    A: "Ala", R: "Arg", N: "Asn", D: "Asp", C: "Cys", Q: "Gln", E: "Glu",
    G: "Gly", H: "His", I: "Ile", L: "Leu", K: "Lys", M: "Met", F: "Phe",
    P: "Pro", S: "Ser", T: "Thr", W: "Trp", Y: "Tyr", V: "Val", "*": "Stop",
  };
  return NAMES[letter] ?? letter;
}
