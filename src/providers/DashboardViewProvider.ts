import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { DeviceManager } from '../core/DeviceManager';

export class DashboardViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'iopython.view.dashboard';
    private _view?: vscode.WebviewView;

    constructor(
        private readonly _extensionUri: vscode.Uri,
        private readonly _deviceManager: DeviceManager
    ) {}

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };

        const htmlPath = path.join(this._extensionUri.fsPath, 'src/utils/dashboard.html');
        webviewView.webview.html = fs.readFileSync(htmlPath, 'utf-8');

        this._deviceManager.setDashboardView(webviewView);
    }
}
