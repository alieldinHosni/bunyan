#!/usr/bin/env python3
"""Keeps the products an Arab country sells, or that many people scan anywhere, of Open Food Facts' download (stdin,
gzipped tab-separated). Writes one a line, for tools/products.py."""
import sys,gzip,csv,json,time
csv.field_size_limit(1<<30)
C="egypt saudi-arabia united-arab-emirates kuwait jordan lebanon qatar oman bahrain iraq morocco tunisia algeria libya sudan yemen syria palestinian-territories".split();T={"en:"+c for c in C}
N={"energy-kcal":"energy-kcal_100g","proteins":"proteins_100g","carbohydrates":"carbohydrates_100g","fat":"fat_100g","fiber":"fiber_100g"}
import io
r=csv.reader(io.TextIOWrapper(gzip.GzipFile(fileobj=sys.stdin.buffer),encoding="utf-8",errors="replace",newline=""),delimiter="\t",quoting=csv.QUOTE_NONE)
H=next(r);I={h:i for i,h in enumerate(H)};print([k for k in("product_quantity","serving_quantity","unique_scans_n","categories_tags","countries_tags")if k not in I],flush=True)
out=open(sys.argv[1],"w",encoding="utf-8");n=k=0;t=time.time()
g=lambda row,c:row[I[c]] if c in I and I[c]<len(row) else ""
for row in r:
  n+=1
  if n%500000==0:print(n,k,int(time.time()-t),flush=True)
  cs=set(g(row,"countries_tags").split(","));sc=g(row,"unique_scans_n");sc=int(float(sc)) if sc else 0
  arab=bool(cs&T) or g(row,"code").startswith(("622","628","629","627","625","630","528","621","607","608","611","619","613","624"))
  if not arab and sc<60:continue
  if not g(row,"energy-kcal_100g") and not g(row,"energy_100g"):continue
  k+=1
  p={c:g(row,c) for c in("code","product_name","generic_name","brands","quantity","product_quantity","serving_quantity","serving_size")};p["categories_tags"]=[x for x in g(row,"categories_tags").split(",") if x];p["countries"]=[x[3:] for x in cs&T];p["unique_scans_n"]=sc
  p["nutriments"]={b:float(g(row,b)) for b in N.values() if g(row,b)}
  out.write(json.dumps(p,ensure_ascii=False)+"\n")
print("done",n,k,int(time.time()-t))
