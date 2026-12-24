"""Forme de la manette, décrite par des distances (en millimètres) plutôt que par des points.

Une manette de salon d'aujourd'hui : deux poignées évasées, une coque sur les côtés, une pièce centrale
plus basse autour des sticks, un pavé tactile bordé de lumière. Aucune marque : le bouton du milieu est la
couronne du club.

Repère : x vers la droite, y vers les gâchettes, z vers le spectateur. Chaque fonction reçoit des
tableaux numpy et renvoie la distance à la surface, négative à l'intérieur. Les raccords arrondis,
les rainures et les jeux entre les pièces se règlent ici, build_esport.py en tire les maillages.
"""

import numpy as np

# Places des commandes. Les mêmes dans src/three/esport/pad.js.
CROSS = (-53.5, 18.5)
CLUSTER = (53.5, 18.5)
SPREAD = 12.3
STICKS = ((-27.0, -3.5), (27.0, -3.5))
START = (0.0, -3.6)
MUTE = (0.0, -14.4)
PILLS = ((-40.8, 34.4), (40.8, 34.4))
KEYS = (
    (CLUSTER[0], CLUSTER[1] + SPREAD),
    (CLUSTER[0] + SPREAD, CLUSTER[1]),
    (CLUSTER[0], CLUSTER[1] - SPREAD),
    (CLUSTER[0] - SPREAD, CLUSTER[1]),
)

WELL = 12.4      # rayon du puits d'un stick
KEY = 5.6        # rayon d'une touche
SHELL = 2.8      # épaisseur de la coque
GAP = 0.5        # moitié du jeu entre deux pièces

# Contour vu de face, moitié droite, du milieu du haut au milieu du bas.
OUTLINE = (
    (0, 44.2), (14, 44.1), (26, 43.8), (35, 43.4), (43, 43.5), (49, 43.4), (55, 42.4), (60.5, 40.2), (65.5, 36.1), (70.7, 28.1),
    (74.6, 20.1), (77.5, 12), (79.8, 3.9), (82.5, -8.1), (84.4, -20.2), (85.6, -32.3), (86, -42.4), (85.4, -52.4),
    (84.1, -60.5), (82.3, -65.6), (77.8, -69.6), (71.3, -72.7), (65.3, -74.9), (61.3, -74.6), (58.2, -69), (54.7, -60.5),
    (51.7, -52.4), (49, -44.4), (46.6, -37.3), (43.4, -31.4), (38, -28.3), (31, -28), (22, -28.5), (12, -28.8), (0, -28.9),
)


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k / 4


def smax(a, b, k):
    return -smin(-a, -b, k)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Contour:
    """Distance signée à un contour fermé, symétrique, lissée pour que les reflets glissent dessus."""

    STEP = 0.75

    def __init__(self, half):
        right = np.array(half, dtype=np.float64)
        loop = np.concatenate((right, (right[::-1] * (-1, 1))[1:-1]))
        curve = self.spline(loop)
        self.low = curve.min(axis=0) - 40
        size = np.ceil((curve.max(axis=0) + 40 - self.low) / self.STEP).astype(int) + 1
        xs, ys = (self.low[i] + self.STEP * np.arange(size[i]) for i in range(2))
        self.table = self.distances(curve, xs, ys)

    @staticmethod
    def spline(points, steps=10):
        a, b, c, d = np.roll(points, 1, 0), points, np.roll(points, -1, 0), np.roll(points, -2, 0)
        t = (np.arange(steps) / steps)[None, :, None]
        a, b, c, d = (p[:, None, :] for p in (a, b, c, d))
        curve = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)
        return curve.reshape(-1, 2)

    @staticmethod
    def distances(curve, xs, ys):
        x, y = np.meshgrid(xs, ys, indexing="ij")
        best = np.full(x.shape, np.inf)
        inside = np.zeros(x.shape, dtype=bool)
        for (ax, ay), (bx, by) in zip(curve, np.roll(curve, -1, 0)):
            ex, ey, wx, wy = bx - ax, by - ay, x - ax, y - ay
            t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1)
            best = np.minimum(best, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
            if ay != by:
                inside ^= ((ay > y) != (by > y)) & (x < ex * (y - ay) / ey + ax)
        return np.sqrt(best) * np.where(inside, -1, 1)

    def __call__(self, x, y):
        """Lecture de la table par une spline cubique : la pente reste continue."""
        u = np.clip((np.asarray(x) - self.low[0]) / self.STEP, 1, self.table.shape[0] - 3)
        v = np.clip((np.asarray(y) - self.low[1]) / self.STEP, 1, self.table.shape[1] - 3)
        i, j = np.floor(u).astype(int), np.floor(v).astype(int)
        total = 0
        for a, wa in enumerate(self.weights(u - i), -1):
            for b, wb in enumerate(self.weights(v - j), -1):
                total = total + wa * wb * self.table[i + a, j + b]
        return total

    @staticmethod
    def weights(f):
        return ((1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f ** 2 + 4) / 6, (-3 * f ** 3 + 3 * f ** 2 + 3 * f + 1) / 6, f ** 3 / 6)


outline = Contour(OUTLINE)


# --- Volume entier -------------------------------------------------------------------------------


def face_z(x, y):
    """Hauteur de la coque avant : bombée, elle plonge le long des poignées. Reprise dans pad.js."""
    fall = np.maximum(2 - y, 0) / 25
    return 15.4 - 0.0011 * x * x - 0.0013 * np.maximum(y - 12, 0) ** 2 - 10.5 * (np.sqrt(1 + fall * fall) - 1)


def half_depth(y):
    return 16.8 - 5.4 * smoothstep(-4, -74, y)


def middle(x, y):
    return face_z(x, y) - half_depth(y)


def body(x, y, z):
    """Volume entier, sans rainure ni trou. Symétrique."""
    s = np.abs(x)
    # Bords doux : ronds comme un galet sur les côtés, plus francs en haut et sous les sticks.
    r = 9 + 5 * smoothstep(36, 60, s) - 5 * smoothstep(-34, -70, y)
    a = outline(x, y) + r
    b = np.abs(z - middle(x, y)) - half_depth(y) + r
    d = np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) + np.minimum(np.maximum(a, b), 0) - r
    # La paume : un léger renflement à l'arrière des poignées.
    palm = np.sqrt(((s - 64) / 15) ** 2 + ((y + 26) / 30) ** 2 + ((z + 23) / 15) ** 2)
    return smin(d, (palm - 1) * 15, 16)


