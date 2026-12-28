/**
 * @author GTREF
 * @breif This file contains types for the lexer in lexer.ts
 */

export type satisScriptSourceFile = {
  path: string;
  contents: string;
  name: string;
};

export enum TokType {
  EOF = "TOK_EOF",

  IDENTIFIER = "TOK_IDENTIFIER",
  NUMBER = "TOK_NUMBER",
  STRING = "TOK_STRING",
  FSTRING_START = "TOK_FSTRING_START",
  FSTRING_END = "TOK_FSTRING_END",

  // Keywords
  LET = "TOK_LET",
  CONST = "TOK_CONST",
  FLOAT = "TOK_FLOAT",
  IF = "TOK_IF",
  ELSE = "TOK_ELSE",
  PRINT = "TOK_PRINT",
  FOR = "TOK_FOR",
  TRUE = "TOK_TRUE",
  FALSE = "TOK_FALSE",
  RETURN = "TOK_RETURN",
  LEN = "TOK_LEN",
  ELSEIF = "TOK_ELSEIF",

  // Operators
  ADD = "TOK_ADD",
  SUBTRACT = "TOK_SUBTRACT",
  MULTIPLY = "TOK_MULTIPLY",
  DIVIDE = "TOK_DIVIDE",
  ASSIGN = "TOK_ASSIGN",
  EQUALS = "TOK_EQUALS",
  LESS_THAN = "TOK_LESS_THAN",
  GREATER_THAN = "TOK_GREATER_THAN",
  EXCLAIM = "TOK_EXCLAIM",
  LOE = "TOK_LOE",
  GOE = "TOK_GOE",
  NOE = "TOK_NOE",

  // Punctuation
  LEFT_BRACE = "TOK_LEFT_BRACE",
  RIGHT_BRACE = "TOK_RIGHT_BRACE",
  LEFT_PAREN = "TOK_LEFT_PAREN",
  RIGHT_PAREN = "TOK_RIGHT_PAREN",
  COMMA = "TOK_COMMA",
  SEMICOLON = "TOK_SEMICOLON",
  NZD = "TOK_NZD",
  NULL = "TOK_NULL",
}

export interface Token {
  kind: TokType;
  value: string;
  start: number;
  end: number;
}
