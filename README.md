# SatisScript

![icon](extension-icon.png)

SatisScript (SS) is a small, typed scripting language and interpreter written in TypeScript. It is designed for simple scripts and uses familiar syntax for variables, printing values, arithmetic, comparisons, and conditionals.

> SatisScript is an early-stage project. The language and CLI may change.

## Features

- Number and string literals
- Block-scoped `let`, `const` and `float` declarations
- Boolean literals (`true` and `false`)
- The `null` literal
- Arithmetic: `+`, `-`, `*`, `/`
- Comparisons: `<`, `>`, `==`, `<=`, `>=`, `!=`, `!`
- `if` / `else` blocks
- Condition-based `for` loops
- A `print(...)` statement
- String length via `length(...)`
- `return` statements that set the script's exit code
- Single-line `#` comments
- A command-line runner for `.ss` source files
- VS Code Extention [Located Here](https://marketplace.visualstudio.com/items?itemName=gtref.satisscript-vscode)

## Requirements

- [Node.js](https://nodejs.org/)
- npm

## Installation

Clone the repository and install the dependencies:

```powers
git clone https://github.com/SatisCorprperation/SatisScript.git
cd SatisScript
npm install
```

## Running a script

Use the package start script to run a `.ss` file:

```powers
npm start -- run sample.ss
```

The repository includes [sample.ss](./sample.ss). Running it prints `HI`:

```text
HI
```

You can also run another source file:

```powers
npm start -- run path/to/script.ss
```

## Language guide

Every variable declaration and print statement ends with a semicolon.

### Comments

Use `#` for a comment that continues to the end of the line:

```ss
# This is a comment
let answer = 42; # Comments can also follow code
print(answer);
```

### Variables

Declare variables with `let`, `const` or `float`. These types require an initial value. Reassign `let`or `float` variable with an assignment statement:

```ss
let name = "SatisScript";
name = "SS";
const count = 5;
```
or:
```ss
float a = 1.23;
a = 1.24;
```

`let` and `float` variables can be reassigned; `const` bindings cannot. Reassigning a constant or using an undefined variable produces a runtime error. A name cannot be declared a second time in the same scope, and declarations require an initial value.

### Booleans

SatisScript supports boolean literals using `true` and `false`. Boolean values can be assigned to variables, printed, and used in conditional statements.

```ss
let isReady = true;
let isFinished = false;

print(isReady);
print(isFinished);
```

Boolean values can also be used directly in conditions:

```ss
let isActive = true;

if (isActive) {
    print("Active");
} else {
    print("Inactive");
}
```

Boolean values are also produced by comparison expressions:

```ss
let result = 10 > 5;
print(result);
```

### Null

Use `null` to represent an empty value. It can be assigned and compared with `==`:

```ss
let result = null;
print(result == null);
result = 1;
```

### Returning an exit code

`return` stops script execution and sets its exit code. The returned value (including a variable) must be an integer from `0` to `255`. A script that reaches the end without returning exits with code `0`.

```ss
let status = 0;
return status;
```

### Printing

Pass an expression to `print`:

```ss
print("Hello!");
print(10 + 5);
```

Use an `f`-string to interpolate variable values with `${name}`:

```ss
let name = "SatisScript";
let version = 1;
print(f"Welcome to ${name} v${version}!");
```

Interpolation currently supports variable names inside `${...}`. Referenced variables must be defined when the f-string is evaluated.

### String length

Use `length(...)` to get the number of characters in a string. It returns a number, so you can assign it to a variable, print it, or use it in another expression:

```ss
const message = "Hello";
const count = length(message);
print(count);
print(length("SatisScript"));
```

### Arithmetic

SatisScript supports standard numeric arithmetic and respects operator precedence:

```ss
let result = (10 + 5) * 2;
print(result);
```

Division by zero and arithmetic on non-number values produce runtime errors.

### Comparisons

Use `<`, `>`, `==`, `<=`, `>=` or `!=` to compare values. Use `!` to negate a boolean:

```ss
let smaller = 3 < 4;
let greater = 4 > 3;
let equal = 10 == 10;
let lessThanOrEqualTo = 10 <= 11;
let greaterThanEqualTo = 10 >= 11;
let notEqualTo = smaller != null;
let notEnabled = !false;
```

Equality uses strict value comparison.

### Conditionals

Conditions must evaluate to a boolean. Chain conditions with `else if` (or its `elseIf` spelling):

```ss
let score = 8;

if (score > 5) {
    print("Passed");
} elseIf (score == 5) {
    print("Just enough");
} else {
    print("Try again");
}
```

`elseIf (condition) { ... }` can also be used instead of `else if (condition) { ... }`.

### Loops

Use a boolean condition in `for (...)`. The body repeats while the condition is true, so update any loop variables in the body to eventually make the condition false:

```ss
let i = 0;

for (i < 5) {
    print(i);
    i = i + 1;
}
```

This prints `0` through `4`. A condition such as `i > 4` is false when `i` starts at `0`, so that loop body won't run.

## Example

```ss
let a = 5;

if (a > 4) {
    print("HI");
} else {
    print("SYKE");
}
```

## Development

Start the interpreter through the npm script:

```powers
npm start -- run sample.ss
```

Run `npm run build` to compile the TypeScript interpreter into `extention/` and `playground/`, then package the VS Code extension.

The browser playground is self-contained in [playground/](./playground/). After running `npm run compile`, serve that directory as the site root (for example, set the Vercel project root to `playground`). Its examples, snippets, and interpreter are inside that directory. Monaco Editor is loaded from jsDelivr, so an internet connection is required.

The entry point is [src/index.ts](./src/index.ts). The implementation is split across:

- [src/core/lexer.ts](./src/core/lexer.ts) - tokenizes source text
- [src/core/parser/parser.ts](./src/core/parser/parser.ts) - builds the syntax tree
- [src/core/parser/ast.ts](./src/core/parser/ast.ts) - defines AST types
- [src/core/execute/run.ts](./src/core/execute/run.ts) - interprets and executes programs
- [src/core/types.ts](./src/core/types.ts) - defines tokens and shared types

## Contributing

Bug reports and pull requests are welcome. Please follow the project's [Code of Conduct](./CODE_OF_CONDUCT.md).

## License

SatisScript is licensed under the [MIT License](./LICENSE).
