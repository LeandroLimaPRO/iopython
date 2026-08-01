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
exports.CommandResolver = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const child_process_1 = require("child_process");
const util_1 = require("util");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class CommandResolver {
    static getScriptPath(extensionRoot, scriptName) {
        const candidates = [
            path.join(extensionRoot, 'src', 'utils', 'scripts', scriptName),
            path.join(extensionRoot, 'out', 'utils', 'scripts', scriptName),
            path.join(extensionRoot, 'src', 'utils', scriptName),
            path.join(extensionRoot, 'out', 'utils', scriptName),
            path.join(extensionRoot, scriptName)
        ];
        for (const candidate of candidates) {
            if (fs.existsSync(candidate)) {
                return candidate;
            }
        }
        return candidates[0];
    }
    static async resolvePythonExecutable() {
        for (const candidate of ['python3', 'python']) {
            if (await this.isCommandAvailable(candidate)) {
                return candidate;
            }
        }
        return null;
    }
    static async resolveToolCommand(toolName, moduleName) {
        const directCommand = toolName;
        if (await this.isCommandAvailable(directCommand)) {
            return directCommand;
        }
        const pythonCommand = await this.resolvePythonExecutable();
        if (!pythonCommand) {
            return null;
        }
        return `${pythonCommand} -m ${moduleName || toolName}`;
    }
    static async isCommandAvailable(command) {
        const [program] = command.split(/\s+/);
        try {
            await execAsync(`${program} --version`);
            return true;
        }
        catch {
            return false;
        }
    }
}
exports.CommandResolver = CommandResolver;
//# sourceMappingURL=CommandResolver.js.map