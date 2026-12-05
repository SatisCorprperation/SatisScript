import { TokType } from '../types.ts';
import type { BinaryExpression, Expression, Program, Statement } from '../parser/ast.ts';

type RuntimeValue = number | string | boolean;

interface Binding {
    value: RuntimeValue;
    mutable: boolean;
}

class Interpreter {
    private readonly scopes: Map<string, Binding>[] = [new Map()];

    constructor(
        private readonly write: (value: RuntimeValue) => void,
    ) { }

    execute(program: Program): void {
        this.executeStatements(program.body);
    }

    private executeStatements(statements: readonly Statement[]): void {
        for (const statement of statements) {
            this.executeStatement(statement);
        }
    }

    private executeStatement(statement: Statement): void {
        switch (statement.kind) {
            case 'VariableDeclaration': {
                const scope = this.scopes[this.scopes.length - 1]!;
                if (scope.has(statement.name)) {
                    throw new Error(`Variable '${statement.name}' is already declared in this scope`);
                }
                scope.set(statement.name, {
                    value: this.evaluate(statement.value),
                    mutable: statement.mutable,
                });
                return;
            }
            case 'AssignmentStatement': {
                this.assign(statement.name, this.evaluate(statement.value));
                return;
            }
            case 'PrintStatement':
                this.write(this.evaluate(statement.value));
                return;
            case 'IfStatement': {
                const condition = this.evaluate(statement.condition);
                if (typeof condition !== 'boolean') {
                    throw new Error('If condition must evaluate to a boolean');
                }

                if (condition) {
                    this.executeBlock(statement.body);
                } else if (statement.elseBody) {
                    this.executeBlock(statement.elseBody);
                }
                return;
            }
            case 'ForLoopStatment': {
                while (true) {
                    const condition = this.evaluate(statement.condition);
                    if (typeof condition !== 'boolean') {
                        throw new Error('For condition must evaluate to a boolean');
                    }
                    if (!condition) {
                        break;
                    }
                    this.executeBlock(statement.body);
                }
                return;
            }
        }
    }

    private assign(name: string, value: RuntimeValue): void {
        for (let index = this.scopes.length - 1; index >= 0; index--) {
            const binding = this.scopes[index]!.get(name);
            if (binding) {
                if (!binding.mutable) {
                    throw new Error(`Cannot reassign constant '${name}'`);
                }
                binding.value = value;
                return;
            }
        }
        throw new Error(`Undefined variable '${name}'`);
    }

    private executeBlock(statements: readonly Statement[]): void {
        this.scopes.push(new Map());
        try {
            this.executeStatements(statements);
        } finally {
            this.scopes.pop();
        }
    }

    private evaluate(expression: Expression): RuntimeValue {
        switch (expression.kind) {
            case 'NumberLiteral':
            case 'StringLiteral':
                return expression.value;
            case 'InterpolatedString':
                return expression.parts.map((part) => {
                    if (part.kind === 'TextPart') {
                        return part.value;
                    }
                    return String(this.lookup(part.name));
                }).join('');
            case 'Identifier':
                return this.lookup(expression.value);
            case 'BinaryExpression':
                return this.evaluateBinaryExpression(expression);
        }
    }

    private lookup(name: string): RuntimeValue {
        for (let index = this.scopes.length - 1; index >= 0; index--) {
            const scope = this.scopes[index]!;
            const binding = scope.get(name);
            if (binding) {
                return binding.value;
            }
        }
        throw new Error(`Undefined variable '${name}'`);
    }

    private evaluateBinaryExpression(expression: BinaryExpression): RuntimeValue {
        const left = this.evaluate(expression.left);
        const right = this.evaluate(expression.right);

        switch (expression.operator) {
            case TokType.EQUALS:
                return left === right;
            case TokType.ADD:
                return this.numericOperation(left, right, '+', (a, b) => a + b);
            case TokType.SUBTRACT:
                return this.numericOperation(left, right, '-', (a, b) => a - b);
            case TokType.MULTIPLY:
                return this.numericOperation(left, right, '*', (a, b) => a * b);
            case TokType.DIVIDE:
                return this.numericOperation(left, right, '/', (a, b) => {
                    if (b === 0) {
                        throw new Error('Division by zero');
                    }
                    return a / b;
                });
            case TokType.LESS_THAN:
                return this.numericOperation(left, right, '<', (a, b) => a < b);
            case TokType.GREATER_THAN:
                return this.numericOperation(left, right, '>', (a, b) => a > b);
            default:
                throw new Error(`Unsupported binary operator '${expression.operator}'`);
        }
    }

    private numericOperation<T extends RuntimeValue>(
        left: RuntimeValue,
        right: RuntimeValue,
        operator: string,
        operation: (left: number, right: number) => T,
    ): T {
        if (typeof left !== 'number' || typeof right !== 'number') {
            throw new Error(`Operator '${operator}' requires numeric operands`);
        }
        return operation(left, right);
    }
}

export function run(
    program: Program,
    write: (value: RuntimeValue) => void = (value) => console.log(value),
): void {
    new Interpreter(write).execute(program);
}