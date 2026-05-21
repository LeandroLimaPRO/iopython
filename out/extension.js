"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const Logger_1 = require("./core/Logger");
const StatusBarInterface_1 = require("./interfaces/StatusBarInterface");
const DeviceManager_1 = require("./core/DeviceManager");
const ToolsTreeProvider_1 = require("./providers/ToolsTreeProvider");
const DashboardViewProvider_1 = require("./providers/DashboardViewProvider");
const DependencyChecker_1 = require("./core/DependencyChecker");
async function activate(context) {
    Logger_1.Logger.info("IoPython extension is now active.");
    // Check for required tools
    DependencyChecker_1.DependencyChecker.checkAll();
    const statusInterface = new StatusBarInterface_1.StatusBarInterface();
    const manager = new DeviceManager_1.DeviceManager(statusInterface, context.extensionPath);
    const dashboardProvider = new DashboardViewProvider_1.DashboardViewProvider(context.extensionUri, manager);
    vscode.window.registerWebviewViewProvider(DashboardViewProvider_1.DashboardViewProvider.viewType, dashboardProvider);
    const toolsTreeProvider = new ToolsTreeProvider_1.ToolsTreeProvider();
    vscode.window.registerTreeDataProvider('iopython.view.tools', toolsTreeProvider);
    context.subscriptions.push(statusInterface);
    const registerCommand = (commandName, action) => {
        context.subscriptions.push(vscode.commands.registerCommand(commandName, action));
    };
    registerCommand('iopython.showOutput', () => Logger_1.Logger.show());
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
function deactivate() {
    Logger_1.Logger.info("IoPython extension deactivated.");
}
//# sourceMappingURL=extension.js.map