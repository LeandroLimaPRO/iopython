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
exports.DeviceTreeProvider = exports.DeviceTreeItem = void 0;
const vscode = __importStar(require("vscode"));
class DeviceTreeItem extends vscode.TreeItem {
    constructor(label, collapsibleState, descriptionString) {
        super(label, collapsibleState);
        this.label = label;
        this.collapsibleState = collapsibleState;
        this.descriptionString = descriptionString;
        this.description = descriptionString;
    }
}
exports.DeviceTreeItem = DeviceTreeItem;
class DeviceTreeProvider {
    constructor() {
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        this.connectedPort = "";
        this.isConnected = false;
    }
    refresh(connected, port) {
        this.isConnected = connected;
        this.connectedPort = port;
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        if (!element) {
            const items = [];
            if (this.isConnected) {
                const item = new DeviceTreeItem("Connected Device", vscode.TreeItemCollapsibleState.None, this.connectedPort);
                item.iconPath = new vscode.ThemeIcon("plug");
                items.push(item);
            }
            else {
                const item = new DeviceTreeItem("Disconnected", vscode.TreeItemCollapsibleState.None, "No device");
                item.iconPath = new vscode.ThemeIcon("debug-disconnect");
                items.push(item);
            }
            return Promise.resolve(items);
        }
        return Promise.resolve([]);
    }
}
exports.DeviceTreeProvider = DeviceTreeProvider;
//# sourceMappingURL=DeviceTreeProvider.js.map