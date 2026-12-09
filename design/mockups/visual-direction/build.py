#!/usr/bin/env python3
"""Generate the Case File refinement artifact for Picross: Cryptozoology.

v1 pitched three directions (Letterpress / Darkroom / Case File). Case File won.
This build compares that first pass against a revision driven by three notes:
  1. the grid must be large and the focus as much as possible
  2. the "CASE FILE . PNW" tab looks dull
  3. the bottom bar could use a more interesting look
"""
import json, pathlib

P = json.loads(pathlib.Path('puzzle.json').read_text())
GRID, ROWS, COLS = P['grid'], P['rows'], P['cols']
NR, NC = len(GRID), len(GRID[0])

# Mid-solve: top half worked out, bottom still blank. Stores want boards that
# look played, with varied marks (app-launch playbook 1.10b).
SOLVED_ROWS = 7
MARKED = {(0, 0), (0, 3), (1, 4), (2, 5), (3, 0), (4, 0), (4, 9), (5, 9), (6, 0), (2, 9)}


def board_html() -> str:
    out = ['<div class="board">', '<div class="bcorner"></div>', '<div class="bcols">']
    for c in range(NC):
        nums = ''.join('<i>%d</i>' % n for n in COLS[c] if n)
        out.append('<span class="clue%s">%s</span>' % (' lead' if c % 5 == 0 else '', nums))
    out.append('</div><div class="brows">')
    for r in range(NR):
        nums = ''.join('<i>%d</i>' % n for n in ROWS[r] if n)
        out.append('<span class="clue%s">%s</span>' % (' lead' if r % 5 == 0 else '', nums))
    out.append('</div><div class="bcells">')
    for r in range(NR):
        for c in range(NC):
            cls = ['cell']
            if r < SOLVED_ROWS and GRID[r][c]:
                cls.append('on')
            elif (r, c) in MARKED:
                cls.append('x')
            if r % 5 == 0:
                cls.append('tr')
            if c % 5 == 0:
                cls.append('tc')
            glyph = '<b>\u00d7</b>' if 'x' in cls else ''
            out.append('<span class="%s">%s</span>' % (' '.join(cls), glyph))
    out.append('</div></div>')
    return ''.join(out)


BOARD = board_html()

# --- v1: the Case File screen exactly as it was pitched ---------------------
SCREEN_V1 = (
    '<div class="ftab">CASE FILE \u00b7 PNW</div>'
    '<div class="fcard">'
    '<div class="shead"><span class="sback">\u2039</span><span class="stier">EASY</span></div>'
    '<div class="stitle">SIGHTING 028</div>'
    '<div class="ssub">Skookum Ridge</div>'
    '<div class="smeta"><span class="hearts"><i>\u2665</i><i>\u2665</i>'
    '<i class="spent">\u2665</i></span><span class="timer">04:17</span></div>'
    '<div class="bwrap">' + BOARD + '</div></div>'
    '<div class="fstamp">UNVERIFIED</div>'
    '<div class="stools">'
    '<span class="tool live"><b>\u25a0</b></span><span class="tool"><b>\u2a2f</b></span>'
    '<span class="tool"><b>\u21b6</b></span><span class="tool hint"><b>?</b><em>3</em></span>'
    '</div>'
)

# --- v2: board-first, with a real divider tab and a tool tray ---------------
TAB_V2 = (
    '<div class="ftab2"><span class="tspine"></span>'
    '<span class="tlabel"><b>PACIFIC NORTHWEST</b><em>FILE 028 / 060</em></span></div>'
)
HEAD_V2 = (
    '<div class="fhead"><span class="fback">\u2039</span>'
    '<span class="fhmid"><b>SIGHTING 028</b><i>Skookum Ridge</i></span>'
    '<span class="stier">EASY</span></div>'
    '<div class="fstatus"><span><em>LIVES</em><i class="hearts">\u2665\u2665'
    '<s>\u2665</s></i></span><span><em>ELAPSED</em><i class="timer">04:17</i></span></div>'
)
TRAY_V2 = (
    '<div class="tray">'
    '<span class="tkey live"><i class="cap"><b>\u25a0</b></i><i class="lab">FILL</i></span>'
    '<span class="tkey"><i class="cap mark"><b>\u00d7</b></i><i class="lab">MARK</i></span>'
    '<span class="tkey"><i class="cap"><b>\u21b6</b></i><i class="lab">UNDO</i></span>'
    '<span class="tkey"><i class="cap"><b>?</b><em>3</em></i><i class="lab">HINT</i></span>'
    '</div>'
)
SCREEN_V2 = (
    TAB_V2 + HEAD_V2 +
    '<div class="fbody"><div class="fcard2">' + BOARD +
    '<span class="fstamp2">UNVERIFIED</span></div></div>' +
    TRAY_V2
)