def skin_z(x, y):
    """Hauteur réelle de la face avant, bords arrondis compris."""
    low, high = middle(x, y), face_z(x, y) + 1
    for _ in range(40):
        z = (low + high) / 2
        out = body(x, y, z) > 0
        low, high = np.where(out, low, z), np.where(out, z, high)
    return low


def seam(x, y, z):
    """Jonction entre l'avant et l'arrière : positive vers l'avant."""
    return z - middle(x, y) - 1.5


def edge_x(y):
    """Bord de la pièce centrale, à cette hauteur. Reprise dans pads.jsx.

    Il longe le pavé tactile, contourne les sticks et descend jusqu'au bout des poignées.
    """
    t = np.maximum(18 - y, 0)
    return 30.6 + 0.2 * np.maximum(y - 18, 0) + 44 * (1 - np.exp(-t * t / (t + 10) / 48))


def frontier(x, y):
    """Ligne entre la pièce centrale et les coques : négative au centre."""
    t = np.maximum(18 - y, 0)
    slope = np.where(y > 18, 0.2, 44 / 48 * np.exp(-t * t / (t + 10) / 48) * (t * t + 20 * t) / (t + 10) ** 2)
    return (np.abs(x) - edge_x(y)) / np.sqrt(1 + slope * slope)


def pad_2d(x, y):
    """Pavé tactile : un trapèze aux coins ronds, ouvert vers le haut. Repris dans pads.jsx."""
    r = 7
    a = (np.abs(x) - 27.6 - 0.2 * (y - 13)) * 0.9806 + r
    b = 13.4 - y + r
    return np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) + np.minimum(np.maximum(a, b), 0) - r


STRIP = 1.45  # distance du pavé tactile au milieu de la bande de lumière


def near_stick(x, y):
    return np.sqrt((np.abs(x) - STICKS[1][0]) ** 2 + (y - STICKS[1][1]) ** 2)


def centre_z(x, y):
    """Dessus de la pièce centrale : en retrait de la coque, relevé en collerette autour des sticks."""
    # La collerette s'efface au pied des coques, pour laisser passer le fil de lumière.
    collar = smoothstep(25.5, 14.2, near_stick(x, y)) * smoothstep(-0.6, -5.5, frontier(x, y))
    return face_z(x, y) - 3.2 + 3.6 * collar


# --- Trous et commandes --------------------------------------------------------------------------


def disc(x, y, spot, radius):
    return np.sqrt((x - spot[0]) ** 2 + (y - spot[1]) ** 2) - radius


def arrow_2d(u, v):
    """Une branche de la croix, vers +v : large au bout, en pointe vers le milieu."""
    s = np.abs(u)
    d = smax(s - 5.1, v - 13.8, 3.4)
    return smax(d, (3.1 + 0.8 * s - v) * 0.78, 2.6)


