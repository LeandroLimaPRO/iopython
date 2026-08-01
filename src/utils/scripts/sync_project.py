import os
import subprocess
import shutil
import sys
import tempfile

def sync():
    port = sys.argv[1]
    root_dir = sys.argv[2]
    
    # Try to use git to get tracked/non-ignored files
    try:
        result = subprocess.run(['git', 'ls-files', '--cached', '--others', '--exclude-standard'], cwd=root_dir, capture_output=True, text=True)
        if result.returncode == 0:
            files = [f for f in result.stdout.splitlines() if f and os.path.isfile(os.path.join(root_dir, f))]
        else:
            raise Exception("Not a git repo")
    except Exception:
        # Fallback to walk if git is not available
        files = []
        for r, d, f in os.walk(root_dir):
            if '.git' in d: d.remove('.git')
            if '.agents' in d: d.remove('.agents')
            if 'node_modules' in d: d.remove('node_modules')
            if '.vscode' in d: d.remove('.vscode')
            for file in f:
                files.append(os.path.relpath(os.path.join(r, file), root_dir))

    if not files:
        print("No files to sync.")
        return

    # Create a temporary directory
    with tempfile.TemporaryDirectory() as temp_dir:
        for f in files:
            src = os.path.join(root_dir, f)
            dst = os.path.join(temp_dir, f)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy2(src, dst)
        
        print(f"Syncing {len(files)} files to {port}...")
        python_cmd = None
        for candidate in ['python3', 'python']:
            try:
                subprocess.run([candidate, '--version'], capture_output=True, check=True)
                python_cmd = candidate
                break
            except Exception:
                continue

        if not python_cmd:
            print("No Python interpreter found. Install Python 3 and mpremote to sync files.")
            return

        result = subprocess.run([python_cmd, '-m', 'mpremote', 'connect', port, 'fs', 'cp', '-r', '.', ':'], cwd=temp_dir)
        if result.returncode == 0:
            print("Sync complete.")
        else:
            print("\n--- SYNC FAILED ---")
            print("If the error is 'could not enter raw repl', the device is busy.")
            print("Use 'Rescue Device (Force Clear)' from the tools menu to recover it.")

if __name__ == '__main__':
    sync()
