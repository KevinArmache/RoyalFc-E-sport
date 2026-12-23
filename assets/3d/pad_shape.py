"""Forme de la manette, décrite par des distances (en millimètres) plutôt que par des points.

Repère : x vers la droite, y vers les gâchettes, z vers le spectateur. Chaque fonction reçoit des
tableaux numpy et renvoie la distance à la surface, négative à l'intérieur. Les raccords arrondis,
les rainures et les jeux entre les pièces se règlent ici, build_esport.py en tire les maillages.
"""

import numpy as np

# Places des commandes, reprises du logo : croix à gauche, touches à droite, sticks en bas.
CROSS = (-47.0, 17.5)
CLUSTER = (47.0, 17.5)
SPREAD = 11.6
STICKS = ((-25.5, -9.0), (25.5, -9.0))
START = (0.0, 20.5)
PILLS = ((-20.5, 31.0), (20.5, 31.0))
KEYS = (
    (CLUSTER[0], CLUSTER[1] + SPREAD),
    (CLUSTER[0] + SPREAD, CLUSTER[1]),
    (CLUSTER[0], CLUSTER[1] - SPREAD),
    (CLUSTER[0] - SPREAD, CLUSTER[1]),
)

WELL = 13.8      # rayon du puits d'un stick
KEY = 5.7        # rayon d'une touche
START_KEY = 9.4
SHELL = 2.8      # épaisseur de la coque
ARC = (36.0, 70.5)  # hauteur du centre et rayon de la rainure qui sépare la coque des poignées


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k / 4


def smax(a, b, k):
    return -smin(-a, -b, k)


def round_box(x, y, z, hx, hy, hz, r):
    qx, qy, qz = np.abs(x) - hx + r, np.abs(y) - hy + r, np.abs(z) - hz + r
    outside = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2)
    return outside + np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0) - r


def ellipsoid(x, y, z, rx, ry, rz):
    k0 = np.sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2)
    k1 = np.sqrt((x / rx ** 2) ** 2 + (y / ry ** 2) ** 2 + (z / rz ** 2) ** 2)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def round_cone(x, y, z, a, b, r1, r2):
    """Capsule dont le rayon passe de r1 en a à r2 en b."""
    ba = np.subtract(b, a)
    l2 = float(ba @ ba)
    rr = r1 - r2
    a2 = l2 - rr * rr
    il2 = 1.0 / l2
    px, py, pz = x - a[0], y - a[1], z - a[2]
    t = px * ba[0] + py * ba[1] + pz * ba[2]
    w = t - l2
    cx, cy, cz = px * l2 - ba[0] * t, py * l2 - ba[1] * t, pz * l2 - ba[2] * t
    x2 = cx * cx + cy * cy + cz * cz
    y2 = t * t * l2
    z2 = w * w * l2
    k = np.sign(rr) * rr * rr * x2
    side = (np.sqrt(x2 * a2 * il2) + t * rr) * il2 - r1
    end = np.sqrt(x2 + z2) * il2 - r2
    start = np.sqrt(x2 + y2) * il2 - r1
    return np.where(np.sign(w) * a2 * z2 > k, end, np.where(np.sign(t) * a2 * y2 < k, start, side))


def body(x, y, z):
    """Volume entier, sans rainure ni trou. Symétrique."""
    s = np.abs(x)
    hub = round_box(x, y - 10.5, z + 1.5, 61, 33.5, 16.5, 14)
    pod = ellipsoid(s - 51, y - 14, z + 2.5, 31, 32, 18.5)
    grip = round_cone(s, y, z, (55.0, 0.0, -5.0), (71.5, -46.0, -18.5), 23.0, 14.8)
    d = smin(hub, pod, 13)
    d = smin(d, grip, 26)
    # La paume : un léger renflement à l'arrière des poignées.
    d = smin(d, ellipsoid(s - 62, y + 20, z + 15, 17, 24, 16), 14)
    # Le bas s'arrondit sous les sticks, comme pour les tenir.
    d = smin(d, ellipsoid(s - 25.5, y + 8, z + 3, 20, 18.5, 17), 9)
    # Face avant presque plate, à peine bombée.
    front = z - (15.4 - 0.0011 * x * x - 0.0016 * (y - 12) ** 2)
    return smax(d, front, 7)


def arc(x, y):
    """Distance signée à la rainure en arc : positive du côté des poignées."""
    return np.sqrt(x * x + (y - ARC[0]) ** 2) - ARC[1]


def seam(y, z):
    """Jonction entre la coque avant et la coque arrière : positive vers l'avant."""
    return z - (-3.5 + 0.2 * (y - 10))


def bumper_zone(x, y, z):
    """Négative à l'intérieur de la tranche haute."""
    s = np.abs(x)
    low = (36.5 - 0.1 * (s - 20)) - y
    return np.maximum(np.maximum(low, 21.5 - s), np.maximum(z - 5.5, -(z + 15.5)))


def disc(x, y, spot, radius):
    return np.sqrt((x - spot[0]) ** 2 + (y - spot[1]) ** 2) - radius


def cross_2d(x, y, reach=12.4, half=4.5, r=1.6):
    """Croix directionnelle vue de face."""
    s, t = np.abs(x - CROSS[0]), np.abs(y - CROSS[1])

    def bar(a, b, ha, hb):
        qa, qb = a - ha + r, b - hb + r
        return np.sqrt(np.maximum(qa, 0) ** 2 + np.maximum(qb, 0) ** 2) + np.minimum(np.maximum(qa, qb), 0) - r

    return smin(bar(s, t, reach, half), bar(s, t, half, reach), 1.4)


