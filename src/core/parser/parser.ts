/**
 * @author GTREF
 * @breif This file contains the parser.
 */

import { TokType } from "../types.ts";
import type { Token } from "../types.ts";
import type {
  ElseIfBranch,
  Expression,
  LengthExpression,
  Program,
  Statement,
} from "./ast.ts";

export class Parser {
  private current = 0;

  constructor(private readonly tokens: readonly Token[]) {
    if (
      tokens.length === 0 ||
      tokens[tokens.length - 1]?.kind !== TokType.EOF
    ) {
      throw new TypeError("Tokens must end with an end-of-file token");
    }
  }

  private peek(): Token {
    const token = this.tokens[this.current];
    if (!token) {
      throw new SyntaxError("Unexpected end of input");
    }
    return token;
  }

  private advance(): Token {
    const token = this.peek();
    if (token.kind !== TokType.EOF) {
      this.current++;
    }
    return token;
  }

  private match(...kinds: TokType[]): boolean {
    if (!kinds.includes(this.peek().kind)) {
      return false;
    }
    this.advance();
    return true;
  }

  private consume(kind: TokType, message: string): Token {
    const token = this.peek();
    if (token.kind !== kind) {
      throw this.error(`${message}; found '${token.value || token.kind}'`);
    }
    return this.advance();
  }

  private error(message: string): SyntaxError {
    return new SyntaxError(`Parse error at token ${this.current}: ${message}`);
  }

  parse(): Program {
    const body: Statement[] = [];

    while (this.peek().kind !== TokType.EOF) {
      body.push(this.parseStatement());
    }

    return { kind: "Program", body };
  }

  private parseStatement(): Statement {
    switch (this.peek().kind) {
      case TokType.LET:
        return this.parseVariableDeclaration(TokType.LET);
      case TokType.CONST:
        return this.parseVariableDeclaration(TokType.CONST);
      case TokType.FLOAT:
        return this.parseVariableDeclaration(TokType.FLOAT);
      case TokType.PRINT:
        return this.parsePrint();
      case TokType.IF:
        return this.parseIf();
      case TokType.FOR:
        return this.parseFor();
      case TokType.IDENTIFIER:
        return this.parseAssignment();
      case TokType.RETURN:
        return this.parseReturn();
      case TokType.LEN:
        return this.parseLengthStatement();
      default:
        throw this.error(
          `Expected a statement; found '${this.peek().value || this.peek().kind}'`,
        );
    }
  }

  private parseVariableDeclaration(
    kind: TokType.LET | TokType.CONST | TokType.FLOAT,
  ): Statement {
    const keyword = kind;
    this.consume(kind, `Expected '${keyword}'`);
    const name = this.consume(
      TokType.IDENTIFIER,
      "Expected a variable name",
    ).value;
    this.consume(TokType.ASSIGN, "Expected '=' after variable name");
    const value = this.parseExpression();
    this.consume(TokType.SEMICOLON, "Expected ';' after variable declaration");
    return {
      kind: "VariableDeclaration",
      name,
      value,
      mutable: kind === TokType.LET,
    };
  }

  private parseAssignment(): Statement {
    const name = this.consume(
      TokType.IDENTIFIER,
      "Expected a variable name",
    ).value;
    this.consume(TokType.ASSIGN, "Expected '=' after variable name");
    const value = this.parseExpression();
    this.consume(TokType.SEMICOLON, "Expected ';' after assignment");
    return { kind: "AssignmentStatement", name, value };
  }

  private parsePrint(): Statement {
    this.consume(TokType.PRINT, "Expected 'print'");
    const value = this.parseExpression();
    this.consume(TokType.SEMICOLON, "Expected ';' after print statement");
    return { kind: "PrintStatement", value };
  }

  private parseIf(): Statement {
    this.consume(TokType.IF, "Expected 'if'");
    const condition = this.parseIfCondition();
    const body = this.parseBlock();
    const elseIfBranches: ElseIfBranch[] = [];
    let elseBody: Statement[] | undefined;

    while (true) {
      if (this.match(TokType.ELSEIF)) {
        elseIfBranches.push(this.parseElseIfBranch());
        continue;
      }

      if (!this.match(TokType.ELSE)) {
        break;
      }

      if (this.match(TokType.IF)) {
        elseIfBranches.push(this.parseElseIfBranch());
        continue;
      }

      elseBody = this.parseBlock();
      break;
    }

    return {
      kind: "IfStatement",
      condition,
      body,
      elseIfBranches,
      ...(elseBody ? { elseBody } : {}),
    };
  }

  private parseElseIfBranch(): ElseIfBranch {
    const condition = this.parseIfCondition();
    const body = this.parseBlock();
    return { condition, body };
  }

  private parseIfCondition(): Expression {
    this.consume(TokType.LEFT_PAREN, "Expected '(' before condition");
    const condition = this.parseExpression();
    this.consume(TokType.RIGHT_PAREN, "Expected ')' after condition");
    return condition;
  }

  private parseFor(): Statement {
    this.consume(TokType.FOR, "Expected 'for'");
    this.consume(TokType.LEFT_PAREN, "Expected '(' after 'for'");
    const condition = this.parseExpression();
    this.consume(TokType.RIGHT_PAREN, "Expected ')' after condition");
    const body = this.parseBlock();

    return {
      kind: "ForLoopStatment",
      condition,
      body,
    };
  }

  private parseReturn(): Statement {
    this.consume(TokType.RETURN, "Expected 'return'");
    const value = this.parseExpression();
    this.consume(TokType.SEMICOLON, "Expected ';' after return statement");
    return { kind: "ReturnStatement", value };
  }

