import os
try:
    os.remove('main.py')
except:
    pass
try:
    os.remove('boot.py')
except:
    pass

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

print("Rescuing device...")
rm('.')
print('Device rescued successfully. All files cleared.')
