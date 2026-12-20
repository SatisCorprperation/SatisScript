import { tokenize } from "./interpreter/lexer.js";
import { parse } from "./interpreter/parser/parser.js";
import { run } from "./interpreter/execute/run.js";

self.addEventListener("message", ({ data }) => {
  try {
    const exitCode = run(parse(tokenize(data.source)), (value) => {
      self.postMessage({
        type: "output",
        value: value === null ? "null" : String(value),
      });
    });
    self.postMessage({ type: "finished", exitCode });
  } catch (error) {
    self.postMessage({
      type: "error",
      message: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    });
  }
});
