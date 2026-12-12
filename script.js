'use strict';

/* ==========================================================================
   1. FOLD ENGINE
   ========================================================================== */
const EPS = 1e-7;
const MIN_AREA = 0.5;
const VALLEY = 'valley';
const MOUNTAIN = 'mountain';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

function makeLine(line) {
    const d = sub(line[1], line[0]);
    const len = Math.hypot(d[0], d[1]) || 1;
    const ux = d[0] / len, uy = d[1] / len;
    return { a: line[0], d: [ux, uy], n: [-uy, ux] };
}

const dist = (p, L) => dot(sub(p, L.a), L.n);

function reflect(p, L) {
    const k = 2 * dist(p, L);
    return [p[0] - k * L.n[0], p[1] - k * L.n[1]];
}

function polyArea(pts) {
    let s = 0;
    for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        s += p[0] * q[1] - q[0] * p[1];
    }
    return Math.abs(s) / 2;
}

function polyCentroid(pts) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        const c = p[0] * q[1] - q[0] * p[1];
        a += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c;
    }
    if (Math.abs(a) < EPS) return pts[0] || [100, 100];
    return [cx / (3 * a), cy / (3 * a)];
}

function clipPoly(pts, L, sgn) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        const dp = sgn * dist(p, L), dq = sgn * dist(q, L);
        if (dp >= -EPS) out.push(p);
        if ((dp > EPS && dq < -EPS) || (dp < -EPS && dq > EPS)) {
            const t = dp / (dp - dq);
            out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        }
    }
    return out;
}

function clipSeg(s, L, sgn) {
    const dp = sgn * dist(s[0], L), dq = sgn * dist(s[1], L);
    if (dp >= -EPS && dq >= -EPS) return s;
    if (dp <= EPS && dq <= EPS) return null;
    const denom = dp - dq;
    if (Math.abs(denom) < EPS) return null;
    const t = dp / denom;
    const x = [s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t];
    return dp > 0 ? [s[0], x] : [x, s[1]];
}

