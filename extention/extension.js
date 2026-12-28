const crypto = require('node:crypto');
const vscode = require('vscode');

const VIEW_ID = 'satisscript.output';
const VIEW_CONTAINER_COMMAND = 'workbench.view.extension.satisscript';
let interpreterPromise;
let languageServicesPromise;

function getLanguageServices() {
    languageServicesPromise ??= Promise.all([
        import('./interpreter/lexer.js'),
        import('./interpreter/parser/parser.js'),
        import('./interpreter/types.js'),
    ]).then(([lexer, parser, types]) => ({
        tokenize: lexer.tokenize,
        parse: parser.parse,
        TokType: types.TokType,
    }));
    return languageServicesPromise;
}

class SidebarOutputProvider {
    constructor(outputChannel) {
        this.outputChannel = outputChannel;
        this.lines = [];
        this.status = 'ready';
    }

    resolveWebviewView(view) {
        this.view = view;
        view.webview.options = { enableScripts: true };
        view.onDidDispose(() => {
            if (this.view === view) {
                this.view = undefined;
            }
        });
        view.webview.onDidReceiveMessage(async ({ command }) => {
            switch (command) {
                case 'ready':
                    this.sendOutput();
                    break;
                case 'run':
                    await runCurrentFile(this);
                    break;
                case 'clear':
                    this.clear();
                    break;
            }
        });
        view.webview.html = this.getHtml(view.webview);
        this.sendOutput();
    }

    appendLine(value) {
        const line = String(value);
        this.lines.push(line);
        this.outputChannel.appendLine(line);
        this.sendOutput();
    }

    clear() {
        this.lines = [];
        this.status = 'ready';
        this.outputChannel.clear();
        this.sendOutput();
    }

    setStatus(status) {
        this.status = status;
        this.sendOutput();
    }

    sendOutput() {
        this.view?.webview.postMessage({
            type: 'output',
            lines: this.lines,
            status: this.status,
        });
    }

