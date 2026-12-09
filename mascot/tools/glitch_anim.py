"""Choreography for Glitch's 12 UI reaction animations (ClickUp: «Анимация маскота: эмоции и движения»).

Every clip starts and ends on the signature face "> <" in the idle pose, so it can be triggered from the UI.
Writes a jobs JSON for render.html (window.shot): one entry per frame.
usage: python3 glitch_anim.py out.json
"""
import json, math, random, sys

FPS, T = 30, 2.4
A, B = 0.12, 0.88          # emotion is shown between these fractions of the clip


def cl(x): return max(0.0, min(1.0, x))
def ss(x): x = cl(x); return x * x * (3 - 2 * x)
def win(u, a, b, f=0.08): return ss((u - a) / f) * (1 - ss((u - (b - f)) / f))
def bump(u, c, w=0.035): return max(0.0, 1 - abs(u - c) / w)
def sw(s, hz): return math.sin(s * 2 * math.pi * hz)


def base(u, face, a=A, b=B):
    """Face swap with a blink at both switch points; W = motion envelope."""
    return {
        'e': face if a <= u < b else 'default',
        'ey': 1 - 0.9 * max(bump(u, a), bump(u, b)),
        'W': win(u, a - 0.04, b + 0.04),
    }


def happy(u, s):          # 😄 Радость: прыжок, рука покачивается, ножки топают, искры
    k = base(u, 'happy'); W = k['W']
    k.update(pr='joy', ps=0.75 * W, lift=W * 0.16 * abs(math.sin(s * math.pi * 3.2)),
             aN=-0.22, aP=0.22 + W * (2.1 + 0.3 * sw(s, 1.5)),
             lL=W * 0.07 * max(0, sw(s, 2)), lR=W * 0.07 * max(0, -sw(s, 2)))
    return k

def joy(u, s):            # 😁 Восторг: активные прыжки, звёзды, руки вверх, вращение
    k = base(u, 'joy'); W = k['W']
    k.update(pr='joy', ps=W, lift=W * 0.34 * abs(math.sin(s * math.pi * 2.5)),
             aN=-0.22 - W * 2.25, aP=0.22 + W * 2.25, ry=W * 0.45 * sw(s, 0.8))
    return k

def love(u, s):           # 😍 Влюблённость: глаза-сердца, наклон, сердечки улетают вверх
    k = base(u, 'love'); W = k['W']
    k.update(pr='love', ps=W * (1 - ss((u - 0.72) / 0.16)), py=0.7 * ss((u - 0.25) / 0.6),
             rz=-W * 0.1, hz=W * 0.16)
    return k

def wink(u, s):           # 😉 Подмигивание: закрывает глаз, наклон головы, улыбка, возврат
    k = base(u, 'wink', 0.25, 0.75); W = win(u, 0.18, 0.82, 0.12)
    k.update(hz=W * 0.22, rz=-W * 0.05, aP=0.22 + W * 0.25)
    return k

def surprised(u, s):      # 😮 Удивление: глаза-кружки, рот, отскок назад, «!»
    k = base(u, 'surprised'); W = k['W']
    hop = bump(u, 0.17, 0.07)
    k.update(pr='surprised', ps=ss((u - A) / 0.08) * (1 - ss((u - 0.84) / 0.06)) * (1 + 0.3 * bump(u, 0.2, 0.06)),
             dz=-W * 0.16, lift=0.14 * hop, sq=1 - 0.06 * bump(u, 0.24, 0.05), hx=-W * 0.08,
             aN=-0.22 - W * 0.5, aP=0.22 + W * 0.5)
    return k

def thinking(u, s):       # 🤔 Замешательство: наклон головы, глаза по сторонам, «?», покачивание
    k = base(u, 'thinking'); W = k['W']
    k.update(pr='thinking', ps=W, hz=W * 0.22, ex=W * 0.045 * sw(s, 0.9), rz=W * 0.05 * sw(s, 0.6))
    return k

