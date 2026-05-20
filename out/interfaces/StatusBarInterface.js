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
exports.StatusBarInterface = void 0;
const vscode = __importStar(require("vscode"));
class StatusBarInterface {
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
    updateConnection(isConnected, port = "") {
        if (isConnected) {
            this.connectButton.text = `$(debug-disconnect) Disconnect (${port})`;
            this.connectButton.command = "iopython.disconnect";
        }
        else {
            this.connectButton.text = "$(plug) Connect";
            this.connectButton.command = "iopython.connect";
        }
    }
    dispose() {
        this.connectButton.dispose();
        this.syncButton.dispose();
        this.restartButton.dispose();
        this.monitorButton.dispose();
    }
}
exports.StatusBarInterface = StatusBarInterface;
//# sourceMappingURL=StatusBarInterface.js.map