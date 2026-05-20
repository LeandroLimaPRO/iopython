import * as vscode from 'vscode';

export class ToolsTreeItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState
    ) {
        super(label, collapsibleState);
    }
}

export class ToolsTreeProvider implements vscode.TreeDataProvider<ToolsTreeItem> {
    getTreeItem(element: ToolsTreeItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: ToolsTreeItem): Thenable<ToolsTreeItem[]> {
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

    private createItem(label: string, command: string, icon: string): ToolsTreeItem {
        const item = new ToolsTreeItem(label, vscode.TreeItemCollapsibleState.None);
        item.command = {
            command: command,
            title: label
        };
        item.iconPath = new vscode.ThemeIcon(icon);
        return item;
    }
}
