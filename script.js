'use strict';

/* ==========================================================================
   FOLDOLOGY GUIDE
   --------------------------------------------------------------------------
   1. Fold engine  - a tiny flat-origami simulator. The paper is a stack of
                     convex polygons. A fold splits every polygon along a line,
                     reflects one side and stacks it on top (valley) or behind
                     (mountain). Because the diagrams are computed rather than
                     drawn by hand, every step is geometrically consistent.
   2. Models       - 3 levels x 3 folds, written as lists of fold operations.
   3. Renderer     - draws a step as SVG, animates it, and adds guide marks.
   4. UI           - level picker, fold picker and the step-by-step guide.
   ========================================================================== */

/* ==========================================================================
   1. FOLD ENGINE
   ========================================================================== */
const EPS = 1e-7;
const MIN_AREA = 0.5;
const VALLEY = 'valley';
const MOUNTAIN = 'mountain';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

/** Describe an infinite fold line: anchor point, unit direction, unit normal. */
function makeLine(line) {
    const d = sub(line[1], line[0]);
    const len = Math.hypot(d[0], d[1]);
    const ux = d[0] / len, uy = d[1] / len;
    return { a: line[0], d: [ux, uy], n: [-uy, ux] };
}

/** Signed distance from point p to the line. */
const dist = (p, L) => dot(sub(p, L.a), L.n);

/** Mirror a point across the line. */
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
    if (Math.abs(a) < EPS) return pts[0];
    return [cx / (3 * a), cy / (3 * a)];
}

/** Sutherland-Hodgman clip: keep the part of a convex polygon where sgn*dist >= 0. */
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

/** Clip a line segment to the same half-plane. Returns null if nothing is left. */
function clipSeg(s, L, sgn) {
    const dp = sgn * dist(s[0], L), dq = sgn * dist(s[1], L);
    if (dp >= -EPS && dq >= -EPS) return s;
    if (dp <= EPS && dq <= EPS) return null;
    const t = dp / (dp - dq);
    const x = [s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t];
    return dp > 0 ? [s[0], x] : [x, s[1]];
}

/** The part of the infinite line that lies inside a convex polygon, as [tMin, tMax]. */
function lineSpan(pts, L) {
    let lo = Infinity, hi = -Infinity;
    const take = (p) => { const t = dot(sub(p, L.a), L.d); lo = Math.min(lo, t); hi = Math.max(hi, t); };
    for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        const dp = dist(p, L), dq = dist(q, L);
        if (Math.abs(dp) < 1e-6) take(p);
        if ((dp > 1e-6 && dq < -1e-6) || (dp < -1e-6 && dq > 1e-6)) {
            const t = dp / (dp - dq);
            take([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        }
    }
    return hi - lo > 1 ? [lo, hi] : null;
}

const pointAt = (L, t) => [L.a[0] + L.d[0] * t, L.a[1] + L.d[1] * t];

const makePoly = (pts, side, marks, creases) => ({ pts, side, marks, creases });

/** Does this fold apply to this layer? Layers are selected by "marks". */
function isEligible(poly, op) {
    if (op.only && !poly.marks.includes(op.only)) return false;
    if (op.except && poly.marks.includes(op.except)) return false;
    return true;
}

/** Split every eligible layer along the fold line into a base part and a flap part. */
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

/** Complete a fold: reflect the flap, flip its colour, and stack it. */
function applyFold(split, op) {
    const { L, base, flap } = split;
    const r = (p) => reflect(p, L);
    const flipped = flap.map((p) => makePoly(
        p.pts.map(r),
        1 - p.side,
        op.mark ? p.marks.concat(op.mark) : p.marks,
        p.creases.map((s) => s.map(r))
    )).reverse(); // turning a stack over reverses its layer order
    return { polys: op.kind === MOUNTAIN ? flipped.concat(base) : base.concat(flipped) };
}

/** A "fold and unfold" leaves the shape alone but adds a crease line to each layer. */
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

/** Turn the whole model over (left to right) about a vertical axis. */
function flipState(state, axis) {
    const f = (p) => [2 * axis - p[0], p[1]];
    return {
        polys: state.polys.map((p) => makePoly(p.pts.map(f), 1 - p.side, p.marks, p.creases.map((s) => s.map(f)))).reverse()
    };
}

/** Pieces in mid-fold: the flap swings about the crease (a simple cosine foreshortening). */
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

/** Where to draw the dashed crease and the arrow for a fold, measured on the starting state. */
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

/** Build the state after every step for a model. */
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
        return { before, after: state, ops, guides };
    });
    return model;
}

