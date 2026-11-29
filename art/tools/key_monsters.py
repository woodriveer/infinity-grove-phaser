"""Turns the magenta-background monster art in art/ into transparent, trimmed PNGs in game/public/assets/monsters/.

Usage: python art/tools/key_monsters.py [--size 512]

The background is the magenta connected to the image border (plus large pure-magenta holes, such as the gap between
legs); a 3 px band around it gets soft alpha and the magenta spill removed. The creature's own purple veins stay.
"""
import argparse
import glob
import os
import re

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SOURCE = os.path.join(ROOT, 'art')
TARGET = os.path.join(ROOT, 'game', 'public', 'assets', 'monsters')

#  art/a1-fire-monster-01.png(.png) -> a1-fire-monster.png, -02 -> a1-fire-monster-v2.png; minibosses and bosses keep their names
def target_name(path):
    name = os.path.basename(path)
    name = re.sub(r'(\.png)+$', '', name)
    name = re.sub(r'-monster-01$', '-monster', name)
    name = re.sub(r'-monster-02$', '-monster-v2', name)
    return name + '.png'


def key(path, size):
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    magenta = (np.minimum(r, b) - g) / 255.0

    candidate = (magenta > 0.45) & (r > 150) & (b > 150)
    labels, count = ndimage.label(candidate)
    border = np.unique(np.concatenate([ labels[0], labels[-1], labels[:, 0], labels[:, -1] ]))
    background = np.isin(labels, border[border > 0])

    #  Enclosed holes of pure magenta (between legs, under a tail) are background too
    pure = (magenta > 0.7) & (r > 200) & (b > 200)
    pure_labels, _ = ndimage.label(pure)
    sizes = np.bincount(pure_labels.ravel())
    big = np.where(sizes > 400)[0]
    background |= np.isin(pure_labels, big[big > 0])

    alpha = np.where(background, 0.0, 1.0)
    band = ndimage.binary_dilation(background, iterations=3) & ~background
    soft = np.clip((0.75 - magenta) / 0.5, 0.0, 1.0)
    alpha = np.where(band, np.minimum(alpha, soft), alpha)

    #  A glow (a halo, a flame) blended into the magenta: bright pink pixels up to 150 px from the background fade with their magenta
    near = ndimage.binary_dilation(background, iterations=150) & ~background
    pink = near & (r > 200) & (b > 150) & (magenta > 0.12)
    glow = np.clip((0.55 - magenta) / 0.5, 0.05, 1.0)
    alpha = np.where(pink, np.minimum(alpha, glow), alpha)
    band = band | pink

    #  Unmix the band from the magenta: pixel = a * colour + (1 - a) * #FF00FF, solved for the colour
    a = np.maximum(alpha, 0.05)[..., None]
    unmixed = (rgb - (1 - a) * np.array([ 255.0, 0.0, 255.0 ])) / a
    out = np.where(band[..., None], unmixed, rgb)
    out = np.clip(out, 0, 255)

    rgba = np.dstack([ out, alpha * 255 ]).astype(np.uint8)
    image = Image.fromarray(rgba, 'RGBA')
    box = image.getbbox()
    pad = 8
    box = (max(box[0] - pad, 0), max(box[1] - pad, 0), min(box[2] + pad, image.width), min(box[3] + pad, image.height))
    image = image.crop(box)
    scale = size / max(image.size)
    image = image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
    return image


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--size', type=int, default=512)
    args = parser.parse_args()
    os.makedirs(TARGET, exist_ok=True)

    for path in sorted(glob.glob(os.path.join(SOURCE, 'a*-*.png')) + glob.glob(os.path.join(SOURCE, 'boss-c*.png'))):
        image = key(path, args.size)
        name = target_name(path)
        image.save(os.path.join(TARGET, name), optimize=True)
        print(name, image.size)


if __name__ == '__main__':
    main()
