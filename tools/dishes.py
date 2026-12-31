#!/usr/bin/env python3
"""Works out the dishes in tools/dishes.txt from USDA's own ingredient figures.

  python3 tools/dishes.py USDA_JSON [--write]

USDA_JSON: {fdcId: {d, t, "208","203","205","204","291"}} made from FoodData Central's
SR Legacy and FNDDS downloads (fdc.nal.usda.gov/download-datasets). Each dish: every
ingredient's figures for its raw weight, added up, less any fat left in the pan, over the
weight of the dish as served. Water adds weight and nothing else. Calories are the
app's own 4/4/9, so they agree with the macros beside them. Written into foods.json (those
with no photo yet, tools/foods-waiting.json) as "src":"est" and shown as Estimated. --write also makes docs/DISH-RECIPES.md."""
import json,os,re,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ING={"flour":169761,"rabbit":172521,"cowpea":175208,"beefliver":169451,"jute":168419,"taroraw":169308,"sausagec":174618,"wwflour":168893,"semolina":168933,"rice":169760,"basmati":169756,"ricesh":168931,"bulgur":170688,"pasta":168927,"couscous":169699,
"phyllo":172791,"pita":172816,"wheat":169719,"cornstarch":169698,"cornmeal":169697,"sorghum":168943,"chicken":171077,"thigh":173627,"wholechk":171447,
"beeflean":168646,"mince85_":171796,"mince80_":174036,"lamb":172496,"lambgr":174370,"oxtailc":2705843,"mullet":175123,"bass":175142,"cod":171955,"carp":171952,
"shrimp":175179,"squid":174223,"tunaoil":173708,"tbacon":174592,"egg":171287,"yolk":172184,"milk":172217,"milkp":173454,"yog":171284,"butter":173430,"ghee":173412,
"cream":170859,"mozz":170845,"feta":173420,"parm":170848,"oil":171025,"olive":171413,"onion":170000,"garlic":169230,"tomato":170457,"paste":170459,"potato":170026,
"carrot":170393,"pepper":170427,"pepperr":170108,"chilli":170106,"chile":168570,"eggplant":169228,"zucchini":169291,"okra":169260,"spinach":168462,"parsley":170416,
"coriander":169997,"lemonj":167747,"celery":169988,"cabbage":169975,"caul":169986,"cucumber":168409,"greenbean":169961,"pumpkin":168448,"grapel":169393,"leek":169246,
"mushroom":169251,"olives":169096,"basil":172232,"peas":170419,"kidney":175194,"lentil":172420,"splitlentil":174284,"chickpea":173756,"chickpeac":173757,"mungo":174259,
"peanut":173806,"almond":170567,"walnut":170187,"pine":170591,"pist":170184,"cashew":170162,"sesame":170150,"tahini":170189,"dates":168191,"prunes":168162,"raisin":168165,
"sugar":169655,"honey":169640,"molasses":168820,"mango":169910,"soy":174277,"fenugreek":171324,"yeast":175043,"tea":173227,
"barleyf":169739,"ricefl":169714,"chard":169991,"beet":169145,"dandelion":169226,"dandelionck":169227,"roastchk":171450,"broadb":170377,"favad":175205,"coconut":170170,"figsd":174665,"apridry":173941,"navy":175202,"crumbs":174928,"banana":173944,"halva":167996,"jam":169641,"chliver":171060,"tilapia":175176,"grouper":171962,"turnip":170465,"shank":169441,"dill":172233,
"whey":173180,"soyp":173181,"skim":171269,"yogg":170894,"oatsd":169705,"pb":172470,"cocoa":169593,"coffee":171893,"chia":170554,"avocado":171705,"straw":167762,"blueb":171711,"pineapple":169124,"kiwi":168153,"guava":173044,"apple":171688,"orangej":169098,"carrotj":170491,"watermelon":167765,"cantaloupe":169092,"figs":173021,"prickly":167750,"icecream":167575,"cookie":172718,"condensed":171275,"coconutm":170173,"soymilk":175215,"almondm":174832,"ginger":169231,"mint":173475,"grenadine":168088,"hazelspread":168000,"beetr":169146}
HOLDS={"dairy":"milk milkp yog butter ghee cream mozz feta parm whey skim yogg icecream condensed hazelspread","eggs":"egg yolk icecream","gluten":"flour wwflour semolina bulgur pasta couscous phyllo pita wheat soy barleyf crumbs cookie oatsd",
"nuts":"almond walnut pine pist cashew almondm hazelspread halva","peanuts":"peanut pb hazelspread","sesame":"sesame tahini halva","soy":"soy soyp soymilk cookie hazelspread whey","shellfish":"shrimp squid","fish":"mullet bass cod carp tunaoil tilapia grouper",
"honey":"honey","redmeat":"beefliver rabbit sausagec beeflean mince85_ mince80_ lamb lambgr oxtailc shank","poultry":"chicken thigh wholechk roastchk tbacon chliver","legumes":"cowpea kidney lentil splitlentil chickpea chickpeac mungo broadb favad navy"}
FRIED="chebakia fish_and_chips brik gulab_jamun batata_harra znoud_elsit khanfaroosh mbattan kafteji briouat makroudh"
# Kinds of food the coach can be told to leave out (mealplan.js FAMILY), by ingredient.
KIND={"banana":"banana","mango":"mango","apple":"apple","orange":"orangej","dates":"dates","strawberry":"straw","yogurt":"yog yogg","oats":"oatsd"}
# What a person would make for themselves in a few minutes says how, on its own page (js/ui/howto.js): every drink, and
# these. Not the rest: everybody's molokhia is their own, and the app is not a cookbook.
QUICK="talbina eggs_dates gebna_tomato msabbaha balila_hummus masoob makhlama khoshaf".split()
def rd(v):v=round(v,1);return int(v) if v==int(v) else v
def dishes(G):
    out=[];drinks=False
    for l in open(os.path.join(R,"tools/dishes.txt"),encoding="utf-8"):
        l=l.rstrip("\n");drinks=drinks or l.startswith("# Drinks")
        if not l or l[0]=="#":continue
        c=l.split("|");i,n,cat,ar,al,sv,w,ing=c[:8];lost=float(c[8]) if len(c)>8 else 0;w=float(w)
        t=dict.fromkeys(("p","c","f","fib"),0.0);raw=0;parts=[];holds=set();kinds=set();made=[]
        for x in ing.split():
            k=max((k for k in ING if x.startswith(k) and re.fullmatch(r"\d+",x[len(k):])),key=len);g=float(x[len(k):]);u=G[str(ING[k])];raw+=g;made.append((k,g))
            for a,b in(("p","203"),("c","205"),("f","204"),("fib","291")):t[a]+=g*(u.get(b) or 0)/100
            parts.append((u["d"],int(g),ING[k]))
            for h,ks in HOLDS.items():
                if k in ks.split():holds.add(h)
            for h,ks in KIND.items():
                if k in ks.split():kinds.add("k:"+h)
            if k in("whey","soyp"):kinds.add("powder")
            if k in("sugar","honey","condensed","grenadine","icecream","hazelspread"):kinds.add("n:sugar")
        if i.startswith("cut_"):kinds.add("n:cut")
        if re.match("bulk_|gain_",i):kinds.add("n:bulk")
        t["f"]-=lost
        v={a:b/w*100 for a,b in t.items()}
        kcal=4*v["p"]+4*v["c"]+9*v["f"]
        s=[]
        for y in sv.split(","):
            m=re.match(r"(.*) (\d+)$",y);s.append([m.group(1),int(m.group(2))])
        if s[-1][0]!="100 g":s.append(["100 g",100])
        if i in FRIED.split():holds.add("fried")
        # What it holds goes with it in foods.json ("h"), the kinds for drinks.
        h={"h":sorted(holds)+(sorted(kinds) if drinks else [])} if holds or drinks and kinds else {}
        out.append(({"id":i,"n":n,"cat":cat,"per":100,"kcal":int(round(kcal)),**{a:rd(b) for a,b in v.items()},"s":s,"a":[ar]+[z for z in al.split(",") if z and z.lower()!=n.lower()],"src":"est",**h,**({"r":[[k,rd(round(g*float(s[0][1])/w,1))] for k,g in made]} if drinks or i in QUICK else {})},parts,int(w),int(raw),holds,int(lost)))
    return out
