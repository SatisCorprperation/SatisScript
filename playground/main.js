const monacoVersion = "0.52.2";
const monacoBase = `https://cdn.jsdelivr.net/npm/monaco-editor@${monacoVersion}/min/`;

globalThis.MonacoEnvironment = {
  getWorkerUrl() {
    const workerSource = `self.MonacoEnvironment = { baseUrl: "${monacoBase}" }; importScripts("${monacoBase}vs/base/worker/workerMain.js");`;
    return `data:text/javascript;charset=utf-8,${encodeURIComponent(workerSource)}`;
  },
};

window.require.config({
  paths: { vs: `${monacoBase}vs` },
});

const monaco = await new Promise((resolve) => {
  window.require(["vs/editor/editor.main"], resolve);
});

monaco.languages.register({ id: "satisscript" });
monaco.languages.setLanguageConfiguration("satisscript", {
  comments: { lineComment: "#" },
  wordPattern: /[A-Za-z_][A-Za-z0-9_]*/,
  brackets: [
    ["{", "}"],
    ["(", ")"],
  ],
  autoClosingPairs: [
    { open: "{", close: "}" },
    { open: "(", close: ")" },
    { open: '"', close: '"' },
    { open: "'", close: "'" },
  ],
  surroundingPairs: [
    ["{", "}"],
    ["(", ")"],
    ['"', '"'],
    ["'", "'"],
  ],
});
monaco.languages.setMonarchTokensProvider("satisscript", {
  tokenizer: {
    root: [
      [/#.*$/, "comment"],
      [/f(?=")/, { token: "string", next: "@fdouble" }],
      [/f(?=')/, { token: "string", next: "@fsingle" }],
      [/"([^"\\]|\\.)*"/, "string"],
      [/'([^'\\]|\\.)*'/, "string"],
      [/\b(let|const|float)\b/, "keyword"],
      [/\b(if|else|elseIf|for|return)\b/, "keyword.control"],
      [/\b(print|length)(?=\s*\()/, "predefined"],
      [/\b(true|false)\b/, "constant.language"],
      [/\bnull\b/, "constant.language"],
      [/\d+(\.\d+)?\b/, "number"],
      [/[A-Za-z_]\w*/, "identifier"],
      [/==|!=|<=|>=|[+*/=<>!-]/, "operator"],
      [/[{}()[\],;]/, "delimiter"],
    ],
    fdouble: [
      [/\$\{/, { token: "delimiter.bracket", next: "@interpolation" }],
      [/\\./, "string.escape"],
      [/"/, { token: "string", next: "@pop" }],
      [/[^\\$"]+/, "string"],
      [/./, "string"],
    ],
    fsingle: [
      [/\$\{/, { token: "delimiter.bracket", next: "@interpolation" }],
      [/\\./, "string.escape"],
      [/'/, { token: "string", next: "@pop" }],
      [/[^\\$']+/, "string"],
      [/./, "string"],
    ],
    interpolation: [
      [/[A-Za-z_]\w*/, "variable"],
      [/\}/, { token: "delimiter.bracket", next: "@pop" }],
    ],
  },
});

const editor = monaco.editor.create(document.querySelector("#editor"), {
  value: '# Pick an example, or write your own SatisScript.\nprint("Hello, SatisScript!");\n',
  language: "satisscript",
  theme: "vs-dark",
  automaticLayout: true,
  minimap: { enabled: false },
  fontSize: 14,
  lineNumbersMinChars: 3,
  scrollBeyondLastLine: false,
  tabSize: 4,
  autoIndent: "full",
  quickSuggestions: { other: true, comments: false, strings: false },
  suggestOnTriggerCharacters: true,
  acceptSuggestionOnEnter: "on",
  tabCompletion: "on",
  snippetSuggestions: "top",
  wordBasedSuggestions: "off",
  padding: { top: 14, bottom: 14 },
});

const output = document.querySelector("#output");
const status = document.querySelector("#status");
const runButton = document.querySelector("#run");
let activeWorker;
let timeoutId;

function appendOutput(text, isError = false) {
  const line = document.createElement("span");
  if (isError) line.className = "error";
  line.textContent = `${text}\n`;
  output.append(line);
  output.scrollTop = output.scrollHeight;
}

function setStatus(text, state = "") {
  status.textContent = text;
  status.dataset.state = state;
}

function stopCurrentRun() {
  if (timeoutId) window.clearTimeout(timeoutId);
  activeWorker?.terminate();
  activeWorker = undefined;
  runButton.disabled = false;
}

runButton.addEventListener("click", () => {
  stopCurrentRun();
  output.replaceChildren();
  setStatus("Running...");
  runButton.disabled = true;

  try {
    activeWorker = new Worker("./runner.worker.js", { type: "module" });
  } catch (error) {
    runButton.disabled = false;
    setStatus("Could not start", "error");
    appendOutput(error instanceof Error ? error.message : String(error), true);
    return;
  }

  activeWorker.addEventListener("message", ({ data }) => {
    if (data.type === "output") {
      appendOutput(data.value);
      return;
    }

    if (data.type === "error") {
      setStatus("Error", "error");
      appendOutput(data.message, true);
    } else {
      setStatus(
        data.exitCode === 0 ? "Finished" : `Exit code ${data.exitCode}`,
        data.exitCode === 0 ? "success" : "error",
      );
    }
    stopCurrentRun();
  });

  activeWorker.addEventListener("error", (event) => {
    setStatus("Error", "error");
    appendOutput(event.message || "The interpreter worker failed.", true);
    stopCurrentRun();
  });

  timeoutId = window.setTimeout(() => {
    activeWorker?.terminate();
    activeWorker = undefined;
    runButton.disabled = false;
    setStatus("Timed out", "error");
    appendOutput("Execution stopped after 2 seconds.", true);
  }, 2000);

  activeWorker.postMessage({ source: editor.getValue() });
});

document.querySelector("#clear").addEventListener("click", () => {
  output.replaceChildren();
  setStatus("Ready");
});

document.querySelector("#examples").addEventListener("change", async (event) => {
  const file = event.currentTarget.value;
  if (!file) return;

  try {
    const response = await fetch(`./examples/${encodeURIComponent(file)}`);
    if (!response.ok) {
      throw new Error(`Could not load example (${response.status}).`);
    }
    editor.setValue(await response.text());
    output.replaceChildren();
    setStatus("Ready");
  } catch (error) {
    setStatus("Could not load example", "error");
    appendOutput(error instanceof Error ? error.message : String(error), true);
  }
});

editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
  runButton.click();
});

async function registerExtensionSnippets() {
  try {
    const response = await fetch("./snippets/satisscript.json");
    if (!response.ok) {
      throw new Error(`Could not load extension snippets (${response.status}).`);
    }

    const snippets = await response.json();
    monaco.languages.registerCompletionItemProvider("satisscript", {
      provideCompletionItems(model, position) {
        const { word } = model.getWordUntilPosition(position);
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: position.column - word.length,
          endColumn: position.column,
        };

        return {
          suggestions: Object.entries(snippets).map(([name, snippet]) => ({
            label: snippet.prefix,
            detail: name,
            documentation: snippet.description,
            kind: monaco.languages.CompletionItemKind.Snippet,
            insertText: snippet.body.join("\n"),
            insertTextRules:
              monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range,
          })),
        };
      },
    });
  } catch (error) {
    setStatus("Snippets unavailable", "error");
    appendOutput(
      error instanceof Error ? error.message : String(error),
      true,
    );
  }
}

registerExtensionSnippets();
