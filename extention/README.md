# SatisScript for VS Code

Language support and a built-in runner for SatisScript `.ss` files. The extension includes a compiled copy of the lexer, parser, and interpreter, so you do not need a separate SatisScript checkout or Node dependencies to run scripts.

SatisScript project: [SatisCorprperation/SatisScript](https://github.com/SatisCorprperation/SatisScript/).

## Use the Runner

1. Open a `.ss` file and select the SatisScript icon in the Activity Bar.
2. In the **Runner** panel, press **Run current file**.
3. Read program output and errors in the panel. Use **Clear** to empty the output.

You can also run the current file with `Ctrl+F5` (`Cmd+F5` on macOS) or **SatisScript: Run Current File** from the Command Palette. The runner uses the editor contents, including unsaved changes. Results are also available in **View > Output**, then select **SatisScript**.

## Language Support

SatisScript includes highlighting, live syntax-error squiggles, and completions for language keywords, built-ins, and variables declared in the current file. Type `let`, `const`, `float`, `print`, `if`, `ifelse`, `elseif`, `for`, or `fstr` in a `.ss` file to insert a snippet.

```ss
let name = "Ada";
print(f"Hello, ${name}!");

let i = 0;
for (i < 3) {
    print(i);
    i = i + 1;
}
```

The loop body repeats while its condition is true, so update the loop variable to eventually make the condition false.
