import {readTile, tileLatLon, tileXY, tilesFor} from "../tiles.js";
import {routeFit, routeXY} from "../run.js";
import {madeTile} from "./tile-fixture.js";
/* The real streets under a route (owner, 26 Dec: "actually map to the map?"). */
function run(t){
  var r=readTile(madeTile(),["water","transportation","transportation_name"]);
  t.eq(Object.keys(r),["water","transportation","transportation_name"],"only the layers asked for");
  t.eq(r.transportation.map(function(f){return [f.type,f.p.class,f.parts[0]];}),[[2,"primary",[0,.5,1,.5]],[2,"minor",[.5,0,.5,1]]],"two streets, where they are across the tile");
  t.eq(r.water[0].parts[0].length,10,"a shape is closed");
  t.eq([r.transportation_name[0].p.name,r.transportation_name[0].p["name:latin"]],["شارع الاختبار","Test Street"],"both names, Arabic whole");
  /* The grid every web map shares. */
  var c=tileXY(0,0,1);t.eq([c[0],Math.round(c[1]*1e9)/1e9],[1,1],"0, 0 is the middle of the world");
  var x=tileXY(30.0444,31.2357,14);t.eq(x.map(Math.floor),[9613,6757],"Tahrir Square's tile at zoom 14");
  var back=tileLatLon(x[0],x[1],14);
  t.ok(Math.abs(back[0]-30.0444)<1e-9&&Math.abs(back[1]-31.2357)<1e-9,"and back to the same place");
  var few=tilesFor({n:30.05,w:31.22,s:30.03,e:31.25},6);t.ok(few.length&&few.length<=6&&few[0][0]===14,"a run's box: a few tiles, the closest zoom");
  var far=tilesFor({n:30.3,w:31,s:29.9,e:31.6},6);t.ok(far.length<=6&&far[0][0]<14,"a long ride: further out, never more tiles: z"+(far[0]&&far[0][0]));
  /* The streets and the route go through one projection. */
  var pts=[[30.0444,31.2357,0],[30.05,31.24,1],[30.047,31.25,2]],f=routeFit(pts,345,230,26),xy=routeXY(pts,345,230,26);
  t.ok(pts.every(function(p,i){var q=f.at(p[0],p[1]);return Math.abs(q[0]-xy[i][0])<.1&&Math.abs(q[1]-xy[i][1])<.1;}),"the fit places the route's own points where the route has them");
  var b=f.back.apply(null,f.at(30.046,31.243));t.ok(Math.abs(b[0]-30.046)<1e-9&&Math.abs(b[1]-31.243)<1e-9,"a point on the screen is a place, and back");
  var one=routeFit(pts.slice(0,1),345,230,26);t.ok(Math.abs(345/one.m-350)<1,"standing at the start it shows 350 m across, not a doorstep");}
export {run};
