#!/usr/bin/env python3
"""Packs product labels from Open Food Facts into products.json, for scanning and search with no network.

  curl -sSL https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz | python3 tools/products-pick.py FILE
  python3 tools/products.py FILE [--write]

FILE: what tools/products-pick.py keeps of Open Food Facts' own download, one product a line: sold in an Arab country, or
scanned by many anywhere. (Their site is not to be read page by page; the download is what they offer for this.)
A label is kept only when it can be trusted as far as it goes: a real barcode (its check digit), a name,
calories, protein, carbs and fat all given per 100 g, and calories that are what the three come to.
What is missing is never filled in; the product is left out, and a scan of it asks online as before.
Open Food Facts is under the ODbL: products.json is too, and says so (CREDITS.md).

A row: [barcode, name, brand, kcal, protein, carbs, fat, fibre, serving g or pack g, kind, 1 when that size is the whole pack].
Most scanned first."""
import glob,json,os,re,sys,unicodedata,html
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AR=re.compile(r"[\u0600-\u06ff]");LAT=re.compile(r"[A-Za-z]")
# Kinds, first match wins, looked for in the categories and then in the name; the picture each has is in js/engine/products.js.
KIND=[("tuna",r"\bthon\b|\btuna\b|تونة|تونا"),("fish",r"mackerel|maquereau|sardine|سردين"),("bread",r"\btoast\b|\bbread\b|توست|خبز"),
("water",r"\beaux?\b|\bwaters?\b|مياه|ماء"),
("energy",r"energy.drink|red bull|monster energy|\bsting\b|مشروب طاقة"),
("icedtea",r"iced?.tea|ice tea"),
("malt",r"non-alcoholic|\bmalt\b|birell|barbican|fayrouz|فيروز|شعير"),
("babymilk",r"infant|baby|cerelac|سيريلاك|bledina|blédina|hipp\b|رضع"),
("protein",r"protein.bar|whey|بروتين"),
("ricecake",r"rice.cakes?|corn.cakes?|كعك الأرز"),
("noodles",r"noodle|nouille|indomie|إندومي|اندومي|نودلز"),
("cereal",r"\bmusli|petales|pétales|blé souffl|cereals?|corn.?flakes|muesli|granola|coco.?pops|chocapic|cheerios|weetabix|كورن"),
("popcorn",r"monster munch|pop.?corn|فشار"),
("cornsnack",r"corn.chips|tortilla.chips|doritos|cheetos|puffed|extruded|دوريتوس|شيتوس"),
("crisps",r"crisps|potato.chips|\bchips\b|chipsy|lay.?s|pringles|شيبس|شيبسي|بطاطس"),
("pretzel",r"pretzel|cracker|salty.biscuit|tuc\b|مملح"),
("cake",r"maamoul|gateau|gâteau|madeleine|brownie|crossiant|معمول|قراقيش|cakes?\b|croissant|molto|muffin|donut|pastr|كيك|كرواسون|مولتو"),
("creambiscuit",r"filled.biscuit|sandwich.*(cookie|biscuit)|oreo|أوريو"),
("wafer",r"wafer|kit.?kat|ويفر"),
("biscuit",r"petit.beurre|gaufrette|speculoos|biscuits?|cookies?|بسكويت"),
("chocbar",r"chocolate.bars?|snickers|\bmars\b|twix|bounty|lion|bars.covered"),
("darkchoc",r"dark.choc|شوكولاتة داكنة"),
("gum",r"chewing|\bgums?\b|لبان|علكة"),
("icecream",r"\bglaces?\b|sorbet|ice.?cream|frozen.dessert|آيس|ايس كريم|مثلجات"),
("chocomilk",r"chocolate.milk|milk.*choc|cocoa.milk|لبن.*شوكول|حليب.*شوكول"),
("diet",r"diet|zero|light.?(cola|pepsi)|sugar.free.*(cola|soda)|دايت|زيرو"),
("cola",r"\bcolas?\b|\bpepsi\b|(?<!ش)(?<!شو)كولا|بيبسي"),
("lemonsoda",r"lemon.lime|sprite|7.?up|سبرايت"),
("orangesoda",r"\bfanta\b|mirinda|orange.soda|فانتا|ميرندا"),
("soda",r"sodas?\b|carbonated|soft.drink|غازي"),
("juice",r"\bjus\b|zumo|\bsuco\b|juices?|nectar|عصير|نكتار"),
("peanutbutter",r"peanut.butter|زبدة الفول"),
("spread",r"hazelnut.spread|chocolate.spread|nutella|spreads.*cocoa|بندق"),
("spreadcheese",r"labn|labane|cream.cheese|spreadable.chees|processed.chees|triangle|جبن.*(كريم|مثلث|قابل)|cheese.spread"),
("whitecheese",r"feta|istanbul|domiat|white.cheese|اسطنبول|فيتا|دمياطي|بيضاء"),
("cheese",r"mozzarella|cheddar|gouda|edam|halloumi|queso|parmesan|كيري|chees|fromage|جبن"),
("yogurtdrink",r"drinkable.yog|drinking.yog|laban|ayran|رايب|زبادي.*شرب"),
("greek",r"greek.(style.)?yog|يوناني"),
("yogurt",r"yog(h)?ourts?|laits.ferment|kefir|لبنة|yog(h)?urt|yaourt|زبادي|روب"),
("butter",r"margarin|\bbeurre\b|\bbutters?\b(?!.*peanut)|ghee|سمن|زبدة(?! *الفول)"),
("tuna",r"\bthon\b|tuna|تونة|تونا"),
("mayo",r"mayonn|مايونيز"),
("ketchup",r"ketchup|كاتشب"),
("tomatosauce",r"tomato.(paste|sauce|puree)|صلصة|معجون"),
("tahini",r"tahin|طحينة"),
("halawa",r"halwa|chamia|hala?wa|halva|حلاوة"),
("candy",r"bonbon|lokum|nougat|dragee|cand(y|ies)|confection|sweets|gummi|lollip|caramel|toffee|حلوى|بونبون"),
("chocolate",r"chocolat|cocoa|شوكول|شكول|كاكاو"),
("cream",r"\bcreams?\b(?!.*milk)|قشطة|كريمة"),
("milk",r"\blait\b|leche|\bmilks?\b|لبن|حليب"),
("oats",r"avoine|avena|\boats?\b|porridge|شوفان"),
("nuts",r"noix|amandes|cacahu|pistache|\bnuts?\b|peanuts|almonds|cashew|pistach|seeds|مكسرات|سوداني|لوز|كاجو|لب"),
("pasta",r"\bpates?\b|\bpâtes?\b|vermicelli|lasagn|couscous|pasta|macaroni|spaghetti|مكرونة|معكرونة"),
("rice",r"\briz\b|arroz|\brices?\b|أرز|رز"),
("bread",r"\bpain\b|brioche|crepe|galette|wrap|breads?|toast|tortilla|خبز|توست|عيش"),
("flour",r"farine|semoule|finot|yeast|levure|baking|flours?|semolina|starch|دقيق|سميد|نشا"),
("meal",r"pizza|quiche|\bmeals?\b|lasagne|sandwich|بيتزا|سمبوسة|samos"),
("ful",r"fava|\bful\b|foul|فول"),
("legumes",r"pois.chiche|lentille|falafel|legume|chickpea|lentil|beans?|hummus|حمص|عدس|فاصوليا"),
("fish",r"seafood|poisson|fish|sardine|salmon|mackerel|shrimp|سردين|سمك|جمبري"),
("nuggets",r"poulet|dinde|turkey|nugget|breaded|chicken|poultry|دجاج|فراخ|بانيه"),
("meat",r"viande|merguez|kofta|كفتة|meat|sausage|burger|beef|luncheon|لحم|سجق|برجر|لانشون"),
("sauce",r"harissa|pepper.paste|tapenade|هريسة|sauces?|dressing|mustard|vinegar|صوص|خل"),
("honey",r"\bmiel\b|honey|عسل"),
("jam",r"confiture|preserve|\bjams?\b|marmalade|مربى"),
("dates",r"\bdat(t)?es?\b|تمر|بلح"),
("oil",r"huiles?\b|\boils?\b|زيت"),
("coffee",r"\bcaf[eé]s?\b|coffee|nescaf|cappuccino|قهوة|نسكافيه"),
("tea",r"\bthés?\b|\bthe (vert|noir|glac)|infusion|\bteas?\b|شاي"),
("sugar",r"\bsucre\b|\bsugars?\b(?!.?free)|sweetener|سكر(?! *(خالي|زيرو))"),
("dessert",r"dessert|pudding|custard|jelly|مهلبية|كاسترد|جيلي"),
("soup",r"broth|bouillon|مرق|soups?|شوربة"),
("vegetables",r"spinach|okra|molokh|artichoke|cornichon|salade|tomatoes|mushroom|ملوخية|بامية|سبانخ|vegetable|pickle|olive|corn\b|peas|خضار|زيتون|مخلل"),
("fruit",r"strawberr|blueberr|mango|berries|fruits?|فواكه"),
("drink",r"boisson|sirop|syrup|smoothie|شراب|beverage|drinks?|مشروب"),
("snack",r"snack|bars?")]
# A short Arabic word is that word, not letters inside another: رز is not in سنكرز.
def whole(r):return re.sub(r"(?<![^|(])([\u0600-\u06ff]{2,5})(?![^|)])",r"(?<!\\w)(?:ال)?\1(?!\\w)",r)
KIND=[(k,re.compile(whole(r),re.I)) for k,r in KIND]
ARAB=("528","607","608","611","613","619","621","624","625","627","628","629","630")
PORK=re.compile(r"\bporcs?\b|\bcerdo\b|schwein|prosciutto|pancetta|prosecco|\bvin (blanc|rouge)|champagne|\brhum\b|\brum\b|خنزير",re.I)
CURED=re.compile(r"chorizo|pepperoni|salami|salchich|saucisson|jamon|mortadell",re.I)
BAD=re.compile(r"alcoholic|beers?|wines?|vodka|whisk|spirits|liqueur|pork|bacon|jambon|\bham\b|lard|cigar|tobacco|سجائر|pet.food|cat.food|dog.food|cosmetic|shampoo",re.I)
# Labels read one by one and found wrong (honey at 60 kcal: a spoon's worth, typed as 100 g): never offered, nor asked for online.
WRONG=set(json.load(open(os.path.join(R,"tools/products-wrong.json"))))
# kcal per 100 g that kind of thing can have. Outside it the figures are of something else (ketchup-flavoured crisps), so the kind,
# which is only the picture, is dropped.
LIM=dict(honey=(240,350),oil=(600,905),nuts=(330,760),chocolate=(300,680),
  darkchoc=(350,680),
  crisps=(350,640),
  cornsnack=(330,660),
  biscuit=(300,620),
  wafer=(350,620),
  creambiscuit=(350,600),
  chocbar=(280,660),
  spread=(300,680),
  peanutbutter=(330,700),
  tahini=(450,730),
  halawa=(350,640),
  dates=(200,450),
  flour=(250,520),
  oats=(300,520),
  cereal=(250,560),
  popcorn=(300,620),
  pretzel=(280,600),
  ricecake=(300,540),
  ketchup=(15,190),
  cola=(0,60),
  soda=(0,65),
  lemonsoda=(0,65),
  orangesoda=(0,65),
  diet=(0,15),
  energy=(0,80),
  malt=(0,70),
  water=(0,35),
  icedtea=(0,55),
  yogurt=(25,230),
  yogurtdrink=(20,130),
  greek=(35,240),
  tuna=(60,360),
  mayo=(80,760),
  butter=(250,905),
  jam=(20,330),
  tomatosauce=(10,230),
  cheese=(50,560),
  whitecheese=(60,420),
  spreadcheese=(40,450),
  icecream=(40,420),
  chocomilk=(30,160))
