import * as vscode from 'vscode';
import { Logger } from './core/Logger';
import { StatusBarInterface } from './interfaces/StatusBarInterface';
import { DeviceManager } from './core/DeviceManager';
import { ToolsTreeProvider } from './providers/ToolsTreeProvider';
import { DashboardViewProvider } from './providers/DashboardViewProvider';
import { DependencyChecker } from './core/DependencyChecker';

export async function activate(context: vscode.ExtensionContext) {
    Logger.info("IoPython extension is now active.");
    
    // Check for required tools
    DependencyChecker.checkAll();
    
    const statusInterface = new StatusBarInterface();
    const manager = new DeviceManager(statusInterface, context.extensionPath);

    const dashboardProvider = new DashboardViewProvider(context.extensionUri, manager);
    vscode.window.registerWebviewViewProvider(DashboardViewProvider.viewType, dashboardProvider);

    const toolsTreeProvider = new ToolsTreeProvider();
    vscode.window.registerTreeDataProvider('iopython.view.tools', toolsTreeProvider);

    context.subscriptions.push(statusInterface as unknown as vscode.Disposable);

    const registerCommand = (commandName: string, action: (...args: any[]) => any) => {
        context.subscriptions.push(vscode.commands.registerCommand(commandName, action));
    };

    registerCommand('iopython.showOutput', () => Logger.show());
    registerCommand('iopython.selectDevice', () => manager.selectDevice());
    registerCommand('iopython.connect', () => manager.connect());
    registerCommand('iopython.disconnect', () => manager.disconnect());
    registerCommand('iopython.sync', () => manager.syncProject());
    registerCommand('iopython.clearProject', () => manager.clearProject());
    registerCommand('iopython.rescueDevice', () => manager.rescueDevice());
    registerCommand('iopython.restart', () => manager.softRestart());
    registerCommand('iopython.reset', () => manager.softRestart());
    registerCommand('iopython.safeMode', () => manager.safeMode());
    registerCommand('iopython.managePackages', () => manager.managePackages());
    registerCommand('iopython.serialMonitor', () => manager.serialMonitor());
    registerCommand('iopython.eraseFlash', () => manager.eraseFlash());
    registerCommand('iopython.downloadFirmware', () => manager.downloadFirmware());
    registerCommand('iopython.writeFirmware', () => manager.writeFirmware());
    registerCommand('iopython.manageManifest', () => manager.manageManifest());
    registerCommand('iopython.initProject', () => manager.initProject());
    registerCommand('iopython.openDashboard', () => manager.openDashboard(context));
}

export function deactivate() {
    Logger.info("IoPython extension deactivated.");
}
