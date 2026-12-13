# Banc d'essai de Khôde : exécute le code de l'élève, le compare aux tests de
# l'exercice et traduit les erreurs en français. Chargé par Pyodide (navigateur)
# et par scripts/verifier.mjs (vérification de tous les corrigés).
import ast
import builtins
import contextlib
import io
import json
import math
import random
import re
import sys
import time
import warnings

DUREE_MAX = 4.0
SORTIE_MAX = 40000


class TropLong(BaseException):
    pass


class PlusDEntree(Exception):
    pass


# ------------------------------------------------------------ Boucles infinies
# sys.monitoring surveille les sauts en arrière et les appels : au bout de
# DUREE_MAX secondes, on interrompt le code au lieu de bloquer la page.
_OUTIL = 3
_fin = [None]
_n = [0]


def _tic(*_):
    _n[0] += 1
    if _n[0] & 255 == 0 and _fin[0] is not None and time.perf_counter() > _fin[0]:
        _fin[0] = None
        raise TropLong()


def _surveille(actif):
    m = getattr(sys, "monitoring", None)
    if m is None:
        return
    ev = m.events.JUMP | m.events.PY_START
    if actif:
        if m.get_tool(_OUTIL) is None:
            m.use_tool_id(_OUTIL, "khode")
        m.register_callback(_OUTIL, m.events.JUMP, _tic)
        m.register_callback(_OUTIL, m.events.PY_START, _tic)
        _fin[0] = time.perf_counter() + DUREE_MAX
        m.set_events(_OUTIL, ev)
    else:
        _fin[0] = None
        if m.get_tool(_OUTIL) is not None:
            m.set_events(_OUTIL, 0)


class _Sortie(io.StringIO):
    def write(self, s):
        if self.tell() > SORTIE_MAX:
            raise TropLong()
        return super().write(s)


@contextlib.contextmanager
def _cadre(entrees=None):
    """Capture l'affichage, fournit les réponses de input() et limite la durée."""
    sortie = _Sortie()
    file = list(entrees or [])
    vrai_input = builtins.input

    def faux_input(message=""):
        sortie.write(str(message))
        if not file:
            raise PlusDEntree()
        rep = file.pop(0)
        sortie.write(str(rep) + "\n")
        return str(rep)

    builtins.input = faux_input
    try:
        with contextlib.redirect_stdout(sortie):
            _surveille(True)
            try:
                yield sortie
            finally:
                _surveille(False)
    finally:
        builtins.input = vrai_input


# ------------------------------------------------------------ Erreurs en français
def _ligne_erreur(e, fichier="<toi>"):
    if isinstance(e, SyntaxError):
        return e.lineno if e.filename == fichier else None
    tb, n = e.__traceback__, None
    while tb:
        if tb.tb_frame.f_code.co_filename == fichier:
            n = tb.tb_lineno
        tb = tb.tb_next
    return n