/* ==========================================================================
   2. MODELS  (3 levels x 3 folds)
   Coordinates: paper is 200 units wide; y points down.
   ========================================================================== */
const valley = (a, b, flap, extra) => Object.assign({ type: 'fold', line: [a, b], flap, kind: VALLEY }, extra);
const mountain = (a, b, flap, extra) => Object.assign({ type: 'fold', line: [a, b], flap, kind: MOUNTAIN }, extra);
const crease = (a, b, flap, extra) => Object.assign({ type: 'fold', line: [a, b], flap, kind: VALLEY, unfold: true }, extra);
const flip = (axis) => ({ type: 'flip', axis: axis === undefined ? 100 : axis });

const SQUARE = [[0, 0], [200, 0], [200, 200], [0, 200]];
const DIAMOND = [[100, 0], [200, 100], [100, 200], [0, 100]];

/** The standard "blintz": fold all four corners of a square into its centre. */
const blintzOf = (lo, hi) => {
    const m = (lo + hi) / 2;
    return [
        valley([lo, m], [m, lo], [lo + 10, lo + 10]),
        valley([m, lo], [hi, m], [hi - 10, lo + 10]),
        valley([hi, m], [m, hi], [hi - 10, hi - 10]),
        valley([m, hi], [lo, m], [lo + 10, hi - 10])
    ];
};
/** Same idea for a diamond: fold its four points into the centre. */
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
        blurb: 'Short, forgiving folds that need only straight edges and corners. Perfect for a first session.',
        range: '4 to 5 steps'
    },
    {
        id: 'intermediate', name: 'Intermediate', color: 'var(--intermediate)',
        blurb: 'Folds with layers, flipping the paper and creases you make and then unfold.',
        range: '6 to 7 steps'
    },
    {
        id: 'expert', name: 'Expert', color: 'var(--expert)',
        blurb: 'Precise angles, repeated folds and shaped details. Take your time and crease sharply.',
        range: '5 to 6 steps, tighter angles'
    }
];