def cross_2d(x, y):
    """Croix directionnelle vue de face : quatre touches séparées."""
    u, v = x - CROSS[0], y - CROSS[1]
    return np.minimum(np.minimum(arrow_2d(u, v), arrow_2d(u, -v)), np.minimum(arrow_2d(v, u), arrow_2d(v, -u)))


def pill_2d(x, y, spot, half, radius, upright=True):
    """Pastille debout ou couchée."""
    a, b = np.abs(x - spot[0]), np.abs(y - spot[1])
    along, across = (b, a) if upright else (a, b)
    return np.sqrt(np.maximum(along - half, 0) ** 2 + across ** 2) - radius


def mute_2d(x, y):
    return pill_2d(x, y, MUTE, 2.7, 1.45, upright=False)


# Couronne du logo e-sport, dans un carré de 64.
CROWN = ((32, 16.15), (38.54, 21.55), (43.96, 32.75), (55.36, 26.05), (52.4, 42.35), (11.6, 42.35), (8.64, 26.05), (20.04, 32.75), (25.46, 21.55))
CROWN_SCALE = 0.265


def band_v(u):
    """Milieu du bandeau. Il descend un peu plus que sur le logo : à cette taille, il s'y collerait."""
    return 46.7 + 0.0028 * u ** 2


