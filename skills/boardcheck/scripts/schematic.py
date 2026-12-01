"""Draw an electrical schematic using named nets for cross-sheet connections."""
from html import escape

SYMBOL = {
    "R": '<path d="M90 0h10l4 -7 8 14 8 -14 8 14 8 -14 8 14 4 -7h12"/>',
    "C": '<path d="M90 0h31m0 -13v26m8 -26v26m0 -13h31"/>',
    "L": '<path d="M90 0h11q6 -20 12 0q6 -20 12 0q6 -20 12 0q6 -20 12 0h11"/>',
    "D": '<path d="M90 0h24m0 -10 20 10 -20 10z M134 -11v22m0 -11h26"/>',
    "V": '<path d="M90 0h21m28 0h21"/><circle cx="125" cy="0" r="14"/><path d="M115 0h8m-4 -4v8m7 -4h8"/>',
    "I": '<path d="M90 0h21m28 0h21"/><circle cx="125" cy="0" r="14"/><path d="M115 0h19l-6 -5m6 5 -6 5"/>'
}


def draw(case):
    rows = []
    y = 38
    for part in case["parts"]:
        pins = part["pins"]
        order = part.get("order", list(pins))
        kind = part["type"]
        ref = escape(part["ref"])
        value = escape(str(part.get("value", part.get("model") or "")))
        unit = {"R":"Ω", "C":"F", "L":"H", "V":"V", "I":"A"}.get(kind, "")
        rows.append(f'<g transform="translate(18 {y})"><text y="0">{ref}  {value} {unit}</text>')
        if kind in SYMBOL and len(order) == 2:
            rows.append('<g transform="translate(100 27)">' + SYMBOL[kind] + '</g>')
            for p, x, anchor in zip(order, [184,266], ["end","start"]):
                net = escape(pins[p]["net"] or "?")
                rows.append(f'<text x="{x}" y="32" text-anchor="{anchor}">{net} [{escape(p)}]</text>')
            y += 74
        else:
            h = max(24, len(pins)*23)
            rows.append(f'<rect x="150" y="8" width="75" height="{h}"/>')
            for i,(p, item) in enumerate(pins.items()):
                line = 24 + 23*i
                net = escape(item["net"] or "?")
                rows.append(f'<path d="M225 {line}h24"/><text x="155" y="{line+4}">{escape(p)}</text>'
                            f'<text x="254" y="{line+4}">{net}</text>')
            y += h+46
        rows.append('</g>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="720" height="{y}" viewBox="0 0 720 {y}">'
            '<title>Boardcheck schematic – identical net labels connect</title>'
            '<style>text{font:15px monospace;fill:#142937}path,circle,rect{fill:none;stroke:#276457;stroke-width:2}</style>'
            f'<path style="fill:white;stroke:none" d="M0 0h720v{y}H0Z"/>'
            + ''.join(rows) + '</svg>')