const MODELS = [
    /* ----------------------------- BEGINNER ----------------------------- */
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
                tip: 'Match the corners exactly before you press. A crisp first fold keeps every later fold neat.',
                ops: [valley([0, 100], [200, 100], [100, 50])],
                dots: [[100, 200]]
            },
            {
                title: 'Fold the left ear',
                text: 'Fold the left corner down and in along the dashed line. The crease starts about a third of the way along the top edge. The sharp point it leaves at the top is the ear.',
                ops: [valley([70, 100], [50, 150], [20, 110])]
            },
            {
                title: 'Fold the right ear',
                text: 'Do the same on the right so both ears match. Compare the two sides before you press hard.',
                ops: [valley([130, 100], [150, 150], [180, 110])]
            },
            {
                title: 'Fold up the nose',
                text: 'Fold the bottom tip up along the dashed line to make the fox\'s nose.',
                tip: 'A smaller fold gives a pointier nose.',
                ops: [valley([0, 170], [200, 170], [100, 190])]
            },
            {
                title: 'Turn over and add a face',
                text: 'Flip the fox over from left to right. Draw two eyes and whiskers, and your fox is ready.',
                ops: [flip(100)]
            }
        ]
    },
    {
        id: 'kite', level: 'beginner', name: 'Diamond Kite',
        blurb: 'Fold two edges onto a diagonal and you get a classic kite shape.',
        paper: 'One 15 cm square, coloured side up', time: '3 min',
        front: '#38bdf8', back: '#fef3c7', edge: '#075985',
        shape: SQUARE, view: [-20, -20, 240, 240],
        finish: 'Tape a ribbon to the bottom point for a tail and your kite is ready to hang.',
        steps: [
            {
                title: 'Fold the top edge to the diagonal',
                text: 'Picture a line from the top-left to the bottom-right corner (the dotted line). Fold the top edge down so it lies exactly on that line. The crease starts at the top-left corner.',
                tip: 'Line up the folded edge with the dotted line along its full length, not just at one end.',
                ops: [valley([0, 0], [200, 82.84], [150, 10])],
                refs: [[[0, 0], [200, 200]]]
            },
            {
                title: 'Fold the left edge to the diagonal',
                text: 'Now bring the left edge across to the same diagonal. You are making a mirror image of the last fold.',
                ops: [valley([0, 0], [82.84, 200], [10, 150])],
                refs: [[[0, 0], [200, 200]]]
            },
            {
                title: 'Fold up the tail tip',
                text: 'Fold the bottom-right corner up a little to make a neat point for the tail.',
                ops: [valley([200, 150], [150, 200], [195, 195])]
            },
            {
                title: 'Turn over and finish',
                text: 'Flip the kite over. The clean side is the front.',
                ops: [flip(100)]
            }
        ]
    },
    {
        id: 'envelope', level: 'beginner', name: 'Letter Envelope',
        blurb: 'Four corners to the middle make a neat little envelope for notes.',
        paper: 'One 15 cm square, turned like a diamond', time: '4 min',
        front: '#f472b6', back: '#fff1f2', edge: '#9d174d',
        shape: DIAMOND, view: [-20, -20, 240, 240],
        finish: 'Slip a note inside and tuck the top point under the flap to close it.',
        steps: [
            {
                title: 'Fold the bottom corner to the centre',
                text: 'Turn the square into a diamond. Fold the bottom corner up so its tip lands on the centre of the paper (the green ring).',
                tip: 'To find the centre, lightly fold the paper corner to corner and open it again.',
                ops: [valley([0, 150], [200, 150], [100, 180])],
                dots: [[100, 100]]
            },
            {
                title: 'Fold in the left corner',
                text: 'Fold the left corner across so its tip also reaches the centre.',
                ops: [valley([50, 0], [50, 200], [20, 100])],
                dots: [[100, 100]]
            },
            {
                title: 'Fold in the right corner',
                text: 'Repeat on the right. The two side flaps should meet in the middle without overlapping.',
                ops: [valley([150, 0], [150, 200], [180, 100])],
                dots: [[100, 100]]
            },
            {
                title: 'Close the top flap',
                text: 'Fold the top corner down to the centre to close the envelope. Tuck the tip under the bottom flap to lock it.',
                ops: [valley([0, 50], [200, 50], [100, 20])],
                dots: [[100, 100]]
            }
        ]
    },

    /* --------------------------- INTERMEDIATE --------------------------- */
    {
        id: 'hat', level: 'intermediate', name: 'Paper Hat',
        blurb: 'Fold a rectangle into a triangle hat with a turned-up brim on both sides.',
        paper: 'One A4 sheet cut to 20 x 26 cm', time: '6 min',
        front: '#f59e0b', back: '#fef3c7', edge: '#92400e',
        shape: [[0, 0], [200, 0], [200, 260], [0, 260]], view: [-20, -20, 240, 300],
        finish: 'Open the bottom, set it on your head, and shape the peak.',
        steps: [
            {
                title: 'Fold the sheet in half',
                text: 'Hold the rectangle upright. Fold the top edge down to the bottom edge, making a wide, flat double layer.',
                ops: [valley([0, 130], [200, 130], [100, 50], { mark: 'a' })]
            },
            {
                title: 'Fold in the top corners',
                text: 'Fold both top corners down so they meet at the centre point (the green ring). Fold through both layers at once.',
                tip: 'The folded edge now forms the peak of the hat. Keep it centred.',
                ops: [
                    valley([100, 130], [0, 230], [10, 140]),
                    valley([100, 130], [200, 230], [190, 140])
                ],
                dots: [[100, 230]]
            },
            {
                title: 'Fold up the front brim',
                text: 'Fold only the front layer of the bottom strip up along the dashed line. It covers the points of the two triangles.',
                ops: [valley([0, 230], [200, 230], [100, 250], { only: 'a' })]
            },
            {
                title: 'Turn the hat over',
                text: 'Flip the whole hat over from left to right. The loose back layer is now facing you.',
                ops: [flip(100)]
            },
            {
                title: 'Fold up the back brim',
                text: 'Fold the bottom strip of this layer up the same way so both brims match.',
                ops: [valley([0, 230], [200, 230], [100, 250], { except: 'a' })]
            },
            {
                title: 'Open and wear it',
                text: 'Put your fingers in the bottom opening and gently pull it apart. Press the sides so the hat stands up.',
                ops: []
            }
        ]
    },
    {
        id: 'plane', level: 'intermediate', name: 'Dart Paper Plane',
        blurb: 'The classic dart. It uses a centre crease, a fold in half and angled wings.',
        paper: 'One A4 sheet cut to 20 x 30 cm', time: '5 min',
        front: '#3b82f6', back: '#dbeafe', edge: '#1e3a8a',
        shape: [[0, 0], [200, 0], [200, 300], [0, 300]], view: [-40, -20, 280, 340],
        finish: 'Hold the plane under the body, aim slightly upwards and throw it gently.',
        steps: [
            {
                title: 'Crease the centre line',
                text: 'Fold the sheet in half lengthways, crease it well, then unfold. You now have a centre line to guide later folds.',
                ops: [crease([100, 0], [100, 300], [50, 150])]
            },
            {
                title: 'Fold in the top corners',
                text: 'Fold both top corners in so the top edges run along the centre crease. A sharp point forms at the top.',
                ops: [
                    valley([100, 0], [0, 100], [10, 10]),
                    valley([100, 0], [200, 100], [190, 10])
                ]
            },
            {
                title: 'Fold the slanted edges in',
                text: 'Fold each slanted edge in to the centre line again. The crease starts at the nose and runs down to the side edge.',
                tip: 'Keep the nose sharp: line up the folded edge with the centre line as you press.',
                ops: [
                    valley([100, 0], [-24.26, 300], [20, 150]),
                    valley([100, 0], [224.26, 300], [180, 150])
                ]
            },
            {
                title: 'Fold the plane in half',
                text: 'Fold the plane in half along the centre line with the flaps on the outside. This is a mountain fold: the left half goes behind.',
                ops: [mountain([100, 0], [100, 300], [20, 200], { mark: 'b' })]
            },
            {
                title: 'Fold down the first wing',
                text: 'Fold the front wing down along the dashed line, parallel to the body. The wing edge should land level with the body.',
                ops: [valley([150, 0], [150, 300], [180, 200], { except: 'b' })]
            },
            {
                title: 'Turn the plane over',
                text: 'Flip it over so the other wing faces you.',
                ops: [flip(150)]
            },
            {
                title: 'Fold down the second wing',
                text: 'Fold this wing down to match. Open both wings out flat so they make a shallow V.',
                ops: [valley([150, 0], [150, 300], [120, 200], { only: 'b' })]
            }
        ]
    },
    {
        id: 'teller', level: 'intermediate', name: 'Fortune Teller',
        blurb: 'Fold corners to the middle twice, add creases, and make a classic game.',
        paper: 'One 15 cm square, coloured side up', time: '6 min',
        front: '#a855f7', back: '#f3e8ff', edge: '#6b21a8',
        shape: SQUARE, view: [-20, -20, 240, 240],
        finish: 'Write colours on the outside, numbers inside and a fortune under each flap.',
        steps: [
            {
                title: 'Fold all four corners to the centre',
                text: 'Fold each corner of the square in to the centre point, one at a time. You will end with a smaller diamond.',
                ops: blintzOf(0, 200),
                dots: [[100, 100]]
            },
            {
                title: 'Turn the paper over',
                text: 'Flip the paper over so the folded flaps face down.',
                ops: [flip(100)]
            },
            {
                title: 'Fold the corners to the centre again',
                text: 'Fold the four corners to the centre once more. You will end with a small square.',
                ops: diamondBlintz(50, 150),
                dots: [[100, 100]]
            },
            {
                title: 'Crease both ways',
                text: 'Fold the square in half one way, unfold, then fold it the other way and unfold. The creases show where to pinch.',
                ops: [
                    crease([0, 100], [200, 100], [100, 60]),
                    crease([100, 0], [100, 200], [60, 100])
                ]
            },
            {
                title: 'Turn over once more',
                text: 'Flip the square over. You can now see four flaps with pockets under them.',
                ops: [flip(100)]
            },
            {
                title: 'Pinch to open',
                text: 'Slide your thumbs and index fingers under the four flaps and squeeze them together. Open and close it to play.',
                ops: []
            }
        ]
    },

    /* ------------------------------ EXPERT ------------------------------ */
    {
        id: 'swan', level: 'expert', name: 'Swan',
        blurb: 'A kite base, a fold in half and two reverse folds make a graceful neck and head.',
        paper: 'One 15 cm square, white side up', time: '10 min',
        front: '#f8fafc', back: '#38bdf8', edge: '#0c4a6e',
        shape: DIAMOND, view: [-20, -20, 240, 240],
        finish: 'Press the neck gently so it stands. Shape the wings by pulling them slightly away from the body.',
        steps: [
            {
                title: 'Fold the kite base',
                text: 'With the paper as a diamond, fold the lower-left and lower-right edges in to the centre line. The crease starts at the bottom corner on each side.',
                tip: 'Both edges should land exactly on the dotted centre line.',
                ops: [
                    valley([100, 200], [23.46, 15.22], [20, 100]),
                    valley([100, 200], [176.54, 15.22], [180, 100])
                ],
                refs: [[[100, 0], [100, 200]]]
            },
            {
                title: 'Fold the kite in half',
                text: 'Fold the kite in half along the centre line, tucking the left half behind. The pointed end is the neck.',
                ops: [mountain([100, 0], [100, 200], [60, 100], { mark: 'b' })]
            },
            {
                title: 'Fold up the neck',
                text: 'Fold the long point up and out to the left along the dashed line. Open the layers slightly and push the point inside, so the crease sits between them.',
                tip: 'This is an inside reverse fold. Crease it first, then open the paper and tuck the point in.',
                ops: [valley([100, 135], [131.1, 125], [110, 180])]
            },
            {
                title: 'Fold the head',
                text: 'Make a small second reverse fold near the tip to bend the head forward.',
                ops: [valley([68, 100], [92, 78], [64, 84])]
            },
            {
                title: 'Shape the swan',
                text: 'Hold the body and lift the neck so it stands tall. Pull the wings slightly apart so the swan sits on its own.',
                ops: []
            }
        ]
    },
    {
        id: 'lily', level: 'expert', name: 'Water Lily',
        blurb: 'Repeated corner folds build a dense, layered base, then petals open outwards.',
        paper: 'One 15 cm square, coloured side up', time: '10 min',
        front: '#ec4899', back: '#fce7f3', edge: '#831843',
        shape: SQUARE, view: [-20, -20, 240, 240],
        finish: 'Press the base from underneath so the petals curl up and the lily opens.',
        steps: [
            {
                title: 'First corner fold',
                text: 'Fold all four corners of the square into the centre. Press each crease sharply.',
                ops: blintzOf(0, 200),
                dots: [[100, 100]]
            },
            {
                title: 'Turn over',
                text: 'Flip the diamond over so the flaps face down.',
                ops: [flip(100)]
            },
            {
                title: 'Second corner fold',
                text: 'Fold the four corners to the centre again. The paper becomes a small square.',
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
                text: 'Fold the corners of the small square in once more. The layers are thick, so crease firmly.',
                tip: 'Press each fold with a fingernail or a bone folder.',
                ops: blintzOf(50, 150),
                dots: [[100, 100]]
            },
            {
                title: 'Open the petals',
                text: 'Flip the base over. Hold the centre and gently pull up the flaps hidden under each corner. They form the petals.',
                ops: []
            }
        ]
    },
    {
        id: 'fish', level: 'expert', name: 'Tropical Fish',
        blurb: 'A kite base, shaped fins and a pleated tail give this fish its character.',
        paper: 'One 15 cm square, coloured side up', time: '8 min',
        front: '#14b8a6', back: '#ccfbf1', edge: '#115e59',
        shape: DIAMOND, view: [-20, -20, 240, 240],
        finish: 'Draw an eye on the head and bend the tail pleat so the fish looks like it is swimming.',
        steps: [
            {
                title: 'Fold the kite base',
                text: 'With the diamond pointing left and right, fold the right-hand edges in to the horizontal centre line. The crease starts at the right-hand corner.',
                ops: [
                    valley([200, 100], [15.2, 23.5], [100, 20]),
                    valley([200, 100], [15.2, 176.5], [100, 180])
                ],
                refs: [[[0, 100], [200, 100]]]
            },
            {
                title: 'Fold the fins',
                text: 'Fold the top and bottom points down and in along the dashed lines to make small fins.',
                ops: [
                    valley([30, 70], [100, 58.6], [58, 50]),
                    valley([30, 130], [100, 141.4], [58, 150])
                ]
            },
            {
                title: 'Bend the tail',
                text: 'Fold the narrow right-hand tip down at an angle along the dashed line. The tail now flicks sideways, as if the fish is swimming.',
                tip: 'A steeper angle gives a bigger flick.',
                ops: [valley([170, 100], [190, 120], [195, 90])]
            },
            {
                title: 'Round the head',
                text: 'Fold the left tip in a little to round the fish\'s head.',
                ops: [valley([22, 0], [22, 200], [5, 100])]
            },
            {
                title: 'Turn over and decorate',
                text: 'Flip the fish over. Draw an eye and scales to finish.',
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
const f2 = (n) => n.toFixed(2);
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

const SVG_DEFS = `
<defs>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="150%">
        <feDropShadow dx="0" dy="3" stdDeviation="3.5" flood-color="#000" flood-opacity=".28"/>
    </filter>
    <marker id="arrow-valley" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="${VALLEY_COLOR}"/>
    </marker>
    <marker id="arrow-mountain" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="${MOUNTAIN_COLOR}"/>
    </marker>
</defs>`;

/** Dashed crease, curved arrow and reference marks shown at the start of a step. */
function guidesSVG(step, sd, view) {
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
            s += `<path d="M${x0},${y + 14} Q${g.axis},${y - 18} ${x1},${y + 14}" fill="none" stroke="${MOUNTAIN_COLOR}" stroke-width="3.5" stroke-linecap="round" marker-end="url(#arrow-mountain)"/>`;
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
            s += `<path d="M${f2(sx)},${f2(sy)} Q${f2(mx)},${f2(my)} ${f2(ex)},${f2(ey)}" fill="none" stroke="${col}" stroke-width="3.2" stroke-linecap="round" marker-end="url(#arrow-${g.kind})"${g.unfold ? ' stroke-dasharray="1 7"' : ''}/>`;
        }
    });
    return s;
}

