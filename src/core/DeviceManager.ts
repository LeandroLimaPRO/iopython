import * as vscode from 'vscode';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { Logger } from './Logger';
import { TerminalUtilities } from '../utils/TerminalUtilities';
import { StatusBarInterface } from '../interfaces/StatusBarInterface';
import { CommandResolver } from '../utils/CommandResolver';

const execAsync = promisify(exec);

export class DeviceManager {
    private connectedPort: string = "";
    private connectedBaudrate: string = "115200";
    private isConnected: boolean = false;
    private isBusy: boolean = false; // Mutex lock for serial port
    private statusInterface: StatusBarInterface;
    private extensionPath: string;
    private pythonCommand: string = 'python';

    constructor(statusInterface: StatusBarInterface, extensionPath: string) {
        this.statusInterface = statusInterface;
        this.extensionPath = extensionPath;
        this.loadConfigFromToml();
        void this.initializePythonCommand();
    }

    private async initializePythonCommand(): Promise<void> {
        const resolved = await CommandResolver.resolvePythonExecutable();
        if (resolved) {
            this.pythonCommand = resolved;
        }
    }

    private async ensurePythonCommand(): Promise<string> {
        if (!this.pythonCommand || this.pythonCommand === 'python') {
            await this.initializePythonCommand();
        }
        return this.pythonCommand;
    }

    private async resolveToolCommand(toolName: string, moduleName?: string): Promise<string> {
        const direct = await CommandResolver.resolveToolCommand(toolName, moduleName);
        if (direct) {
            return direct;
        }
        return `${await this.ensurePythonCommand()} -m ${moduleName || toolName}`;
    }