def angry(u, s):          # 😡 Злость: красные глаза, трясётся, топает ногой, «#!»
    k = base(u, 'angry'); W = k['W']
    stomp = max(0, sw(s, 2.4))
    k.update(pr='angry', ps=W, dx=W * 0.025 * sw(s, 15), lR=W * 0.12 * stomp,
             sq=1 - W * 0.04 * (1 - stomp), aN=-0.12, aP=0.12)
    return k

def error(u, s, rnd=random.Random(404)):   # ❗ Ошибка: крестики, 404, оседает, сбой
    k = base(u, 'error'); W = k['W']
    k.update(pr='error', ps=W, lift=-W * 0.05, sq=1 - W * 0.07, hx=W * 0.12, sh=-W * 0.05)
    if any(abs(u - c) < 0.03 for c in (0.14, 0.45, 0.7)):     # short glitch bursts
        k['e'] = rnd.choice(['default', 'angry', 'error', 'surprised'])
        k['dx'] = rnd.uniform(-0.07, 0.07)
    return k

def sleepy(u, s):         # 😴 Сон: глаза сужаются, голова вперёд, Zzz, покачивание
    k = base(u, 'sleepy', 0.2, 0.88); W = k['W']
    k['ey'] = (1 - 0.85 * ss((u - 0.06) / 0.14)) if u < 0.2 else (1 - 0.9 * bump(u, 0.88))
    k.update(pr='sleepy', ps=win(u, 0.2, 0.9), hx=W * 0.3, rz=W * 0.05 * sw(s, 0.5), sh=-W * 0.03)
    return k

def sad(u, s):            # 😢 Грусть: опускает голову, грустные глаза, слеза, плечи вниз
    k = base(u, 'sad'); W = k['W']
    k.update(hx=W * 0.24, sh=-W * 0.07, aN=-0.22 + W * 0.12, aP=0.22 - W * 0.12, lift=-W * 0.02)
    return k

def cool(u, s):           # 😎 Крутой: голова вниз — капюшон закрывает глаза — поднимает уже в очках — отблеск
    down = ss((u - 0.1) / 0.18) * (1 - ss((u - 0.36) / 0.16))
    k = {'e': 'cool' if 0.3 <= u < 0.9 else 'default', 'ey': 1 - 0.9 * bump(u, 0.9)}
    W = win(u, 0.08, 0.95)
    k.update(hx=0.9 * down, hz=W * 0.1 * (1 - down), gl=(u - 0.55) / 0.2,
             aN=-0.22, aP=0.22 + W * 0.15 * (1 - down))
    return k

def frustrated(u, s):     # 😖 Фрустрация: смотрит по сторонам, пульсирует, глаза-стрелки больше/меньше, руки статичны
    W = win(u, 0.06, 0.94)
    look = math.tanh(3 * sw(s, 0.75))
    return {'e': 'default', 'es': 1 + W * 0.28 * sw(s, 3), 'pulse': 1 + W * 0.025 * sw(s, 3),
            'ex': W * 0.05 * look, 'hy': W * 0.18 * look, 'aN': -0.22, 'aP': 0.22}


CLIPS = [('01-happy', happy), ('02-joy', joy), ('03-love', love), ('04-wink', wink),
         ('05-surprised', surprised), ('06-thinking', thinking), ('07-angry', angry), ('08-error', error),
         ('09-sleepy', sleepy), ('10-sad', sad), ('11-cool', cool), ('12-frustrated', frustrated)]

if __name__ == '__main__':
    jobs = {}
    n = round(T * FPS)
    for name, fn in CLIPS:
        for i in range(n):
            u, s = i / n, i / FPS
            k = fn(u, s)
            e, pr = k.pop('e'), k.pop('pr', 'none')
            k.pop('W', None)
            jobs[f'{name}/{i:03d}'] = {'list': [{'c': 'hoodie', 'e': e, 'p': 'idle', 'a': 'front', 'pr': pr, 'fx': k}],
                                       't': s, 'live': False, 'w': 720, 'h': 720, 'centerY': 1.6}
    json.dump(jobs, open(sys.argv[1], 'w'))
    print(len(jobs), 'frames')