function lineSpan(pts, L) {
    let lo = Infinity, hi = -Infinity;
    const take = (p) => { const t = dot(sub(p, L.a), L.d); lo = Math.min(lo, t); hi = Math.max(hi, t); };
    for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        const dp = dist(p, L), dq = dist(q, L);
        if (Math.abs(dp) < 1e-6) take(p);
        if ((dp > 1e-6 && dq < -1e-6) || (dp < -1e-6 && dq > 1e-6)) {
            const denom = dp - dq;
            if (Math.abs(denom) > EPS) {
                const t = dp / denom;
                take([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
            }
        }
    }
    return hi - lo > 1 ? [lo, hi] : null;
}

const pointAt = (L, t) => [L.a[0] + L.d[0] * t, L.a[1] + L.d[1] * t];
const makePoly = (pts, side, marks, creases) => ({ pts, side, marks, creases });

function isEligible(poly, op) {
    if (op.only && !poly.marks.includes(op.only)) return false;
    if (op.except && poly.marks.includes(op.except)) return false;
    return true;
}

function splitFold(state, op) {
    const L = makeLine(op.line);
    const sgn = Math.sign(dist(op.flap, L)) || 1;
    const base = [], flap = [];
    state.polys.forEach((p) => {
        if (!isEligible(p, op)) { base.push(p); return; }
        const bp = clipPoly(p.pts, L, -sgn);
        const fp = clipPoly(p.pts, L, sgn);
        const cr = (s) => p.creases.map((c) => clipSeg(c, L, s)).filter(Boolean);
        if (polyArea(bp) > MIN_AREA) base.push(makePoly(bp, p.side, p.marks, cr(-sgn)));
        if (polyArea(fp) > MIN_AREA) flap.push(makePoly(fp, p.side, p.marks, cr(sgn)));
    });
    return { L, sgn, base, flap };
}

function applyFold(split, op) {
    const { L, base, flap } = split;
    const r = (p) => reflect(p, L);
    const flipped = flap.map((p) => makePoly(
        p.pts.map(r),
        1 - p.side,
        op.mark ? p.marks.concat(op.mark) : p.marks,
        p.creases.map((s) => s.map(r))
    )).reverse();
    return { polys: op.kind === MOUNTAIN ? flipped.concat(base) : base.concat(flipped) };
}

function addCrease(state, op) {
    const L = makeLine(op.line);
    return {
        polys: state.polys.map((p) => {
            if (!isEligible(p, op)) return p;
            const span = lineSpan(p.pts, L);
            if (!span) return p;
            return makePoly(p.pts, p.side, p.marks, p.creases.concat([[pointAt(L, span[0]), pointAt(L, span[1])]]));
        })
    };
}

function flipState(state, axis) {
    const f = (p) => [2 * axis - p[0], p[1]];
    return {
        polys: state.polys.map((p) => makePoly(p.pts.map(f), 1 - p.side, p.marks, p.creases.map((s) => s.map(f)))).reverse()
    };
}

function animateFold(split, op, t) {
    const tt = op.unfold ? 1 - Math.abs(2 * t - 1) : t;
    const k = 1 - Math.cos(Math.PI * tt);
    const { L } = split;
    const move = (p) => { const d = dist(p, L) * k; return [p[0] - d * L.n[0], p[1] - d * L.n[1]]; };
    const shade = 0.4 * (1 - Math.abs(Math.cos(Math.PI * tt)));
    let flap = split.flap.map((p) => {
        const q = makePoly(p.pts.map(move), tt > 0.5 ? 1 - p.side : p.side, p.marks, p.creases.map((s) => s.map(move)));
        q.shade = shade;
        return q;
    });
    if (tt > 0.5) flap = flap.reverse();
    return op.kind === MOUNTAIN ? flap.concat(split.base) : split.base.concat(flap);
}

function animateFlip(state, axis, t) {
    const c = Math.cos(Math.PI * t);
    const f = (p) => [axis + (p[0] - axis) * c, p[1]];
    let polys = state.polys.map((p) => {
        const q = makePoly(p.pts.map(f), t > 0.5 ? 1 - p.side : p.side, p.marks, p.creases.map((s) => s.map(f)));
        q.shade = 0.3 * (1 - Math.abs(c));
        return q;
    });
    if (t > 0.5) polys = polys.reverse();
    return polys;
}

function animateSpin(state, axis, t) {
    const c = Math.cos(2 * Math.PI * t);
    const flipped = c < 0;
    const f = (p) => [axis + (p[0] - axis) * c, p[1]];
    let polys = state.polys.map((p) => {
        const q = makePoly(p.pts.map(f), flipped ? 1 - p.side : p.side, p.marks, p.creases.map((s) => s.map(f)));
        q.shade = 0.25 * (1 - Math.abs(c));
        return q;
    });
    if (flipped) polys = polys.reverse();
    return polys;
}

function guideFor(state, op) {
    const split = splitFold(state, op);
    const { L } = split;
    let lo = Infinity, hi = -Infinity;
    state.polys.forEach((p) => {
        if (!isEligible(p, op)) return;
        const span = lineSpan(p.pts, L);
        if (span) { lo = Math.min(lo, span[0]); hi = Math.max(hi, span[1]); }
    });
    if (!isFinite(lo)) return null;

    let ax = 0, ay = 0, aw = 0;
    split.flap.forEach((p) => {
        const w = polyArea(p.pts), c = polyCentroid(p.pts);
        ax += c[0] * w; ay += c[1] * w; aw += w;
    });
    const c1 = aw ? [ax / aw, ay / aw] : pointAt(L, (lo + hi) / 2);
    return { type: 'fold', kind: op.kind, seg: [pointAt(L, lo), pointAt(L, hi)], c1, c2: reflect(c1, L), d: L.d };
}

function buildModel(model) {
    let state = { polys: [makePoly(model.shape.map((p) => p.slice()), 0, [], [])] };
    model.initial = state;
    model.stepData = model.steps.map((step) => {
        const before = state;
        const ops = [], guides = [];
        step.ops.forEach((op) => {
            const start = state;
            let split = null, after = start;
            if (op.type === 'fold') {
                split = splitFold(start, op);
                after = op.unfold ? addCrease(start, op) : applyFold(split, op);
                const g = guideFor(before, op);
                if (g) { g.unfold = !!op.unfold; guides.push(g); }
            } else if (op.type === 'flip') {
                after = flipState(start, op.axis);
                guides.push({ type: 'flip', axis: op.axis });
            }
            ops.push({ op, before: start, split, after });
            state = after;
        });
        if (step.ops.length === 0) {
            const axis = model.view[0] + model.view[2] / 2;
            guides.push({ type: 'flip', axis });
        }
        return { before, after: state, ops, guides };
    });
    return model;
}

/* ==========================================================================
   2. MODELS (3 levels x 3 folds)
   ========================================================================== */
const valley = (a, b, flap, extra) => Object.assign({ type: 'fold', line: [a, b], flap, kind: VALLEY }, extra);
const mountain = (a, b, flap, extra) => Object.assign({ type: 'fold', line: [a, b], flap, kind: MOUNTAIN }, extra);
const crease = (a, b, flap, extra) => Object.assign({ type: 'fold', line: [a, b], flap, kind: VALLEY, unfold: true }, extra);
const flip = (axis) => ({ type: 'flip', axis: axis === undefined ? 100 : axis });

const SQUARE = [[0, 0], [200, 0], [200, 200], [0, 200]];
const DIAMOND = [[100, 0], [200, 100], [100, 200], [0, 100]];

const blintzOf = (lo, hi) => {
    const m = (lo + hi) / 2;
    return [
        valley([lo, m], [m, lo], [lo + 10, lo + 10]),
        valley([m, lo], [hi, m], [hi - 10, lo + 10]),
        valley([hi, m], [m, hi], [hi - 10, hi - 10]),
        valley([m, hi], [lo, m], [lo + 10, hi - 10])
    ];
};

const diamondBlintz = (lo, hi) => {
    const m = (lo + hi) / 2;
    return [
        valley([0, lo], [200, lo], [m, lo - 25]),
        valley([0, hi], [200, hi], [m, hi + 25]),
        valley([lo, 0], [lo, 200], [lo - 25, m]),
        valley([hi, 0], [hi, 200], [hi + 25, m])
    ];
};

const LEVELS = [
    {
        id: 'beginner', name: 'Beginner', color: 'var(--beginner)',
        blurb: 'Short, forgiving folds that need only straight edges and corners. Great for getting started.',
        range: '4 to 5 steps'
    },
    {
        id: 'intermediate', name: 'Intermediate', color: 'var(--intermediate)',
        blurb: 'Layered folds, flipping the paper over, and creases you make and unfold.',
        range: '6 to 7 steps'
    },
    {
        id: 'expert', name: 'Expert', color: 'var(--expert)',
        blurb: 'Precise angles, repeated corner folds, and shaped details.',
        range: '5 to 6 steps'
    }
];

const MODELS = [
    {
        id: 'fox', level: 'beginner', name: 'Fox Face',
        blurb: 'A triangle, two ears and a nose. Quick to fold and easy to decorate.',
        paper: 'One 15 cm square, coloured side up', time: '3 min',
        front: '#f97316', back: '#fff7ed', edge: '#9a3412',
        shape: DIAMOND, view: [-20, -20, 240, 240],
        finish: 'Your fox is finished. Draw eyes with a pen and give it a little nose.',
        steps: [
            {
                title: 'Fold into a triangle',
                text: 'Turn the square so it looks like a diamond, coloured side up. Fold the top corner down to meet the bottom corner and press the crease flat.',
                tip: 'Match the corners before pressing so both sides line up cleanly.',
                ops: [valley([0, 100], [200, 100], [100, 50])],
                dots: [[100, 200]]
            },
            {
                title: 'Fold the left ear',
                text: 'Fold the left corner up and in along the dashed line to form the left ear.',
                ops: [valley([70, 100], [50, 150], [20, 110])]
            },
            {
                title: 'Fold the right ear',
                text: 'Do the same on the right so both ears match.',
                ops: [valley([130, 100], [150, 150], [180, 110])]
            },
            {
                title: 'Fold up the nose',
                text: 'Fold the bottom tip up along the dashed line to shape the nose.',
                tip: 'A smaller fold gives a pointier nose.',
                ops: [valley([0, 170], [200, 170], [100, 190])]
            },
            {
                title: 'Turn over and finish',
                text: 'Flip the fox over from left to right and draw eyes and whiskers.',
                ops: [flip(100)]
            }
        ]
    },
    {
        id: 'kite', level: 'beginner', name: 'Diamond Kite',
        blurb: 'Fold two edges onto a diagonal to create a classic kite.',
        paper: 'One 15 cm square, coloured side up', time: '3 min',
        front: '#38bdf8', back: '#fef3c7', edge: '#075985',
        shape: SQUARE, view: [-20, -20, 240, 240],
        finish: 'Attach a ribbon to the bottom corner for a tail.',
        steps: [
            {
                title: 'Fold the top edge to the diagonal',
                text: 'Fold the top edge down so it meets the diagonal dotted line starting from the top-left corner.',
                tip: 'Line up the edge along its full length before creasing.',
                ops: [valley([0, 0], [200, 82.84], [150, 10])],
                refs: [[[0, 0], [200, 200]]]
            },
            {
                title: 'Fold the left edge to the diagonal',
                text: 'Bring the left edge across to the same diagonal line.',
                ops: [valley([0, 0], [82.84, 200], [10, 150])],
                refs: [[[0, 0], [200, 200]]]
            },
            {
                title: 'Fold up the tail tip',
                text: 'Fold the bottom-right corner up slightly to form a neat tail point.',
                ops: [valley([200, 150], [150, 200], [195, 195])]
            },
            {
                title: 'Turn over',
                text: 'Flip the kite over so the smooth front faces up.',
                ops: [flip(100)]
            }
        ]
    },
    {
        id: 'envelope', level: 'beginner', name: 'Letter Envelope',
        blurb: 'Four corners folded to the centre make a pocket envelope.',
        paper: 'One 15 cm square, turned like a diamond', time: '4 min',
        front: '#f472b6', back: '#fff1f2', edge: '#9d174d',
        shape: DIAMOND, view: [-20, -20, 240, 240],
        finish: 'Slip a small note inside and tuck the top tip in to close.',
        steps: [
            {
                title: 'Fold the bottom corner to the centre',
                text: 'Fold the bottom corner up so its tip reaches the centre marker.',
                ops: [valley([0, 150], [200, 150], [100, 180])],
                dots: [[100, 100]]
            },
            {
                title: 'Fold in the left corner',
                text: 'Fold the left corner inward so its tip meets the centre.',
                ops: [valley([50, 0], [50, 200], [20, 100])],
                dots: [[100, 100]]
            },
            {
                title: 'Fold in the right corner',
                text: 'Fold the right corner inward to meet the centre.',
                ops: [valley([150, 0], [150, 200], [180, 100])],
                dots: [[100, 100]]
            },
            {
                title: 'Close the top flap',
                text: 'Fold the top corner down to close the envelope.',
                ops: [valley([0, 50], [200, 50], [100, 20])],
                dots: [[100, 100]]
            }
        ]
    },
    {
        id: 'hat', level: 'intermediate', name: 'Paper Hat',
        blurb: 'Fold a rectangle into a classic hat with turned-up brims.',
        paper: 'One A4 sheet cut to 20 x 26 cm', time: '6 min',
        front: '#f59e0b', back: '#fef3c7', edge: '#92400e',
        shape: [[0, 0], [200, 0], [200, 260], [0, 260]], view: [-20, -20, 240, 300],
        finish: 'Open the bottom and gently shape the crown.',
        steps: [
            {
                title: 'Fold the sheet in half',
                text: 'Fold the top edge down to the bottom edge to make a horizontal double layer.',
                ops: [valley([0, 130], [200, 130], [100, 50], { mark: 'a' })]
            },
            {
                title: 'Fold in the top corners',
                text: 'Fold both top corners down so they meet at the bottom centre.',
                ops: [
                    valley([100, 130], [0, 230], [10, 140]),
                    valley([100, 130], [200, 230], [190, 140])
                ],
                dots: [[100, 230]]
            },
            {
                title: 'Fold up the front brim',
                text: 'Fold the front bottom strip up along the dashed line.',
                ops: [valley([0, 230], [200, 230], [100, 250], { only: 'a' })]
            },
            {
                title: 'Turn the hat over',
                text: 'Flip the model from left to right to reach the back brim.',
                ops: [flip(100)]
            },
            {
                title: 'Fold up the back brim',
                text: 'Fold the remaining bottom strip up to match the front brim.',
                ops: [valley([0, 230], [200, 230], [100, 250], { except: 'a' })]
            },
            {
                title: 'Open the hat',
                text: 'Pull the bottom opening apart gently so the hat opens.',
                ops: []
            }
        ]
    },
    {
        id: 'plane', level: 'intermediate', name: 'Dart Paper Plane',
        blurb: 'A centre crease, symmetrical nose folds, and angled wings.',
        paper: 'One A4 sheet cut to 20 x 30 cm', time: '5 min',
        front: '#3b82f6', back: '#dbeafe', edge: '#1e3a8a',
        shape: [[0, 0], [200, 0], [200, 300], [0, 300]], view: [-40, -20, 280, 340],
        finish: 'Hold beneath the fuselage and launch with a smooth, gentle toss.',
        steps: [
            {
                title: 'Crease the centre line',
                text: 'Fold lengthways, press the crease, and unfold to mark the centre line.',
                ops: [crease([100, 0], [100, 300], [50, 150])]
            },
            {
                title: 'Fold in the top corners',
                text: 'Fold both top corners to the centre crease to form a sharp nose.',
                ops: [
                    valley([100, 0], [0, 100], [10, 10]),
                    valley([100, 0], [200, 100], [190, 10])
                ]
            },
            {
                title: 'Fold slanted edges in',
                text: 'Fold both slanted edges inward toward the centre line.',
                ops: [
                    valley([100, 0], [-24.26, 300], [20, 150]),
                    valley([100, 0], [224.26, 300], [180, 150])
                ]
            },
            {
                title: 'Mountain-fold in half',
                text: 'Fold the glider in half away from you along the centre line.',
                ops: [mountain([100, 0], [100, 300], [20, 200], { mark: 'b' })]
            },
            {
                title: 'Fold down the first wing',
                text: 'Fold the visible wing down along the dashed line.',
                ops: [valley([150, 0], [150, 300], [180, 200], { except: 'b' })]
            },
            {
                title: 'Turn over',
                text: 'Flip the glider over to fold the opposite wing.',
                ops: [flip(150)]
            },
            {
                title: 'Fold down the second wing',
                text: 'Fold the second wing down to match and flare wings slightly.',
                ops: [valley([150, 0], [150, 300], [120, 200], { only: 'b' })]
            }
        ]
    },
    {
        id: 'teller', level: 'intermediate', name: 'Fortune Teller',
        blurb: 'Two rounds of corner folds plus cross creases create a classic game.',
        paper: 'One 15 cm square, coloured side up', time: '6 min',
        front: '#a855f7', back: '#f3e8ff', edge: '#6b21a8',
        shape: SQUARE, view: [-20, -20, 240, 240],
        finish: 'Add numbers, colours, and fortunes inside each flap.',
        steps: [
            {
                title: 'Fold four corners to centre',
                text: 'Bring all four corners into the centre of the square.',
                ops: blintzOf(0, 200),
                dots: [[100, 100]]
            },
            {
                title: 'Turn over',
                text: 'Flip the diamond over so the folded flaps face down.',
                ops: [flip(100)]
            },
            {
                title: 'Fold corners to centre again',
                text: 'Fold the four corners to the centre once more.',
                ops: diamondBlintz(50, 150),
                dots: [[100, 100]]
            },
            {
                title: 'Crease horizontally and vertically',
                text: 'Fold in half both ways and unfold to form soft hinge creases.',
                ops: [
                    crease([0, 100], [200, 100], [100, 60]),
                    crease([100, 0], [100, 200], [60, 100])
                ]
            },
            {
                title: 'Turn over once more',
                text: 'Flip the square over to reveal the four corner flaps.',
                ops: [flip(100)]
            },
            {
                title: 'Ready to pinch',
                text: 'Slide fingers under the four flaps and press inward to open.',
                ops: []
            }
        ]
    },
    {
        id: 'swan', level: 'expert', name: 'Swan',
        blurb: 'A kite base folded in half with angled neck and head folds.',
        paper: 'One 15 cm square, white side up', time: '10 min',
        front: '#f8fafc', back: '#38bdf8', edge: '#0c4a6e',
        shape: DIAMOND, view: [-20, -20, 240, 240],
        finish: 'Lift the neck gently and spread the wings slightly.',
        steps: [
            {
                title: 'Fold kite base',
                text: 'Fold the lower-left and lower-right edges in to the vertical centre line.',
                ops: [
                    valley([100, 200], [23.46, 15.22], [20, 100]),
                    valley([100, 200], [176.54, 15.22], [180, 100])
                ],
                refs: [[[100, 0], [100, 200]]]
            },
            {
                title: 'Mountain-fold in half',
                text: 'Fold the kite in half away from you along the centre line.',
                ops: [mountain([100, 0], [100, 200], [60, 100], { mark: 'b' })]
            },
            {
                title: 'Raise the neck',
                text: 'Fold the long point upward along the dashed line to form the neck.',
                tip: 'Crease firmly first, then tuck between the layers if desired.',
                ops: [valley([100, 135], [131.1, 125], [110, 180])]
            },
            {
                title: 'Bend the head',
                text: 'Fold the tip forward along the dashed line to shape the head.',
                ops: [valley([68, 100], [92, 78], [64, 84])]
            },
            {
                title: 'Shape the swan',
                text: 'Gently open the body layers slightly so the swan stands.',
                ops: []
            }
        ]
    },
    {
        id: 'lily', level: 'expert', name: 'Water Lily',
        blurb: 'Three rounds of corner folds create a layered petal base.',
        paper: 'One 15 cm square, coloured side up', time: '10 min',
        front: '#ec4899', back: '#fce7f3', edge: '#831843',
        shape: SQUARE, view: [-20, -20, 240, 240],
        finish: 'Pull the hidden corner flaps upward to bloom the petals.',
        steps: [
            {
                title: 'First corner fold',
                text: 'Fold all four corners into the centre of the square.',
                ops: blintzOf(0, 200),
                dots: [[100, 100]]
            },
            {
                title: 'Turn over',
                text: 'Flip the paper over so the flaps face down.',
                ops: [flip(100)]
            },
            {
                title: 'Second corner fold',
                text: 'Fold the four corners to the centre again.',
                ops: diamondBlintz(50, 150),
                dots: [[100, 100]]
            },
            {
                title: 'Turn over again',
                text: 'Flip the small square over.',
                ops: [flip(100)]
            },
            {
                title: 'Third corner fold',
                text: 'Fold the four corners in once more and press creases crisply.',
                ops: blintzOf(50, 150),
                dots: [[100, 100]]
            },
            {
                title: 'Open petals',
                text: 'Flip over and gently lift the tucked flaps outward to form petals.',
                ops: []
            }
        ]
    },
    {
        id: 'fish', level: 'expert', name: 'Tropical Fish',
        blurb: 'A sideways kite base with angled fins, tail flick, and rounded head.',
        paper: 'One 15 cm square, coloured side up', time: '8 min',
        front: '#14b8a6', back: '#ccfbf1', edge: '#115e59',
        shape: DIAMOND, view: [-20, -20, 240, 240],
        finish: 'Draw an eye near the rounded head and angle the tail.',
        steps: [
            {
                title: 'Fold sideways kite base',
                text: 'Fold the right-hand edges in to the horizontal centre line.',
                ops: [
                    valley([200, 100], [15.2, 23.5], [100, 20]),
                    valley([200, 100], [15.2, 176.5], [100, 180])
                ],
                refs: [[[0, 100], [200, 100]]]
            },
            {
                title: 'Fold the fins',
                text: 'Fold the top and bottom points inward along the dashed lines.',
                ops: [
                    valley([30, 70], [100, 58.6], [58, 50]),
                    valley([30, 130], [100, 141.4], [58, 150])
                ]
            },
            {
                title: 'Angle the tail',
                text: 'Fold the narrow right tip down along the dashed line.',
                ops: [valley([170, 100], [190, 120], [195, 90])]
            },
            {
                title: 'Round the head',
                text: 'Fold the left tip in slightly to soften the nose.',
                ops: [valley([22, 0], [22, 200], [5, 100])]
            },
            {
                title: 'Turn over and decorate',
                text: 'Flip over and add eye and scale details.',
                ops: [flip(100)]
            }
        ]
    }
];

const LEVEL_BY_ID = Object.fromEntries(LEVELS.map((l) => [l.id, l]));
const MODEL_BY_ID = Object.fromEntries(MODELS.map((m) => [m.id, m]));
MODELS.forEach(buildModel);

/* ==========================================================================
   3. RENDERER
   ========================================================================== */
const f2 = (n) => Number(n).toFixed(2);
const pts2str = (pts) => pts.map((p) => f2(p[0]) + ',' + f2(p[1])).join(' ');
const VALLEY_COLOR = '#dc2626';
const MOUNTAIN_COLOR = '#2563eb';
const MARK_COLOR = '#16a34a';

function polyToSVG(p, model) {
    const fill = p.side === 0 ? model.front : model.back;
    const pts = pts2str(p.pts);
    let s = `<polygon points="${pts}" fill="${fill}" stroke="${model.edge}" stroke-width="1.5" stroke-linejoin="round"/>`;
    p.creases.forEach((c) => {
        s += `<line x1="${f2(c[0][0])}" y1="${f2(c[0][1])}" x2="${f2(c[1][0])}" y2="${f2(c[1][1])}" stroke="${model.edge}" stroke-opacity=".5" stroke-width="1"/>`;
    });
    if (p.shade && p.shade > 0.01) {
        s += `<polygon points="${pts}" fill="#000" fill-opacity="${p.shade.toFixed(3)}"/>`;
    }
    return s;
}

const drawPolys = (model, polys) => polys.map((p) => polyToSVG(p, model)).join('');

function makeDefs(uid) {
    return `
    <defs>
        <filter id="shadow-${uid}" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="3" stdDeviation="3.5" flood-color="#000" flood-opacity=".24"/>
        </filter>
        <marker id="arrow-valley-${uid}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="${VALLEY_COLOR}"/>
        </marker>
        <marker id="arrow-mountain-${uid}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="${MOUNTAIN_COLOR}"/>
        </marker>
    </defs>`;
}

function guidesSVG(step, sd, view, uid) {
    let s = '';
    (step.refs || []).forEach((r) => {
        s += `<line x1="${r[0][0]}" y1="${r[0][1]}" x2="${r[1][0]}" y2="${r[1][1]}" stroke="#475569" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round" opacity=".8"/>`;
    });
    (step.dots || []).forEach((d) => {
        s += `<circle cx="${d[0]}" cy="${d[1]}" r="7" fill="none" stroke="${MARK_COLOR}" stroke-width="3"/><circle cx="${d[0]}" cy="${d[1]}" r="2" fill="${MARK_COLOR}"/>`;
    });
    sd.guides.forEach((g) => {
        if (g.type === 'flip') {
            const y = view[1] + 16, x0 = g.axis - 46, x1 = g.axis + 46;
            s += `<path d="M${x0},${y + 14} Q${g.axis},${y - 18} ${x1},${y + 14}" fill="none" stroke="${MOUNTAIN_COLOR}" stroke-width="3.5" stroke-linecap="round" marker-end="url(#arrow-mountain-${uid})"/>`;
            s += `<line x1="${g.axis}" y1="${view[1] + 34}" x2="${g.axis}" y2="${view[1] + view[3] - 8}" stroke="${MOUNTAIN_COLOR}" stroke-width="1.5" stroke-dasharray="3 6" opacity=".5"/>`;
            return;
        }
        const col = g.kind === MOUNTAIN ? MOUNTAIN_COLOR : VALLEY_COLOR;
        const dash = g.kind === MOUNTAIN ? '12 4 2 4' : '7 5';
        s += `<line x1="${f2(g.seg[0][0])}" y1="${f2(g.seg[0][1])}" x2="${f2(g.seg[1][0])}" y2="${f2(g.seg[1][1])}" stroke="${col}" stroke-width="2.6" stroke-dasharray="${dash}" stroke-linecap="round"/>`;
        const dx = g.c2[0] - g.c1[0], dy = g.c2[1] - g.c1[1];
        const len = Math.hypot(dx, dy);
        if (len > 14) {
            const mx = (g.c1[0] + g.c2[0]) / 2 + g.d[0] * len * 0.3;
            const my = (g.c1[1] + g.c2[1]) / 2 + g.d[1] * len * 0.3;
            const sx = g.c1[0] + dx * 0.12, sy = g.c1[1] + dy * 0.12;
            const ex = g.c2[0] - dx * 0.12, ey = g.c2[1] - dy * 0.12;
            s += `<path d="M${f2(sx)},${f2(sy)} Q${f2(mx)},${f2(my)} ${f2(ex)},${f2(ey)}" fill="none" stroke="${col}" stroke-width="3.2" stroke-linecap="round" marker-end="url(#arrow-${g.kind}-${uid})"${g.unfold ? ' stroke-dasharray="1 7"' : ''}/>`;
        }
    });
    return s;
}

function decorSVG(model) {
    const ink = model.edge || '#1D2229';
    if (model.id === 'fox') {
        return `<g stroke="${ink}" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="84" cy="142" r="3.5" fill="${ink}"/>
            <circle cx="116" cy="142" r="3.5" fill="${ink}"/>
            <polygon points="94,160 106,160 100,167" fill="${ink}"/>
            <line x1="66" y1="152" x2="80" y2="154" stroke-width="1.8"/>
            <line x1="65" y1="159" x2="79" y2="159" stroke-width="1.8"/>
            <line x1="134" y1="152" x2="120" y2="154" stroke-width="1.8"/>
            <line x1="135" y1="159" x2="121" y2="159" stroke-width="1.8"/>
        </g>`;
    }
    if (model.id === 'fish') {
        return `<g stroke="${ink}" fill="none" stroke-linecap="round">
            <circle cx="154" cy="94" r="3.5" fill="${ink}"/>
            <path d="M134,84 Q126,100 134,116" stroke-width="2"/>
            <path d="M110,90 Q102,96 110,102" stroke-width="1.8"/>
            <path d="M110,104 Q102,110 110,116" stroke-width="1.8"/>
            <path d="M90,96 Q82,102 90,108" stroke-width="1.8"/>
        </g>`;
    }
    if (model.id === 'teller') {
        return `<g>
            <circle cx="75" cy="75" r="7" fill="#FF5A4E"/>
            <circle cx="125" cy="75" r="7" fill="#2596FF"/>
            <circle cx="75" cy="125" r="7" fill="#10B981"/>
            <circle cx="125" cy="125" r="7" fill="#F59E0B"/>
        </g>`;
    }
    if (model.id === 'kite') {
        return `<g stroke="${ink}" fill="none" stroke-linecap="round" stroke-opacity="0.45">
            <line x1="25" y1="25" x2="175" y2="175" stroke-width="1.6" stroke-dasharray="4 4"/>
            <line x1="65" y1="135" x2="135" y2="65" stroke-width="1.6" stroke-dasharray="4 4"/>
        </g>`;
    }
    return '';
}

function renderStepSVG(model, si, T) {
    const step = model.steps[si];
    const sd = model.stepData[si];
    const n = sd.ops.length;
    const isFinalStep = si === model.steps.length - 1;
    const uid = `${model.id}-${si}`;
    let body, guides = '', decor = '';
    if (n === 0) {
        if (T <= 0.0005) {
            body = drawPolys(model, sd.after.polys);
            guides = guidesSVG(step, sd, model.view, uid);
            if (isFinalStep) decor = decorSVG(model);
        } else if (T >= 0.9995) {
            body = drawPolys(model, sd.after.polys);
            if (isFinalStep) decor = decorSVG(model);
        } else {
            const axis = model.view[0] + model.view[2] / 2;
            body = drawPolys(model, animateSpin(sd.after, axis, T));
        }
    } else if (T >= 0.9995) {
        body = drawPolys(model, sd.after.polys);
        if (isFinalStep) decor = decorSVG(model);
    } else if (T <= 0.0005) {
        body = drawPolys(model, sd.before.polys);
        guides = guidesSVG(step, sd, model.view, uid);
    } else {
        const i = Math.min(n - 1, Math.floor(T * n));
        const t = T * n - i;
        const o = sd.ops[i];
        let polys = o.before.polys;
        if (o.op.type === 'fold') polys = animateFold(o.split, o.op, t);
        else if (o.op.type === 'flip') polys = animateFlip(o.before, o.op.axis, t);
        body = drawPolys(model, polys);
    }
    return `<svg viewBox="${model.view.join(' ')}" role="img" aria-label="${model.name}, step ${si + 1}: ${step.title}">${makeDefs(uid)}<g filter="url(#shadow-${uid})">${body}${decor}</g>${guides}</svg>`;
}

function renderThumbSVG(model, polys, withDecor) {
    return `<svg viewBox="${model.view.join(' ')}" aria-hidden="true">${drawPolys(model, polys)}${withDecor ? decorSVG(model) : ''}</svg>`;
}

const finalPolys = (model) => model.stepData[model.stepData.length - 1].after.polys;

function legendLine(kind) {
    if (kind === 'valley') return `<svg width="38" height="10" aria-hidden="true"><line x1="2" y1="5" x2="36" y2="5" stroke="${VALLEY_COLOR}" stroke-width="3" stroke-dasharray="7 5" stroke-linecap="round"/></svg>`;
    if (kind === 'mountain') return `<svg width="38" height="10" aria-hidden="true"><line x1="2" y1="5" x2="36" y2="5" stroke="${MOUNTAIN_COLOR}" stroke-width="3" stroke-dasharray="12 4 2 4" stroke-linecap="round"/></svg>`;
    if (kind === 'unfold') return `<svg width="38" height="10" aria-hidden="true"><line x1="2" y1="5" x2="36" y2="5" stroke="${VALLEY_COLOR}" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/></svg>`;
    return `<svg width="38" height="10" aria-hidden="true"><path d="M3,8 Q19,-4 35,8" fill="none" stroke="${MOUNTAIN_COLOR}" stroke-width="2.5" stroke-linecap="round"/></svg>`;
}

function chipsFor(step) {
    const kinds = [];
    step.ops.forEach((op) => {
        let k = null;
        if (op.type === 'flip') k = 'flip';
        else if (op.unfold) k = 'unfold';
        else if (op.kind === MOUNTAIN) k = 'mountain';
        else k = 'valley';
        if (!kinds.includes(k)) kinds.push(k);
    });
    const label = {
        valley: ['Valley fold', 'Fold toward you so the crease sinks like a valley.'],
        mountain: ['Mountain fold', 'Fold away from you so the crease points up like a ridge.'],
        unfold: ['Fold and unfold', 'Crease firmly, then open the paper back up.'],
        flip: ['Turn over', 'Flip the paper over from left to right.']
    };
    return kinds.map((k) => `<div class="chip">${legendLine(k)}<span><b>${label[k][0]}.</b> ${label[k][1]}</span></div>`).join('');
}

/* ==========================================================================
   4. UI & STATE NAVIGATION
   ========================================================================== */
const app = document.getElementById('app');
let currentView = { mode: 'levels' };
let G = null;

function setActiveNav(levelId) {
    document.querySelectorAll('.topnav button.nav-pill').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.level === levelId);
    });
}

