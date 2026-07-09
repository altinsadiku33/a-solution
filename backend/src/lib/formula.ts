// A hand-written arithmetic parser/evaluator for the "formula" field type.
// Never eval()/Function() user input - that's an injection hole into a
// database-backed app. Grammar: expr := term (('+'|'-') term)*
//                            term := factor (('*'|'/') factor)*
//                          factor := '-' factor | '(' expr ')' | NUMBER | IDENT

type Token = { type: "num"; value: number } | { type: "ident"; value: string } | { type: "op"; value: string };

function tokenize(expression: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expression.length) {
    const ch = expression[i];
    if (/\s/.test(ch)) {
      i++;
    } else if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < expression.length && /[0-9.]/.test(expression[j])) j++;
      const raw = expression.slice(i, j);
      const value = Number(raw);
      if (Number.isNaN(value)) throw new Error(`Invalid number "${raw}"`);
      tokens.push({ type: "num", value });
      i = j;
    } else if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < expression.length && /[a-zA-Z0-9_]/.test(expression[j])) j++;
      tokens.push({ type: "ident", value: expression.slice(i, j) });
      i = j;
    } else if ("+-*/()".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i++;
    } else {
      throw new Error(`Unexpected character "${ch}" in formula`);
    }
  }
  return tokens;
}

type Node =
  | { kind: "num"; value: number }
  | { kind: "ref"; key: string }
  | { kind: "neg"; value: Node }
  | { kind: "bin"; op: "+" | "-" | "*" | "/"; left: Node; right: Node };

class Parser {
  private pos = 0;
  constructor(private tokens: Token[]) {}

  private peek() {
    return this.tokens[this.pos];
  }
  private next() {
    return this.tokens[this.pos++];
  }
  private expectOp(op: string) {
    const t = this.next();
    if (!t || t.type !== "op" || t.value !== op) throw new Error(`Expected "${op}" in formula`);
  }

  parse(): Node {
    const node = this.expr();
    if (this.pos < this.tokens.length) throw new Error("Unexpected trailing input in formula");
    return node;
  }

  private expr(): Node {
    let node = this.term();
    while (this.peek()?.type === "op" && (this.peek()!.value === "+" || this.peek()!.value === "-")) {
      const op = this.next() as { type: "op"; value: "+" | "-" };
      node = { kind: "bin", op: op.value, left: node, right: this.term() };
    }
    return node;
  }

  private term(): Node {
    let node = this.factor();
    while (this.peek()?.type === "op" && (this.peek()!.value === "*" || this.peek()!.value === "/")) {
      const op = this.next() as { type: "op"; value: "*" | "/" };
      node = { kind: "bin", op: op.value, left: node, right: this.factor() };
    }
    return node;
  }

  private factor(): Node {
    const t = this.peek();
    if (!t) throw new Error("Unexpected end of formula");
    if (t.type === "op" && t.value === "-") {
      this.next();
      return { kind: "neg", value: this.factor() };
    }
    if (t.type === "op" && t.value === "(") {
      this.next();
      const node = this.expr();
      this.expectOp(")");
      return node;
    }
    if (t.type === "num") {
      this.next();
      return { kind: "num", value: t.value };
    }
    if (t.type === "ident") {
      this.next();
      return { kind: "ref", key: t.value };
    }
    throw new Error("Invalid formula");
  }
}

export function parseFormula(expression: string): Node {
  return new Parser(tokenize(expression)).parse();
}

function evaluateNode(node: Node, values: Record<string, unknown>): number {
  switch (node.kind) {
    case "num":
      return node.value;
    case "ref": {
      const raw = values[node.key];
      const num = Number(raw);
      return Number.isFinite(num) ? num : 0; // missing/non-numeric field = 0, not a crash
    }
    case "neg":
      return -evaluateNode(node.value, values);
    case "bin": {
      const l = evaluateNode(node.left, values);
      const r = evaluateNode(node.right, values);
      switch (node.op) {
        case "+": return l + r;
        case "-": return l - r;
        case "*": return l * r;
        case "/": return r === 0 ? 0 : l / r;
      }
    }
  }
}

// Returns null (rather than throwing) on a malformed expression or evaluation
// error, so one bad formula field can't break the whole entries list.
export function evaluateFormula(expression: string, values: Record<string, unknown>): number | null {
  try {
    const ast = parseFormula(expression);
    const result = evaluateNode(ast, values);
    return Number.isFinite(result) ? Math.round(result * 100) / 100 : null;
  } catch {
    return null;
  }
}

interface FieldDefLike {
  key: string;
  type: string;
  config: unknown;
}

// Computes every formula field for one entry's values. Formula fields are
// never stored (see Entry.values comment in schema.prisma) - they're always
// derived fresh from the entry's other field values at read time.
export function computeFormulaValues(fields: FieldDefLike[], values: Record<string, unknown>): Record<string, number | null> {
  const computed: Record<string, number | null> = {};
  for (const field of fields) {
    if (field.type !== "formula") continue;
    const cfg = (field.config ?? {}) as { expression?: string };
    computed[field.key] = cfg.expression ? evaluateFormula(cfg.expression, values) : null;
  }
  return computed;
}
