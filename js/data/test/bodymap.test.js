import {bodySvg, classes, onMap, hasPart, figureIs, setFigure} from "../bodymap.js";
import * as FEM from "../bodyfemale.js";
import {partsOf} from "../parts.js";

/* The female figure (4.38): every shape the male one has, every part a piece that exists. */
async function runFemale(t){
  const male=bodySvg({});await setFigure("f");setFigure("f");
  t.eq(figureIs(),"f","a woman's figure is on");t.ok(bodySvg({})!==male&&!/NaN|undefined/.test(bodySvg({})),"and drawn");
  const sh=l=>new Set(l.map(x=>x[0])),F=sh(FEM.FRONT),B=sh(FEM.BACK),lost=[];
  ["Shoulders","Chest","Back","Biceps","Triceps","Glutes","Calves","Quads","Hamstrings","Forearms","Core","Adductors"].forEach(m=>{const c=classes({[m]:"p"});
    Object.keys(c.f).forEach(k=>F.has(k)||lost.push(k));Object.keys(c.b).forEach(k=>B.has(k)||lost.push(k));
    partsOf(m).forEach(p=>{const n=(bodySvg({[p.id]:"p"}).match(/ d=""/g)||[]).length,lit=/class="m( pt)? p"/.test(bodySvg({[p.id]:"p"}));if(n||!lit)lost.push(p.id);});});
  t.eq(lost,[],"every muscle and every part has its pieces on it");
  t.eq((bodySvg({"Core.pf":"p"}).match(/class="m pt p"/g)||[]).length,1,"the pelvic floor is one shape of its own");
  setFigure("m");t.eq(bodySvg({}),male,"and back to the man's, as it was");}

/* lib: the whole library, {name: {m, x}}, as the runner reads it. */
function run(t,lib){
  /* ---- every muscle the library names is on the body ---- */
  const named=new Set();
  for(const n in lib){named.add(lib[n].m);(lib[n].x||[]).forEach(m=>named.add(m));}
  const off=[...named].filter(m=>!onMap(m));
  t.eq(off,[],"every primary and secondary muscle in the library has its shapes");
  t.ok(["Hams & glutes","Upper chest","Traps","Legs"].every(onMap),"and so do the names Progress and the coach use");

  /* ---- which shape lights, and how ---- */
  const c=classes({Quads:"p",Glutes:"s",Hamstrings:"s"});
  t.eq([c.f.quadriceps,c.b.gluteal,c.b.hamstring,c.f.chest],["p","s","s",undefined],"a squat: quads primary, glutes and hamstrings secondary, chest unlit");
  t.eq(classes({Back:"s",Traps:"p"}).b.trapezius,"p","a shape lit twice keeps the stronger");
  t.eq(classes({Shoulders:"p"}),{f:{deltoids:"p"},b:{deltoids:"p"},pf:[],pb:[]},"the shoulders show front and back");
  t.eq([0,.1,.3,.6,.9,1].map(v=>classes({Chest:v}).f.chest),[undefined,"h1","h2","h3","h4","h4"],"a week's share shades in four steps; nothing done stays unlit");
  t.eq(classes({Nowhere:"p",Chest:"x"}),{f:{},b:{},pf:[],pb:[]},"an unknown muscle or mark lights nothing");

  /* ---- a part lights its own piece, not its whole muscle (owner, 21 Dec) ---- */
  const MUS=["Shoulders","Chest","Back","Biceps","Triceps","Glutes","Calves","Quads","Hamstrings","Forearms","Core"];
  const ids=MUS.flatMap(m=>partsOf(m).map(p=>p.id));
  t.eq(ids.filter(id=>!hasPart(id)),[],"every part someone can pick has its own piece of the drawing");
  const up=classes({"Chest.upper":"p"});
  t.eq([up.f.chest,up.pf.length,up.pf[0].r[3]<400],[undefined,1,true],"upper chest: a band at the top of the pecs, the rest of the chest unlit");
  const sig=id=>{const c=classes({[id]:"p"});return JSON.stringify([c.pf,c.pb].map(l=>l.map(o=>[o.sh,o.i,o.r])));};
  MUS.forEach(m=>{const ps=partsOf(m).map(p=>sig(p.id));t.eq(new Set(ps).size,ps.length,m+": each part is drawn differently");});
  t.eq(classes({Chest:"p","Chest.upper":"p"}).pf.length>0&&/class="pt"/.test(bodySvg({Chest:"p","Chest.upper":"p"}))===false,true,"the whole muscle lit: no band drawn over it");
  const gm=bodySvg({"Glutes.med":"p"});
  t.eq([(gm.match(/class="m pt p"/g)||[]).length,/class="m s"|class="m p"/.test(gm)],[2,false],"gluteus medius: its two pieces, nothing else lit");

  /* ---- the drawing ---- */
  const svg=bodySvg({Core:"p"},'Primary: "Core" & more');
  t.ok(/^<svg class="bmap" viewBox="0 0 1448 1448" role="img" aria-label="Primary: &#34;Core&#34; &#38; more"/.test(svg),"labelled, with the label escaped");
  t.eq((svg.match(/class="m p"/g)||[]).length,2,"core lights the abs and the obliques");
  t.ok(/class="b"/.test(svg)&&!/class="b [ps]/.test(svg),"the head, hands and feet are drawn but never lit");
  t.ok(/aria-hidden="true"/.test(bodySvg({})),"with no label it is hidden from screen readers");
  const paths=svg.match(/ d="[^"]*"/g)||[];
  t.ok(paths.length>30&&paths.every(d=>/^ d="M[-\d.]/.test(d)),"every shape is a path that starts with a move");
}
export {run, runFemale};
