"""Figures communes aux notebooks et au rapport."""
import matplotlib.pyplot as plt

from .commun import RESULTATS


def grille(lignes, titres_col=None, titres_lig=None, fichier=None, taille=2.1):
    """lignes : liste de listes d'images PIL."""
    nl, nc = len(lignes), max(map(len, lignes))
    fig, ax = plt.subplots(nl, nc, figsize=(nc * taille, nl * taille + 0.3), squeeze=False)
    for i, l in enumerate(lignes):
        for j in range(nc):
            a = ax[i, j]
            a.set_xticks([]); a.set_yticks([])
            a.spines[:].set_visible(False)
            if j < len(l):
                a.imshow(l[j])
            if titres_col and i == 0 and j < len(titres_col):
                a.set_title(titres_col[j], fontsize=9)
            if titres_lig and j == 0:
                a.set_ylabel(titres_lig[i], fontsize=8, wrap=True)
    fig.tight_layout(pad=0.4)
    enregistrer(fig, fichier)
    plt.show()


def enregistrer(fig, fichier):
    if fichier:
        RESULTATS.mkdir(exist_ok=True)
        fig.savefig(RESULTATS / fichier, dpi=130, bbox_inches="tight")


# Rampe bleue ordonnée : le rang est une grandeur ordonnée, pas une catégorie
BLEUS = ["#84b9f3", "#257de0", "#0e3d7e"]
ENCRE, GRIS = "#191919", "#666666"


def style(ax, titre="", x="", y=""):
    ax.spines[["top", "right"]].set_visible(False)
    ax.spines[["left", "bottom"]].set_color("#c8c8c8")
    ax.grid(axis="y", color="#ececec", lw=0.8)
    ax.set_axisbelow(True)
    ax.tick_params(colors=GRIS, labelsize=8)
    ax.set_title(titre, fontsize=10, color=ENCRE, loc="left")
    ax.set_xlabel(x, fontsize=9, color=GRIS)
    ax.set_ylabel(y, fontsize=9, color=GRIS)


def carte(ax, valeurs, lignes, colonnes, titre, fmt="{:.3f}"):
    """Carte de chaleur rang x pas, une seule teinte, valeurs écrites dans les cases."""
    from matplotlib.colors import LinearSegmentedColormap
    cmap = LinearSegmentedColormap.from_list("bleu", ["#cce3fd", "#338ced", "#0e3d7e"])
    im = ax.imshow(valeurs, cmap=cmap, aspect="auto")
    lo, hi = im.get_clim()
    for i in range(len(lignes)):
        for j in range(len(colonnes)):
            v = valeurs[i][j]
            clair = hi > lo and (v - lo) / (hi - lo) > 0.45
            ax.text(j, i, fmt.format(v), ha="center", va="center", fontsize=9, color="white" if clair else ENCRE)
    ax.set_xticks(range(len(colonnes)), colonnes)
    ax.set_yticks(range(len(lignes)), lignes)
    ax.tick_params(length=0, colors=GRIS, labelsize=8)
    ax.spines[:].set_visible(False)
    ax.set_title(titre, fontsize=10, color=ENCRE, loc="left")
