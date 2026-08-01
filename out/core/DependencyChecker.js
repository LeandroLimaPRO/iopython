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
exports.DependencyChecker = void 0;
const vscode = __importStar(require("vscode"));
const child_process_1 = require("child_process");
const util_1 = require("util");
const Logger_1 = require("./Logger");
const CommandResolver_1 = require("../utils/CommandResolver");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class DependencyChecker {
    /**
     * Checks if Python, mpremote, and esptool are installed.
     * Returns true if all are found, false otherwise.
     */
    static async checkAll() {
        Logger_1.Logger.info("Checking dependencies...");
        const pythonCommand = await CommandResolver_1.CommandResolver.resolvePythonExecutable();
        if (!pythonCommand) {
            Logger_1.Logger.warn("Python 3 is required.");
            return false;
        }
        const mpremoteOk = await this.checkCommand(await CommandResolver_1.CommandResolver.resolveToolCommand('mpremote', 'mpremote') || `${pythonCommand} -m mpremote --version`, "mpremote is not installed.");
        if (!mpremoteOk) {
            this.showInstallWarning("mpremote", "pip install mpremote");
            return false;
        }
        const esptoolOk = await this.checkCommand(await CommandResolver_1.CommandResolver.resolveToolCommand('esptool', 'esptool') || `${pythonCommand} -m esptool version`, "esptool is not installed.");
        if (!esptoolOk) {
            this.showInstallWarning("esptool", "pip install esptool");
        }
        Logger_1.Logger.info(`All critical dependencies verified using ${pythonCommand}.`);
        return true;
    }
    static async checkCommand(cmd, errorLog) {
        try {
            await execAsync(cmd);
            return true;
        }
        catch (e) {
            Logger_1.Logger.warn(`${errorLog}`);
            return false;
        }
    }
    static showInstallWarning(name, command) {
        vscode.window.showWarningMessage(`IoPython: ${name} is missing. Please install it to use all features.`, "Copy Install Command").then(selection => {
            if (selection === "Copy Install Command") {
                vscode.env.clipboard.writeText(command);
                vscode.window.showInformationMessage(`Command '${command}' copied to clipboard.`);
            }
        });
    }
}
exports.DependencyChecker = DependencyChecker;
//# sourceMappingURL=DependencyChecker.js.map