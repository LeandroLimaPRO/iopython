import * as vscode from 'vscode';

export class TerminalUtilities {
    static executeCommand(command: string, terminalName: string = 'IoPython'): void {
        let terminal = vscode.window.terminals.find(t => t.name === terminalName);
        if (terminal) {
            terminal.dispose();
        }
        terminal = vscode.window.createTerminal(terminalName);
        terminal.show();
        terminal.sendText(command);
    }
}
