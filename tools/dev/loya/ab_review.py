"""Blind A/B review build (docs/loya/AB-TESTS.md, section 2.5; Vincent 15 Dec 2026).

When docs/loya/ab/active.json names a round, two extra game pages are built beside the normal one:
  dist/ab-a.html and dist/ab-b.html  the game with side A's or side B's patch applied on top of this tree
  dist/ab.html                        the review page: both games in the firing range, big A and B buttons to flip between them
The patches (docs/loya/ab/<task>/a.patch, b.patch) are what each contestant's branch changed since the round's base; the referee
writes them with `git diff <base> origin/ab/<task>-<model> -- src assets shell.html` and keeps which model is A or B sealed.

Runs at the end of build.py only on the Pages beta build (EFC_BETA_PAGES=1) or when EFC_AB=1, never inside its own sub-builds
(EFC_AB_SUB=1). A failure never fails the main build: the review pages are skipped with a warning.
Run alone: python3 tools/dev/loya/ab_review.py (after python3 build.py)."""
import html as _html, json, os, re, shutil, subprocess, sys, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
CONF = os.path.join(ROOT, "docs", "loya", "ab", "active.json")
SKIP = {".git", "dist", "node_modules", "outbound", "_site", "build"}


def wanted():
    if os.environ.get("EFC_AB_SUB") == "1" or not os.path.exists(CONF):
        return False
    return os.environ.get("EFC_AB") == "1" or os.environ.get("EFC_BETA_PAGES") == "1"


def load_conf():
    conf = json.load(open(CONF, encoding="utf-8"))
    if not re.fullmatch(r"[a-z0-9-]+", conf.get("task", "")):
        raise ValueError("active.json: task must be lowercase letters, digits and dashes")
    return conf


def build_side(conf, side, dist):
    patch = os.path.join(ROOT, "docs", "loya", "ab", conf["task"], side + ".patch")
    if not os.path.exists(patch):
        raise FileNotFoundError(patch)
    tmp = tempfile.mkdtemp(prefix="efc-ab-" + side + "-")
    try:
        tree = os.path.join(tmp, "tree")
        shutil.copytree(ROOT, tree, symlinks=True, ignore=lambda d, names: [n for n in names if d == ROOT and n in SKIP])
        if os.path.getsize(patch) > 0:
            subprocess.run(["git", "apply", "--whitespace=nowarn", patch], cwd=tree, check=True)
        env = dict(os.environ, EFC_AB_SUB="1")
        subprocess.run([sys.executable, "build.py"], cwd=tree, env=env, check=True, stdout=subprocess.DEVNULL)
        sub = os.path.join(tree, "dist")
        page = open(os.path.join(sub, "index.html"), encoding="utf-8").read()
        # no self-update on a review page (src/09h-update.js only runs with a 12-hex build id)
        page = re.sub(r'(<meta name="cod-build" content=")[^"]*(")', r"\1\2", page, count=1)
        page = page.replace("<title>", "<title>[" + side.upper() + "] ", 1)
        # the bridge the review page talks through (script-src 'self' allows a same-origin file; eval is refused)
        if "</body>" not in page:
            raise ValueError("no </body> in the built page")
        page = page.replace("</body>", '<script src="ab-bridge.js"></script>\n</body>', 1)
        open(os.path.join(dist, "ab-" + side + ".html"), "w", encoding="utf-8").write(page)
        added = 0
        for d, _, files in os.walk(sub):  # hashed files the patch may have changed (tex/*.js, models): copy what the main dist lacks
            for f in files:
                src = os.path.join(d, f)
                rel = os.path.relpath(src, sub)
                if rel in ("index.html", "version.json"):
                    continue
                dst = os.path.join(dist, rel)
                if not os.path.exists(dst):
                    os.makedirs(os.path.dirname(dst), exist_ok=True)
                    shutil.copy2(src, dst)
                    added += 1
        return added
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def write_review_page(conf, dist):
    shutil.copy(os.path.join(ROOT, "tools", "dev", "loya", "ab-bridge.js"), os.path.join(dist, "ab-bridge.js"))
    tpl = open(os.path.join(ROOT, "tools", "dev", "loya", "ab-review.html"), encoding="utf-8").read()
    cfg = {"task": conf["task"], "title": conf.get("title", conf["task"]), "lookFor": conf.get("lookFor", []), "gun": conf.get("gun", "")}
    tpl = tpl.replace("__AB_TITLE__", _html.escape(cfg["title"])).replace("__AB_CONF__", json.dumps(cfg).replace("</", "<\\/"))
    open(os.path.join(dist, "ab.html"), "w", encoding="utf-8").write(tpl)


def main():
    if not wanted():
        return
    dist = os.path.join(ROOT, "dist")
    try:
        conf = load_conf()
        for side in ("a", "b"):
            n = build_side(conf, side, dist)
            print("A/B review: ab-" + side + ".html built (" + str(n) + " extra files)")
        write_review_page(conf, dist)
        print("A/B review: ab.html ready for round", conf["task"])
    except Exception as e:  # never fail the main build for the review pages
        for side in ("a", "b"):
            p = os.path.join(dist, "ab-" + side + ".html")
            if os.path.exists(p):
                os.remove(p)
        print("ATTENTION: A/B review pages skipped:", e)


if __name__ == "__main__":
    main()