function modelsOf(levelId) {
    return MODELS.filter((m) => m.level === levelId);
}

function showLevels() {
    stopPlay();
    currentView = { mode: 'levels' };
    setActiveNav(null);
    document.title = 'Foldology Studio — Interactive 2D Origami Guide';
    app.innerHTML = `
        <div class="hero-banner">
            <div>
                <h1 class="page-title">Pick your folding level</h1>
                <p class="page-sub">Interactive 2D origami steps you can play, pause, scrub, and jump through at your own pace.</p>
            </div>
            <button type="button" class="btn primary" id="browseAllBtn">Browse all 9 folds &rarr;</button>
        </div>
        <div class="grid-3">
            ${LEVELS.map((l) => {
                const ms = modelsOf(l.id);
                return `
                <button type="button" class="card" data-open-level="${l.id}" style="--accent:${l.color}">
                    <span class="pill">${l.name}</span>
                    <h2>${l.name} folds</h2>
                    <p>${l.blurb}</p>
                    <div class="thumb-row">${ms.map((m) => `<div class="mini">${renderThumbSVG(m, finalPolys(m), true)}</div>`).join('')}</div>
                    <div class="meta"><span>${ms.length} folds</span><span>${l.range}</span></div>
                    <span class="cta">See the folds &rarr;</span>
                </button>`;
            }).join('')}
        </div>`;

    document.getElementById('browseAllBtn').addEventListener('click', showAllFolds);
    app.querySelectorAll('[data-open-level]').forEach((card) => {
        card.addEventListener('click', () => showModels(card.dataset.openLevel));
    });
}

