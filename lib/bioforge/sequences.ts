/**
 * BIO FORGE sequence core — deterministic, dependency-free bioinformatics
 * primitives. Strict alphabets: DNA (ACGT, plus ambiguous N), RNA (ACGU, plus N),
 * protein (the 20 standard amino acids). Runs cleanly both on the main thread
 * and inside a dedicated Web Worker for large sequences up to 1,000,000 bases.
 */

export type SeqType = "DNA" | "RNA" | "Protein";
export type SeqMode = "auto" | SeqType;
export type ReadingFrame = 1 | 2 | 3;

export const MAX_SEQUENCE_LENGTH = 1_000_000;
export const DNA_ALPHABET = "ACGT";
export const DNA_N_ALPHABET = "ACGTN";
export const RNA_ALPHABET = "ACGU";
export const RNA_N_ALPHABET = "ACGUN";
export const PROTEIN_ALPHABET = "ACDEFGHIKLMNPQRSTVWY";

export type ParsedInput = {
  header: string | null;
  sequence: string;
};

/** Parse FASTA (ignoring `>` header lines) or raw text, keeping uppercase A-Z only. */
export function parseFastaOrRaw(raw: string): ParsedInput {
  const text = raw || "";
  if (!text.includes(">")) {
    return { header: null, sequence: cleanSequence(text) };
  }
  const lines = text.split(/\r?\n/);
  let header: string | null = null;
  const seqParts: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith(">")) {
      if (header === null) {
        header = trimmed.slice(1).trim() || "FASTA sequence";
      }
      continue;
    }
    seqParts.push(trimmed);
  }
  return { header, sequence: cleanSequence(seqParts.join("")) };
}

/** Uppercase and strip whitespace/digits/punctuation — letters only survive. */
export function cleanSequence(raw: string): string {
  return (raw || "").toUpperCase().replace(/[^A-Z]/g, "");
}

function allInAlphabet(seq: string, alphabet: string): boolean {
  for (let i = 0; i < seq.length; i += 1) {
    if (!alphabet.includes(seq[i])) return false;
  }
  return seq.length > 0;
}

export function detectType(seq: string): SeqType | null {
  if (!seq) return null;
  if (allInAlphabet(seq, DNA_ALPHABET)) return "DNA";
  if (allInAlphabet(seq, RNA_ALPHABET)) return "RNA";
  if (allInAlphabet(seq, DNA_N_ALPHABET) && !allInAlphabet(seq, "ACGT") && /[T]/.test(seq)) {
    return "DNA";
  }
  if (allInAlphabet(seq, RNA_N_ALPHABET) && !allInAlphabet(seq, "ACGU") && /[U]/.test(seq)) {
    return "RNA";
  }
  if (allInAlphabet(seq, PROTEIN_ALPHABET)) return "Protein";
  return null;
}

export type SequenceAnalysis = {
  header: string | null;
  type: SeqType;
  clean: string;
  length: number;
  counts: Record<string, number>;
  percentages: Record<string, number>;
  gcPercent: number | null; // DNA/RNA only
  reverseComplement: string | null; // DNA only
  transcribed: string | null; // DNA only (mRNA)
  translated: string | null; // DNA/RNA only (protein in selected frame)
  frame: ReadingFrame;
  stopCodons: number;
  incompleteBases: number;
};

export type AnalyzeOptions = {
  frame?: ReadingFrame;
  mode?: SeqMode;
};