/**
 * Draw one step.  T = 0 shows the starting position with guide marks,
 * 0 < T < 1 is mid-fold, T = 1 is the finished step.
 */
function renderStepSVG(model, si, T) {
    const step = model.steps[si];
    const sd = model.stepData[si];
    const n = sd.ops.length;
    let body, guides = '';
    if (n === 0 || T >= 0.9995) {
        body = drawPolys(model, sd.after.polys);
    } else if (T <= 0.0005) {
        body = drawPolys(model, sd.before.polys);
        guides = guidesSVG(step, sd, model.view);
    } else {
        const i = Math.min(n - 1, Math.floor(T * n));
        const t = T * n - i;
        const o = sd.ops[i];
        let polys = o.before.polys;
        if (o.op.type === 'fold') polys = animateFold(o.split, o.op, t);
        else if (o.op.type === 'flip') polys = animateFlip(o.before, o.op.axis, t);
        body = drawPolys(model, polys);
    }
    return `<svg viewBox="${model.view.join(' ')}" role="img" aria-label="${model.name}, step ${si + 1}: ${step.title}">${SVG_DEFS}<g filter="url(#shadow)">${body}</g>${guides}</svg>`;
}

/** Small static picture (no shadow or guides) for thumbnails. */
function renderThumbSVG(model, polys) {
    return `<svg viewBox="${model.view.join(' ')}" aria-hidden="true">${drawPolys(model, polys)}</svg>`;
}