function showAllFolds() {
    stopPlay();
    currentView = { mode: 'all' };
    setActiveNav('all');
    document.title = 'All Folds — Foldology Studio';
    app.innerHTML = `
        <button type="button" class="crumb" id="backToLevels">&larr; All levels</button>
        <h1 class="page-title">All 9 folds</h1>
        <p class="page-sub">Choose any origami model below to open the interactive step-by-step folding studio.</p>
        <div class="grid-3">
            ${MODELS.map((m) => {
                const level = LEVEL_BY_ID[m.level];
                return `
                <button type="button" class="card" data-open-fold="${m.id}" style="--accent:${level.color}">
                    <span class="pill">${level.name}</span>
                    <div class="mini big">${renderThumbSVG(m, finalPolys(m), true)}</div>
                    <h3>${m.name}</h3>
                    <p>${m.blurb}</p>
                    <div class="meta"><span>${m.steps.length} steps</span><span>${m.time}</span></div>
                    <span class="cta">Start folding &rarr;</span>
                </button>`;
            }).join('')}
        </div>`;

    document.getElementById('backToLevels').addEventListener('click', showLevels);
    app.querySelectorAll('[data-open-fold]').forEach((card) => {
        card.addEventListener('click', () => showGuide(card.dataset.openFold, 0));
    });
}

