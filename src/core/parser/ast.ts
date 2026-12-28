/**
 * @author GTREF
 * @breif This file contains ast node types for the parser.
 */

import type { TokType } from "../types.ts";

export interface Program {
  kind: "Program";
  body: Statement[];
}

export type Statement =
  | VariableDeclaration
  | AssignmentStatement
  | PrintStatement
  | ForLoopStatment
  | IfStatement
  | ReturnStatement
  | LengthStatement;

export interface VariableDeclaration {
  kind: "VariableDeclaration";
  name: string;
  value: Expression;
  mutable: boolean;
}

export interface AssignmentStatement {
  kind: "AssignmentStatement";
  name: string;
  value: Expression;
}

export interface PrintStatement {
  kind: "PrintStatement";
  value: Expression;
}

export interface IfStatement {
  kind: "IfStatement";
  condition: Expression;
  body: Statement[];
  elseIfBranches: ElseIfBranch[];
  elseBody?: Statement[];
}

export interface ElseIfBranch {
  condition: Expression;
  body: Statement[];
}

export interface ForLoopStatment {
  kind: "ForLoopStatment";
  condition: Expression;
  body: Statement[];
}
export interface BooleanLiteral {
  kind: "BooleanLiteral";
  value: boolean;
}

export interface NullLiteral {
  kind: "NullLiteral";
}

export interface ReturnStatement {
  kind: "ReturnStatement";
  value: Expression;
}

export interface LengthStatement {
  kind: "LengthStatement";
  value: LengthExpression;
}

export interface LengthExpression {
  kind: "LengthExpression";
  value: Expression;
}

export type Expression =
  | NumberLiteral
  | StringLiteral
  | InterpolatedString
  | Identifier
  | BinaryExpression
  | UnaryExpression
  | BooleanLiteral
  | NullLiteral
  | LengthExpression
  | FloatingPointLiteral;

export interface InterpolatedString {
  kind: "InterpolatedString";
  parts: InterpolatedStringPart[];
}

export type InterpolatedStringPart =
  { kind: "TextPart"; value: string } | { kind: "VariablePart"; name: string };

export interface NumberLiteral {
  kind: "NumberLiteral";
  value: number;
}

export interface StringLiteral {
  kind: "StringLiteral";
  value: string;
}

export interface FloatingPointLiteral {
  kind: "FloatingPointLiteral";
  value: number;
}

export interface Identifier {
  kind: "Identifier";
  value: string;
}

export interface BinaryExpression {
  kind: "BinaryExpression";
  operator: TokType;
  left: Expression;
  right: Expression;
}

export interface UnaryExpression {
  kind: "UnaryExpression";
  operator: TokType;
  operand: Expression;
}