    private loadConfigFromToml() {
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
                    Logger.info(`Config Updated: ${this.connectedPort}@${this.connectedBaudrate}`);
                } catch (e) {
                    Logger.error("Error reading iopython.toml", e);
                }
            }
        }
    }

    public async selectDevice() {
        try {
            Logger.info("Scanning available ports...");
            const { stdout } = await execAsync(`${await this.resolveToolCommand('mpremote')} devs`);
            const lines = stdout.split('\n').filter(line => line.trim().length > 0);
            const ports = lines.map(line => line.split(' ')[0]);
            const options = [...ports, "WIFI (Inform IP)"];
            const selection = await vscode.window.showQuickPick(options, { placeHolder: "Select port" });
            if (selection) {
                if (selection === "WIFI (Inform IP)") {
                    const ip = await vscode.window.showInputBox({ prompt: "Enter device IP" });
                    if (ip) this.connectedPort = ip;
                } else {
                    this.connectedPort = selection;
                }
                Logger.info(`Manual Selection: ${this.connectedPort}`);
            }
        } catch (error) {
            Logger.error("Port scan failed", error);
        }
    }

    public connect() {
        this.loadConfigFromToml();
        if (!this.connectedPort) {
            this.selectDevice();
            return;
        }
        this.isConnected = true;
        this.statusInterface.updateConnection(true, this.connectedPort);
        Logger.info(`Connected to ${this.connectedPort}`);
    }

    public disconnect() {
        this.isConnected = false;
        this.statusInterface.updateConnection(false);
        Logger.info("Disconnected.");
    }

    private async runOnDevice(code: string): Promise<{ stdout: string, stderr: string }> {
        if (!this.connectedPort) throw new Error("Port not configured");
        if (this.isBusy) throw new Error("Serial port is busy");

        this.isBusy = true;
        const tempPath = path.join(os.tmpdir(), `io_exec_${Date.now()}.py`);
        try {
            fs.writeFileSync(tempPath, code.trim());
            const cmd = `${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} run "${tempPath}"`;
            return await execAsync(cmd, { timeout: 20000 });
        } finally {
            this.isBusy = false;
            try { fs.unlinkSync(tempPath); } catch(e) {}
        }
    }

    private async stopExecution(): Promise<void> {
        if (!this.connectedPort || this.isBusy) return;
        
        const scriptPath = path.join(os.tmpdir(), `iopython_stop.py`);
        const stopScript = `import sys,time,serial\ntry:\n ser=serial.Serial(sys.argv[1],${this.connectedBaudrate},timeout=0.5)\n for _ in range(3):ser.write(b'\\x03');time.sleep(0.1)\n ser.close()\nexcept:pass`;
        try {
            fs.writeFileSync(scriptPath, stopScript);
            await execAsync(`"${this.pythonCommand}" "${scriptPath}" ${this.connectedPort}`);
        } catch(e) {}
    }

    public async fetchDeviceInfo(): Promise<{ platform: string, ramFree: number, ramTotal: number, storageFree: number, storageTotal: number, files: any }> {
        if (!this.isConnected || this.isBusy) return { platform: 'N/A', ramFree: 0, ramTotal: 0, storageFree: 0, storageTotal: 0, files: [] };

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
        } catch (e) {
            Logger.error("Error fetching device info tree", e);
        }
        return { platform: 'N/A', ramFree: 0, ramTotal: 0, storageFree: 0, storageTotal: 0, files: [] };
    }

    public setDashboardView(webviewView: vscode.WebviewView) {
        this.setupDashboard(webviewView.webview);
    }

    private setupDashboard(webview: vscode.Webview) {
        const update = async () => {
            const state = { isConnected: this.isConnected, connectedPort: this.connectedPort };
            if (!this.isBusy && this.isConnected) {
                const info = await this.fetchDeviceInfo();
                webview.postMessage({ command: 'updateDeviceInfo', state, info });
            } else {
                webview.postMessage({ command: 'updateState', state });
            }
        };

        webview.onDidReceiveMessage(async (message) => {
            Logger.info(`Dashboard Command: ${message.command}`);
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
                        TerminalUtilities.executeCommand(`${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} mip install ${message.package}`);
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
                            TerminalUtilities.executeCommand(`${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} fs cp ":${message.filename}" "${saveUri.fsPath}"`);
                        }
                    }
                    break;
                case 'deleteFile':
                    if (message.filename) {
                        Logger.info(`[DeviceManager] RECEIVED deleteFile: ${message.filename}`);
                        
                        if (this.isBusy) {
                            Logger.warn(`[DeviceManager] BUSY: Cannot delete ${message.filename}`);
                            vscode.window.showErrorMessage("Device is busy.");
                            break;
                        }

                        this.isBusy = true;
                        try {
                            Logger.info(`[DeviceManager] EXECUTING: mpremote fs rm -r ":${message.filename}"`);
                            const cmd = `${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} fs rm -r ":${message.filename}"`;
                            const { stdout, stderr } = await execAsync(cmd);
                            
                            if (stdout) Logger.info(`[DeviceManager] STDOUT: ${stdout}`);
                            if (stderr) Logger.warn(`[DeviceManager] STDERR: ${stderr}`);
                            
                            Logger.info(`[DeviceManager] SUCCESS: Deleted ${message.filename}`);
                            vscode.window.showInformationMessage(`Deleted ${message.filename}`);
                            // Force immediate refresh of tree and status
                            await update();
                        } catch (e: any) {
                            Logger.error(`[DeviceManager] FAILED to delete ${message.filename}`, e);
                            vscode.window.showErrorMessage(`Error deleting ${message.filename}: ${e.message}`);
                        } finally {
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

    public async openDashboard(context: vscode.ExtensionContext) {
        this.loadConfigFromToml();
        const panel = vscode.window.createWebviewPanel('iopythonDashboard', 'IoPython Dashboard', vscode.ViewColumn.One, { enableScripts: true });
        const htmlPath = path.join(this.extensionPath, 'src/utils/dashboard.html');
        panel.webview.html = fs.readFileSync(htmlPath, 'utf-8');
        this.setupDashboard(panel.webview);
    }

    public async syncProject() {
        this.loadConfigFromToml();
        if (!this.connectedPort) { vscode.window.showErrorMessage("No port defined."); return; }
        if (this.isBusy) { vscode.window.showErrorMessage("Port is busy. Wait for previous command to finish."); return; }

        const rootFolders = vscode.workspace.workspaceFolders;
        if (!rootFolders) return;
        const rootPath = rootFolders[0].uri.fsPath;
        const scriptPath = CommandResolver.getScriptPath(this.extensionPath, 'sync_project.py');

        this.isBusy = true;
        try {
            Logger.info(`Syncing project to ${this.connectedPort} (respecting .gitignore)...`);
            TerminalUtilities.executeCommand(`"${await this.ensurePythonCommand()}" "${scriptPath}" ${this.connectedPort} "${rootPath}"`);
        } finally {
            // Small delay to let terminal start
            setTimeout(() => { this.isBusy = false; }, 2000);
        }
    }

    public async softRestart() {
        if (this.isBusy) return;
        TerminalUtilities.executeCommand(`${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} reset`);
    }

    public async serialMonitor() {
        if (this.isBusy) return;
        TerminalUtilities.executeCommand(`${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} repl`);
    }

    public async clearProject() {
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
        Logger.info("Project cleared recursively.");
    }

    public async rescueDevice() {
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
        Logger.info("Device rescued (recursively).");
    }

    public async safeMode() {
        TerminalUtilities.executeCommand(`${await this.resolveToolCommand('mpremote')} connect ${this.connectedPort} bootloader`);
    }

    public async eraseFlash() {
        TerminalUtilities.executeCommand(`${await this.resolveToolCommand('esptool')} --port ${this.connectedPort} --baud ${this.connectedBaudrate} erase_flash`);
    }

    public managePackages() { vscode.commands.executeCommand('iopython.openDashboard'); }
    public downloadFirmware() { vscode.env.openExternal(vscode.Uri.parse("https://micropython.org/download/")); }

    public async writeFirmware() {
        TerminalUtilities.executeCommand(`${await this.resolveToolCommand('esptool')} --port ${this.connectedPort} --baud ${this.connectedBaudrate} write_flash -z 0x1000 firmware.bin`);
    }

    public manageManifest() { vscode.window.showInformationMessage("Manifest manager not implemented."); }

    public async initProject() {
        const root = vscode.workspace.workspaceFolders?.[0].uri.fsPath;
        if (!root) return;
        const tomlPath = path.join(root, 'iopython.toml');
        if (fs.existsSync(tomlPath)) return;
        const tomlContent = `[project]\nname = "MyProject"\n\n[device]\ntarget = "ESP32"\nport = "COM1"\nbaudrate = 115200\n`;
        fs.writeFileSync(tomlPath, tomlContent);
        vscode.window.showInformationMessage("iopython.toml created.");
    }
}