function showModels(levelId) {
    stopPlay();
    const level = LEVEL_BY_ID[levelId];
    if (!level) { showLevels(); return; }
    currentView = { mode: 'level', levelId };
    setActiveNav(levelId);
    document.title = `${level.name} Folds — Foldology Studio`;
    app.innerHTML = `
        <button type="button" class="crumb" id="backToLevels">&larr; All levels</button>
        <h1 class="page-title">${level.name} folds</h1>
        <p class="page-sub">${level.blurb}</p>
        <div class="grid-3">
            ${modelsOf(levelId).map((m) => `
                <button type="button" class="card" data-open-fold="${m.id}" style="--accent:${level.color}">
                    <div class="mini big">${renderThumbSVG(m, finalPolys(m), true)}</div>
                    <h3>${m.name}</h3>
                    <p>${m.blurb}</p>
                    <div class="meta"><span>${m.steps.length} steps</span><span>${m.time}</span></div>
                    <span class="cta">Start folding &rarr;</span>
                </button>`).join('')}
        </div>`;

    document.getElementById('backToLevels').addEventListener('click', showLevels);
    app.querySelectorAll('[data-open-fold]').forEach((card) => {
        card.addEventListener('click', () => showGuide(card.dataset.openFold, 0));
    });
}

function showGuide(id, stepIdx) {
    stopPlay();
    const model = MODEL_BY_ID[id];
    if (!model) { showLevels(); return; }
    const level = LEVEL_BY_ID[model.level];
    currentView = { mode: 'guide', id };
    setActiveNav(model.level);
    document.title = `${model.name} — Foldology Studio`;
    const clampedStep = Math.max(0, Math.min(Number(stepIdx) || 0, model.steps.length - 1));
    G = { model, level, step: clampedStep, T: 0, playing: false, raf: 0, done: false };

    app.innerHTML = `
        <section class="guide" style="--accent:${level.color}">
            <div class="guide-top">
                <button type="button" class="crumb" id="backToLevel">&larr; ${level.name} folds</button>
                <div class="progress" role="progressbar" aria-label="Progress through the fold" aria-valuemin="0" aria-valuemax="100"><div id="bar"></div></div>
            </div>
            <div class="guide-grid">
                <div>
                    <div class="stage" id="stage"></div>
                    <div class="controls">
                        <button class="btn primary" id="playBtn" type="button">&#9654; Play fold</button>
                        <button class="btn" id="resetBtn" type="button">&#8634; Reset</button>
                        <label class="scrub"><span><span id="scrubTitle">Fold progress</span> <b id="pct">0%</b></span>
                            <input id="scrub" type="range" min="0" max="100" value="0" aria-label="Fold progress">
                        </label>
                    </div>
                    <div class="thumbs" id="thumbs" role="tablist" aria-label="Steps"></div>
                </div>
                <aside class="panel" id="panel" aria-live="polite"></aside>
            </div>
        </section>`;

    document.getElementById('backToLevel').addEventListener('click', () => showModels(level.id));
    document.getElementById('playBtn').addEventListener('click', togglePlay);
    document.getElementById('resetBtn').addEventListener('click', () => {
        stopPlay();
        G.done = false;
        G.T = 0;
        updateGuide();
    });
    document.getElementById('scrub').addEventListener('input', (e) => {
        stopPlay();
        G.done = false;
        G.T = Number(e.target.value) / 100;
        drawStage();
    });
    updateGuide();
}

