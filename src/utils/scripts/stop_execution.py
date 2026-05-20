import sys, time
try:
    import serial
    ser = serial.Serial()
    ser.port = sys.argv[1]
    ser.baudrate = 115200
    ser.dtr = False
    ser.rts = False
    ser.timeout = 0.5
    ser.open()
    for _ in range(5):
        ser.write(b'\r\x03\x03\r')
        time.sleep(0.1)
    try:
        ser.read_all()
    except:
        pass
    ser.close()
except Exception as e:
    pass
