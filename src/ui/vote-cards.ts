import type { Vote } from './votes';
import { F } from './loader';
import { SYS_L } from './theme';
import { WDN } from './orgs';
import { billNo, rejMot, readWord, MON, T300, qrMatrix, REJ_CATS_S, CATS_S, REJ_CATS, CATS } from './misc';

type CardText = {
  title: string;
  sut?: string[] | null;
  who?: string | null;
  next: string[];
  bs?: [string, string][] | null;
};

export function renderVoteCards(v: Vote, day: string, ctx: CardText): HTMLCanvasElement[] {
  const { title } = ctx;
  const W = 1080,
    H = 1920,
    L = 80,
    TOP = 290,
    RFULL = 1000,
    RLOW = 915,
    RY = 1200;
  const FF = 'Inter, "Segoe UI", Roboto, "Helvetica Neue", Arial, "DejaVu Sans", sans-serif';
  const BL = 'rgb(10,100,214)',
    GRB = 'rgb(236,238,242)',
    TXC = 'rgb(20,20,24)',
    MU = 'rgb(110,112,120)';
  const COLS4 = ['#34C759', '#FF3B30', '#FF9F0A', '#9A9AA1'];
  const rjm = rejMot(v);
  const rw = readWord(v.reading);
  const bn = billNo(v.doc);
  const dt = new Date(+day.slice(6, 10), +day.slice(3, 5) - 1, +day.slice(0, 2));
  const ds = `${dt.getDate()} ${MON[dt.getMonth()]} ${dt.getFullYear()}`,
    wd = WDN[dt.getDay()];
  const rlim = (y: number) => (y < RY ? RFULL : RLOW);
  const nw = T300.has(day);
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d')!;
    x.fillStyle = '#FFFFFF';
    x.fillRect(0, 0, W, H);
    x.textBaseline = 'top';
    return [c, x] as const;
  };
  const rr = (x: CanvasRenderingContext2D, a: number, b: number, c: number, d: number, r: number, col: string) => {
    x.fillStyle = col;
    x.beginPath();
    (x as any).roundRect ? (x as any).roundRect(a, b, c - a, d - b, r) : x.rect(a, b, c - a, d - b);
    x.fill();
  };
  const fnt = (x: CanvasRenderingContext2D, s: number, w = 400) => {
    x.font = `${w} ${s}px ${FF}`;
  };
  const tx = (x: CanvasRenderingContext2D, s: string, a: number, b: number, sz: number, w: number, col: string) => {
    fnt(x, sz, w);
    x.fillStyle = col;
    x.fillText(s, a, b);
    return x.measureText(s).width;
  };
  const ct = (x: CanvasRenderingContext2D, s: string, cx: number, b: number, sz: number, w: number, col: string) => {
    fnt(x, sz, w);
    x.fillStyle = col;
    x.fillText(s, cx - x.measureText(s).width / 2, b);
  };
  const capMid = (x: CanvasRenderingContext2D, top: number, sz: number, w: number) => {
    fnt(x, sz, w);
    const m = x.measureText('Н');
    return top + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2;
  };
  const ctMid = (
    x: CanvasRenderingContext2D,
    s: string,
    cx: number,
    cy: number,
    sz: number,
    w: number,
    col: string,
  ) => {
    fnt(x, sz, w);
    x.textAlign = 'left';
    x.textBaseline = 'alphabetic';
    const m = x.measureText(s);
    const asc = m.actualBoundingBoxAscent || sz * 0.8;
    const desc = m.actualBoundingBoxDescent || sz * 0.2;
    const gw = (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width);
    // true ink-box centre at (cx, cy)
    x.fillStyle = col;
    x.fillText(s, cx - gw / 2 + (m.actualBoundingBoxLeft || 0), cy + (asc - desc) / 2);
    x.textAlign = 'start';
    x.textBaseline = 'top';
  };
  const frCounts = (x: CanvasRenderingContext2D, vv: number[], cx: number, cy: number, r: number) => {
    const parts = vv.map(String);
    fnt(x, 22, 800);
    const gap = 8;
    const ws = parts.map((s) => x.measureText(s).width);
    let xx = cx - (ws.reduce((a, b) => a + b, 0) + gap * (parts.length - 1)) / 2;
    const y = cy + r + 16;
    parts.forEach((s, j) => {
      x.fillStyle = COLS4[j];
      x.globalAlpha = 1;
      x.fillText(s, xx, y);
      xx += ws[j] + gap;
    });
  };
  const pill = (
    x: CanvasRenderingContext2D,
    s: string,
    bx: number,
    cy: number,
    h: number,
    sz: number,
    padX: number,
    minW: number,
    bg: string,
    col: string,
  ) => {
    fnt(x, sz, 800);
    const m = x.measureText(s),
      mc = x.measureText('Н');
    const gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const pw = Math.max(minW, Math.round(gw + padX * 2));
    rr(x, bx, cy - h / 2, bx + pw, cy + h / 2, h / 2, bg);
    x.fillStyle = col;
    x.fillText(
      s,
      bx + pw / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2,
      cy + (mc.actualBoundingBoxAscent - mc.actualBoundingBoxDescent) / 2,
    );
    return pw;
  };
  const wrap = (x: CanvasRenderingContext2D, s: string, mw: number) => {
    const out: string[] = [];
    let line = '';
    for (const w of s.split(' ')) {
      const t = (line + ' ' + w).trim();
      if (x.measureText(t).width <= mw) line = t;
      else {
        if (line) out.push(line);
        line = w;
      }
    }
    out.push(line);
    return out;
  };
  const header = (x: CanvasRenderingContext2D) => {
    // title+date LEFT; two QR codes RIGHT, side-by-side, labels under, vertically centered
    rr(x, L, TOP, RFULL, TOP + 230, 30, GRB);
    tx(x, 'РАБОТА ГОСДУМЫ', L + 34, TOP + 30, 40, 800, TXC);
    tx(x, 'И ПРАВИТЕЛЬСТВА', L + 34, TOP + 78, 40, 800, TXC);
    const dw = tx(x, ds + ' ', L + 34, TOP + 150, 38, 800, TXC);
    tx(x, wd, L + 34 + dw, TOP + 150, 38, 400, MU);
    const qrs: [string, string][] = [
      ...(bn ? [['Законопроект', `https://sozd.duma.gov.ru/bill/${bn}`] as [string, string]] : []),
      ['Голосование', `http://vote.duma.gov.ru/vote/${v.id}`],
    ];
    {
      const box = 166,
        qr = 140,
        gap = 24;
      const block = qrs.length * box + (qrs.length - 1) * gap;
      const right = L + Math.round((RFULL - L) * 0.52);
      const x0 = right + Math.round((RFULL - 20 - right - block) / 2);
      qrs.forEach(([lab, u], k) => {
        const qx = x0 + k * (box + gap);
        const pad = (box - qr) / 2;
        rr(x, qx, TOP + 22, qx + box, TOP + 188, 16, '#FFFFFF');
        const M = qrMatrix(u);
        const n = M.length + 2,
          s = qr / n;
        x.fillStyle = BL;
        const ox = qx + pad,
          oy = TOP + 22 + pad;
        M.forEach((row, r) =>
          row.forEach((on, c) => {
            if (on) x.fillRect(Math.floor(ox + (c + 1) * s), Math.floor(oy + (r + 1) * s), Math.ceil(s), Math.ceil(s));
          }),
        );
        ct(x, lab, qx + box / 2, TOP + 196, 21, 800, BL);
      });
    }
    return TOP + 270;
  };
  const pillC = v.ok ? ['rgb(220,245,226)', 'rgb(30,140,60)'] : ['rgb(253,228,228)', 'rgb(200,30,30)'];
  const pillT = v.ok ? 'ПРИНЯТ' : 'ОТКЛОНЕН';
  const donut = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, w: number, vals: number[]) => {
    const tot = vals.reduce((a, b) => a + b, 0);
    x.lineWidth = w;
    const rm = r - w / 2;
    if (!tot) {
      x.strokeStyle = COLS4[3];
      x.beginPath();
      x.arc(cx, cy, rm, 0, Math.PI * 2);
      x.stroke();
      return;
    }
    let a = -Math.PI / 2;
    vals.forEach((n, i) => {
      if (!n) return;
      const e = a + (n / tot) * Math.PI * 2;
      x.strokeStyle = COLS4[i];
      x.beginPath();
      x.arc(cx, cy, rm, a, e);
      x.stroke();
      a = e;
    });
  };
  // card 1
  const [c1, x1] = mk();
  let y = header(x1);
  fnt(x1, 50, 800);
  const tl = wrap(x1, v.q, RFULL - L - 280);
  tl.forEach((l, i) => {
    tx(x1, l, L, y, 50, 800, TXC);
    if (i === tl.length - 1) {
      fnt(x1, 50, 800);
      const bx = L + x1.measureText(l).width + 28;
      pill(x1, pillT, bx, capMid(x1, y, 50, 800), 62, 34, 32, 250, pillC[0], pillC[1]);
    }
    y += 64;
  });
  y += 20;
  fnt(x1, 30, 400);
  let fl = wrap(x1, title, RFULL - L);
  if (fl.length > 6) {
    fl = fl.slice(0, 6);
    fl[5] = fl[5].replace(/[\s,.;:]*\S*$/, '') + '…';
  }
  fl.forEach((l) => {
    tx(x1, l, L, y, 30, 400, MU);
    y += 40;
  });
  y += 18;
  tx(x1, [bn ? `№ ${bn}` : '', rw].filter(Boolean).join(' · '), L, y + 11, 26, 500, MU);
  y += 90;
  if (nw) {
    const SC = SYS_L;
    const bx0 = L,
      bx1 = RFULL,
      by0 = y - 10;
    rr(x1, bx0, by0, bx1, by0 + (v.fr ? 760 : 380), 28, 'rgb(246,247,249)');
    let yy0 = by0 + 30;
    tx(x1, 'ИТОГИ И ПО ФРАКЦИЯМ', bx0 + 34, yy0, 26, 800, BL);
    yy0 += 50;
    {
      let lx = bx0 + 34;
      (rjm ? REJ_CATS_S : CATS_S).forEach((n, i) => {
        x1.fillStyle = COLS4[i];
        x1.beginPath();
        x1.arc(lx + 10, yy0 + 15, 10, 0, Math.PI * 2);
        x1.fill();
        const w = tx(x1, n, lx + 28, yy0, 28, 400, MU);
        lx += 28 + w + 34;
      });
    }
    yy0 += 60;
    {
      const cx = bx0 + 34 + 130,
        cy = yy0 + 130;
      donut(x1, cx, cy, 130, 38, v.total);
      ct(x1, String(v.total[0]), cx, cy - 52, 68, 800, TXC);
      ct(x1, rjm ? 'за откл.' : 'за', cx, cy + 24, 38, 700, MU);
      const lx = bx0 + 360,
        rx = bx1 - 40;
      (rjm ? REJ_CATS_S : CATS_S).forEach((n, i) => {
        const yy = yy0 + 22 + i * 62;
        x1.fillStyle = COLS4[i];
        x1.beginPath();
        x1.arc(lx + 11, yy + 21, 11, 0, Math.PI * 2);
        x1.fill();
        tx(x1, n, lx + 40, yy, 36, 400, MU);
        const s = String(v.total[i]);
        fnt(x1, 40, 800);
        tx(x1, s, rx - x1.measureText(s).width, yy - 2, 40, 800, COLS4[i]);
      });
    }
    yy0 += 290;
    if (v.fr) {
      x1.fillStyle = GRB;
      x1.fillRect(bx0 + 34, yy0, bx1 - bx0 - 68, 2);
      yy0 += 30;
      const step = (bx1 - bx0 - 40) / 6;
      F.forEach((n, i) => {
        const f = v.fr![n];
        const cx = bx0 + 20 + step * i + step / 2;
        const vv = f.v;
        const sz = f.size || vv.reduce((q, w) => q + w, 0) || 1;
        ct(x1, n, cx, yy0, 30, 800, TXC);
        ct(x1, `(${f.size})`, cx, yy0 + 38, 22, 400, MU);
        const cy = yy0 + 150;
        donut(x1, cx, cy, 66, 16, vv);
        let k = 0;
        vv.forEach((q, j) => {
          if (q > vv[k]) k = j;
        });
        ctMid(x1, `${Math.round((100 * vv[k]) / sz)}%`, cx, cy, 32, 800, TXC);
        frCounts(x1, vv, cx, cy, 66);
      });
    }
    y = by0 + (v.fr ? 760 : 380) + 40;
  } else {
    {
      const cx = L + 130,
        cy = y + 130;
      donut(x1, cx, cy, 125, 40, v.total);
      ct(x1, String(v.total[0]), cx, cy - 46, 66, 800, TXC);
      ct(x1, rjm ? 'за откл.' : 'за', cx, cy + 30, 26, 400, MU);
      const lx = L + 320,
        rx = RFULL - 20;
      (rjm ? REJ_CATS : CATS).forEach((n, i) => {
        const yy = y + 20 + i * 62;
        x1.fillStyle = COLS4[i];
        x1.beginPath();
        x1.arc(lx + 11, yy + 23, 11, 0, Math.PI * 2);
        x1.fill();
        tx(x1, n, lx + 40, yy, 34, 400, TXC);
        const s = String(v.total[i]);
        fnt(x1, 38, 800);
        tx(x1, s, rx - x1.measureText(s).width, yy - 2, 38, 800, COLS4[i]);
      });
    }
    y += 290;
    if (v.fr) {
      x1.fillStyle = GRB;
      x1.fillRect(L, y - 1, RLOW - L, 2);
      y += 24;
      tx(x1, 'ПО ФРАКЦИЯМ', L, y, 24, 800, MU);
      y += 50;
      const step = (RLOW - 5 - L) / 6;
      F.forEach((n, i) => {
        const f = v.fr![n];
        const cx = L + step * i + step / 2;
        const vv = f.v;
        const sz = f.size || vv.reduce((a, b) => a + b, 0) || 1;
        ct(x1, n, cx, y, 28, 800, TXC);
        ct(x1, `(${f.size})`, cx, y + 36, 20, 400, MU);
        const cy = y + 140;
        donut(x1, cx, cy, 66, 16, vv);
        let k = 0;
        vv.forEach((q, j) => {
          if (q > vv[k]) k = j;
        });
        ctMid(x1, `${Math.round((100 * vv[k]) / sz)}%`, cx, cy, 32, 800, TXC);
        frCounts(x1, vv, cx, cy, 66);
      });
      y += 290;
    }
  }
  y += 50;
  tx(x1, 'Календарь законов', L, y, 24, 700, BL);
  // card 2
  const [c2, x2] = mk();
  y = header(x2);
  fnt(x2, 50, 800);
  wrap(x2, v.q, RFULL - L)
    .slice(0, 2)
    .forEach((l) => {
      tx(x2, l, L, y, 50, 800, TXC);
      y += 62;
    });
  y += 10;
  const pc2 = y + 23;
  const pw2 = pill(x2, pillT, L, pc2, 46, 26, 24, 200, pillC[0], pillC[1]);
  fnt(x2, 28, 500);
  {
    const mm = x2.measureText('Н');
    tx(
      x2,
      [`${v.total[0]} за из 450`, rw].filter(Boolean).join(' · '),
      L + pw2 + 20,
      pc2 - (mm.actualBoundingBoxDescent - mm.actualBoundingBoxAscent) / 2,
      28,
      500,
      MU,
    );
  }
  y += 80;
  const tot = v.total[0];

  const secs: [string, string[]][] = [
    ...(ctx.sut ? [['СУТЬ', ctx.sut] as [string, string[]]] : []),
    ...(ctx.who ? [[v.ok ? 'КОГО КОСНЕТСЯ' : 'КОГО КОСНУЛОСЬ БЫ', [ctx.who]] as [string, string[]]] : []),
    ...(ctx.next.length ? [[v.ok ? 'ЧТО ДАЛЬШЕ' : 'ПОЧЕМУ ОТКЛОНИЛИ', ctx.next] as [string, string[]]] : []),
  ];
  // t302: whole blocks only; a block that does not fit moves to the next image
  const out = [c1, c2];
  let cx: CanvasRenderingContext2D = x2;
  const LIM = 1740;
  const yo2 = (q: string) => q.replace(/ё/g, 'е').replace(/Ё/g, 'Е');
  const page = (sec: string) => {
    const [c, x] = mk();
    out.push(c);
    cx = x;
    y = header(x);
    fnt(x, 44, 800);
    wrap(x, v.q, RFULL - L)
      .slice(0, 2)
      .forEach((l) => {
        tx(x, l, L, y, 44, 800, TXC);
        y += 56;
      });
    y += 6;
    const pc = y + 23;
    const pw = pill(x, pillT, L, pc, 46, 26, 24, 200, pillC[0], pillC[1]);
    fnt(x, 28, 500);
    {
      const mm = x.measureText('Н');
      tx(
        x,
        [bn ? `№ ${bn}` : '', rw].filter(Boolean).join(' · '),
        L + pw + 20,
        pc - (mm.actualBoundingBoxDescent - mm.actualBoundingBoxAscent) / 2,
        28,
        500,
        MU,
      );
    }
    y += 80;
    if (sec) {
      tx(x, sec + ' (ПРОДОЛЖЕНИЕ)', L, y, 27, 800, BL);
      y += 48;
    }
  };
  const W2 = RLOW - L;
  for (const [hd, ps] of secs) {
    ps.forEach((p, pi) => {
      fnt(cx, 37, 400);
      const ls = wrap(cx, p, W2);
      const hh = (pi === 0 ? 48 : 0) + ls.length * 50 + 10;
      if (y + hh > LIM && y > 700) page(pi === 0 ? '' : hd);
      if (pi === 0) {
        tx(cx, hd, L, y, 27, 800, BL);
        y += 48;
      }
      for (const ln of ls) {
        if (y + 50 > LIM) break;
        tx(cx, ln, L, y, 37, 400, TXC);
        y += 50;
      }
      y += 10;
    });
    y += 22;
  }
  if (ctx.bs) {
    const HD = 'ЧТО СЕЙЧАС И ЧТО ПРЕДЛАГАЛОСЬ ИЗМЕНИТЬ';
    page('');
    tx(cx, HD, L, y, 27, 800, BL);
    y += 54;
    ctx.bs.forEach(([was, now], k) => {
      fnt(cx, 34, 400);
      const rows: [string, string][] = [
        ...wrap(cx, yo2(was), RFULL - L - 40).map((l) => ['Что сейчас:', l] as [string, string]),
        ...wrap(cx, yo2(now), RFULL - L - 40).map((l) => ['Что предлагалось изменить:', l] as [string, string]),
      ];
      const need = 38 * 2 + rows.length * 46 + 40;
      if (k > 0 && y + need > LIM) {
        page(HD);
      } else if (k > 0) {
        cx.fillStyle = GRB;
        cx.fillRect(L, y - 14, RFULL - L, 2);
        y += 10;
      }
      let last = '';
      for (const [lab, l] of rows) {
        if (y + 46 > LIM) break;
        if (lab !== last) {
          tx(cx, lab, L, y, 26, 800, MU);
          y += 38;
          last = lab;
        }
        tx(cx, l, L + 20, y, 34, 400, TXC);
        y += 46;
      }
      y += 30;
    });
  }
  out.forEach((c, i) => {
    if (i < 2) return;
    const x = c.getContext('2d')!;
    tx(x, 'Календарь законов', L, 1790, 24, 700, BL);
  });
  return out;
}