function goStep(i) {
    if (!G) return;
    stopPlay();
    const n = G.model.steps.length;
    G.done = false;
    G.step = Math.max(0, Math.min(i, n - 1));
    G.T = 0;
    updateGuide();
}

function finishGuide() {
    if (!G) return;
    stopPlay();
    G.done = true;
    G.step = G.model.steps.length - 1;
    G.T = 1;
    updateGuide();
}

function drawStage() {
    const stage = document.getElementById('stage');
    if (!stage || !G) return;
    stage.innerHTML = renderStepSVG(G.model, G.step, G.T);
    const pct = Math.round(G.T * 100);
    const scrub = document.getElementById('scrub');
    if (scrub) scrub.value = String(pct);
    const label = document.getElementById('pct');
    if (label) label.textContent = pct + '%';
}

function updateGuide() {
    if (!G) return;
    const { model, level, step, done } = G;
    const s = model.steps[step];
    const n = model.steps.length;
    const hasOps = s.ops.length > 0;

    drawStage();
    const scrub = document.getElementById('scrub');
    const scrubTitle = document.getElementById('scrubTitle');
    const playBtn = document.getElementById('playBtn');
    const resetBtn = document.getElementById('resetBtn');
    const bar = document.getElementById('bar');
    const prog = document.querySelector('.progress');

    if (scrub) {
        scrub.disabled = false;
        scrub.setAttribute('aria-label', hasOps ? 'Fold progress' : 'Rotation');
    }
    if (scrubTitle) {
        scrubTitle.textContent = hasOps ? 'Fold progress' : 'Rotation';
    }
    if (playBtn) {
        playBtn.disabled = false;
        playBtn.innerHTML = hasOps ? '&#9654; Play fold' : '&#9654; Rotate fold';
    }
    if (resetBtn) resetBtn.disabled = false;

    const pctDone = Math.round(((done ? n : step) / n) * 100);
    if (bar) bar.style.width = pctDone + '%';
    if (prog) prog.setAttribute('aria-valuenow', String(pctDone));

    const startThumb = `
        <button class="thumb ${step === 0 && !done ? 'active' : ''}" type="button" data-i="0" aria-label="Go to step 1">
            <div class="mini">${renderThumbSVG(model, model.stepData[0].before.polys)}</div><span>Start</span>
        </button>`;
    const resultThumbs = model.steps.map((st, i) => `
        <button class="thumb ${i + 1 === step && !done ? 'active' : ''} ${i + 1 < step || done ? 'done' : ''}" type="button" data-i="${i + 1}" aria-label="Paper after step ${i + 1}">
            <div class="mini">${renderThumbSVG(model, model.stepData[i].after.polys, i === n - 1)}</div><span>${i + 1}</span>
        </button>`).join('');
    const thumbs = document.getElementById('thumbs');
    if (thumbs) {
        thumbs.innerHTML = startThumb + resultThumbs;
        thumbs.querySelectorAll('.thumb').forEach((b) => b.addEventListener('click', () => {
            const i = parseInt(b.dataset.i, 10);
            if (i >= n) finishGuide(); else goStep(i);
        }));
        const active = thumbs.querySelector('.thumb.active');
        if (active) active.scrollIntoView({ block: 'nearest', inline: 'center' });
    }

    const panel = document.getElementById('panel');
    if (!panel) return;
    const head = `
        <div class="head">
            <span class="pill">${level.name}</span>
            <h1>${model.name}</h1>
        </div>
        <p class="paper">${model.paper} &middot; about ${model.time}</p>`;

    if (done) {
        panel.innerHTML = `
            ${head}
            <div class="done-card">
                <p class="step-count">All ${n} steps complete</p>
                <h2>Your ${model.name.toLowerCase()} is done!</h2>
                <p>${model.finish}</p>
                <div class="nav">
                    <button class="btn" id="againBtn" type="button">Start over</button>
                    <button class="btn primary" id="moreFoldsBtn" type="button">More folds</button>
                </div>
            </div>`;
        document.getElementById('againBtn').addEventListener('click', () => goStep(0));
        document.getElementById('moreFoldsBtn').addEventListener('click', () => showModels(level.id));
        return;
    }

    panel.innerHTML = `
        ${head}
        <p class="step-count">Step ${step + 1} of ${n}</p>
        <h2 class="step-title">${s.title}</h2>
        <p class="step-text">${s.text}</p>
        ${hasOps ? `<div class="chips">${chipsFor(s)}</div>` : ''}
        ${s.tip ? `<p class="tip"><b>Tip:</b> ${s.tip}</p>` : ''}
        <div class="nav">
            <button class="btn" id="prevBtn" type="button" ${step === 0 ? 'disabled' : ''}>&larr; Back</button>
            <button class="btn primary" id="nextBtn" type="button">${step === n - 1 ? 'Finish &#10003;' : 'Next step &rarr;'}</button>
        </div>`;
    document.getElementById('prevBtn').addEventListener('click', () => goStep(step - 1));
    document.getElementById('nextBtn').addEventListener('click', () => (step === n - 1 ? finishGuide() : goStep(step + 1)));
}

