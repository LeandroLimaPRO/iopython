import test from 'node:test';
import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { CommandResolver } from '../utils/CommandResolver';

test('finds bundled Python scripts from the extension root', () => {
    const extensionRoot = path.resolve(__dirname, '..', '..');
    const scriptPath = CommandResolver.getScriptPath(extensionRoot, 'stop_execution.py');

    assert.ok(scriptPath.length > 0, 'expected a resolved script path');
    assert.ok(fs.existsSync(scriptPath), `expected script to exist at ${scriptPath}`);
    assert.ok(
        scriptPath.endsWith(path.join('src', 'utils', 'scripts', 'stop_execution.py')) ||
        scriptPath.endsWith(path.join('out', 'utils', 'scripts', 'stop_execution.py')),
        `unexpected script path: ${scriptPath}`
    );
});
