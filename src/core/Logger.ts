import * as vscode from 'vscode';

export class Logger {
    private static channel: vscode.OutputChannel = vscode.window.createOutputChannel("IoPython");

    static info(message: string): void {
        const timestamp = new Date().toLocaleString();
        const log = `[INFO] [${timestamp}] ${message}`;
        this.channel.appendLine(log);
        console.log(log);
    }

    static error(message: string, error?: any): void {
        const timestamp = new Date().toLocaleString();
        let log = `[ERROR] [${timestamp}] ${message}`;
        if (error) {
            log += ` - ${error.message || error}`;
        }
        this.channel.appendLine(log);
        console.error(log);
        if (error?.stack) {
            this.channel.appendLine(error.stack);
            console.error(error.stack);
        }
    }

    static warn(message: string): void {
        const timestamp = new Date().toLocaleString();
        const log = `[WARN] [${timestamp}] ${message}`;
        this.channel.appendLine(log);
        console.warn(log);
    }

    static show(): void {
        this.channel.show();
    }
}
