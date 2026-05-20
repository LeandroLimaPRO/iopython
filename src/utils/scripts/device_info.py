import sys, gc, os

def get_fs_info(path):
    try:
        s = os.statvfs(path)
        return s[0] * s[3], s[0] * s[2]
    except:
        return None

def get_files(path):
    try:
        return os.listdir(path)
    except:
        return None

gc.collect()
mem_free = gc.mem_free()
mem_alloc = gc.mem_alloc()

# Try to get filesystem info
fs_info = get_fs_info('/')
if fs_info is None:
    fs_info = get_fs_info('.')
if fs_info is None:
    fs_info = (0, 0)

# Try to get file list
files = get_files('/')
if files is None:
    files = get_files('.')
if files is None:
    files = []

file_list = '|'.join(files)

# Output format: __IO_INFO__;platform;mem_free;mem_alloc;fs_free;fs_total;file1|file2|...
print('__IO_INFO__;{};{};{};{};{};{}'.format(
    sys.platform,
    mem_free,
    mem_alloc,
    fs_info[0],
    fs_info[1],
    file_list
))
