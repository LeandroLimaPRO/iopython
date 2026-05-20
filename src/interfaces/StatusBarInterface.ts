import * as vscode from 'vscode';

export class StatusBarInterface {
    private connectButton: vscode.StatusBarItem;
    private syncButton: vscode.StatusBarItem;
    private restartButton: vscode.StatusBarItem;
    private monitorButton: vscode.StatusBarItem;

    constructor() {
        this.connectButton = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
        this.connectButton.text = "$(plug) Connect";
        this.connectButton.tooltip = "Connect to MicroPython Device";
        this.connectButton.command = "iopython.connect";
        this.connectButton.show();

        this.syncButton = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 99);
        this.syncButton.text = "$(sync) Sync";
        this.syncButton.tooltip = "Sync Project to Device";
        this.syncButton.command = "iopython.sync";
        this.syncButton.show();

        this.restartButton = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 98);
        this.restartButton.text = "$(refresh) Restart";
        this.restartButton.tooltip = "Restart Device (Software)";
        this.restartButton.command = "iopython.restart";
        this.restartButton.show();

        this.monitorButton = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 97);
        this.monitorButton.text = "$(terminal) REPL";
        this.monitorButton.tooltip = "Open Serial Monitor (REPL)";
        this.monitorButton.command = "iopython.serialMonitor";
        this.monitorButton.show();
    }

    public updateConnection(isConnected: boolean, port: string = "") {
        if (isConnected) {
            this.connectButton.text = `$(debug-disconnect) Disconnect (${port})`;
            this.connectButton.command = "iopython.disconnect";
        } else {
            this.connectButton.text = "$(plug) Connect";
            this.connectButton.command = "iopython.connect";
        }
    }

    public dispose() {
        this.connectButton.dispose();
        this.syncButton.dispose();
        this.restartButton.dispose();
        this.monitorButton.dispose();
    }
}
