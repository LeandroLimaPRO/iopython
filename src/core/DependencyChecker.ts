import * as vscode from 'vscode';
import { exec } from 'child_process';
import { promisify } from 'util';
import { Logger } from './Logger';

const execAsync = promisify(exec);

export class DependencyChecker {
    /**
     * Checks if Python, mpremote, and esptool are installed.
     * Returns true if all are found, false otherwise.
     */
    public static async checkAll(): Promise<boolean> {
        Logger.info("Checking dependencies...");

        const pythonOk = await this.checkCommand('python --version', "Python 3 is required.");
        if (!pythonOk) return false;

        const mpremoteOk = await this.checkCommand('python -m mpremote --version', "mpremote is not installed.");
        if (!mpremoteOk) {
            this.showInstallWarning("mpremote", "pip install mpremote");
            return false;
        }

        const esptoolOk = await this.checkCommand('python -m esptool version', "esptool is not installed.");
        if (!esptoolOk) {
            this.showInstallWarning("esptool", "pip install esptool");
            // We return true here because esptool is only critical for flashing, 
            // but we still warn the user.
        }

        Logger.info("All critical dependencies verified.");
        return true;
    }

    private static async checkCommand(cmd: string, errorLog: string): Promise<boolean> {
        try {
            await execAsync(cmd);
            return true;
        } catch (e) {
            Logger.warn(`${errorLog}`);
            return false;
        }
    }

    private static showInstallWarning(name: string, command: string) {
        vscode.window.showWarningMessage(
            `IoPython: ${name} is missing. Please install it to use all features.`,
            "Copy Install Command"
        ).then(selection => {
            if (selection === "Copy Install Command") {
                vscode.env.clipboard.writeText(command);
                vscode.window.showInformationMessage(`Command '${command}' copied to clipboard.`);
            }
        });
    }
}
