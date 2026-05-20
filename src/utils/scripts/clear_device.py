import os
def rm(d):
    try:
        for f in os.listdir(d):
            p = f if d == '.' else d + '/' + f
            try:
                if os.stat(p)[0] & 0x4000:
                    rm(p)
                    os.rmdir(p)
                else:
                    os.remove(p)
            except:
                pass
    except:
        pass

print("Clearing files...")
rm('.')
print('Device cleared successfully.')