  private parseLengthStatement(): Statement {
    const value = this.parseLengthExpression();
    this.consume(TokType.SEMICOLON, "Expected ';' after length statement");
    return { kind: "LengthStatement", value };
  }

  private parseLengthExpression(): LengthExpression {
    this.consume(TokType.LEN, "Expected 'length'");
    this.consume(TokType.LEFT_PAREN, "Expected '(' after 'length'");
    const value = this.parseExpression();
    this.consume(TokType.RIGHT_PAREN, "Expected ')' after length argument");
    return { kind: "LengthExpression", value };
  }

  private parseBlock(): Statement[] {
    this.consume(TokType.LEFT_BRACE, "Expected '{' to start block");
    const statements: Statement[] = [];

    while (this.peek().kind !== TokType.RIGHT_BRACE) {
      if (this.peek().kind === TokType.EOF) {
        throw this.error("Expected '}' before end of file");
      }
      statements.push(this.parseStatement());
    }

    this.advance();
    return statements;
  }

  private parseExpression(): Expression {
    return this.parseEquality();
  }

  private parseEquality(): Expression {
    let expression = this.parseComparison();

    while (this.match(TokType.EQUALS, TokType.LOE, TokType.GOE, TokType.NOE)) {
      const operator = this.tokens[this.current - 1]!.kind;
      const right = this.parseComparison();
      expression = {
        kind: "BinaryExpression",
        operator,
        left: expression,
        right,
      };
    }

    return expression;
  }

  private parseComparison(): Expression {
    let expression = this.parseTerm();

    while (this.match(TokType.LESS_THAN, TokType.GREATER_THAN)) {
      const operator = this.tokens[this.current - 1]!.kind;
      const right = this.parseTerm();
      expression = {
        kind: "BinaryExpression",
        operator,
        left: expression,
        right,
      };
    }

    return expression;
  }

  private parseTerm(): Expression {
    let expression = this.parseFactor();

    while (this.match(TokType.ADD, TokType.SUBTRACT)) {
      const operator = this.tokens[this.current - 1]!.kind;
      const right = this.parseFactor();
      expression = {
        kind: "BinaryExpression",
        operator,
        left: expression,
        right,
      };
    }

    return expression;
  }

  private parseFactor(): Expression {
    let expression = this.parseUnary();

    while (this.match(TokType.MULTIPLY, TokType.DIVIDE)) {
      const operator = this.tokens[this.current - 1]!.kind;
      const right = this.parseUnary();
      expression = {
        kind: "BinaryExpression",
        operator,
        left: expression,
        right,
      };
    }

    return expression;
  }

  private parseUnary(): Expression {
    if (this.match(TokType.EXCLAIM)) {
      return {
        kind: "UnaryExpression",
        operator: TokType.EXCLAIM,
        operand: this.parseUnary(),
      };
    }

    return this.parsePrimary();
  }

  private parsePrimary(): Expression {
    if (this.peek().kind === TokType.LEN) {
      return this.parseLengthExpression();
    }

    if (this.match(TokType.NUMBER)) {
      const value = Number(this.tokens[this.current - 1]!.value);
      if (!Number.isFinite(value)) {
        throw this.error("Invalid number literal");
      }
      return { kind: "NumberLiteral", value };
    }

    if (this.match(TokType.STRING)) {
      const raw = this.tokens[this.current - 1]!.value;
      return { kind: "StringLiteral", value: raw.slice(1, -1) };
    }

    if (this.match(TokType.FSTRING_START)) {
      const parts: (
        | { kind: "TextPart"; value: string }
        | { kind: "VariablePart"; name: string }
      )[] = [];

      while (this.peek().kind !== TokType.FSTRING_END) {
        if (this.peek().kind === TokType.EOF) {
          throw this.error("Expected closing quote for f-string");
        }

        if (this.match(TokType.STRING)) {
          parts.push({
            kind: "TextPart",
            value: this.tokens[this.current - 1]!.value,
          });
          continue;
        }

        this.consume(
          TokType.NZD,
          "Expected f-string text or '${' interpolation",
        );
        this.consume(TokType.LEFT_BRACE, "Expected '{' after '$'");
        const name = this.consume(
          TokType.IDENTIFIER,
          "Expected a variable name in interpolation",
        ).value;
        this.consume(
          TokType.RIGHT_BRACE,
          "Expected '}' after interpolated variable",
        );
        parts.push({ kind: "VariablePart", name });
      }

      this.consume(TokType.FSTRING_END, "Expected closing quote for f-string");
      return { kind: "InterpolatedString", parts };
    }
    if (this.match(TokType.TRUE)) {
      return {
        kind: "BooleanLiteral",
        value: true,
      };
    }

    if (this.match(TokType.FALSE)) {
      return {
        kind: "BooleanLiteral",
        value: false,
      };
    }
    if (this.match(TokType.NULL)) {
      return { kind: "NullLiteral" };
    }
    if (this.match(TokType.IDENTIFIER)) {
      return {
        kind: "Identifier",
        value: this.tokens[this.current - 1]!.value,
      };
    }

    if (this.match(TokType.LEFT_PAREN)) {
      const expression = this.parseExpression();
      this.consume(TokType.RIGHT_PAREN, "Expected ')' after expression");
      return expression;
    }

    throw this.error(
      `Expected an expression; found '${this.peek().value || this.peek().kind}'`,
    );
  }
}

export function parse(tokens: readonly Token[]): Program {
  return new Parser(tokens).parse();
}
