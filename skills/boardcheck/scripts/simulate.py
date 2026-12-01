"""Run one reviewed case and produce an offline, component-linked signal viewer."""
import argparse
import base64
import csv
import json
import math
import shutil
import struct
import subprocess
import sys
from pathlib import Path

from boardcheck import write_case


def read_raw(path):
    with path.open("rb") as stream:
        header = {}
        names = []
        for line in stream:
            text = line.decode("ascii", errors="replace").strip()
            if text == "Binary:":
                break
            key, sep, value = text.partition(":")
            if sep:
                header[key] = value.strip()
            elif text:
                fields = text.split()
                if fields[0].isdigit():
                    names.append(fields[1].lower())
        else:
            raise ValueError("Expected a binary ngspice raw file")
        count = int(header["No. Points"])
        width = int(header["No. Variables"])
        if (header["Flags"] != "real" or not count or len(names) != width
                or len(set(names)) != width):
            raise ValueError("Expected one real-valued OP or transient plot")
        data = stream.read()
    if len(data) != 8 * count * width:
        raise ValueError("Incomplete or multiple plots in raw file")
    cols = dict(zip(names, zip(*struct.iter_unpack("=" + "d" * width, data))))
    if not all(math.isfinite(v) for series in cols.values() for v in series):
        raise ValueError("Nonfinite solver output")
    return cols


def projections(probes, cols, times, out):
    results = {}
    zeros = (0.,) * len(times)
    with (out / "signals.csv").open("w", newline="", encoding="utf-8") as stream:
        writer = csv.writer(stream)
        writer.writerow(["time_s", "ref", "pin", "node_V", "into_pin_A", "absorbed_total_W"])
        for ref, pins in probes.items():
            volts, amps = {}, {}
            for pin, record in pins.items():
                net = record["net"].lower()
                volts[pin] = zeros if net == "0" else cols[f"v({net})"]
                if record["current"]:
                    amps[pin] = cols[record["current"]]
            power = None
            if len(amps) == len(volts):
                power = [sum(v[i] * amps[p][i] for p, v in volts.items()) for i in range(len(times))]
            results[ref] = {"v": volts, "i": amps, "p": power}
            for p, values in volts.items():
                for i, v in enumerate(values):
                    writer.writerow([times[i], ref, p, v, amps[p][i] if p in amps else "",
                                     power[i] if power is not None else ""])
    return results


def viewer(case, casepath, out, times, results, status):
    views = {}
    for name, filename in case.get("views", {}).items():
        path = (casepath.parent / filename).resolve()
        if not path.is_relative_to(casepath.parent.resolve()):
            raise ValueError("Case views must be local to the case directory")
        mime = {".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg",
                ".svg":"image/svg+xml", ".webp":"image/webp"}[path.suffix.lower()]
        views[name] = f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")
    diagram = base64.b64encode((out / "schematic.svg").read_bytes()).decode("ascii")
    payload = dict(case=case, views=views, times=times, results=results, status=status,
                   schematic="data:image/svg+xml;base64," + diagram)
    html = Path(__file__).with_name("viewer.html").read_text(encoding="utf-8")
    data = json.dumps(payload, ensure_ascii=True, allow_nan=False).replace("<", "\\u003c")
    (out / "report.html").write_text(html.replace("/*CASE_DATA*/null", data), encoding="utf-8")


def simulate(casepath, out, exe):
    blocked = write_case(casepath, out)
    case = json.loads(casepath.read_text(encoding="utf-8-sig"))
    statusfile = out / "status.json"
    status = json.loads(statusfile.read_text(encoding="utf-8"))
    times, results = [], {}
    if not blocked:
        engine = shutil.which(exe)
        try:
            if not engine:
                raise ValueError(f"Simulator unavailable: {exe}")
            command = [str(Path(engine).resolve()), "-n", "-b", "-r", "board.raw", "board.cir"]
            run = subprocess.run(command, cwd=out, capture_output=True, timeout=120)
            log = run.stdout + run.stderr
            (out / "ngspice.log").write_bytes(log)
            if run.returncode or b"simulation(s) aborted" in log.lower():
                raise ValueError("ngspice failed, see ngspice.log")
            cols = read_raw(out / "board.raw")
            times = cols["time"] if case["analysis"] != "op" else [0.]
            if case["analysis"] != "op" and not math.isclose(times[-1], case["analysis"]["stop_s"], rel_tol=1e-7):
                raise ValueError("Transient ended before requested stop time")
            probes = json.loads((out / "probes.json").read_text(encoding="utf-8"))
            results = projections(probes, cols, times, out)
            status.update(state="simulated", samples=len(times), command=command[1:],
                          simulator=Path(engine).name)
        except (ValueError, OSError, KeyError, subprocess.TimeoutExpired) as error:
            status.update(state="simulation_failed", issues=[str(error)])
            times, results = [], {}
        statusfile.write_text(json.dumps(status, ensure_ascii=False, indent=2), encoding="utf-8")
    viewer(case, casepath, out, times, results, status)
    print(status["state"], out / "report.html")
    return 0 if results else 2


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--ngspice", default=shutil.which("ngspice_con") or "ngspice")
    args = parser.parse_args()
    try:
        sys.exit(simulate(args.case, args.output, args.ngspice))
    except (ValueError, KeyError, OSError, TypeError) as error:
        sys.exit(f"Invalid input or output: {error}")