def crown_2d(x, y):
    """Bouton du milieu : la couronne et son bandeau."""
    u, v = (x - START[0]) / CROWN_SCALE + 32, 32 - (y - START[1]) / CROWN_SCALE
    best, inside = np.inf, False
    for (ax, ay), (bx, by) in zip(CROWN, CROWN[1:] + CROWN[:1]):
        ex, ey, wx, wy = bx - ax, by - ay, u - ax, v - ay
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1)
        best = np.minimum(best, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        if ay != by:
            inside = inside ^ (((ay > v) != (by > v)) & (u < ex * (v - ay) / ey + ax))
    crown = np.sqrt(best) * np.where(inside, -1, 1)
    band = np.maximum(np.abs(u - 32) - 19.3, np.abs(v - band_v(u - 32)) - 1.8)
    return np.minimum(crown, band) * CROWN_SCALE


def shell_holes(x, y):
    """Ce qui traverse les coques : touches, croix, pastilles."""
    d = cross_2d(x, y) - 0.75
    for spot in KEYS:
        d = np.minimum(d, disc(x, y, spot, KEY + 0.75))
    for spot in PILLS:
        d = np.minimum(d, pill_2d(x, y, spot, 2.2, 2.4) - 0.6)
    return d


def centre_holes(x, y):
    """Ce qui traverse la pièce centrale : sticks, couronne, pastille du micro."""
    d = near_stick(x, y) - WELL
    return np.minimum(d, np.minimum(crown_2d(x, y) - 0.55, mute_2d(x, y) - 0.5))


def bumper_zone(x, y, z):
    """Négative à l'intérieur de la tranche haute, au-dessus des gâchettes."""
    s = np.abs(x)
    low = (36.4 - 0.12 * (s - 50)) - y
    return np.maximum(np.maximum(low, np.abs(s - 50) - 13.6), np.maximum(z - 3.5, -(z + 15.5)))


# --- Pièces --------------------------------------------------------------------------------------


def shells(x, y, z):
    """Les deux coques avant. La gauche et la droite se séparent ensuite par le signe de x."""
    b = body(x, y, z)
    d = smax(b, -seam(x, y, z) + GAP, 1.4)
    d = smax(d, -frontier(x, y) + GAP, 2.6)
    d = smax(d, -bumper_zone(x, y, z) + GAP, 1.4)
    d = smax(d, -np.maximum(shell_holes(x, y), 3 - (z - middle(x, y))), 1.3)
    return smax(d, -(b + SHELL), 0.6)


def centre(x, y, z):
    """Pièce centrale, du pavé tactile au bout des poignées."""
    b = body(x, y, z)
    top = centre_z(x, y)
    d = smax(b, z - top, 3.0)
    d = smax(d, frontier(x, y) + GAP, 1.0)
    d = smax(d, -seam(x, y, z) + GAP, 1.4)
    d = smax(d, -(pad_2d(x, y) - STRIP - 1.1), 0.8)
    d = smax(d, -np.maximum(centre_holes(x, y), top - 9 - z), 1.4)
    return smax(d, -np.maximum(b + SHELL, z - top + SHELL), 0.6)


def back_shell(x, y, z):
    b = body(x, y, z)
    d = smax(b, seam(x, y, z) + GAP, 1.4)
    d = smax(d, -bumper_zone(x, y, z) + GAP, 1.4)
    d = smax(d, -trigger(x, y, z) + 1.0, 1.4)
    d = smax(d, -(b + SHELL), 0.6)
    # Languette intérieure : elle bouche le jeu entre l'avant et l'arrière, la lumière ne passe pas.
    tongue = np.maximum(np.abs(b + SHELL + 0.2) - 0.6, np.abs(seam(x, y, z)) - 2.4)
    tongue = np.maximum(tongue, np.maximum(-bumper_zone(x, y, z) + GAP, -trigger(x, y, z) + 1.0))
    return np.minimum(d, tongue)


def touchpad(x, y, z):
    """Le pavé tactile passe par-dessus la tranche, comme une feuille pliée."""
    b = body(x, y, z)
    d = smax(b - 0.5, pad_2d(x, y) + 0.1, 1.8)
    d = smax(d, -seam(x, y, z) + GAP, 1.2)
    return smax(d, -(b + SHELL), 0.6)


def flange(b, edge):
    """Rebord d'une commande, glissé sous les coques : la lumière ne passe pas autour."""
    return np.maximum(np.abs(b + SHELL + 1.1) - 0.6, edge - 4.5)


def bumper(x, y, z):
    b = body(x, y, z)
    zone = bumper_zone(x, y, z)
    d = smax(b - 0.5, zone + 0.2, 2.4)
    d = smax(d, -(b + SHELL + 1.9), 0.6)
    # Pas de rebord du côté du pavé tactile : on le verrait sous la bande de lumière.
    return np.minimum(d, np.maximum(flange(b, zone), 37 - np.abs(x)))


def trigger(x, y, z):
    """Gâchette : une palette courbe, sous la tranche, qui dépasse à l'arrière."""
    s = np.abs(x)
    back = np.maximum(-15 - z, 0)
    roll = np.sqrt((y - 15.5) ** 2 + ((z + 15.5) / 1.15) ** 2) - 20.5
    # Bords fuyants : la palette s'affine en s'éloignant de la coque.
    d = smax(roll, np.abs(s - 49.8 - 0.04 * back) - (13.4 - 0.12 * back), 9)
    d = smax(d, z + 15.6, 2.4)
    # Creux où se pose le doigt.
    dip = 44 - np.sqrt((s - 49.8) ** 2 * 0.25 + (y - 69) ** 2 + (z + 46) ** 2)
    d = smax(d, dip, 6)
    # Dessous creusé : de profil, la palette dessine un crochet.
    hook = 16 - np.sqrt((y - 7) ** 2 + (z + 36) ** 2)
    return smax(smax(d, hook, 5), 10 - y, 4)


def trigger_piece(x, y, z):
    solid = trigger(x, y, z)
    return np.minimum(solid, flange(body(x, y, z), solid))


def core(x, y, z):
    """Cœur lumineux, à l'intérieur : on le voit quand la manette est en pièces."""
    b = body(x, y, z)
    top = centre_z(x, y)
    inner = np.maximum(b + SHELL + 1.6, z - top + SHELL + 1.0)
    # Rien derrière les gâchettes et les touches : leur jeu reste noir.
    inner = np.maximum(inner, 5 - trigger(x, y, z))
    holes = np.minimum(centre_holes(x, y) - 0.4, shell_holes(x, y) - 1.4)
    return np.maximum(inner, -np.maximum(holes, middle(x, y) - z))


# Tout l'objet assemblé, pour calculer l'ombre des creux.
def assembled(x, y, z):
    b = body(x, y, z)
    top = face_z(x, y)
    low = centre_z(x, y)
    pad = pad_2d(x, y)
    line = frontier(x, y)
    # Pièce centrale plus basse, rigole du pavé tactile, trous.
    middle_part = np.maximum(line, z - low)
    d = np.maximum(b, np.where((line < 0) & (pad > 0.5), np.maximum(z - low, middle_part), b))
    d = smax(d, -np.maximum(np.abs(pad - STRIP) - 1.0, top - 2.6 - z), 0.6)
    d = smax(d, -np.maximum(np.minimum(shell_holes(x, y), centre_holes(x, y)), top - 9 - z), 1.2)
    d = np.minimum(d, trigger(x, y, z))
    r = near_stick(x, y)
    base = centre_z(np.float64(STICKS[1][0]), np.float64(STICKS[1][1]))
    d = np.minimum(d, np.maximum(r - 10.2, np.maximum(z - base - 9.2, -(z - base - 5.4))))
    d = np.minimum(d, np.maximum(r - 6.4, z - base - 6))
    for spot in KEYS:
        d = np.minimum(d, np.maximum(disc(x, y, spot, KEY), z - top - 1.0))
    d = np.minimum(d, np.maximum(cross_2d(x, y), z - top - 0.7))
    return np.minimum(d, np.maximum(np.minimum(crown_2d(x, y), mute_2d(x, y)), z - low - 0.7))
