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
exports.DeviceManager = void 0;
const vscode = __importStar(require("vscode"));
const child_process_1 = require("child_process");
const util_1 = require("util");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const Logger_1 = require("./Logger");
const TerminalUtilities_1 = require("../utils/TerminalUtilities");
const CommandResolver_1 = require("../utils/CommandResolver");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class DeviceManager {
    constructor(statusInterface, extensionPath) {
        this.connectedPort = "";
        this.connectedBaudrate = "115200";
        this.isConnected = false;
        this.isBusy = false; // Mutex lock for serial port
        this.pythonCommand = 'python';
        this.statusInterface = statusInterface;
        this.extensionPath = extensionPath;
        this.loadConfigFromToml();
        void this.initializePythonCommand();
    }
    async initializePythonCommand() {
        const resolved = await CommandResolver_1.CommandResolver.resolvePythonExecutable();
        if (resolved) {
            this.pythonCommand = resolved;
        }
    }
    async ensurePythonCommand() {
        if (!this.pythonCommand || this.pythonCommand === 'python') {
            await this.initializePythonCommand();
        }
        return this.pythonCommand;
    }
    async resolveToolCommand(toolName, moduleName) {
        const direct = await CommandResolver_1.CommandResolver.resolveToolCommand(toolName, moduleName);
        if (direct) {
            return direct;
        }
        return `${await this.ensurePythonCommand()} -m ${moduleName || toolName}`;
    }
    loadConfigFromToml() {
        const rootFolders = vscode.workspace.workspaceFolders;
        if (rootFolders) {
            const tomlPath = path.join(rootFolders[0].uri.fsPath, 'iopython.toml');
            if (fs.existsSync(tomlPath)) {
                try {
                    const content = fs.readFileSync(tomlPath, 'utf-8');
                    const portMatch = content.match(/port\s*=\s*["']([^"']+)["']/);
                    if (portMatch && portMatch[1]) {
                        this.connectedPort = portMatch[1];
                    }
                    const baudMatch = content.match(/baudrate\s*=\s*(\d+)/);
                    if (baudMatch && baudMatch[1]) {
                        this.connectedBaudrate = baudMatch[1];
                    }
                    Logger_1.Logger.info(`Config Updated: ${this.connectedPort}@${this.connectedBaudrate}`);
                }
                catch (e) {
                    Logger_1.Logger.error("Error reading iopython.toml", e);
                }
            }
        }
    }
    async selectDevice() {
        try {
            Logger_1.Logger.info("Scanning available ports...");
            const { stdout } = await execAsync(`${await this.resolveToolCommand('mpremote')} devs`);
            const lines = stdout.split('\n').filter(line => line.trim().length > 0);
            const ports = lines.map(line => line.split(' ')[0]);
            const options = [...ports, "WIFI (Inform IP)"];
            const selection = await vscode.window.showQuickPick(options, { placeHolder: "Select port" });
            if (selection) {
                if (selection === "WIFI (Inform IP)") {
                    const ip = await vscode.window.showInputBox({ prompt: "Enter device IP" });
                    if (ip)
                        this.connectedPort = ip;
                }
                else {
                    this.connectedPort = selection;
                }
                Logger_1.Logger.info(`Manual Selection: ${this.connectedPort}`);
            }
        }
        catch (error) {
            Logger_1.Logger.error("Port scan failed", error);
        }
    }
    connect() {
        this.loadConfigFromToml();
        if (!this.connectedPort) {
            this.selectDevice();
            return;
        }
        this.isConnected = true;
        this.statusInterface.updateConnection(true, this.connectedPort);
        Logger_1.Logger.info(`Connected to ${this.connectedPort}`);
    }
    disconnect() {
        this.isConnected = false;
        this.statusInterface.updateConnection(false);
        Logger_1.Logger.info("Disconnected.");
    }
    async runOnDevice(code) {
        if (!this.connectedPort)
            throw new Error("Port not configured");
        if (this.isBusy)
            throw new Error("Serial port is busy");
        this.isBusy = true;
        const tempPath = path.join(os.tmpdir(), `io_exec_${Date.now()}.py`);
        try {
            fs.writeFileSync(tempPath, code.trim());
            const cmd = `${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} run "${tempPath}"`;
            return await execAsync(cmd, { timeout: 20000 });
        }
        finally {
            this.isBusy = false;
            try {
                fs.unlinkSync(tempPath);
            }
            catch (e) { }
        }
    }
    async stopExecution() {
        if (!this.connectedPort || this.isBusy)
            return;
        const scriptPath = path.join(os.tmpdir(), `iopython_stop.py`);
        const stopScript = `import sys,time,serial\ntry:\n ser=serial.Serial(sys.argv[1],${this.connectedBaudrate},timeout=0.5)\n for _ in range(3):ser.write(b'\\x03');time.sleep(0.1)\n ser.close()\nexcept:pass`;
        try {
            fs.writeFileSync(scriptPath, stopScript);
            await execAsync(`"${this.pythonCommand}" "${scriptPath}" ${this.connectedPort}`);
        }
        catch (e) { }
    }
    async fetchDeviceInfo() {
        if (!this.isConnected || this.isBusy)
            return { platform: 'N/A', ramFree: 0, ramTotal: 0, storageFree: 0, storageTotal: 0, files: [] };
        const script = `
import sys, gc, os
def get_tree(path='/'):
    items = []
    try:
        for x in os.listdir(path):
            full_path = (path + '/' + x).replace('//', '/')
            try:
                s = os.stat(full_path)
                is_dir = bool(s[0] & 0x4000)
                if is_dir:
                    items.append({"name": x, "isDir": True, "path": full_path, "children": get_tree(full_path)})
                else:
                    items.append({"name": x, "isDir": False, "path": full_path})
            except:
                items.append({"name": x, "isDir": False, "path": full_path})
    except: pass
    return items

def get_info():
    gc.collect()
    try:
        s = os.statvfs('/')
        f, t = s[0]*s[3], s[0]*s[2]
    except:
        try:
            s = os.statvfs('.')
            f, t = s[0]*s[3], s[0]*s[2]
        except: f, t = 0, 0
    
    import json
    tree = get_tree('/')
    print('__IO__', sys.platform, gc.mem_free(), gc.mem_alloc(), f, t, json.dumps(tree), sep=';')
get_info()
`;
        try {
            const { stdout } = await this.runOnDevice(script);
            const line = stdout.split('\n').find(l => l.includes('__IO__;'));
            if (line) {
                const p = line.trim().split(';');
                return {
                    platform: p[1],
                    ramFree: parseInt(p[2]),
                    ramTotal: parseInt(p[2]) + parseInt(p[3]),
                    storageFree: parseInt(p[4]),
                    storageTotal: parseInt(p[5]),
                    files: JSON.parse(p[6])
                };
            }
        }
        catch (e) {
            Logger_1.Logger.error("Error fetching device info tree", e);
        }
        return { platform: 'N/A', ramFree: 0, ramTotal: 0, storageFree: 0, storageTotal: 0, files: [] };
    }
    setDashboardView(webviewView) {
        this.setupDashboard(webviewView.webview);
    }
    setupDashboard(webview) {
        const update = async () => {
            const state = { isConnected: this.isConnected, connectedPort: this.connectedPort };
            if (!this.isBusy && this.isConnected) {
                const info = await this.fetchDeviceInfo();
                webview.postMessage({ command: 'updateDeviceInfo', state, info });
            }
            else {
                webview.postMessage({ command: 'updateState', state });
            }
        };
        webview.onDidReceiveMessage(async (message) => {
            Logger_1.Logger.info(`Dashboard Command: ${message.command}`);
            switch (message.command) {
                case 'ready':
                    update();
                    break;
                case 'refresh':
                    await update();
                    break;
                case 'selectDevice':
                    await this.selectDevice();
                    update();
                    break;
                case 'connect':
                    this.connect();
                    await update();
                    break;
                case 'disconnect':
                    this.disconnect();
                    update();
                    break;
                case 'sync':
                    await this.syncProject();
                    break;
                case 'monitor':
                    await this.serialMonitor();
                    break;
                case 'restart':
                    await this.softRestart();
                    break;
                case 'initProject':
                    vscode.commands.executeCommand('iopython.initProject');
                    break;
                case 'installPackage':
                    if (message.package) {
                        TerminalUtilities_1.TerminalUtilities.executeCommand(`${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} mip install ${message.package}`);
                    }
                    break;
                case 'downloadFile':
                    if (message.filename) {
                        const baseName = path.basename(message.filename);
                        const saveUri = await vscode.window.showSaveDialog({
                            defaultUri: vscode.Uri.file(path.join(vscode.workspace.workspaceFolders?.[0].uri.fsPath || '', baseName)),
                            title: `Download ${baseName}`
                        });
                        if (saveUri) {
                            TerminalUtilities_1.TerminalUtilities.executeCommand(`${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} fs cp ":${message.filename}" "${saveUri.fsPath}"`);
                        }
                    }
                    break;
                case 'deleteFile':
                    if (message.filename) {
                        Logger_1.Logger.info(`[DeviceManager] RECEIVED deleteFile: ${message.filename}`);
                        if (this.isBusy) {
                            Logger_1.Logger.warn(`[DeviceManager] BUSY: Cannot delete ${message.filename}`);
                            vscode.window.showErrorMessage("Device is busy.");
                            break;
                        }
                        this.isBusy = true;
                        try {
                            Logger_1.Logger.info(`[DeviceManager] EXECUTING: mpremote fs rm -r ":${message.filename}"`);
                            const cmd = `${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} fs rm -r ":${message.filename}"`;
                            const { stdout, stderr } = await execAsync(cmd);
                            if (stdout)
                                Logger_1.Logger.info(`[DeviceManager] STDOUT: ${stdout}`);
                            if (stderr)
                                Logger_1.Logger.warn(`[DeviceManager] STDERR: ${stderr}`);
                            Logger_1.Logger.info(`[DeviceManager] SUCCESS: Deleted ${message.filename}`);
                            vscode.window.showInformationMessage(`Deleted ${message.filename}`);
                            // Force immediate refresh of tree and status
                            await update();
                        }
                        catch (e) {
                            Logger_1.Logger.error(`[DeviceManager] FAILED to delete ${message.filename}`, e);
                            vscode.window.showErrorMessage(`Error deleting ${message.filename}: ${e.message}`);
                        }
                        finally {
                            this.isBusy = false;
                        }
                    }
                    break;
                case 'vscode-command':
                    if (message.name) {
                        vscode.commands.executeCommand(message.name);
                    }
                    break;
            }
        });
    }
    async openDashboard(context) {
        this.loadConfigFromToml();
        const panel = vscode.window.createWebviewPanel('iopythonDashboard', 'IoPython Dashboard', vscode.ViewColumn.One, { enableScripts: true });
        const htmlPath = path.join(this.extensionPath, 'src/utils/dashboard.html');
        panel.webview.html = fs.readFileSync(htmlPath, 'utf-8');
        this.setupDashboard(panel.webview);
    }
    async syncProject() {
        this.loadConfigFromToml();
        if (!this.connectedPort) {
            vscode.window.showErrorMessage("No port defined.");
            return;
        }
        if (this.isBusy) {
            vscode.window.showErrorMessage("Port is busy. Wait for previous command to finish.");
            return;
        }
        const rootFolders = vscode.workspace.workspaceFolders;
        if (!rootFolders)
            return;
        const rootPath = rootFolders[0].uri.fsPath;
        const scriptPath = CommandResolver_1.CommandResolver.getScriptPath(this.extensionPath, 'sync_project.py');
        this.isBusy = true;
        try {
            Logger_1.Logger.info(`Syncing project to ${this.connectedPort} (respecting .gitignore)...`);
            TerminalUtilities_1.TerminalUtilities.executeCommand(`"${await this.ensurePythonCommand()}" "${scriptPath}" ${this.connectedPort} "${rootPath}"`);
        }
        finally {
            // Small delay to let terminal start
            setTimeout(() => { this.isBusy = false; }, 2000);
        }
    }
    async softRestart() {
        if (this.isBusy)
            return;
        TerminalUtilities_1.TerminalUtilities.executeCommand(`${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} reset`);
    }
    async serialMonitor() {
        if (this.isBusy)
            return;
        TerminalUtilities_1.TerminalUtilities.executeCommand(`${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} repl`);
    }
    async clearProject() {
        const script = `
import os
def rm_rf(path):
    try:
        if os.stat(path)[0] & 0x4000:
            for f in os.listdir(path):
                rm_rf(path + '/' + f)
            os.rmdir(path)
        else:
            os.remove(path)
    except: pass

for f in os.listdir():
    rm_rf(f)
`;
        await this.runOnDevice(script);
        Logger_1.Logger.info("Project cleared recursively.");
    }
    async rescueDevice() {
        const script = `
import os
def rm_rf(path):
    try:
        if os.stat(path)[0] & 0x4000:
            for f in os.listdir(path):
                rm_rf(path + '/' + f)
            os.rmdir(path)
        else:
            os.remove(path)
    except: pass

for f in ['boot.py', 'main.py']:
    rm_rf(f)
`;
        await this.runOnDevice(script);
        Logger_1.Logger.info("Device rescued (recursively).");
    }
    async safeMode() {
        TerminalUtilities_1.TerminalUtilities.executeCommand(`${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} bootloader`);
    }
    async eraseFlash() {
        TerminalUtilities_1.TerminalUtilities.executeCommand(`${await this.resolveToolCommand('esptool')} --port ${this.connectedPort} --baud ${this.connectedBaudrate} erase_flash`);
    }
    managePackages() { vscode.commands.executeCommand('iopython.openDashboard'); }
    downloadFirmware() { vscode.env.openExternal(vscode.Uri.parse("https://micropython.org/download/")); }
    async writeFirmware() {
        TerminalUtilities_1.TerminalUtilities.executeCommand(`${await this.resolveToolCommand('esptool')} --port ${this.connectedPort} --baud ${this.connectedBaudrate} write_flash -z 0x1000 firmware.bin`);
    }
    manageManifest() { vscode.window.showInformationMessage("Manifest manager not implemented."); }
    async initProject() {
        const root = vscode.workspace.workspaceFolders?.[0].uri.fsPath;
        if (!root)
            return;
        const tomlPath = path.join(root, 'iopython.toml');
        if (fs.existsSync(tomlPath))
            return;
        const tomlContent = `[project]\nname = "MyProject"\n\n[device]\ntarget = "ESP32"\nport = "COM1"\nbaudrate = 115200\n`;
        fs.writeFileSync(tomlPath, tomlContent);
        vscode.window.showInformationMessage("iopython.toml created.");
    }
}
exports.DeviceManager = DeviceManager;
//# sourceMappingURL=DeviceManager.js.map