    getHtml(webview) {
        const nonce = crypto.randomBytes(16).toString('base64');
        return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
    <style>
        html, body { height: 100%; }
        body { box-sizing: border-box; display: flex; flex-direction: column; margin: 0; padding: 8px; color: var(--vscode-foreground); font: var(--vscode-font-size) var(--vscode-font-family); }
        header { flex: none; display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; color: var(--vscode-descriptionForeground); }
        .controls { flex: none; display: flex; gap: 6px; margin-bottom: 8px; }
        button { padding: 6px 10px; border: 0; border-radius: 2px; color: var(--vscode-button-foreground); background: var(--vscode-button-background); cursor: pointer; }
        button:hover { background: var(--vscode-button-hoverBackground); }
        button:focus-visible { outline: 1px solid var(--vscode-focusBorder); outline-offset: 2px; }
        #output { flex: 1 1 auto; min-height: 100px; margin: 0; overflow: auto; padding: 8px; border: 1px solid var(--vscode-panel-border); background: var(--vscode-textCodeBlock-background); font-family: var(--vscode-editor-font-family); white-space: pre-wrap; overflow-wrap: anywhere; }
    </style>
</head>
<body>
    <header><strong>SatisScript</strong><span id="status" role="status">Ready</span></header>
    <div class="controls"><button id="run" type="button">Run current file</button> <button id="clear" type="button">Clear</button></div>
    <pre id="output" role="log" aria-live="polite">No output yet.</pre>
    <script nonce="${nonce}">
        const vscode = acquireVsCodeApi();
        const output = document.getElementById('output');
        const status = document.getElementById('status');
        function render({ lines, status: state }) {
            output.textContent = lines.length ? lines.join('\\n') : 'No output yet.';
            status.textContent = state[0].toUpperCase() + state.slice(1);
            output.scrollTop = output.scrollHeight;
        }
        document.getElementById('run').addEventListener('click', () => vscode.postMessage({ command: 'run' }));
        document.getElementById('clear').addEventListener('click', () => vscode.postMessage({ command: 'clear' }));
        window.addEventListener('message', ({ data }) => {
            if (data.type === 'output') render(data);
        });
        vscode.postMessage({ command: 'ready' });
    </script>
</body>
</html>`;
    }
}

async function runCurrentFile(sidebar) {
    const document = vscode.window.activeTextEditor?.document;
    sidebar.clear();

    if (!document || document.languageId !== 'satisscript') {
        sidebar.setStatus('error');
        sidebar.appendLine('Open a SatisScript (.ss) file to run it.');
        vscode.window.showWarningMessage('Open a SatisScript (.ss) file to run it.');
        return;
    }

    sidebar.setStatus('running');
    sidebar.appendLine(`> ${document.fileName}`);
    try {
        interpreterPromise ??= import('./interpreter/index.js');
        const { run } = await interpreterPromise;
        const exitCode = run(document.getText(), (value) => sidebar.appendLine(String(value)));
        sidebar.setStatus('finished');
        sidebar.appendLine(`Process finished with exit code ${exitCode}.`);
    } catch (error) {
        sidebar.setStatus('error');
        sidebar.appendLine(
            error instanceof Error
                ? `${error.name}: ${error.message}`
                : String(error)
        );
    }
}

function diagnosticRange(document, error, tokens) {
    const message = error instanceof Error ? error.message : String(error);
    const lexerPosition = message.match(/position (\d+)/);
    if (lexerPosition) {
        const start = Math.max(0, Number(lexerPosition[1]) - 1);
        const end = message.startsWith('Unterminated')
            ? document.getText().length
            : Math.min(start + 1, document.getText().length);
        return new vscode.Range(document.positionAt(start), document.positionAt(end));
    }

    const parserPosition = message.match(/Parse error at token (\d+)/);
    if (parserPosition) {
        const token = tokens[Number(parserPosition[1])];
        if (token) {
            return new vscode.Range(
                document.positionAt(token.start),
                document.positionAt(token.end)
            );
        }
    }

    const start = new vscode.Position(0, 0);
    return new vscode.Range(start, start);
}

async function validateDocument(document, diagnostics, version, validationVersions) {
    if (document.languageId !== 'satisscript') {
        return;
    }

    let tokens = [];
    try {
        const { tokenize, parse } = await getLanguageServices();
        if (validationVersions.get(document.uri.toString()) !== version) {
            return;
        }
        tokens = tokenize(document.getText());
        parse(tokens);
        diagnostics.delete(document.uri);
    } catch (error) {
        if (validationVersions.get(document.uri.toString()) !== version) {
            return;
        }
        const message = error instanceof Error ? error.message : String(error);
        const diagnostic = new vscode.Diagnostic(
            diagnosticRange(document, error, tokens),
            message,
            vscode.DiagnosticSeverity.Error
        );
        diagnostic.source = 'SatisScript';
        diagnostics.set(document.uri, [diagnostic]);
    }
}

async function completionItems(document, position, TokType) {
    const wordRange = document.getWordRangeAtPosition(position);
    const range = wordRange ?? new vscode.Range(position, position);
    const items = [];
    const keywords = [
        ['let', 'Declare a mutable variable'],
        ['const', 'Declare an immutable variable'],
        ['float', 'Declare a floating-point variable'],
        ['if', 'Run a block when a condition is true'],
        ['else', 'Run a block when the preceding condition is false'],
        ['elseIf', 'Test another condition after an if block'],
        ['for', 'Repeat a block while a condition is true'],
        ['return', 'Return an exit code'],
        ['true', 'Boolean true value'],
        ['false', 'Boolean false value'],
        ['null', 'Null value'],
    ];

    for (const [label, documentation] of keywords) {
        const item = new vscode.CompletionItem(label, vscode.CompletionItemKind.Keyword);
        item.detail = 'SatisScript keyword';
        item.documentation = documentation;
        item.range = range;
        items.push(item);
    }

    for (const [label, documentation] of [
        ['print', 'Write a value to the output'],
        ['length', 'Return the length of a string'],
    ]) {
        const item = new vscode.CompletionItem(label, vscode.CompletionItemKind.Function);
        item.detail = 'SatisScript built-in';
        item.documentation = documentation;
        item.insertText = new vscode.SnippetString(`${label}($0)`);
        item.range = range;
        items.push(item);
    }

    try {
        const { tokenize } = await getLanguageServices();
        const tokens = tokenize(document.getText());
        const declarationKinds = new Set([TokType.LET, TokType.CONST, TokType.FLOAT]);
        const declaredNames = new Set();
        for (let index = 0; index < tokens.length - 1; index++) {
            if (!declarationKinds.has(tokens[index].kind)) {
                continue;
            }

            const name = tokens[index + 1];
            if (
                name.kind !== TokType.IDENTIFIER ||
                tokens[index + 2]?.kind !== TokType.ASSIGN ||
                declaredNames.has(name.value)
            ) {
                continue;
            }
            declaredNames.add(name.value);

            const item = new vscode.CompletionItem(
                name.value,
                vscode.CompletionItemKind.Variable
            );
            item.detail = 'Variable declared in this file';
            item.range = range;
            items.push(item);
        }
    } catch (error) {
        if (!(error instanceof SyntaxError)) {
            throw error;
        }
    }

    return items;
}

function activate(context) {
    const outputChannel = vscode.window.createOutputChannel('SatisScript');
    const sidebar = new SidebarOutputProvider(outputChannel);
    const diagnostics = vscode.languages.createDiagnosticCollection('satisscript');
    context.subscriptions.push(outputChannel);
    context.subscriptions.push(diagnostics);
    context.subscriptions.push(
        vscode.languages.registerCompletionItemProvider('satisscript', {
            async provideCompletionItems(document, position) {
                const { TokType } = await getLanguageServices();
                return completionItems(document, position, TokType);
            },
        })
    );
    const validationVersions = new Map();
    const nextValidationVersion = (document) => {
        const key = document.uri.toString();
        const version = (validationVersions.get(key) ?? 0) + 1;
        validationVersions.set(key, version);
        return version;
    };
    context.subscriptions.push(
        vscode.workspace.onDidOpenTextDocument((document) => {
            const version = nextValidationVersion(document);
            void validateDocument(document, diagnostics, version, validationVersions);
        })
    );
    const validationTimers = new Map();
    context.subscriptions.push(
        vscode.workspace.onDidChangeTextDocument(({ document }) => {
            if (document.languageId !== 'satisscript') {
                return;
            }
            const key = document.uri.toString();
            const version = nextValidationVersion(document);
            const previousTimer = validationTimers.get(key);
            if (previousTimer) {
                clearTimeout(previousTimer);
            }
            const timer = setTimeout(() => {
                validationTimers.delete(key);
                void validateDocument(document, diagnostics, version, validationVersions);
            }, 250);
            validationTimers.set(key, timer);
        })
    );
    context.subscriptions.push(
        vscode.workspace.onDidCloseTextDocument((document) => {
            const key = document.uri.toString();
            const timer = validationTimers.get(key);
            if (timer) {
                clearTimeout(timer);
                validationTimers.delete(key);
            }
            nextValidationVersion(document);
            diagnostics.delete(document.uri);
        })
    );
    for (const document of vscode.workspace.textDocuments) {
        const version = nextValidationVersion(document);
        void validateDocument(document, diagnostics, version, validationVersions);
    }
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(VIEW_ID, sidebar, {
            webviewOptions: { retainContextWhenHidden: true },
        })
    );
    context.subscriptions.push(
        vscode.commands.registerCommand('satisscript.runFile', async () => {
            await vscode.commands.executeCommand(VIEW_CONTAINER_COMMAND);
            await runCurrentFile(sidebar);
        })
    );
    context.subscriptions.push(
        vscode.commands.registerCommand('satisscript.clearOutput', () => sidebar.clear())
    );
}

function deactivate() {}

module.exports = { activate, deactivate };