export function analyzeSequence(
  raw: string,
  options: AnalyzeOptions = {},
): SequenceAnalysis | { error: string; position?: number } {
  const frame: ReadingFrame = options.frame ?? 1;
  const mode: SeqMode = options.mode ?? "auto";
  const parsed = parseFastaOrRaw(raw);
  const clean = parsed.sequence;

  if (!clean) {
    return { error: "Enter a sequence (letters only, or paste FASTA)." };
  }
  if (clean.length > MAX_SEQUENCE_LENGTH) {
    return {
      error: `Sequence exceeds the ${MAX_SEQUENCE_LENGTH.toLocaleString("en-IN")}-character limit (got ${clean.length.toLocaleString("en-IN")}).`,
    };
  }
  if (clean.length < 3) {
    return { error: "Enter at least 3 letters." };
  }

  let type: SeqType | null = mode === "auto" ? detectType(clean) : mode;
  const requiredAlphabet =
    type === "DNA"
      ? DNA_N_ALPHABET
      : type === "RNA"
        ? RNA_N_ALPHABET
        : type === "Protein"
          ? PROTEIN_ALPHABET
          : null;

  if (requiredAlphabet && !allInAlphabet(clean, requiredAlphabet)) {
    const firstIdx = findFirstInvalidPosition(clean, requiredAlphabet);
    const badList = collectInvalidLetters(clean, requiredAlphabet);
    return {
      error: `Unsupported letters for ${type} at position ${firstIdx}: ${badList}.`,
      position: firstIdx,
    };
  }

  if (!type) {
    const combined = `${DNA_N_ALPHABET}${RNA_N_ALPHABET}${PROTEIN_ALPHABET}`;
    const firstIdx = findFirstInvalidPosition(clean, combined);
    const badList = collectInvalidLetters(clean, combined);
    return {
      error: `Unsupported letters for DNA, RNA or protein at position ${firstIdx}: ${badList}. Allowed: DNA = A C G T (N) · RNA = A C G U (N) · Protein = the 20 standard amino-acid letters.`,
      position: firstIdx,
    };
  }

  const counts: Record<string, number> = {};
  for (let i = 0; i < clean.length; i += 1) {
    const c = clean[i];
    counts[c] = (counts[c] ?? 0) + 1;
  }

  const percentages: Record<string, number> = {};
  for (const [k, v] of Object.entries(counts)) {
    percentages[k] = Math.round((v / clean.length) * 1000) / 10;
  }

  const isNucleic = type === "DNA" || type === "RNA";
  const gc = isNucleic
    ? Math.round((((counts.G ?? 0) + (counts.C ?? 0)) / clean.length) * 1000) / 10
    : null;

  const translated = isNucleic ? translate(clean, frame) : null;
  const offset = frame - 1;
  const usable = Math.max(0, clean.length - offset);
  const incompleteBases = isNucleic ? usable % 3 : 0;
  const stopCodons = translated
    ? [...translated].filter((c) => c === "*").length
    : 0;

  return {
    header: parsed.header,
    type,
    clean,
    length: clean.length,
    counts,
    percentages,
    gcPercent: gc,
    reverseComplement: type === "DNA" ? reverseComplement(clean) : null,
    transcribed: type === "DNA" ? transcribe(clean) : null,
    translated,
    frame,
    stopCodons,
    incompleteBases,
  };
}

function findFirstInvalidPosition(seq: string, alphabet: string): number {
  for (let i = 0; i < seq.length; i += 1) {
    if (!alphabet.includes(seq[i])) return i + 1;
  }
  return 1;
}

function collectInvalidLetters(seq: string, alphabet: string): string {
  const seen = new Set<string>();
  for (let i = 0; i < seq.length; i += 1) {
    if (!alphabet.includes(seq[i])) seen.add(seq[i]);
    if (seen.size >= 8) break;
  }
  return [...seen].join(", ");
}

/** DNA only: A<->T, C<->G, N<->N, reversed. */
export function reverseComplement(dna: string): string {
  const map: Record<string, string> = {
    A: "T",
    T: "A",
    C: "G",
    G: "C",
    N: "N",
  };
  let out = "";
  for (let i = dna.length - 1; i >= 0; i -= 1) {
    const ch = dna[i];
    out += map[ch] ?? ch;
  }
  return out;
}

/** DNA -> mRNA: every T becomes U. */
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

/** DNA/RNA -> protein, read in the chosen 1-based reading frame.
 *  Trailing letters that cannot form a full codon are ignored. */
export function translate(seq: string, frame: ReadingFrame = 1): string {
  const rna = seq.replace(/T/g, "U");
  const start = Math.max(0, frame - 1);
  let protein = "";
  for (let i = start; i + 3 <= rna.length; i += 3) {
    protein += CODON_TABLE[rna.slice(i, i + 3)] ?? "X";
  }
  return protein;
}

export function aminoAcidName(letter: string): string {
  const NAMES: Record<string, string> = {
    A: "Ala", R: "Arg", N: "Asn", D: "Asp", C: "Cys", Q: "Gln", E: "Glu",
    G: "Gly", H: "His", I: "Ile", L: "Leu", K: "Lys", M: "Met", F: "Phe",
    P: "Pro", S: "Ser", T: "Thr", W: "Trp", Y: "Tyr", V: "Val", "*": "Stop", X: "Xaa",
  };
  return NAMES[letter] ?? letter;
}
