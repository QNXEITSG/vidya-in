export type SyntaxIssue = {
  message: string;
  position: number; // 1-based column
};

const UNSUPPORTED_RE = /[<>{}$;\\|`~@#&_'"]/;

/**
 * Lightweight pre-parse syntax checker (~1 KB, zero heavy dependencies)
 * that pinpoints common syntax errors with a 1-based character position.
 */
export function validateMathSyntax(raw: string): SyntaxIssue | null {
  const t = raw.trim();
  if (!t) return null;

  for (let i = 0; i < t.length; i += 1) {
    if (UNSUPPORTED_RE.test(t[i])) {
      return {
        message: `Unsupported character "${t[i]}" at position ${i + 1}. Use numbers, letters, + - * / ^ ( ) = % and !.`,
        position: i + 1,
      };
    }
  }

  // Balanced parentheses
  const stack: number[] = [];
  for (let i = 0; i < t.length; i += 1) {
    if (t[i] === "(") stack.push(i + 1);
    else if (t[i] === ")") {
      if (stack.length === 0) {
        return {
          message: `Extra closing parenthesis ")" at position ${i + 1}.`,
          position: i + 1,
        };
      }
      stack.pop();
    }
  }
  if (stack.length > 0) {
    const pos = stack[stack.length - 1];
    return {
      message: `Unclosed opening parenthesis "(" starting at position ${pos}.`,
      position: pos,
    };
  }

  // Empty parentheses
  const emptyParen = t.indexOf("()");
  if (emptyParen !== -1) {
    return {
      message: `Empty parentheses "()" at position ${emptyParen + 1}.`,
      position: emptyParen + 1,
    };
  }

  // Multiple "="
  const firstEq = t.indexOf("=");
  if (firstEq !== -1) {
    const secondEq = t.indexOf("=", firstEq + 1);
    if (secondEq !== -1) {
      return {
        message: `Multiple "=" signs (second "=" at position ${secondEq + 1}). Use only one "=" in an equation.`,
        position: secondEq + 1,
      };
    }
  }

  // Dangling binary operator at start/end (skipping natural prefixes like "d/dx ...")
  if (/^[*/^%]/.test(t)) {
    return {
      message: `Expression cannot start with "${t[0]}" at position 1.`,
      position: 1,
    };
  }
  if (/[+\-*/^]$/.test(t)) {
    return {
      message: `Incomplete expression ending with "${t[t.length - 1]}" at position ${t.length}.`,
      position: t.length,
    };
  }

  // Repeated binary operators like "+*", "*/", "^^"
  const doubled = t.match(/[+\-*/^]\s*[*/^]/);
  if (doubled && typeof doubled.index === "number") {
    const pos = doubled.index + 1;
    return {
      message: `Unexpected operator sequence "${doubled[0]}" at position ${pos}.`,
      position: pos,
    };
  }

  return null;
}