def _explique(e):
    t, m = type(e).__name__, str(e)
    aide = ""
    if isinstance(e, TropLong):
        return "Trop long", "Le programme ne se termine pas (ou affiche énormément de choses).", (
            "Cherche une boucle infinie : dans un while, la variable testée doit évoluer à chaque tour. "
            "Dans une fonction récursive, vérifie le cas de base."
        )
    if isinstance(e, PlusDEntree):
        return "Entrée manquante", "input() attend une réponse.", (
            "Écris les réponses dans la case « Entrées », une par ligne."
        )
    if isinstance(e, IndentationError):
        aide = "Problème d'indentation : après un « : », le bloc doit être décalé de 4 espaces, et toutes ses lignes alignées."
    elif isinstance(e, SyntaxError):
        if "expected ':'" in m:
            aide = "Il manque les deux-points à la fin d'un if, for, while, def ou else."
        elif "Maybe you meant '=='" in m or "cannot assign" in m:
            aide = "= range une valeur dans une variable, == compare deux valeurs."
        elif "was never closed" in m:
            aide = "Une parenthèse, un crochet ou une accolade n'est pas refermé."
        elif "unterminated" in m:
            aide = "Une chaîne de caractères n'est pas refermée : il manque un guillemet."
        else:
            aide = "Python n'arrive pas à lire cette ligne. Regarde aussi la ligne juste avant."
    elif isinstance(e, UnboundLocalError):
        aide = "Cette variable est modifiée dans la fonction : elle est donc locale, et n'a pas encore de valeur à cet endroit."
    elif isinstance(e, NameError):
        aide = "Ce nom n'existe pas (encore) : faute de frappe, variable jamais initialisée, ou guillemets oubliés autour d'un texte."
    elif isinstance(e, IndexError):
        aide = "Tu demandes une case qui n'existe pas. Les indices vont de 0 à len(L) - 1."
    elif isinstance(e, KeyError):
        aide = "Cette clé n'est pas dans le dictionnaire. Teste d'abord « if cle in d »."
    elif isinstance(e, ZeroDivisionError):
        aide = "Division par zéro : vérifie le dénominateur (liste vide ? pas nul ?)."
    elif isinstance(e, RecursionError):
        aide = "La fonction s'appelle sans jamais s'arrêter : vérifie le cas de base et que l'argument s'en rapproche."
    elif isinstance(e, TypeError):
        if "NoneType" in m:
            aide = "Une des valeurs est None : une fonction sans return, ou le résultat de L.append(...) ou L.sort() rangé dans une variable."
        elif "positional argument" in m:
            aide = "Le nombre d'arguments donnés ne correspond pas à la définition de la fonction."
        elif "not subscriptable" in m:
            aide = "Les crochets [ ] ne s'utilisent que sur une liste, une chaîne, un tuple ou un dictionnaire."
        elif "not callable" in m:
            aide = "Tu utilises des parenthèses sur quelque chose qui n'est pas une fonction (variable du même nom ?)."
        elif "does not support item assignment" in m:
            aide = "Les chaînes et les tuples ne sont pas modifiables : il faut en construire un nouveau."
        else:
            aide = "Opération entre des types incompatibles (par exemple un texte et un nombre)."
    elif isinstance(e, AttributeError):
        aide = "Cette méthode n'existe pas pour ce type d'objet."
    elif isinstance(e, ValueError):
        aide = "Le type est bon, mais la valeur ne convient pas."
    return t, m, aide


def _erreur(e):
    if type(e).__name__ == "JsException" or isinstance(e, MemoryError):
        return {"type": type(e).__name__, "message": str(e)[:300], "aide": "", "ligne": None}
    t, m, aide = _explique(e)
    return {"type": t, "message": m[:400], "aide": aide, "ligne": _ligne_erreur(e)}


# ------------------------------------------------------------ Comparaison
def _modif(v):
    return type(v).__name__ == "ndarray"


