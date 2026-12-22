"""Temporary (S75): is EFC_FPPACK_KEY hard enough to guess for a sealed file that anyone can download? Prints pass or fail only."""
import math, os, re, sys


def bits(k, words):
    t = k.lower().translate(str.maketrans('013457@$!', 'oieastasi'))
    own = {'yantis', 'yantov', 'loya', 'liberation', 'claudov', 'claude', 'escape', 'vincent', 'denil', 'nil', 'kaiser', 'cat', 'partisan', 'fppack', 'efc', 'key', 'vityaz', 'password', 'neuralfox', 'freedom', 'gun', 'weapon'}
    b, i = 0.0, 0
    while i < len(k):
        m = re.match(r'(19|20)\d\d', k[i:])
        if m: b += 6; i += 4; continue
        for n in range(min(16, len(k) - i), 2, -1):
            w = t[i:i + n]
            if k[i:i + n].isdigit(): continue
            if w in own: b += 4; i += n; break
            if w in words: b += 12; i += n; break
        else:
            c = k[i]
            near = i and abs(ord(c.lower()) - ord(k[i - 1].lower())) <= 1
            b += 1 if near else 3.3 if c.isdigit() else 4.7 if c.isalpha() else 4
            i += 1
    return b


if __name__ == '__main__':
    words = {w.strip().lower() for w in open(sys.argv[1], encoding='utf-8', errors='ignore')}
    k = os.environ.get('EFC_FPPACK_KEY', '')
    if not k: print('key: MISSING'); sys.exit(1)
    ok = bits(k, words) >= 60 and k == k.strip() and '\n' not in k
    print('key: PASS' if ok else 'key: FAIL (too easy to guess for a public file, or a stray space or line break)'); sys.exit(0 if ok else 1)