const finalPolys = (model) => model.stepData[model.stepData.length - 1].after.polys;

/** Small legend sample lines for the fold-type chips. */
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
   4. UI
   ========================================================================== */
const app = document.getElementById('app');
let G = null; // guide state: { model, step, T, playing, raf, done }

function setActiveNav(levelId) {
    document.querySelectorAll('.topnav a').forEach((a) => a.classList.toggle('active', a.dataset.level === levelId));
}

function modelsOf(levelId) { return MODELS.filter((m) => m.level === levelId); }

/* ---------- Screen 1: pick a level ---------- */
function showLevels() {
    stopPlay();
    setActiveNav(null);
    document.title = 'Foldology Guide - Step-by-Step Origami';
    app.innerHTML = `
        <h1 class="page-title">Pick your level</h1>
        <p class="page-sub">Three levels, three folds each. Every fold is a step-by-step diagram you can play, pause and scrub, so you can copy it with real paper.</p>
        <div class="grid-3">
            ${LEVELS.map((l) => {
                const ms = modelsOf(l.id);
                return `
                <a class="card" href="#/level/${l.id}" style="--accent:${l.color}">
                    <span class="pill">${l.name}</span>
                    <h2>${l.name} folds</h2>
                    <p>${l.blurb}</p>
                    <div class="thumb-row">${ms.map((m) => `<div class="mini">${renderThumbSVG(m, finalPolys(m))}</div>`).join('')}</div>
                    <div class="meta"><span>${ms.length} folds</span><span>${l.range}</span></div>
                    <span class="cta">See the folds &rarr;</span>
                </a>`;
            }).join('')}
        </div>`;
    app.focus({ preventScroll: true });
}

