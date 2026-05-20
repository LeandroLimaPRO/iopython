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
exports.ToolsTreeProvider = exports.ToolsTreeItem = void 0;
const vscode = __importStar(require("vscode"));
class ToolsTreeItem extends vscode.TreeItem {
    constructor(label, collapsibleState) {
        super(label, collapsibleState);
        this.label = label;
        this.collapsibleState = collapsibleState;
    }
}
exports.ToolsTreeItem = ToolsTreeItem;
class ToolsTreeProvider {
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        if (!element) {
            const items = [
                this.createItem("Connect Device", "iopython.connect", "plug"),
                this.createItem("Disconnect Device", "iopython.disconnect", "debug-disconnect"),
                this.createItem("Select Device", "iopython.selectDevice", "list-selection"),
                this.createItem("Sync Project", "iopython.sync", "sync"),
                this.createItem("Serial Monitor (REPL)", "iopython.serialMonitor", "terminal"),
                this.createItem("Restart Device", "iopython.restart", "refresh"),
                this.createItem("Clear Project", "iopython.clearProject", "trash"),
                this.createItem("Rescue Device (Force Clear)", "iopython.rescueDevice", "warning"),
                this.createItem("Dashboard", "iopython.openDashboard", "dashboard"),
                this.createItem("Manage Packages", "iopython.managePackages", "package"),
                this.createItem("Show Output Channel", "iopython.showOutput", "output"),
                this.createItem("Download Firmware", "iopython.downloadFirmware", "cloud-download"),
                this.createItem("Write Firmware", "iopython.writeFirmware", "zap")
            ];
            return Promise.resolve(items);
        }
        return Promise.resolve([]);
    }
    createItem(label, command, icon) {
        const item = new ToolsTreeItem(label, vscode.TreeItemCollapsibleState.None);
        item.command = {
            command: command,
            title: label
        };
        item.iconPath = new vscode.ThemeIcon(icon);
        return item;
    }
}
exports.ToolsTreeProvider = ToolsTreeProvider;
//# sourceMappingURL=ToolsTreeProvider.js.map