if __name__=="__main__":
    G=json.load(open(sys.argv[1]));D=dishes(G);P=[os.path.join(R,x) for x in ("foods.json","tools/foods-waiting.json")];J=[json.load(open(p,encoding="utf-8")) for p in P]
    have={f["id"] for j in J for f in j["foods"] if f.get("src")!="est"}
    for d in D:
        f=d[0];assert f["id"] not in have,f["id"]
        print(f'{f["n"]:42} {f["kcal"]:4} P{f["p"]} C{f["c"]} F{f["f"]} fib{f["fib"]}  yield {d[2]/d[3]:.2f}  {",".join(sorted(d[4]))}')
    if "--write" in sys.argv:
        # A dish in the app stays in its place; one with no photo yet waits (tools/food-photos.py).
        by={d[0]["id"]:d[0] for d in D}
        # What was marked by hand (a usual topping, something fried) stays marked.
        for j in J:
            for f in j["foods"]:
                if f["id"] in by and f.get("h"):by[f["id"]]["h"]=sorted(set(f["h"])|set(by[f["id"]].get("h",[])))
        for j in J:j["foods"]=[{**f,**by.pop(f["id"])} if f["id"] in by else f for f in j["foods"]];j["foods"]=[f for f in j["foods"] if f]
        J[1]["foods"]+=by.values()
        for p,j in zip(P,J):open(p,"w",encoding="utf-8").write(json.dumps(j,ensure_ascii=False,separators=(",",":")))
        o=["# How the estimated dishes were worked out","","No official table has these dishes, so each was worked out from one usual home recipe: the USDA FoodData Central figures of every ingredient, for the weight below, added up and divided by the weight of the dish as served. Your cook's recipe will differ, mostly in its fat. The app marks them Estimated. Made by `tools/dishes.py` from `tools/dishes.txt`.",""]
        for f,parts,w,raw,h,lost in D:
            o+=[f'**{f["n"]}** ({f["a"][0]}), {w} g as served: '+"; ".join(f"{a.split(' (Includes')[0]} {g} g [{i}]" for a,g,i in parts)+(f"; {lost} g of fat left in the pan" if lost else "")+f'. Per 100 g: {f["kcal"]} kcal, protein {f["p"]}, carbs {f["c"]}, fat {f["f"]}.',""]
        open(os.path.join(R,"docs/DISH-RECIPES.md"),"w",encoding="utf-8").write("\n".join(o))
        json.dump({d[0]["id"]:sorted(d[4]) for d in D},open("/tmp/holds.json","w"))