def pareil(a, b):
    """Égalité tolérante sur les flottants, stricte sur les types de collections."""
    if _modif(a) or _modif(b):
        import numpy as np
        try:
            a2, b2 = np.asarray(a), np.asarray(b)
            return a2.shape == b2.shape and bool(np.allclose(a2.astype(float), b2.astype(float), atol=1e-9))
        except Exception:
            return False
    if type(a).__module__ == "numpy":
        a = a.item()
    if type(b).__module__ == "numpy":
        b = b.item()
    if isinstance(a, bool) or isinstance(b, bool):
        return isinstance(a, bool) and isinstance(b, bool) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        if isinstance(a, int) and isinstance(b, int):
            return a == b
        if math.isnan(a) or math.isnan(b):
            return math.isnan(a) and math.isnan(b)
        return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-12)
    if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
        return isinstance(a, list) == isinstance(b, list) and len(a) == len(b) and all(pareil(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(pareil(a[k], b[k]) for k in a)
    try:
        return bool(a == b)
    except Exception:
        return False


def _repr(v):
    try:
        if _modif(v):
            s = "array(" + repr(v.tolist()) + ")"
        else:
            s = repr(v)
    except Exception:
        s = "<?>"
    return s if len(s) <= 260 else s[:250] + " …"


def _remarque(obtenu, attendu):
    if obtenu is None and attendu is not None:
        return "Ta fonction renvoie None : il manque sans doute un return (print affiche, mais ne renvoie rien)."
    if isinstance(attendu, bool) and not isinstance(obtenu, bool):
        return "On attend un booléen : True ou False."
    if isinstance(obtenu, tuple) and isinstance(attendu, list):
        return "Tu renvoies un tuple ( ), on attend une liste [ ]."
    if isinstance(obtenu, list) and isinstance(attendu, tuple):
        return "Tu renvoies une liste [ ], on attend un tuple ( )."
    if isinstance(attendu, str) and isinstance(obtenu, (int, float)):
        return "On attend une chaîne de caractères."
    if isinstance(obtenu, str) and isinstance(attendu, (int, float)):
        return "On attend un nombre, pas une chaîne de caractères."
    if isinstance(obtenu, (list, str)) and type(obtenu) is type(attendu):
        if len(obtenu) == len(attendu) + 1:
            return "Il y a un élément en trop : regarde le premier et le dernier tour de boucle."
        if len(obtenu) == len(attendu) - 1:
            return "Il manque un élément : regarde le premier et le dernier tour de boucle."
    return ""


# ------------------------------------------------------------ Contraintes
def _noms_utilises(arbre):
    noms = set()
    for n in ast.walk(arbre):
        if isinstance(n, ast.Name):
            noms.add(n.id)
        elif isinstance(n, ast.Attribute):
            noms.add(n.attr)
        elif isinstance(n, (ast.Import, ast.ImportFrom)):
            for a in n.names:
                noms.add(a.name.split(".")[0])
            if isinstance(n, ast.ImportFrom) and n.module:
                noms.add(n.module.split(".")[0])
        elif isinstance(n, ast.Slice):
            noms.add("[:]")
            pas = n.step
            if isinstance(pas, ast.UnaryOp) and isinstance(pas.op, ast.USub):
                noms.add("[::-1]")
        elif isinstance(n, (ast.ListComp, ast.DictComp, ast.SetComp, ast.GeneratorExp)):
            noms.add("comprehension")
        elif isinstance(n, ast.For):
            noms.add("for")
        elif isinstance(n, ast.While):
            noms.add("while")
        elif isinstance(n, ast.If):
            noms.add("if")
        elif isinstance(n, ast.In):
            noms.add("in")
        elif isinstance(n, ast.Pow):
            noms.add("**")
    for n in ast.walk(arbre):
        if isinstance(n, ast.FunctionDef):
            for m in ast.walk(n):
                if isinstance(m, ast.Call) and isinstance(m.func, ast.Name) and m.func.id == n.name:
                    noms.add("recursif")
    return noms


_JOLI = {
    "[:]": "le slicing [ : ]",
    "[::-1]": "le slicing [::-1]",
    "comprehension": "une liste en compréhension",
    "recursif": "un appel récursif",
    "for": "une boucle for",
    "while": "une boucle while",
    "if": "un if",
    "in": "l'opérateur in",
    "**": "l'opérateur **",
}


def _contraintes(code, interdit, exige):
    if not interdit and not exige:
        return []
    try:
        noms = _noms_utilises(ast.parse(code))
    except SyntaxError:
        return []
    out = []
    for x in interdit:
        if x in noms:
            out.append("Cet énoncé interdit " + _JOLI.get(x, x) + ".")
    for x in exige:
        if x not in noms:
            out.append("Cet énoncé impose " + _JOLI.get(x, x) + ".")
    return out


# ------------------------------------------------------------ Espace de noms
class Resultat:
    """Ce que renvoie avec(n=5) dans un test : les variables après exécution."""

    def __init__(self, ns, sortie):
        self._ns = ns
        self._sortie = sortie

    def __getattr__(self, nom):
        if nom == "sortie":
            return self._sortie
        if nom in self._ns:
            return self._ns[nom]
        raise NameError("name '" + nom + "' is not defined")


def _propre(s):
    return "\n".join(l.rstrip() for l in s.strip("\n").split("\n")).rstrip()


def _ns_neuf():
    return {"__name__": "__main__", "__builtins__": builtins}


def _avec(code, fourni, valeurs, entrees):
    """Relance le code de l'élève en imposant la valeur de certaines variables."""
    arbre = ast.parse(code, "<toi>")
    a_retirer, corps = set(valeurs), []
    for n in arbre.body:
        if isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name) and n.targets[0].id in a_retirer:
            a_retirer.discard(n.targets[0].id)
            continue
        corps.append(n)
    arbre.body = corps
    ns = _ns_neuf()
    for c in fourni:
        exec(compile(c, "<fourni>", "exec"), ns)
    ns.update(valeurs)
    sortie = io.StringIO()
    vrai, file = builtins.input, list(entrees)

    def faux(message=""):
        if not file:
            raise PlusDEntree()
        return str(file.pop(0))

    builtins.input = faux
    try:
        with contextlib.redirect_stdout(sortie):
            exec(compile(arbre, "<toi>", "exec"), ns)
    finally:
        builtins.input = vrai
    return Resultat(ns, _propre(sortie.getvalue()))


def _outils(ns, code, fourni, sortie_principale):
    def sortie(f, *a):
        s = io.StringIO()
        with contextlib.redirect_stdout(s):
            f(*a)
        return _propre(s.getvalue())

    def proche(a, b, tol=1e-6):
        return abs(a - b) <= tol

    def avec(entrees=(), **v):
        return _avec(code, fourni, v, entrees)

    def leve(f, *a):
        try:
            f(*a)
        except Exception as e:
            return type(e).__name__
        return None

    def lit(nom):
        with open(nom) as fic:
            return fic.read()

    return {
        "sortie": sortie,
        "proche": proche,
        "avec": avec,
        "leve": leve,
        "lit": lit,
        "affichage": lambda: _propre(sortie_principale),
    }


_NOM_TEST = re.compile(r"\s+#\s(.+)$")


def _nettoie_test(src):
    m = re.fullmatch(r"avec\((.*?)\)\.(\w+)", src)
    if m:
        v = m.group(1).replace("entrees=", "réponses ")
        v = re.sub(r"(\w+)=", r"\1 = ", v)
        return ("affichage" if m.group(2) == "sortie" else m.group(2)) + " quand " + v
    if src == "affichage()":
        return "affichage du programme"
    m = re.fullmatch(r"sortie\((\w+)(?:, ?(.*))?\)", src)
    if m:
        return "affichage de " + m.group(1) + "(" + (m.group(2) or "") + ")"
    return src


def _teste(ligne, ns, env):
    """Un test : « expr == valeur », « expr » ou « > instruction » (préparation)."""
    nom = None
    m = _NOM_TEST.search(ligne)
    if m and ligne.count('"', 0, m.start()) % 2 == 0 and ligne.count("'", 0, m.start()) % 2 == 0:
        nom, ligne = m.group(1), ligne[: m.start()]
    esp = dict(ns)
    esp.update(env)
    arbre = ast.parse(ligne.strip(), "<test>", "eval").body
    if isinstance(arbre, ast.Compare) and len(arbre.ops) == 1 and isinstance(arbre.ops[0], ast.Eq):
        g, d = arbre.left, arbre.comparators[0]
        att = eval(compile(ast.Expression(d), "<test>", "eval"), esp)
        src = ast.get_source_segment(ligne.strip(), g) or ligne
        r = {"test": nom or _nettoie_test(src), "attendu": _repr(att)}
        obt = eval(compile(ast.Expression(g), "<test>", "eval"), esp)
        if isinstance(att, str) and isinstance(obt, str) and "\n" in att + obt:
            r["attendu"], r["bloc"] = att, True
            r["obtenu"] = obt
        else:
            r["obtenu"] = _repr(obt)
        r["ok"] = pareil(obt, att)
        if not r["ok"]:
            r["remarque"] = _remarque(obt, att)
        return r
    v = eval(compile(ast.Expression(arbre), "<test>", "eval"), esp)
    return {"test": nom or ligne.strip(), "ok": bool(v)}


def verifier(code, tests, fourni=(), entrees=(), interdit=(), exige=()):
    """Corrige une réponse : renvoie {ok, sortie, erreur, tests, contraintes}."""
    res = {"ok": False, "sortie": "", "erreur": None, "tests": [], "contraintes": []}
    random.seed(1)
    ns = _ns_neuf()
    ns["afficher_image"] = lambda *a, **k: None  # sans effet pendant la correction
    try:
        ast.parse(code, "<toi>")
        res["contraintes"] = _contraintes(code, interdit, exige)
        with _cadre(entrees) as s:
            for c in fourni:
                exec(compile(c, "<fourni>", "exec"), ns)
            try:
                exec(compile(code, "<toi>", "exec"), ns)
            finally:
                res["sortie"] = s.getvalue()
    except BaseException as e:
        if isinstance(e, KeyboardInterrupt):
            raise
        res["erreur"] = _erreur(e)
        # Un programme qui attend des variables imposées peut quand même être testé.
        if not any("avec(" in t for t in tests) or isinstance(e, (SyntaxError, TropLong)):
            return res
    env = _outils(ns, code, list(fourni), res["sortie"])
    prepa = []
    for t in tests:
        t = t.rstrip()
        if not t.strip():
            continue
        if t.startswith(">"):
            prepa.append(t[1:].strip())
            try:
                with _cadre(entrees):
                    ns.update({k: v for k, v in env.items() if k not in ns})
                    exec(compile(t[1:].strip(), "<test>", "exec"), ns)
            except BaseException as e:
                err = _erreur(e)
                res["tests"].append({"test": t[1:].strip(), "ok": False, "erreur": err})
            continue
        try:
            with _cadre(entrees):
                r = _teste(t, ns, env)
        except BaseException as e:
            src = t
            m = _NOM_TEST.search(t)
            src = m.group(1) if m else _nettoie_test(t.split(" == ")[0].strip())
            err = _erreur(e)
            if isinstance(e, NameError) and err["ligne"] is None:
                n = re.findall(r"'(\w+)'", str(e))
                if n:
                    err = {"type": "Nom introuvable", "ligne": None, "message": "« " + n[0] + " » n'est pas défini dans ton code.",
                           "aide": "Respecte exactement le nom demandé par l'énoncé (majuscules et tirets bas compris)."}
            r = {"test": src, "ok": False, "erreur": err}
        if prepa and not r["ok"]:
            r["prepa"] = "; ".join(prepa)
        res["tests"].append(r)
        if (r.get("erreur") or {}).get("type") == "Trop long":
            break
    if res["erreur"] and all(t["ok"] for t in res["tests"]) and res["tests"]:
        res["erreur"] = None
    res["ok"] = bool(res["tests"]) and all(t["ok"] for t in res["tests"]) and not res["contraintes"] and not res["erreur"]
    return res


def executer(code, fourni=(), entrees=(), images=False):
    """Exécution libre : brouillon, exemples du cours, questions « qu'affiche »."""
    warnings.filterwarnings("ignore", message=".*non-interactive.*")
    res = {"sortie": "", "erreur": None, "images": []}
    ns = _ns_neuf()
    dessins = []

    def afficher_image(M, titre=""):
        lignes = M.tolist() if _modif(M) else M
        h, l = len(lignes), len(lignes[0])
        px = []
        for li in lignes:
            for p in li:
                if isinstance(p, (list, tuple)):
                    px.extend([int(max(0, min(255, c))) for c in p[:3]])
                else:
                    g = int(max(0, min(255, p)))
                    px.extend([g, g, g])
        dessins.append({"h": h, "l": l, "px": px, "titre": str(titre)})

    ns["afficher_image"] = afficher_image
    try:
        with _cadre(entrees) as s:
            try:
                for c in fourni:
                    exec(compile(c, "<fourni>", "exec"), ns)
                arbre = ast.parse(code, "<toi>")
                # Comme dans un notebook : la dernière expression est affichée.
                if images and arbre.body and isinstance(arbre.body[-1], ast.Expr):
                    der = ast.Expression(arbre.body.pop().value)
                    exec(compile(arbre, "<toi>", "exec"), ns)
                    v = eval(compile(der, "<toi>", "eval"), ns)
                    if v is not None:
                        print(repr(v))
                else:
                    exec(compile(arbre, "<toi>", "exec"), ns)
            finally:
                res["sortie"] = s.getvalue()[:SORTIE_MAX]
    except BaseException as e:
        res["erreur"] = _erreur(e)
    res["images"] = dessins
    plt = sys.modules.get("matplotlib.pyplot")
    if plt is not None and images:
        import base64
        for num in plt.get_fignums():
            b = io.BytesIO()
            plt.figure(num).savefig(b, format="png", dpi=110, bbox_inches="tight")
            res["images"].append({"png": base64.b64encode(b.getvalue()).decode()})
        plt.close("all")
    return res


# ------------------------------------------------------------ SQL
def _sql_lance(creation, requete):
    import sqlite3
    cx = sqlite3.connect(":memory:")
    try:
        cx.executescript(creation)
        c = cx.execute(requete)
        col = [d[0] for d in c.description] if c.description else []
        return col, [list(l) for l in c.fetchmany(500)]
    finally:
        cx.close()


def _sql_erreur(e):
    m, aide = str(e), "Relis la requête : ordre SELECT, FROM, JOIN … ON, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT."
    if "no such column" in m:
        aide = "Cette colonne n'existe pas. Un texte s'écrit entre apostrophes : 'Lyon'."
    elif "no such table" in m:
        aide = "Cette table n'existe pas : vérifie son nom dans le schéma."
    elif "ambiguous" in m:
        aide = "Cette colonne existe dans les deux tables : précise laquelle, par exemple ville.nom."
    elif "incomplete input" in m:
        aide = "La requête n'est pas finie."
    elif "misuse of aggregate" in m:
        aide = "Une condition sur COUNT, SUM, AVG… s'écrit dans HAVING, pas dans WHERE."
    elif "one statement" in m:
        aide = "Écris une seule requête."
    return {"type": "Erreur SQL", "message": m, "aide": aide, "ligne": None}


def sql(creation, requete, attendu=None):
    res = {"ok": False, "erreur": None, "colonnes": [], "lignes": []}
    if not requete.strip():
        res["erreur"] = {"type": "Erreur SQL", "message": "La requête est vide.", "aide": "", "ligne": None}
        return res
    try:
        res["colonnes"], res["lignes"] = _sql_lance(creation, requete)
    except Exception as e:
        res["erreur"] = _sql_erreur(e)
        return res
    if attendu is None:
        res["ok"] = True
        return res
    col, lig = _sql_lance(creation, attendu)
    ordre = re.search(r"\border\s+by\b", attendu, re.I) is not None
    cle = lambda l: [(x is None, str(type(x)), x if x is not None else 0) for x in l]
    norme = lambda ls: [[round(x, 6) if isinstance(x, float) else x for x in l] for l in ls]
    a, b = norme(res["lignes"]), norme(lig)
    if not ordre:
        a, b = sorted(a, key=cle), sorted(b, key=cle)
    num = lambda ls: [[float(x) if isinstance(x, (int, float)) else x for x in l] for l in ls]
    res["ok"] = num(a) == num(b)
    if not res["ok"]:
        res["attendu"] = {"colonnes": col, "lignes": lig[:8], "total": len(lig)}
        if len(res["colonnes"]) != len(col):
            res["remarque"] = "On attend " + str(len(col)) + " colonne(s), ta requête en renvoie " + str(len(res["colonnes"])) + "."
        elif len(res["lignes"]) != len(lig):
            res["remarque"] = "On attend " + str(len(lig)) + " ligne(s), ta requête en renvoie " + str(len(res["lignes"])) + "."
        elif ordre and sorted(num(a), key=cle) == sorted(num(b), key=cle):
            res["remarque"] = "Les bonnes lignes, mais pas dans l'ordre demandé."
        else:
            res["remarque"] = "Le bon nombre de lignes, mais pas les bonnes valeurs."
    return res


def appel(nom, args):
    return json.dumps(globals()[nom](**json.loads(args)), ensure_ascii=False)
