from PIL import Image
import numpy as np, sys

def ink(path, y0=180, y1=800):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.int16)
    sub = im[y0:y1]
    d = np.abs(sub - np.array([239, 234, 222])).sum(axis=2)
    ys, xs = np.where(d < 45)
    if not len(ys):
        return None
    return dict(name_y=(int(ys.min()) + y0, int(ys.max()) + y0), name_x=(int(xs.min()), int(xs.max())))

def photo_row(path, y=700):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.int16)
    row = im[y]
    dev = np.abs(row - np.array([27, 17, 41])).sum(axis=1) > 30
    xs = np.where(dev)[0]
    return (int(xs.min()), int(xs.max())) if len(xs) else None

for p in sys.argv[1:]:
    i = ink(p)
    print(p)
    print('   name ink  y', i['name_y'], 'x', i['name_x'], 'w', i['name_x'][1] - i['name_x'][0])
    print('   photo row700 x', photo_row(p))
