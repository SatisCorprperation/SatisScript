const crypto = require('node:crypto');
const vscode = require('vscode');

const VIEW_ID = 'satisscript.output';
const VIEW_CONTAINER_COMMAND = 'workbench.view.extension.satisscript';
let interpreterPromise;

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

function activate(context) {
    const outputChannel = vscode.window.createOutputChannel('SatisScript');
    const sidebar = new SidebarOutputProvider(outputChannel);
    context.subscriptions.push(outputChannel);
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