function stopPlay() {
    if (!G) return;
    G.playing = false;
    if (G.raf) cancelAnimationFrame(G.raf);
    G.raf = 0;
    const btn = document.getElementById('playBtn');
    if (btn) {
        const hasOps = G.model.steps[G.step].ops.length > 0;
        btn.innerHTML = hasOps ? '&#9654; Play fold' : '&#9654; Rotate fold';
    }
}

function togglePlay() {
    if (!G) return;
    if (G.playing) { stopPlay(); return; }
    const n = Math.max(1, G.model.steps[G.step].ops.length);
    const duration = 1500 * Math.pow(n, 0.7);
    if (G.T >= 1) G.T = 0;
    const from = G.T;
    const start = performance.now();
    G.playing = true;
    const btn = document.getElementById('playBtn');
    if (btn) btn.innerHTML = '&#10074;&#10074; Pause';
    const tick = (now) => {
        if (!G || !G.playing) return;
        G.T = Math.min(1, from + ((now - start) / duration) * (1 - from));
        drawStage();
        if (G.T >= 1) { stopPlay(); return; }
        G.raf = requestAnimationFrame(tick);
    };
    G.raf = requestAnimationFrame(tick);
}

/* ==========================================================================
   5. EVENT BINDING & INITIALIZATION
   ========================================================================== */
document.getElementById('brandHome').addEventListener('click', (e) => {
    e.preventDefault();
    showLevels();
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.querySelectorAll('.topnav button.nav-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
        const lvl = btn.dataset.level;
        if (lvl === 'all') showAllFolds();
        else showModels(lvl);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
});

document.addEventListener('keydown', (e) => {
    if (currentView.mode !== 'guide' || !G || e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (G.done) return;
        if (G.step === G.model.steps.length - 1) finishGuide(); else goStep(G.step + 1);
    } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goStep(G.done ? G.step : G.step - 1);
    } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        togglePlay();
    }
});

showLevels();