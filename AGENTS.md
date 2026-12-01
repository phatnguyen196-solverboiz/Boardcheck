# Boardcheck

The installable agent skill lives in skills/boardcheck. Follow its SKILL.md for board analysis. Keep session images and case outputs outside the repository unless they are intentional, reusable examples with redistribution rights. Preserve evidence and open connections across exports.

For changes to case semantics update the reference and the executable together. Run `python -m unittest discover -s tests -v` with ngspice on PATH or set NGSPICE to its executable. All solver cases must run when validating numerical changes. Test the fixture from the documented entry point and open the generated report.
