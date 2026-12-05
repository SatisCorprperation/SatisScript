import type { TokType } from '../types.ts';

export interface Program {
    kind: 'Program';
    body: Statement[];
}

export type Statement =
    | VariableDeclaration
    | PrintStatement
    | IfStatement;

export interface VariableDeclaration {
    kind: 'VariableDeclaration';
    name: string;
    value: Expression;
}

export interface PrintStatement {
    kind: 'PrintStatement';
    value: Expression;
}

export interface IfStatement {
    kind: 'IfStatement';
    condition: Expression;
    body: Statement[];
    elseBody?: Statement[];
}

export type Expression =
    | NumberLiteral
    | StringLiteral
    | Identifier
    | BinaryExpression;

export interface NumberLiteral {
    kind: 'NumberLiteral';
    value: number;
}

export interface StringLiteral {
    kind: 'StringLiteral';
    value: string;
}

export interface Identifier {
    kind: 'Identifier';
    value: string;
}

export interface BinaryExpression {
    kind: 'BinaryExpression';
    operator: TokType;
    left: Expression;
    right: Expression;
}
