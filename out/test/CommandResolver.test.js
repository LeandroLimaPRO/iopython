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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const assert = __importStar(require("assert"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const CommandResolver_1 = require("../utils/CommandResolver");
(0, node_test_1.default)('finds bundled Python scripts from the extension root', () => {
    const extensionRoot = path.resolve(__dirname, '..', '..');
    const scriptPath = CommandResolver_1.CommandResolver.getScriptPath(extensionRoot, 'stop_execution.py');
    assert.ok(scriptPath.length > 0, 'expected a resolved script path');
    assert.ok(fs.existsSync(scriptPath), `expected script to exist at ${scriptPath}`);
    assert.ok(scriptPath.endsWith(path.join('src', 'utils', 'scripts', 'stop_execution.py')) ||
        scriptPath.endsWith(path.join('out', 'utils', 'scripts', 'stop_execution.py')), `unexpected script path: ${scriptPath}`);
});
//# sourceMappingURL=CommandResolver.test.js.map