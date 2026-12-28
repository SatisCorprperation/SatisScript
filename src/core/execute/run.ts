/**
 * @author GTREF
 * @breif This file contains the interpreter.
 */

import { TokType } from "../types.ts";
import type {
  BinaryExpression,
  Expression,
  Program,
  Statement,
  UnaryExpression,
} from "../parser/ast.ts";

type RuntimeValue = number | string | boolean | null;

interface Binding {
  value: RuntimeValue;
  mutable: boolean;
}

class Interpreter {
  private readonly scopes: Map<string, Binding>[] = [new Map()];

  constructor(private readonly write: (value: RuntimeValue) => void) {}

  execute(program: Program): number {
    try {
      this.executeStatements(program.body);
      return 0;
    } catch (error) {
      if (error instanceof ReturnSignal) {
        return this.toExitCode(error.value);
      }
      throw error;
    }
  }

  private toExitCode(value: RuntimeValue): number {
    if (typeof value !== "number") {
      throw new TypeError("Return value must be a number (exit code)");
    }
    if (!Number.isInteger(value) || value < 0 || value > 255) {
      throw new RangeError("Exit code must be an integer between 0 and 255");
    }
    return value;
  }

  private executeStatements(statements: readonly Statement[]): void {
    for (const statement of statements) {
      this.executeStatement(statement);
    }
  }

  private executeStatement(statement: Statement): void {
    switch (statement.kind) {
      case "VariableDeclaration": {
        const scope = this.scopes[this.scopes.length - 1]!;
        if (scope.has(statement.name)) {
          throw new SyntaxError(
            `Variable '${statement.name}' is already declared in this scope`,
          );
        }
        scope.set(statement.name, {
          value: this.evaluate(statement.value),
          mutable: statement.mutable,
        });
        return;
      }
      case "AssignmentStatement": {
        this.assign(statement.name, this.evaluate(statement.value));
        return;
      }
      case "PrintStatement":
        this.write(this.evaluate(statement.value));
        return;
      case "IfStatement": {
        const branches = [
          { condition: statement.condition, body: statement.body },
          ...statement.elseIfBranches,
        ];

        for (const branch of branches) {
          const condition = this.evaluate(branch.condition);
          if (typeof condition !== "boolean") {
            throw new TypeError("If condition must be a boolean");
          }
          if (condition) {
            this.executeBlock(branch.body);
            return;
          }
        }

        if (statement.elseBody) {
          this.executeBlock(statement.elseBody);
        }
        return;
      }
      case "ForLoopStatment": {
        while (true) {
          const condition = this.evaluate(statement.condition);
          if (typeof condition !== "boolean") {
            throw new TypeError("For condition must be a boolean");
          }
          if (!condition) {
            break;
          }
          this.executeBlock(statement.body);
        }
        return;
      }
      case "ReturnStatement": {
        throw new ReturnSignal(this.evaluate(statement.value));
      }
      case "LengthStatement":
        this.write(this.evaluate(statement.value));
        return;
    }
  }

  private assign(name: string, value: RuntimeValue): void {
    for (let index = this.scopes.length - 1; index >= 0; index--) {
      const binding = this.scopes[index]!.get(name);
      if (binding) {
        if (!binding.mutable) {
          throw new TypeError(`Cannot reassign constant '${name}'`);
        }
        binding.value = value;
        return;
      }
    }
    throw new ReferenceError(`Undefined variable '${name}'`);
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
      case "NumberLiteral":
      case "StringLiteral":
      case "FloatingPointLiteral":
      case "BooleanLiteral":
        return expression.value;
      case "NullLiteral":
        return null;
      case "LengthExpression": {
        const value = this.evaluate(expression.value);
        if (typeof value !== "string") {
          throw new TypeError("length() requires a string");
        }
        return value.length;
      }
      case "InterpolatedString":
        return expression.parts
          .map((part) => {
            if (part.kind === "TextPart") {
              return part.value;
            }
            return String(this.lookup(part.name));
          })
          .join("");
      case "Identifier":
        return this.lookup(expression.value);
      case "BinaryExpression":
        return this.evaluateBinaryExpression(expression);
      case "UnaryExpression":
        return this.evaluateUnaryExpression(expression);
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
    throw new ReferenceError(`Undefined variable '${name}'`);
  }

  private evaluateBinaryExpression(expression: BinaryExpression): RuntimeValue {
    const left = this.evaluate(expression.left);
    const right = this.evaluate(expression.right);

    switch (expression.operator) {
      case TokType.EQUALS:
        return left === right;
      case TokType.ADD:
        return this.numericOperation(left, right, "+", (a, b) => a + b);
      case TokType.SUBTRACT:
        return this.numericOperation(left, right, "-", (a, b) => a - b);
      case TokType.MULTIPLY:
        return this.numericOperation(left, right, "*", (a, b) => a * b);
      case TokType.DIVIDE:
        return this.numericOperation(left, right, "/", (a, b) => {
          if (b === 0) {
            throw new RangeError("Division by zero");
          }
          return a / b;
        });
      case TokType.LESS_THAN:
        return this.numericOperation(left, right, "<", (a, b) => a < b);
      case TokType.GREATER_THAN:
        return this.numericOperation(left, right, ">", (a, b) => a > b);
      case TokType.LOE:
        return this.numericOperation(left, right, "<=", (a, b) => a <= b);
      case TokType.GOE:
        return this.numericOperation(left, right, ">=", (a, b) => a >= b);
      case TokType.NOE:
        return left !== right;
      default:
        throw new SyntaxError(
          `Unsupported binary operator '${expression.operator}'`,
        );
    }
  }

  private evaluateUnaryExpression(expression: UnaryExpression): RuntimeValue {
    const operand = this.evaluate(expression.operand);

    switch (expression.operator) {
      case TokType.EXCLAIM:
        if (typeof operand !== "boolean") {
          throw new TypeError("Operator '!' requires a boolean");
        }
        return !operand;
      default:
        throw new SyntaxError(
          `Unsupported unary operator '${expression.operator}'`,
        );
    }
  }

  private numericOperation<T extends RuntimeValue>(
    left: RuntimeValue,
    right: RuntimeValue,
    operator: string,
    operation: (left: number, right: number) => T,
  ): T {
    if (typeof left !== "number" || typeof right !== "number") {
      throw new TypeError(`Operator '${operator}' requires numbers`);
    }
    return operation(left, right);
  }
}


class ReturnSignal extends Error {
  constructor(readonly value: RuntimeValue) {
    super();
  }
}

export function run(
  program: Program,
  write: (value: RuntimeValue) => void = (value) => console.log(value),
): number {
  return new Interpreter(write).execute(program);
}