def kindfits(r):
    l=LIM.get(r[9])
    if l and not l[0]*.9<=r[3]<=l[1]*1.05 and r[9] not in("tuna","cheese","yogurtdrink","butter","jam"):r[9]="crisps" if r[9]=="ketchup" else ""
    return r
def check(c):
    if not re.fullmatch(r"\d{8}|\d{12}|\d{13}",c) or c.startswith("2") and len(c)==13:return False
    d=[int(x) for x in c];return (10-sum(x*(3 if i%2==0 else 1) for i,x in enumerate(d[:-1][::-1]))%10)%10==d[-1]
def tidy(s):
    s=html.unescape(html.unescape(str(s or "")));s=unicodedata.normalize("NFC",s);s=re.sub(r"[\u200e\u200f\u202a-\u202e\ufeff®™©]"," ",s)
    return re.sub(r"\s+"," ",s).strip(" -–,.|/")
def nice(s):
    # Only the letters read here: a word of Cyrillic or Chinese beside them says nothing to anyone.
    s=tidy(s);s=tidy(re.sub(r"\S*[\u0370-\u05ff\u0900-\u1dff\u3040-\ud7ff]\S*"," ",s)) if LAT.search(s) or AR.search(s) else s
    if LAT.search(s) and (s.isupper() or s.islower()):s=" ".join(w if len(w)<3 and not w.islower() else w[:1].upper()+w[1:].lower() for w in s.split())
    return s
