"""Build auditable connectivity artifacts from an agent-authored case file."""
import argparse
import csv
import json
import math
import re
import sys
from pathlib import Path
from schematic import draw

NAME = re.compile(r"[A-Za-z][A-Za-z0-9_]*")
STATES = {"photo", "measurement", "cad", "datasheet", "assumption", "user"}
ARITY = {"R": 2, "L": 2, "C": 2, "V": 2, "I": 2, "D": 2, "Q": 3, "M": 4}
PASSIVES = {"R", "C", "L"}
NUMERIC = PASSIVES | {"V", "I"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def label(value, where):
    require(isinstance(value, str) and NAME.fullmatch(value), f"Invalid identifier at {where}")
    return value


def nonempty(value):
    return isinstance(value, str) and bool(value.strip())


def unique(pairs):
    data = {}
    for key, value in pairs:
        require(key not in data, f"Repeated JSON key: {key}")
        data[key] = value
    return data


def build(case):
    require(case["version"] == 1 and case["scope"] in ("whole", "block"), "Invalid version/scope")
    require(nonempty(case["boundary"]), "Describe supply, return, external loads and scope")
    evidence = case["evidence"]
    require(isinstance(evidence, dict) and evidence, "Evidence required")
    for key, item in evidence.items():
        label(key, "evidence")
        require(item["kind"] in STATES and nonempty(item["source"]) and nonempty(item["detail"]),
                f"Incomplete evidence {key}")

    def cite(key):
        require(isinstance(key, str) and key in evidence, f"Unknown evidence {key}")
        return evidence[key]["kind"]

    issues = case["unknowns"]
    require(isinstance(issues, list) and all(map(nonempty, issues)), "unknowns must list open questions")
    issues = issues.copy()
    deck = ["Boardcheck conditional model", "* Scope: " + case["scope"]]
    bom, pins, schematic = [], [], ["graph LR"]
    nodes, refs = {}, set()
    require(isinstance(case["parts"], list), "parts must be a list")
    if not case["parts"]:
        issues.append("No components identified")
    includes = set()
    saved = set()
    probes = {}
    for index, part in enumerate(case["parts"]):
        ref = label(part["ref"], "ref")
        require(type(part.get("external", False)) is bool, f"{ref}: external must be boolean")
        if "location" in part:
            location = part["location"]
            box = location["box"]
            require(location["view"] in case.get("views", {}) and isinstance(box, list)
                    and len(box) == 4 and all(type(v) in (float, int) and 0 <= v <= 1 for v in box)
                    and min(box[2:]) > 0 and box[0]+box[2] <= 1.00000001 and box[1]+box[3] <= 1.00000001,
                    f"{ref}: invalid photo location")
        require(ref.upper() not in refs, f"Duplicate reference {ref}")
        refs.add(ref.upper())
        kind = part["type"]
        require(kind in set(ARITY) | {"X", "port", "unknown"}, f"Unknown type {kind}")
        cite(part["evidence"])
        contacts = part["pins"]
        require(isinstance(contacts, dict), f"Invalid pins for {ref}")
        if not contacts or kind == "unknown":
            issues.append(f"{ref}: identify device and package pins")
        schematic.append(f'  p{index}["{ref} ({kind})"]')
        for number, pin in contacts.items():
            require(re.fullmatch(r"[A-Za-z0-9_]+", number), f"Invalid pin {ref}.{number}")
            net = pin["net"]
            origin = cite(pin["evidence"])
            pins.append([ref, number, net, pin["evidence"]])
            if net is None:
                issues.append(f"{ref}.{number}: unresolved connection")
                continue
            if net != "0":
                label(net, f"{ref}.{number}")
                require(net.upper() != "GND" and not net.lower().startswith("bc_"), "Reserved net name")
                saved.add(f"v({net.lower()})")
            require(nodes.setdefault(net.upper(), net) == net, f"Inconsistent net case: {net}")
            schematic.append(f'  p{index} ---|"{number}"| n_{net}(("{net}"))')
            if origin == "datasheet":
                issues.append(f"{ref}.{number}: datasheet alone cannot establish board connectivity")
        value = part.get("value")
        bom.append([ref, kind, value, part.get("model"), part["evidence"]])
        probes[ref] = {p: {"net": v["net"], "current": None} for p, v in contacts.items()}
        if kind in {"port", "unknown"}:
            continue
        order = part["order"]
        require(isinstance(order, list) and len(order) == len(contacts)
                and set(order) == set(contacts), f"{ref}: model order must cover each pin once")
        require(kind == "X" or len(order) == ARITY[kind], f"{ref}: wrong pin count")
        if any(contacts[p]["net"] is None for p in order):
            continue
        tokens = [kind + "_" + ref]
        for position, p in enumerate(order):
            sense = f"vbc_{index}_{position}"
            inner = f"bc_{index}_{position}"
            deck.append(f"{sense} {contacts[p]['net']} {inner} 0")
            vector = f"i({sense})"
            probes[ref][p]["current"] = vector
            saved.add(vector)
            tokens.append(inner)
        if kind in NUMERIC:
            if value is None:
                issues.append(f"{ref}: missing SI value")
                continue
            require(type(value) in (float, int) and math.isfinite(value), f"{ref}: invalid SI value")
            require(kind not in PASSIVES or value > 0, f"{ref}: expected a positive passive value")
            cite(part["value_evidence"])
            tokens.append(str(value))
            if "pulse" in part:
                pulse = part["pulse"]
                require(kind in {"I", "V"} and isinstance(pulse, list) and len(pulse) == 7
                        and all(type(v) in (int, float) and math.isfinite(v) for v in pulse)
                        and pulse[2] >= 0 and min(pulse[3:]) > 0
                        and sum(pulse[3:6]) <= pulse[6], f"{ref}: invalid PULSE")
                tokens.append("PULSE(" + " ".join(map(str, pulse)) + ")")
        else:
            if not part.get("model"):
                issues.append(f"{ref}: missing device model")
                continue
            tokens.append(label(part["model"], ref))
            cite(part["model_evidence"])
            library = part["library"]
            require(re.fullmatch(r"[A-Za-z0-9_-]+\.lib", library), f"{ref}: use a local .lib basename")
            includes.add(library)
        deck.append(" ".join(tokens))
    if "0" not in nodes:
        issues.append("Reference node 0 missing")
    if not any(part["type"] in {"I","V"} for part in case["parts"]):
        issues.append("Define testbench excitation")
    probe = case["probe"]
    if probe is None:
        issues.append("Select a probe net")
    else:
        require(probe != "0" and probe in nodes.values(), "Unknown or ground probe")
    analysis = case["analysis"]
    if analysis == "op":
        deck += [".op", f".print op v({probe})"]
    else:
        require(isinstance(analysis, dict) and set(analysis) == {"step_s", "stop_s"}, "Invalid transient")
        step, stop = analysis["step_s"], analysis["stop_s"]
        require(all(type(v) in (float, int) and math.isfinite(v) for v in (step, stop))
                and 0 < step <= stop, "Invalid transient times")
        deck += [f".tran {step} {stop}", f".print tran v({probe})"]
    deck[2:2] = [f'.include "{lib}"' for lib in sorted(includes)]
    deck.extend(".save " + variable for variable in sorted(saved))
    return bom, pins, schematic, deck + [".end"], issues, includes, probes


def write_case(casepath, out):
    case = json.loads(casepath.read_text(encoding="utf-8-sig"), object_pairs_hook=unique)
    bom, pins, schematic, deck, issues, includes, probes = build(case)
    libraries = {}
    for name in sorted(includes):
        path = casepath.parent / name
        if path.is_file():
            libraries[name] = path.read_bytes()
        else:
            issues.append("Missing local model: " + name)
    # Refuse reuse so an old successful deck cannot survive a later blocked revision.
    out.mkdir(parents=True, exist_ok=False)
    for name, rows in [("bom", [["ref","type","value_SI","model","evidence"], *bom]),
                       ("pins", [["ref","physical_pin","net","evidence"], *pins])]:
        with (out / (name + ".csv")).open("w", encoding="utf-8", newline="") as stream:
            csv.writer(stream).writerows(rows)
    (out / "connectivity.mmd").write_text("\n".join(schematic) + "\n", encoding="utf-8")
    (out / "schematic.svg").write_text(draw(case), encoding="utf-8")
    physical = {part["ref"] for part in case["parts"] if not part.get("external")}
    status = {"state": "needs_inputs" if issues else "deck_ready", "scope": case["scope"],
              "boundary": case["boundary"], "issues": issues, "pins": len(pins),
              "board_parts": len(physical), "board_pins": sum(p[0] in physical for p in pins),
              "assigned_board_pins": sum(p[0] in physical and p[2] is not None for p in pins),
              "assigned_pins": sum(p[2] is not None for p in pins)}
    (out / "status.json").write_text(json.dumps(status, ensure_ascii=False, indent=2), encoding="utf-8")
    if not issues:
        (out / "probes.json").write_text(json.dumps(probes, indent=2), encoding="utf-8")
        for name, content in libraries.items():
            (out / name).write_bytes(content)
        (out / "board.cir").write_text("\n".join(deck) + "\n", encoding="ascii")
    print(status["state"])
    return 2 if issues else 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", type=Path)
    parser.add_argument("output", type=Path, help="new directory for this revision")
    args = parser.parse_args()
    try:
        sys.exit(write_case(args.case, args.output))
    except (ValueError, TypeError, KeyError, OSError, OverflowError) as error:
        sys.exit(f"Invalid case or output: {error}")