/* ---------- Screen 2: pick a fold ---------- */
function showModels(levelId) {
    stopPlay();
    const level = LEVEL_BY_ID[levelId];
    setActiveNav(levelId);
    document.title = `${level.name} folds - Foldology Guide`;
    app.innerHTML = `
        <a class="crumb" href="#/">&larr; All levels</a>
        <h1 class="page-title">${level.name} folds</h1>
        <p class="page-sub">${level.blurb}</p>
        <div class="grid-3">
            ${modelsOf(levelId).map((m) => `
                <a class="card" href="#/fold/${m.id}/1" style="--accent:${level.color}">
                    <div class="mini big">${renderThumbSVG(m, finalPolys(m))}</div>
                    <h3>${m.name}</h3>
                    <p>${m.blurb}</p>
                    <div class="meta"><span>${m.steps.length} steps</span><span>${m.time}</span></div>
                    <span class="cta">Start folding &rarr;</span>
                </a>`).join('')}
        </div>`;
    app.focus({ preventScroll: true });
}

/* ---------- Screen 3: the step-by-step guide ---------- */
function showGuide(id, step) {
    stopPlay();
    const model = MODEL_BY_ID[id];
    const level = LEVEL_BY_ID[model.level];
    setActiveNav(model.level);
    document.title = `${model.name} - Foldology Guide`;
    G = { model, level, step: Math.max(0, Math.min(step, model.steps.length - 1)), T: 0, playing: false, raf: 0, done: false };

    app.innerHTML = `
        <section class="guide" style="--accent:${level.color}">
            <div class="guide-top">
                <a class="crumb" href="#/level/${level.id}">&larr; ${level.name} folds</a>
                <div class="progress" role="progressbar" aria-label="Progress through the fold" aria-valuemin="0" aria-valuemax="100"><div id="bar"></div></div>
            </div>
            <div class="guide-grid">
                <div>
                    <div class="stage" id="stage"></div>
                    <div class="controls">
                        <button class="btn primary" id="playBtn" type="button">&#9654; Play fold</button>
                        <button class="btn" id="resetBtn" type="button">&#8634; Reset</button>
                        <label class="scrub"><span>Fold progress <b id="pct">0%</b></span>
                            <input id="scrub" type="range" min="0" max="100" value="0" aria-label="Fold progress">
                        </label>
                    </div>
                    <div class="thumbs" id="thumbs" role="tablist" aria-label="Steps"></div>
                </div>
                <aside class="panel" id="panel" aria-live="polite"></aside>
            </div>
        </section>`;

    document.getElementById('playBtn').addEventListener('click', togglePlay);
    document.getElementById('resetBtn').addEventListener('click', () => { stopPlay(); G.T = 0; updateGuide(); });
    document.getElementById('scrub').addEventListener('input', (e) => { stopPlay(); G.T = e.target.value / 100; drawStage(); });
    updateGuide();
    app.focus({ preventScroll: true });
}