def num(v):
    try:v=float(v)
    except (TypeError,ValueError):return None
    return v if v==v and 0<=v<5000 else None
def rd(v):v=round(v+1e-9,1);return int(v) if v==int(v) else v
# A brand that makes one thing, whatever flavour the name goes on to.
MAKES={"galaxy":"chocolate","cadbury":"chocolate","milka":"chocolate","toblerone":"chocolate","kinder":"chocolate","ferrero rocher":"chocolate","lindt":"darkchoc","snickers":"chocbar","mars":"chocbar","twix":"chocbar","bounty":"chocbar","kitkat":"wafer","kit kat":"wafer","loacker":"wafer","oreo":"creambiscuit",
"chipsy":"crisps","lay's":"crisps","lays":"crisps","pringles":"crisps","tiger":"crisps","big chips":"crisps","mega chips":"crisps","spuds":"crisps","crunchy":"cornsnack","doritos":"cornsnack","cheetos":"cornsnack","sun bites":"pretzel","sunbites":"pretzel","indomie":"noodles","molto":"cake","twinkies":"cake","todo":"cake","hohos":"cake","sunshine":"tuna","halls":"candy","haribo":"candy","skittles":"candy","chiclets":"gum","trident":"gum","birell":"malt","fayrouz":"malt","barbican":"malt","nescafe":"coffee","nescafé":"coffee","lipton":"tea"}
# Dry foods: so few calories per 100 g is a serving's figure put down as 100 g's.
DRY=set("crisps cornsnack popcorn pretzel biscuit creambiscuit wafer chocolate chocbar darkchoc cereal oats noodles nuts halawa tahini peanutbutter spread ricecake pasta rice flour oil butter mayo".split())
SOFT=re.compile(r"\bcolas?\b|coca|pepsi|sprite|fanta|7.?up|mirinda|schweppes|\bsodas?\b|carbonated|soft.drink|كولا|بيبسي|سبرايت|فانتا|ميرندا|سفن",re.I)
# Said to be without sugar.
NONE=re.compile(r"diet|zero|z[eé]ro|\bmax\b|light|free|sans.sucre|دايت|زيرو|لايت|خالي|بدون",re.I)
# Ready to drink: none comes to 80 kcal in 100 ml.
POUR=set("water energy icedtea malt diet cola lemonsoda orangesoda soda juice drink".split())
LAST=[(k,re.compile(r,re.I)) for k,r in (("drink",r"\bboisson|\bdrinks?\b|cocktail|\bsyrup\b|مشروب|شراب|كوكتيل"),("vegetables",r"\bolives?\b|pickle|زيتون|مخلل|طرشي"),("protein",r"protein (powder|blend)|\bisolate\b"))]
def kindof(p,name,skip=()):
    low=" "+re.sub(r"[^a-zé' ]"," ",(name+" "+str(p.get("brands") or "")).lower())+" "
    for b,k in MAKES.items():
        if " "+b+" " in low and not re.search(r"ice.?cream|spread|drink|milk.?shake|iced.?tea",low):return k
    cats=" ".join(c.split(":")[-1].replace("-"," ") for c in p.get("categories_tags") or [])
    for text in (name,cats):
        for k,r in KIND:
            if k in skip or k=="diet" and not SOFT.search(name+" "+cats):continue
            if k in("snack","drink","fruit","vegetables") and text is name:continue
            if r.search(text):return k
    # Last, what the name alone says plainly.
    for k,r in LAST:
        if r.search(name):return k
    return ""
