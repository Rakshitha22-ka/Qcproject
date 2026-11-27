/**
 * Safe client-side mathematical angle parser (no eval / Function constructor).
 * Supports numeric literals, +, -, *, /, parentheses, pi/π, tau, and deg/rad units.
 */
export function parseSafeAngle(expression: string, unit: "rad" | "deg" = "rad"): {
  valid: boolean;
  radians: number;
  error?: string;
} {
  const cleaned = expression.trim();
  if (!cleaned) {
    return { valid: false, radians: 0, error: "Enter an angle or expression like pi/2." };
  }

  let normalized = cleaned
    .replace(/π/g, "pi")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/\s+/g, "");

  let effectiveUnit = unit;
  if (normalized.toLowerCase().endsWith("deg")) {
    normalized = normalized.slice(0, -3);
    effectiveUnit = "deg";
  } else if (normalized.toLowerCase().endsWith("rad")) {
    normalized = normalized.slice(0, -3);
    effectiveUnit = "rad";
  }

  // Tokenize safely
  const tokens: string[] = [];
  let i = 0;
  while (i < normalized.length) {
    const ch = normalized[i];
    if ("+-*/()".includes(ch)) {
      tokens.push(ch);
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = "";
      while (i < normalized.length && /[0-9.]/.test(normalized[i])) {
        num += normalized[i];
        i += 1;
      }
      if (isNaN(Number(num))) {
        return { valid: false, radians: 0, error: `Invalid number '${num}'.` };
      }
      tokens.push(num);
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let ident = "";
      while (i < normalized.length && /[a-zA-Z]/.test(normalized[i])) {
        ident += normalized[i];
        i += 1;
      }
      const lower = ident.toLowerCase();
      if (lower === "pi") {
        tokens.push(String(Math.PI));
      } else if (lower === "tau") {
        tokens.push(String(2 * Math.PI));
      } else if (lower === "e") {
        tokens.push(String(Math.E));
      } else {
        return { valid: false, radians: 0, error: `Unknown symbol '${ident}'. Use pi, tau, or numbers.` };
      }
      continue;
    }
    return { valid: false, radians: 0, error: `Unsupported character '${ch}'.` };
  }

  // Recursive descent parser
  let pos = 0;
  function parseExpr(): number {
    let left = parseTerm();
    while (pos < tokens.length && (tokens[pos] === "+" || tokens[pos] === "-")) {
      const op = tokens[pos++];
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseFactor();
    while (pos < tokens.length && (tokens[pos] === "*" || tokens[pos] === "/")) {
      const op = tokens[pos++];
      const right = parseFactor();
      if (op === "/") {
        if (right === 0) throw new Error("Division by zero");
        left /= right;
      } else {
        left *= right;
      }
    }
    return left;
  }

  function parseFactor(): number {
    if (pos >= tokens.length) throw new Error("Unexpected end of expression");
    const tok = tokens[pos];
    if (tok === "+") {
      pos++;
      return parseFactor();
    }
    if (tok === "-") {
      pos++;
      return -parseFactor();
    }
    if (tok === "(") {
      pos++;
      const val = parseExpr();
      if (tokens[pos] !== ")") throw new Error("Mismatched parentheses");
      pos++;
      return val;
    }
    const num = Number(tok);
    if (Number.isNaN(num)) throw new Error(`Invalid token '${tok}'`);
    pos++;
    return num;
  }

  try {
    const val = parseExpr();
    if (pos !== tokens.length || !Number.isFinite(val)) {
      return { valid: false, radians: 0, error: "Invalid expression syntax." };
    }
    const radians = effectiveUnit === "deg" ? (val * Math.PI) / 180 : val;
    return { valid: true, radians };
  } catch (err) {
    return {
      valid: false,
      radians: 0,
      error: err instanceof Error ? err.message : "Invalid angle expression",
    };
  }
}

export function formatAngleShort(rad: number, expression?: string | null): string {
  if (expression) {
    return expression.replace(/pi/gi, "π");
  }
  const ratio = rad / Math.PI;
  for (const denom of [1, 2, 3, 4, 6]) {
    const scaled = ratio * denom;
    if (Math.abs(scaled - Math.round(scaled)) < 1e-4) {
      const n = Math.round(scaled);
      if (n === 0) return "0";
      if (denom === 1) return n === 1 ? "π" : n === -1 ? "-π" : `${n}π`;
      if (n === 1) return `π/${denom}`;
      if (n === -1) return `-π/${denom}`;
      return `${n}π/${denom}`;
    }
  }
  return rad.toFixed(2);
}