def pill_2d(x, y, spot, half=4.0, radius=2.3):
    s = np.maximum(np.abs(x - spot[0]) - half, 0)
    return np.sqrt(s * s + (y - spot[1]) ** 2) - radius


def face_z(x, y):
    """Hauteur de la face avant, pour poser les commandes dessus."""
    return 15.4 - 0.0011 * x * x - 0.0016 * (y - 12) ** 2


def holes(x, y, z):
    """Ce qui traverse la coque avant."""
    d = np.minimum(disc(x, y, STICKS[0], WELL), disc(x, y, STICKS[1], WELL))
    for spot in KEYS:
        d = np.minimum(d, disc(x, y, spot, KEY + 0.7))
    d = np.minimum(d, disc(x, y, START, START_KEY + 2.1))
    d = np.minimum(d, cross_2d(x, y) - 0.8)
    for spot in PILLS:
        d = np.minimum(d, pill_2d(x, y, spot) - 0.6)
    # Les trous s'arrêtent dans l'épaisseur : l'arrière de la coque reste plein.
    return np.maximum(d, -(z - 4))


def dishes(x, y, z):
    """Creux en pente douce autour de la croix, des touches et des sticks."""
    top = face_z(x, y)
    cross = np.sqrt((x - CROSS[0]) ** 2 + (y - CROSS[1]) ** 2 + (z - top - 88) ** 2) - 89.6
    keys = np.sqrt((x - CLUSTER[0]) ** 2 + (y - CLUSTER[1]) ** 2 + (z - top - 108) ** 2) - 109.4
    return np.minimum(cross, keys)


GAP = 0.55  # moitié du jeu entre deux pièces


def front_shell(x, y, z):
    b = body(x, y, z)
    d = smax(b, -seam(y, z) + GAP, 1.6)
    d = smax(d, arc(x, y) + GAP + 0.35, 1.6)
    d = smax(d, -bumper_zone(x, y, z) + GAP, 1.4)
    d = smax(d, -dishes(x, y, z), 1.6)
    d = smax(d, -holes(x, y, z), 1.5)
    return smax(d, -(b + SHELL), 0.6)


def back_shell(x, y, z):
    b = body(x, y, z)
    d = smax(b, seam(y, z) + GAP, 1.6)
    d = smax(d, arc(x, y) + GAP + 0.35, 1.6)
    d = smax(d, -bumper_zone(x, y, z) + GAP, 1.4)
    d = smax(d, -trigger(x, y, z) + 1.1, 1.4)
    return smax(d, -(b + SHELL), 0.6)


def grip(x, y, z):
    """Les deux poignées. La gauche et la droite se séparent ensuite par le signe de x."""
    b = body(x, y, z)
    d = smax(b, -arc(x, y) + GAP + 0.35, 1.6)
    d = smax(d, -bumper_zone(x, y, z) + GAP, 1.4)
    return smax(d, -(b + SHELL + 0.6), 0.6)


def bumper(x, y, z):
    b = body(x, y, z)
    d = smax(b, bumper_zone(x, y, z) + 0.2, 2.2)
    return smax(d, -(b + SHELL + 2.4), 0.6)


def trigger(x, y, z):
    """Gâchette : une palette courbe, à cheval sur le haut et l'arrière."""
    s = np.abs(x)
    back = np.maximum(-17 - z, 0)
    roll = np.sqrt((y - 18.5) ** 2 + ((z + 16.5) / 1.12) ** 2) - 22.5
    # Bords fuyants : la palette s'affine en s'éloignant de la coque.
    d = smax(roll, np.abs(s - 47.5 - 0.1 * back) - (17.0 - 0.16 * back), 11)
    d = smax(d, z + 17.2, 2.4)
    # Creux où se pose le doigt.
    dip = 46 - np.sqrt((s - 47.5) ** 2 * 0.25 + (y - 74) ** 2 + (z + 47) ** 2)
    d = smax(d, dip, 6)
    # Dessous creusé : de profil, la palette dessine un crochet.
    hook = 17 - np.sqrt((y - 9) ** 2 + (z + 38) ** 2)
    return smax(smax(d, hook, 5), 12 - y, 4)


def core(x, y, z):
    """Cœur lumineux : il remplit le fond des rainures, d'où la lumière sort."""
    b = body(x, y, z)
    inner = b + SHELL + 1.2
    rib = np.maximum(b + 0.75, np.minimum(np.abs(arc(x, y)) - 0.55, np.abs(seam(y, z)) - 0.35))
    rib = np.maximum(rib, -bumper_zone(x, y, z) - 1.5)
    inner = np.maximum(inner, -(holes(x, y, z) - 0.4))
    return np.minimum(inner, np.maximum(rib, -(trigger(x, y, z) - 1.2)))


# Tout l'objet assemblé, pour calculer l'ombre des creux.
def assembled(x, y, z):
    b = body(x, y, z)
    top = face_z(x, y)
    d = smax(b, -holes(x, y, z), 1.5)
    d = smax(d, -dishes(x, y, z), 1.6)
    d = np.minimum(d, trigger(x, y, z))
    for spot in STICKS:
        r = np.sqrt((x - spot[0]) ** 2 + (y - spot[1]) ** 2)
        cap = np.maximum(r - 11.2, np.maximum(z - top - 9.5, -(z - top - 5.5)))
        stem = np.maximum(r - 6.5, z - top - 6)
        d = np.minimum(d, np.minimum(cap, stem))
    for spot in KEYS:
        d = np.minimum(d, np.maximum(disc(x, y, spot, KEY), z - top - 1.0))
    d = np.minimum(d, np.maximum(cross_2d(x, y), z - top - 0.6))
    return np.minimum(d, np.maximum(disc(x, y, START, START_KEY), z - top - 1.0))