LIQUID=set("water energy icedtea malt diet cola lemonsoda orangesoda soda juice milk chocomilk yogurtdrink drink soup coffee tea protein".split())
UNITS={"ml":1,"g":1,"gm":1,"gr":1,"gram":1,"grams":1,"جم":1,"جرام":1,"غ":1,"غرام":1,"مل":1,"cl":10,"l":1000,"kg":1000,"كجم":1000,"لتر":1000,"liter":1000,"litre":1000}
def amount(s):
    """The size written in words or on the name: "330 ml", "33cl", "47 جم"."""
    m=re.search(r"(\d+(?:[.,]\d+)?)\s*(ml|gm|gr|grams?|g|cl|kg|liter|litre|l|جم|جرام|غرام|غ|مل|كجم|لتر)\b",str(s or "").lower())
    return float(m.group(1).replace(",","."))*UNITS[m.group(2)] if m else None
def pack(p,why):
    def no(w):why[w]=why.get(w,0)+1;return None
    c=str(p.get("code") or "")
    if c.startswith("0") and len(c)==14:c=c[1:]
    if not check(c):return no("barcode")
    if len(c)==12:c="0"+c
    names=[tidy(p.get(k)) for k in("product_name_en","product_name","product_name_fr","generic_name_en")]
    ar=next((x for x in [tidy(p.get("product_name_ar"))]+names if AR.search(x)),"")
    en=next((x for x in names if LAT.search(x) and not AR.search(x)),"")
    brands=[tidy(b) for b in str(p.get("brands") or "").split(",") if tidy(b)]
    brand=next((b for b in brands if LAT.search(b)),brands[0] if brands else "")
    if len(en or ar)<2 or re.fullmatch(r"[\W\d]+",en or ar) or re.search(r"unknown|\btest\b|غير معروف",en+ar,re.I):return no("name")
    if PORK.search(en+" "+ar) or CURED.search(en) and not re.search(r"beef|b(oe|œ)uf|veal|veau|turkey|dinde|chicken|poulet|halal|بقري|دجاج",en+" "+ar+" "+" ".join(p.get("categories_tags") or []),re.I):return no("not for here")
    everything=" ".join([en,ar,brand]+(p.get("categories_tags") or []))
    if BAD.search(re.sub(r"non-alcoholic|alcohol-free|without alcohol|ginger.?(ale|beer)|root.?beer","",everything,flags=re.I)):return no("not for here")
    n=p.get("nutriments") or {};k,pr,cb,ft=(num(n.get(x+"_100g")) for x in("energy-kcal","proteins","carbohydrates","fat"));fib=num(n.get("fiber_100g"));fibre=fib;fib=fib or 0
    if None in(k,pr,cb,ft):return no("numbers missing")
    if k>905 or pr+cb+ft>102 or fib>15 and fib>.6*cb+8:return no("numbers impossible")
    sums=[4*pr+4*cb+9*ft,4*pr+4*cb+9*ft+2*fib,4*pr+4*max(0,cb-fib)+9*ft+2*fib]
    if min(abs(k-s) for s in sums)>max(12,.12*k):return no("calories do not add up")
    kind=kindof(p,en+" "+ar+" "+brand)
    if k>250 and re.search(r"\b(drinks?|juices?|nectar|soda|cola|jus)\b|عصير|مشروب",en+" "+ar,re.I) and not re.search(r"powder|poudre|instant|mix|chocolate|gum|cand|بودرة|flavou?r",en+ar,re.I):return no("a drink with a food's numbers")
    if k==0 and pr+cb+ft==0 and kind not in("water","diet","tea","coffee","gum","soda","energy","drink","icedtea","cola","lemonsoda","orangesoda"):return no("all noughts")
    if kind in POUR and (k>150 or pr>5 or ft>3):kind=kindof(p,en+" "+ar+" "+brand,POUR)
    if kind in POUR and k>80 or kind=="diet" and k>20:return no("a drink with a food's numbers")
    if kind=="dates" and k<200:kind=kindof(p,en+" "+ar+" "+brand,("dates",));kind="low" if kind in("","vegetables","fruit") else kind
    if kind=="chocomilk" and k>200:kind=kindof(p,en+" "+ar+" "+brand,("chocomilk",))
    if kind=="low" or k>130 and re.search(r"rayeb|رايب",en+ar,re.I) or kind=="yogurtdrink" and k>130 or kind=="milk" and 110<k<250:return no("a serving's numbers, not 100 g's")
    if k<5 and kind in("cola","lemonsoda","orangesoda","energy") and not NONE.search(en+" "+ar+" "+brand):return no("a sugared drink with no sugar")
    if kind=="babymilk":return no("not for here")
    if kind in DRY and k<(150 if kind in("pasta","rice","noodles","gum") else 300):return no("a serving's numbers, not 100 g's")
    if kind in("water","tea") and k>60 and kind=="water":kind="drink"
    en,ar=nice(en),nice(ar) if ar else ""
    if len(en or ar)<2:return no("name")
    # "Coca-cola Services Sa/nv" is Coca-Cola; and a name that says its brand already does not say it twice.
    brand=re.sub(r"[ ,]+(services|company|sa/nv|s\.a\.?|ltd|inc|gmbh|group|co\.)(?=\W|$).*$","",brand,flags=re.I) or brand
    flat=lambda x:re.sub(r"[^a-z0-9\u00c0-\u06ff]","",x.lower())
    if brand and en and flat(brand) not in flat(en):
        if len(en)<46:en=nice(brand)+" "+en
    q=num(p.get("product_quantity")) or amount(p.get("quantity")) or amount(en+" "+ar);sv=num(p.get("serving_quantity"))
    # A serving of a solid is not half a kilo: that is the pack.
    if sv and sv>250 and kind not in LIQUID:sv=None
    # One pack is what is eaten when it is small; else the serving the label gives; else 100 g.
    size=q if q and 5<=q<=500 and kind in("crisps","cornsnack","popcorn","chocolate","chocbar","darkchoc","wafer","biscuit","creambiscuit","cake","cola","diet","lemonsoda","orangesoda","soda","energy","malt","icedtea","juice","yogurt","greek","yogurtdrink","icecream","noodles","protein","chocomilk","drink","pretzel","snack","candy","nuts","dessert") and q<=(130 if kind not in("cola","diet","lemonsoda","orangesoda","soda","energy","malt","icedtea","juice","yogurt","greek","yogurtdrink","chocomilk","drink","dessert") else 500) else sv if sv and 3<=sv<=500 and sv!=100 else 0
    return [c,en[:60] or ar[:60],nice(brand)[:28],int(round(k)),rd(pr),rd(cb),rd(ft),None if fibre is None else rd(fibre),rd(size),kind,1 if size and size==q else 0]
