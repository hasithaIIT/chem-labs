"""Small helpers so each O/L practical reads like a lab sheet. See ol_labs.py."""

def V(id, kind, label, **props):
    """A vessel or instrument drawn on the bench. kind: one of BENCH_KINDS in src/labs/ol/draw.ts, e.g. tube, beaker, flask, thermometer, stopwatch, microscope (labs.test.ts checks)."""
    return dict(id=id, kind=kind, label=label, props=props)

def P(question, options, answer):
    """Predict before doing: the student chooses, then sees what really happens."""
    return dict(q=question, options=options, answer=answer)

def R(prompt, value, unit, tol):
    """A reading the student must take from the instrument and type in."""
    return dict(prompt=prompt, value=value, unit=unit, tol=tol)

def X(label, text, why):
    """A wrong choice offered beside the right one. Choosing it counts as a technique mistake."""
    return dict(label=label, text=text, why=why)

def S(title, do, why, see, set=None, pred=None, wrong=None, read=None):
    """One step at the bench: what to do, why, what is seen, and how the bench changes."""
    return dict(title=title, do=do, why=why, see=see, set=set or {}, predict=pred, wrong=wrong or [], read=read)

def Q(q, options, answer, why):
    return dict(q=q, options=options, answer=answer, why=why)

def lab(n, grade, area, title, short, *, aim, demo, zone, goggles, gloves, app, chem, distract, vessels, why, how, learn, steps, quiz):
    return dict(n=n, grade=grade, area=area, title=title, short=short, aim=aim, demo=demo, zone=zone, goggles=goggles, gloves=gloves,
                app=app, chem=chem, distract=distract, vessels=vessels, why=why, how=how, learn=learn, steps=steps, quiz=quiz)
