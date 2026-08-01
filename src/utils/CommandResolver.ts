import * as fs from 'fs';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class CommandResolver {
    public static getScriptPath(extensionRoot: string, scriptName: string): string {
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

    public static async resolvePythonExecutable(): Promise<string | null> {
        for (const candidate of ['python3', 'python']) {
            if (await this.isCommandAvailable(candidate)) {
                return candidate;
            }
        }

        return null;
    }

    public static async resolveToolCommand(toolName: string, moduleName?: string): Promise<string | null> {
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

    public static async isCommandAvailable(command: string): Promise<boolean> {
        const [program] = command.split(/\s+/);
        try {
            await execAsync(`${program} --version`);
            return true;
        } catch {
            return false;
        }
    }
}