if __name__=="__main__":
    seen={};why={};total=0
    for l in open(sys.argv[1],encoding="utf-8"):
        p=json.loads(l);total+=1;c=str(p.get("code"))
        if c not in seen or (p.get("unique_scans_n") or 0)>(seen[c].get("unique_scans_n") or 0):seen[c]=p
    egypt={c for c,p in seen.items() if "egypt" in p.get("countries",[])}
    rows=[]
    for c,p in seen.items():
        if c in WRONG:continue
        r=pack(p,why)
        if r:kindfits(r)
        # Egypt's own first (622 is Egypt's barcode), then the other Arab countries' (theirs begin as in ARAB), then the
        # rest of the world's, which can be scanned but are not in the search; each by how often it is scanned.
        if r:rows.append(((0 if c in egypt or r[0].startswith("622") else 1 if p.get("countries") or r[0].startswith(ARAB) else 2,-(p.get("unique_scans_n") or 0)),r))
    rows.sort(key=lambda x:(x[0],x[1][0]));far={r[0] for k,r in rows if k[0]==2};out={};[out.setdefault(r[0],r) for _,r in rows];rows=list(out.values())
    print(total,"read,",len(seen),"products,",len(rows),"kept;","left out:",why)
    import collections;print(collections.Counter(r[9] or "?" for r in rows).most_common())
    for name,part in (("products.json",[r for r in rows if r[0] not in far]),("products-world.json",[r for r in rows if r[0] in far])):
        j=json.dumps({"v":1,"source":"Open Food Facts, openfoodfacts.org, ODbL 1.0","wrong":sorted(WRONG) if name=="products.json" else [],"rows":part},ensure_ascii=False,separators=(",",":"))
        print(name,len(part),len(j.encode())//1024,"KB")
        if "--write" in sys.argv:open(os.path.join(R,name),"w",encoding="utf-8").write(j)
    if "--show" in sys.argv:[print(r) for r in rows[:int(sys.argv[-1])]]