HTML = '''<title>Case File \u2014 Revised</title>
<link rel="stylesheet" href="fonts.css">
<style>
:root{
  --paper:#F1E8D3; --paper-hi:#FBF4E2; --paper-aged:#E4D7BA; --paper-edge:#B7A47C;
  --ink:#2B241B; --ink-soft:#4A3D2C; --ink-fade:#7A6849;
  --stamp:#9B3B2E; --candle:#C98A3C; --moss:#5D6B4E;
  --ground:#DCD0B2; --panel:#EDE3CB; --rule:rgba(138,116,67,.34);
  --body:#3B3124; --muted:#6B5B41;
  --grain:url("data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'180\\' height=\\'180\\'%3E%3Cfilter id=\\'n\\'%3E%3CfeTurbulence type=\\'fractalNoise\\' baseFrequency=\\'0.85\\' numOctaves=\\'3\\' stitchTiles=\\'stitch\\'/%3E%3C/filter%3E%3Crect width=\\'100%25\\' height=\\'100%25\\' filter=\\'url(%23n)\\'/%3E%3C/svg%3E");
}
@media (prefers-color-scheme:dark){
  :root{--ground:#171208;--panel:#221B12;--rule:rgba(201,138,60,.28);--body:#E3D8BC;--muted:#A4916B;}
}
:root[data-theme="dark"]{--ground:#171208;--panel:#221B12;--rule:rgba(201,138,60,.28);
  --body:#E3D8BC;--muted:#A4916B;}
:root[data-theme="light"]{--ground:#DCD0B2;--panel:#EDE3CB;--rule:rgba(138,116,67,.34);
  --body:#3B3124;--muted:#6B5B41;}

*{box-sizing:border-box}
body{margin:0;background:var(--ground);color:var(--body);
  font-family:'Courier Prime',ui-monospace,monospace;font-size:15px;line-height:1.65;
  -webkit-font-smoothing:antialiased;}
.wrap{max-width:1180px;margin:0 auto;padding:40px 24px 80px;}
h1,h2,h3{font-family:'Special Elite',ui-monospace,monospace;font-weight:400;margin:0;
  text-wrap:balance;letter-spacing:.01em;}
code{font-size:.92em;color:var(--stamp);}

.mast{border-top:3px double var(--rule);border-bottom:3px double var(--rule);
  padding:26px 0;margin-bottom:34px;}
.eyebrow{font-size:11px;letter-spacing:.34em;text-transform:uppercase;color:var(--stamp);margin:0 0 10px;}
.mast h1{font-size:clamp(28px,5.2vw,46px);line-height:1.08;color:var(--body);}
.mast .sub{color:var(--muted);max-width:64ch;margin:14px 0 0;font-size:14px;}
.briefs{list-style:none;padding:0;margin:20px 0 0;display:flex;flex-direction:column;gap:9px;max-width:68ch;}
.briefs li{display:flex;gap:12px;align-items:baseline;font-size:13.5px;color:var(--body);}
.briefs q{font-style:italic;color:var(--muted);}
.briefs b{font-family:'Special Elite',monospace;font-weight:400;color:var(--stamp);
  font-size:11px;letter-spacing:.2em;white-space:nowrap;}

/* ---- compare ----------------------------------------------------- */
.compare{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:40px;
  justify-items:center;margin:0 0 50px;}
@media (max-width:860px){.compare{grid-template-columns:1fr;gap:36px;}}
.col{display:flex;flex-direction:column;align-items:center;gap:13px;max-width:360px;}
.coltag{font-size:11px;letter-spacing:.26em;text-transform:uppercase;color:var(--muted);
  text-align:center;}
.coltag b{display:block;font-family:'Special Elite',monospace;font-weight:400;font-size:17px;
  letter-spacing:.04em;color:var(--body);margin-bottom:3px;}
.col.win .coltag b{color:var(--stamp);}
.colnote{font-size:12.5px;color:var(--muted);text-align:center;margin:0;}

/* ---- phone shell ------------------------------------------------- */
.phone{width:322px;padding:11px;border-radius:40px;background:linear-gradient(170deg,#4A3D2C,#2B241B);
  box-shadow:0 20px 44px rgba(20,14,6,.42),inset 0 1px 0 rgba(255,255,255,.14);}
.screen{position:relative;width:300px;height:650px;border-radius:30px;overflow:hidden;
  display:flex;flex-direction:column;font-family:'Courier Prime',monospace;color:var(--ink);
  background:linear-gradient(172deg,#D2B684,#BC9D6A);}
.screen::after{content:'';position:absolute;inset:0;pointer-events:none;
  background:var(--grain);opacity:.16;mix-blend-mode:multiply;}

/* ---- board skeleton ---------------------------------------------- */
.board{--cs:16px;--gut:42px;display:grid;
  grid-template-columns:var(--gut) repeat(NCOL,var(--cs));
  grid-template-rows:var(--gut) repeat(NROW,var(--cs));}
.bcols{grid-column:2;grid-row:1;display:grid;grid-template-columns:repeat(NCOL,var(--cs));}
.brows{grid-column:1;grid-row:2;display:grid;grid-template-rows:repeat(NROW,var(--cs));}
.bcells{grid-column:2;grid-row:2;display:grid;
  grid-template-columns:repeat(NCOL,var(--cs));grid-template-rows:repeat(NROW,var(--cs));}
.bcols .clue{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:3px;}
.brows .clue{display:flex;align-items:center;justify-content:flex-end;gap:4px;padding-right:5px;}
.clue i{font-style:normal;font-size:10px;line-height:1.12;color:var(--ink-soft);
  font-variant-numeric:tabular-nums;}
.cell{position:relative;display:flex;align-items:center;justify-content:center;
  border-right:1px solid rgba(138,116,67,.42);border-bottom:1px solid rgba(138,116,67,.42);
  background:#FDF9EC;}
.cell.tr{border-top:1px solid rgba(74,61,44,.55);}
.cell.tc{border-left:1px solid rgba(74,61,44,.55);}
.cell.on{background:linear-gradient(162deg,#3A3124,#241E16);}
.cell b{font-weight:400;font-size:11px;color:#A8402F;}

/* ================= v1 \u2014 as pitched ============================== */
.v1 .ftab{align-self:flex-start;margin:14px 0 0 18px;padding:7px 20px 8px;
  font-family:'Special Elite',monospace;font-size:10px;letter-spacing:.22em;color:#4A3722;
  background:linear-gradient(176deg,#E0C796,#CFB07C);border-radius:6px 6px 0 0;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.55);}
.v1 .fcard{position:relative;margin:0 13px;padding:15px 13px 13px;border-radius:3px;
  background:linear-gradient(174deg,#FCF7E8,#F2E9D2);transform:rotate(-.9deg);
  box-shadow:0 2px 0 rgba(255,255,255,.6),0 12px 26px rgba(60,42,16,.4);}
.v1 .fcard::before{content:'';position:absolute;top:104px;left:-9px;width:24px;height:32px;
  border:3px solid #9A8A74;border-radius:9px;border-bottom-color:transparent;
  transform:rotate(-90deg);box-shadow:0 2px 3px rgba(60,42,16,.4);}
.v1 .shead{display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;}
.v1 .sback{font-size:26px;line-height:1;}
.v1 .stitle{font-family:'Special Elite',monospace;font-size:19px;margin-top:8px;}
.v1 .ssub{font-style:italic;font-size:12px;color:var(--ink-fade);}
.v1 .smeta{display:flex;flex-direction:column;align-items:center;gap:2px;margin-top:10px;}
.v1 .hearts{display:flex;gap:7px;}
.v1 .hearts i{font-style:normal;color:var(--stamp);font-size:15px;}
.v1 .hearts .spent{color:var(--paper-edge);}
.v1 .timer{font-size:15px;letter-spacing:.08em;color:var(--ink-soft);font-variant-numeric:tabular-nums;}
.v1 .bwrap{display:flex;justify-content:center;padding:8px 0 2px;}
.v1 .fstamp{align-self:flex-end;margin:16px 20px 0 0;transform:rotate(-7deg);
  font-family:'Special Elite',monospace;font-size:13px;letter-spacing:.2em;color:#A8402F;
  border:2px solid #A8402F;border-radius:3px;padding:5px 12px;opacity:.82;}
.v1 .stools{display:flex;justify-content:space-between;align-items:center;
  margin:auto 13px 12px;padding:11px 9px;border-radius:4px;
  background:linear-gradient(176deg,#E0C796,#C9A974);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 -2px 10px rgba(60,42,16,.25);}
.v1 .tool{width:40px;height:40px;border-radius:4px;display:flex;align-items:center;justify-content:center;
  position:relative;background:linear-gradient(176deg,#FCF7E8,#EADFC2);color:#3B3124;
  box-shadow:0 2px 0 #9D8355,0 4px 7px rgba(60,42,16,.35);}
.v1 .tool.live{background:linear-gradient(176deg,#453A2A,#2B241B);color:#FBF4E2;
  box-shadow:0 2px 0 #171209,0 4px 7px rgba(60,42,16,.4);}
.v1 .tool b{font-weight:400;font-size:15px;}
.v1 .tool em{position:absolute;top:-5px;right:-5px;width:17px;height:17px;border-radius:50%;
  background:#A8402F;color:#FBF0DC;font-style:normal;font-size:10px;
  display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 #6A2114;}

/* ================= v2 \u2014 board-first =============================== */
/* Divider tab: kraft body, region-tint spine, typed sticker. Replaces the
   flat letterspaced caps that read as dull. */
.v2 .ftab2{align-self:flex-start;display:flex;align-items:stretch;margin:13px 0 0 11px;
  border-radius:5px 5px 0 0;overflow:hidden;
  background:linear-gradient(176deg,#E6CE9D,#CFB07C);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 3px 7px rgba(60,42,16,.3);}
.v2 .tspine{width:8px;background:linear-gradient(176deg,#6E7E5C,#4C5940);
  box-shadow:inset -1px 0 0 rgba(0,0,0,.2);}
.v2 .tlabel{margin:5px 9px 6px 7px;padding:4px 11px 5px;border-radius:2px;
  background:linear-gradient(174deg,#FDF8EA,#F3EBD6);
  box-shadow:inset 0 0 0 1px rgba(138,116,67,.32),0 1px 2px rgba(60,42,16,.22);
  display:flex;flex-direction:column;line-height:1.25;}
.v2 .tlabel b{font-family:'Special Elite',monospace;font-weight:400;font-size:10px;
  letter-spacing:.17em;color:#33281A;}
.v2 .tlabel em{font-style:normal;font-size:7.5px;letter-spacing:.17em;color:#8A7347;margin-top:1px;}

.v2 .fhead{display:flex;align-items:center;gap:10px;padding:9px 13px 0;}
.v2 .fback{width:28px;height:28px;flex:none;border-radius:50%;display:flex;align-items:center;
  justify-content:center;font-size:19px;line-height:1;color:#F3EBD6;
  background:linear-gradient(176deg,#4A3B26,#2E2416);box-shadow:0 2px 0 #1C150C,0 3px 6px rgba(60,42,16,.4);}
.v2 .fhmid{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.15;}
.v2 .fhmid b{font-family:'Special Elite',monospace;font-weight:400;font-size:20px;color:#2B241B;
  text-shadow:0 1px 0 rgba(255,255,255,.35);}
.v2 .fhmid i{font-style:italic;font-size:11px;color:#6B5733;}
.v2 .stier{font-family:'Special Elite',monospace;font-size:9.5px;letter-spacing:.16em;flex:none;
  padding:4px 9px;background:linear-gradient(176deg,#6E7E5C,#4C5940);color:#F6F1DE;border-radius:2px;
  box-shadow:0 2px 0 #333D2A;}
/* Typed status line beats two bare glyph rows and costs less height. */
.v2 .fstatus{display:flex;justify-content:space-between;margin:8px 13px 0;padding:4px 10px;
  border-radius:3px;background:rgba(255,250,235,.34);
  box-shadow:inset 0 0 0 1px rgba(138,116,67,.26);}
.v2 .fstatus span{display:flex;align-items:center;gap:7px;}
.v2 .fstatus em{font-style:normal;font-size:8px;letter-spacing:.18em;color:#7A6238;}
.v2 .hearts{font-style:normal;font-size:12px;color:var(--stamp);letter-spacing:1px;}
.v2 .hearts s{text-decoration:none;color:#B29A6A;}
.v2 .timer{font-style:normal;font-size:13px;color:#3B3124;font-variant-numeric:tabular-nums;
  letter-spacing:.06em;}

/* The card IS the board now: header moved out onto the folder, near full-bleed,
   rotation cut to half a degree so the grid reads straight. */
.v2 .fbody{flex:1;display:flex;align-items:center;justify-content:center;margin:11px 8px 0;}
/* The card is sized by the board, not stretched to fill: a sheet of paper cut
   to its content. Bigger grids grow the sheet instead of leaving it half empty. */
.v2 .fcard2{position:relative;padding:14px 12px;border-radius:3px;
  background:linear-gradient(174deg,#FCF7E8,#F2E9D2);transform:rotate(-.4deg);
  box-shadow:0 2px 0 rgba(255,255,255,.6),0 14px 30px rgba(60,42,16,.42);}
.v2 .board{--cs:20px;--gut:36px;}
.v2 .clue i{font-size:11px;}
/* Stamp is absolute, so it costs the board no height. */
.v2 .fstamp2{position:absolute;right:-6px;bottom:-11px;transform:rotate(-7deg);
  font-family:'Special Elite',monospace;font-size:12px;letter-spacing:.2em;color:#A8402F;
  border:2px solid #A8402F;border-radius:3px;padding:4px 10px;opacity:.66;
  background:rgba(252,247,232,.72);}

/* Tool tray: evidence-box lid. Cream keys with real lips on dark board, the
   active tool pressed INTO the tray rather than raised. */
.v2 .tray{position:relative;display:flex;justify-content:space-between;
  margin:12px 8px 11px;padding:11px 10px 9px;border-radius:7px;
  background:linear-gradient(176deg,#4E3E28,#2C2215);
  box-shadow:inset 0 1px 0 rgba(226,201,152,.3),0 4px 0 #1A1309,0 8px 16px rgba(40,26,8,.45);}
.v2 .tray::before{content:'';position:absolute;inset:4px;border:1px dashed rgba(226,201,152,.26);
  border-radius:4px;pointer-events:none;}
.v2 .tkey{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;}
.v2 .cap{position:relative;width:50px;height:38px;border-radius:7px;display:flex;
  align-items:center;justify-content:center;font-style:normal;
  background:linear-gradient(176deg,#FDF8EA,#E7DBBC);color:#2B241B;
  box-shadow:0 3px 0 #9D8355,0 5px 8px rgba(26,19,9,.45),inset 0 1px 0 rgba(255,255,255,.9);}
.v2 .cap.mark b{color:#A8402F;}
.v2 .cap b{font-weight:400;font-size:17px;}
.v2 .tkey.live .cap{background:linear-gradient(176deg,#241C12,#120D07);color:#F3EBD6;
  box-shadow:inset 0 3px 7px rgba(0,0,0,.75),0 1px 0 rgba(226,201,152,.22);}
.v2 .cap em{position:absolute;top:-6px;right:-6px;width:18px;height:18px;border-radius:50%;
  background:linear-gradient(176deg,#DCA94F,#B07C25);color:#2A1D08;font-style:normal;font-size:10px;
  display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 #6E4A0E;}
.v2 .lab{font-style:normal;font-size:8px;letter-spacing:.17em;color:#C3AC7E;}
.v2 .tkey.live .lab{color:#E8C98A;}

/* ---- callouts ---------------------------------------------------- */
.call{border-top:1px solid var(--rule);padding-top:26px;margin-bottom:46px;}
.call h2{font-size:clamp(20px,3vw,28px);margin-bottom:6px;}
.call .lede{color:var(--muted);max-width:66ch;font-size:14px;margin:0 0 22px;}
.grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:26px;}
.card{background:var(--panel);border:1px solid var(--rule);border-radius:3px;padding:20px;}
.card h3{font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--stamp);margin-bottom:12px;}
.card ul{margin:0;padding-left:19px;font-size:13.5px;color:var(--body);}
.card li{margin-bottom:7px;}
.card li:last-child{margin-bottom:0;}
.demo{display:flex;justify-content:center;padding:16px 0 20px;
  background:linear-gradient(172deg,#D2B684,#BC9D6A);border-radius:3px;margin-bottom:16px;}
.demo.lid{background:linear-gradient(172deg,#C6A773,#B08F5F);}
.demo .ftab2{margin:0;}

.open{border-top:3px double var(--rule);padding-top:26px;}
.open h2{font-size:22px;margin-bottom:12px;}
.open ol{color:var(--body);max-width:72ch;font-size:14px;padding-left:22px;margin:0;}
.open li{margin-bottom:10px;}
.open li b{font-family:'Special Elite',monospace;font-weight:400;}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>

<div class="wrap">
  <header class="mast">
    <p class="eyebrow">Direction locked \u00b7 revision 2</p>
    <h1>Case File</h1>
    <p class="sub">Same board \u2014 The Coyote, Case 028, mid-solve \u2014 and the same palette and
      typefaces as the app already ships. What moved is where the attention goes.</p>
    <ul class="briefs">
      <li><b>NOTE 1</b><q>the grid itself needs to be large and the focus as much as possible</q></li>
      <li><b>NOTE 2</b><q>"CASE FILE \u00b7 PNW" looks dull</q></li>
      <li><b>NOTE 3</b><q>bottom bar could use a more interesting look</q></li>
    </ul>
  </header>

  <section class="compare">
    <div class="col">
      <p class="coltag"><b>Revision 1</b>as pitched</p>
      <div class="phone v1"><div class="screen">SCREEN_V1</div></div>
      <p class="colnote">Board is one element among six. Cell size 16px,
        occupying roughly a third of the screen.</p>
    </div>
    <div class="col win">
      <p class="coltag"><b>Revision 2</b>board-first</p>
      <div class="phone v2"><div class="screen">SCREEN_V2</div></div>
      <p class="colnote">Board is the subject. Cell size 20px \u2014 <b>56% more area per cell</b>
        and <b>36% more board</b> on the identical puzzle, with chrome that got more
        interesting, not less.</p>
    </div>
  </section>

  <section class="call">
    <h2>Note 1 \u2014 Make the grid the subject</h2>
    <p class="lede">The card stops being a container with a header on it and becomes the evidence
      itself. Everything that was sitting on the card moved off onto the folder around it.</p>
    <div class="grid3">
      <div class="card">
        <h3>What moved out</h3>
        <ul>
          <li>Title, subtitle, back button and difficulty badge now sit on the kraft, above the card</li>
          <li>Lives and timer became one typed status line instead of two stacked rows</li>
          <li>The stamp is absolutely positioned over the card corner, so it costs the board no height</li>
          <li>The paperclip is gone \u2014 it encoded nothing</li>
        </ul>
      </div>
      <div class="card">
        <h3>What that bought</h3>
        <ul>
          <li>Cell size 16px &rarr; <b>20px</b> — 56% more area per cell, and 36% more board once the
            fixed 36px clue gutter is counted in</li>
          <li>Board goes from 222&times;237 to 258&times;278, now 37% of the whole screen</li>
          <li>Card margins 13px &rarr; 8px, and the card is cut to the board rather than stretched</li>
          <li>Rotation cut from &minus;0.9&deg; to &minus;0.4&deg; so the grid reads straight while the card still sits off-axis</li>
          <li>About 150px of vertical slack left over \u2014 headroom for the 25&times;25 boards</li>
        </ul>
      </div>
      <div class="card">
        <h3>Still to resolve</h3>
        <ul>
          <li>At 25&times;25 the cell hits the 14px floor in <code>layout.ts</code> and the board must scroll \u2014 needs a rule for when the card goes truly full-bleed</li>
          <li>Clue gutter is fixed at 36px; three-digit clue stacks on big boards will need more</li>
          <li>Landscape is out of scope \u2014 the app is portrait-locked</li>
        </ul>
      </div>
    </div>
  </section>

  <section class="call">
    <h2>Note 2 \u2014 The tab</h2>
    <p class="lede">It was flat kraft with letterspaced caps. Now it is an actual file divider:
      a kraft body, a region-tint spine, and a typed sticker that carries the region name and your
      progress through it.</p>
    <div class="grid3">
      <div class="card">
        <h3>Revised tab</h3>
        <div class="demo v2">TAB_DEMO</div>
        <ul>
          <li>The spine is the region tint, so the five regions are five different coloured dividers</li>
          <li>The sticker is a separate paper layer with its own hairline and shadow</li>
          <li><code>FILE 028 / 060</code> replaces decoration with your actual position in the region</li>
        </ul>
      </div>
      <div class="card">
        <h3>Why it reads better</h3>
        <ul>
          <li>Three materials (kraft, ink, sticker) instead of one flat fill</li>
          <li>Region colour finally appears on the play screen \u2014 today it only shows in the regions list</li>
          <li>The label says something true rather than repeating the word "case file" at you</li>
        </ul>
      </div>
      <div class="card">
        <h3>Spine colours</h3>
        <ul>
          <li>Pacific Northwest &mdash; moss <code>#5D6B4E</code></li>
          <li>Appalachia &mdash; rust <code>#9C5A3C</code></li>
          <li>Great Lakes &mdash; slate <code>#586A78</code></li>
          <li>Desert Southwest &mdash; ochre <code>#B5793A</code></li>
          <li>New England &mdash; needs a fifth tint; <code>colors.ts</code> only defines four</li>
        </ul>
      </div>
    </div>
  </section>

  <section class="call">
    <h2>Note 3 \u2014 The tool tray</h2>
    <p class="lede">It was a pale kraft strip with four identical squares. Now it is the lid of the
      evidence box: cream keys with real bottom lips on dark board, stitched edge, typed labels.</p>
    <div class="grid3">
      <div class="card">
        <h3>Revised tray</h3>
        <div class="demo lid v2">TRAY_DEMO</div>
        <ul>
          <li>The active tool is pressed <em>into</em> the tray \u2014 inset shadow, no lip</li>
          <li>Every other key is raised, so which one is live reads without colour</li>
          <li>Typed labels under each key; the mark key keeps the stamp-red glyph</li>
        </ul>
      </div>
      <div class="card">
        <h3>Why pressed-in</h3>
        <ul>
          <li>Today the active tool is just a dark square \u2014 the same treatment a disabled control would get</li>
          <li>Depth carries the state, so it survives greyscale and colour-blind viewers</li>
          <li>It matches how the rest of the direction works: everything is a physical object</li>
        </ul>
      </div>
      <div class="card">
        <h3>Still to resolve</h3>
        <ul>
          <li>Undo greys out when the stack is empty \u2014 needs a flat, lipless locked face, not just lower opacity</li>
          <li>Hint count badge at zero should disappear, not show <code>0</code></li>
          <li>Keys are 50&times;38px here; the real target must clear 44pt per <code>layout.touchTarget</code></li>
        </ul>
      </div>
    </div>
  </section>

  <section class="open">
    <h2>Before I write the spec</h2>
    <ol>
      <li><b>Is revision 2 the direction?</b> If the board still is not dominant enough I can push
        further \u2014 the next step is dropping the status line onto the tab row and taking the card
        truly full-bleed.</li>
      <li><b>The stamp.</b> Right now <code>UNVERIFIED</code> sits faint over the card corner.
        I want it to slam over to <code>SIGHTING CONFIRMED</code> on the final cell and carry
        into the reveal screen \u2014 worth confirming you want the win moment there.</li>
      <li><b>New England needs a fifth region tint.</b> <code>colors.ts</code> defines four and the
        app has five regions, so the regions list is reusing one. The tab spine makes that visible.</li>
    </ol>
  </section>
</div>
'''

HTML = (HTML
        .replace('SCREEN_V1', SCREEN_V1)
        .replace('SCREEN_V2', SCREEN_V2)
        .replace('TAB_DEMO', TAB_V2)
        .replace('TRAY_DEMO', TRAY_V2)
        .replace('NCOL', str(NC))
        .replace('NROW', str(NR)))
# Pure ASCII with numeric entities: the artifact wrapper owns <head>, so our own
# <meta charset> would land too late to affect parsing.
pathlib.Path('index.html').write_bytes(HTML.encode('ascii', 'xmlcharrefreplace'))
print('index.html', pathlib.Path('index.html').stat().st_size, 'bytes')