function goStep(i) {
    stopPlay();
    const n = G.model.steps.length;
    G.done = false;
    G.step = Math.max(0, Math.min(i, n - 1));
    G.T = 0;
    history.replaceState(null, '', `#/fold/${G.model.id}/${G.step + 1}`);
    updateGuide();
}

function finishGuide() {
    stopPlay();
    G.done = true;
    G.step = G.model.steps.length - 1;
    G.T = 1;
    updateGuide();
}

/** Redraw just the picture and slider (cheap, used while animating). */
function drawStage() {
    const stage = document.getElementById('stage');
    if (!stage || !G) return;
    stage.innerHTML = renderStepSVG(G.model, G.step, G.T);
    const pct = Math.round(G.T * 100);
    const scrub = document.getElementById('scrub');
    if (scrub) scrub.value = pct;
    const label = document.getElementById('pct');
    if (label) label.textContent = pct + '%';
}

/** Redraw everything for the current step. */
function updateGuide() {
    const { model, level, step, done } = G;
    const s = model.steps[step];
    const n = model.steps.length;
    const hasOps = s.ops.length > 0;

    drawStage();
    document.getElementById('scrub').disabled = !hasOps;
    document.getElementById('playBtn').disabled = !hasOps;
    document.getElementById('playBtn').innerHTML = '&#9654; Play fold';
    document.getElementById('resetBtn').disabled = !hasOps;
    document.getElementById('bar').style.width = ((done ? n : step) / n * 100) + '%';
    document.querySelector('.progress').setAttribute('aria-valuenow', Math.round((done ? n : step) / n * 100));

    // Step thumbnails: the paper at the start, then the result of each step.
    const startThumb = `
        <button class="thumb ${step === 0 && !done ? 'active' : ''}" type="button" data-i="0" aria-label="Go to step 1">
            <div class="mini">${renderThumbSVG(model, model.stepData[0].before.polys)}</div><span>Start</span>
        </button>`;
    const resultThumbs = model.steps.map((st, i) => `
        <button class="thumb ${i + 1 === step && !done ? 'active' : ''} ${i + 1 < step || done ? 'done' : ''}" type="button" data-i="${i + 1}" aria-label="Paper after step ${i + 1}">
            <div class="mini">${renderThumbSVG(model, model.stepData[i].after.polys)}</div><span>${i + 1}</span>
        </button>`).join('');
    const thumbs = document.getElementById('thumbs');
    thumbs.innerHTML = startThumb + resultThumbs;
    thumbs.querySelectorAll('.thumb').forEach((b) => b.addEventListener('click', () => {
        const i = parseInt(b.dataset.i, 10);
        // "Start" (0) goes to step 1; thumbnail k shows the result of step k, so open the next step.
        if (i >= n) finishGuide(); else goStep(i);
    }));
    const active = thumbs.querySelector('.thumb.active');
    if (active) active.scrollIntoView({ block: 'nearest', inline: 'center' });

    const panel = document.getElementById('panel');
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
                    <a class="btn primary" href="#/level/${level.id}" style="text-align:center;text-decoration:none">More folds</a>
                </div>
            </div>`;
        document.getElementById('againBtn').addEventListener('click', () => goStep(0));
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

/* ---------- Animation ---------- */
function stopPlay() {
    if (!G) return;
    G.playing = false;
    if (G.raf) cancelAnimationFrame(G.raf);
    G.raf = 0;
    const btn = document.getElementById('playBtn');
    if (btn) btn.innerHTML = '&#9654; Play fold';
}

function togglePlay() {
    if (G.playing) { stopPlay(); return; }
    const n = Math.max(1, G.model.steps[G.step].ops.length);
    const duration = 1500 * Math.pow(n, 0.7);
    if (G.T >= 1) G.T = 0;
    const from = G.T;
    const start = performance.now();
    G.playing = true;
    document.getElementById('playBtn').innerHTML = '&#10074;&#10074; Pause';
    const tick = (now) => {
        if (!G || !G.playing) return;
        G.T = Math.min(1, from + (now - start) / duration * (1 - from));
        drawStage();
        if (G.T >= 1) { stopPlay(); return; }
        G.raf = requestAnimationFrame(tick);
    };
    G.raf = requestAnimationFrame(tick);
}

/* ---------- Routing & keyboard ---------- */
function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    if (parts[0] === 'level' && LEVEL_BY_ID[parts[1]]) showModels(parts[1]);
    else if (parts[0] === 'fold' && MODEL_BY_ID[parts[1]]) showGuide(parts[1], (parseInt(parts[2], 10) || 1) - 1);
    else showLevels();
    window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);

document.addEventListener('keydown', (e) => {
    if (!document.querySelector('.guide') || !G || e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (G.done) return;
        if (G.step === G.model.steps.length - 1) finishGuide(); else goStep(G.step + 1);
    } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goStep(G.done ? G.step : G.step - 1);
    } else if (e.key === ' ' && e.target.tagName !== 'BUTTON' && G.model.steps[G.step].ops.length) {
        e.preventDefault();
        togglePlay();
    }
});

route();
