import hashlib,io,json,re,statistics,subprocess,unicodedata
from collections import Counter
from pathlib import Path
import fitz,pytesseract
from PIL import Image,ImageDraw
from pytesseract import Output
ROOT=Path(__file__).resolve().parents[1]
PDF=ROOT/"mabani sazman modiriyat-IMOBT.pdf"
OUT=ROOT/"output/mabani-sazman-modiriyat-IMOBT"
EXPECTED="6f5530b8a158cb7261891366507319dbe5f87228"
def sha256(p):
 h=hashlib.sha256()
 with p.open("rb") as f:
  for b in iter(lambda:f.read(1048576),b""):h.update(b)
 return h.hexdigest()
def norm(s):return unicodedata.normalize("NFC",s.replace("\r\n","\n").replace("\r","\n"))
def fa(s):return sum("\u0600"<=c<="\u06ff" or "\ufb50"<=c<="\ufdff" or "\ufe70"<=c<="\ufeff" for c in s)
def score(s):
 v=[c for c in s if not c.isspace()]
 if not v:return -1
 return min(len(v),5000)/5000+sum(c.isalpha() for c in v)/len(v)+fa(s)/len(v)-.2*s.count("\ufffd")
def render(p,dpi):
 pix=p.get_pixmap(matrix=fitz.Matrix(dpi/72,dpi/72),alpha=False)
 return Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
def run_ocr(im):
 choices=[]
 for psm in (3,6):
  d=pytesseract.image_to_data(im,lang="fas+eng",config=f"--oem 1 --psm {psm}",output_type=Output.DICT)
  cs=[]
  for t,c in zip(d["text"],d["conf"]):
   if t.strip():
    try:
     n=float(c)
     if n>=0:cs.append(n)
    except:pass
  s=norm(pytesseract.image_to_string(im,lang="fas+eng",config=f"--oem 1 --psm {psm}"))
  choices.append((score(s),s,round(statistics.mean(cs),1) if cs else None,psm))
 _,s,c,p=max(choices,key=lambda x:x[0])
 return s,c,f"tesseract-fas+eng-psm{p}"
def main():
 if not PDF.exists():raise SystemExit("PDF missing")
 blob=subprocess.check_output(["git","hash-object",str(PDF)],text=True).strip()
 if blob!=EXPECTED:raise SystemExit("Source blob SHA mismatch: "+blob)
 source_sha=sha256(PDF)
 for x in ["images","tables","ocr","qa/pages","qa/contact-sheets"]:(OUT/x).mkdir(parents=True,exist_ok=True)
 doc=fitz.open(PDF)
 if len(doc)!=107:raise SystemExit("Expected 107 pages; got "+str(len(doc)))
 pages=[];md=["# مبانی سازمان و مدیریت","","منبع: "+PDF.name,"تعداد صفحات: 107","SHA-256: "+source_sha,"روش: استخراج دیجیتال و OCR فارسی/انگلیسی روی تمام صفحات؛ بازبینی انسانی هنوز انجام نشده.","","---",""]
 thumbs=[];seen=set();image_manifest=[];table_manifest=[]
 for no,page in enumerate(doc,1):
  try:
   native1=norm(page.get_text("text",sort=False));native2=norm(page.get_text("text",sort=True))
   im=render(page,240);ocr_text,conf,engine=run_ocr(im)
   sc,chosen,method=max([(score(native1),native1,"pymupdf-sort-false"),(score(native2),native2,"pymupdf-sort-true"),(score(ocr_text),ocr_text,engine)],key=lambda x:x[0])
   chosen=chosen.strip();imgs=[];tables=[]
   try:infos=page.get_image_info(xrefs=True)
   except:infos=[]
   for info in infos:
    xref=int(info.get("xref") or 0)
    if not xref:continue
    try:
     obj=doc.extract_image(xref);raw=obj["image"];dh=hashlib.sha256(raw).hexdigest()
     if dh in seen or len(raw)<12000:continue
     pic=Image.open(io.BytesIO(raw))
     if pic.width<120 or pic.height<120:continue
     seen.add(dh);name=f"page-{no:03d}-image-{len(imgs)+1:02d}-{dh[:8]}.{obj['ext']}"
     (OUT/"images"/name).write_bytes(raw)
     item={"id":name,"page":no,"xref":xref,"width":pic.width,"height":pic.height,"sha256":dh}
     imgs.append(item);image_manifest.append(item)
    except Exception as e:imgs.append({"page":no,"xref":xref,"error":str(e)})
   try:
    for ti,t in enumerate(page.find_tables().tables,1):
     rows=[[norm(str(c or "")).strip() for c in row] for row in (t.extract() or [])]
     if rows:
      name=f"page-{no:03d}-table-{ti:02d}.json"
      (OUT/"tables"/name).write_text(json.dumps({"page":no,"rows":rows},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
      item={"id":name,"page":no,"row_count":len(rows),"column_count":max(map(len,rows))}
      tables.append(item);table_manifest.append(item)
   except Exception as e:tables.append({"page":no,"error":str(e)})
   words=len(re.findall(r"\S+",chosen));chars=len(chosen);ratio=round(fa(chosen)/max(1,len([c for c in chosen if not c.isspace()])),3)
   status="REVIEW" if chosen else "FAIL";errors=[]
   if not chosen:errors.append("NO_TEXT_CANDIDATE")
   if conf is None:errors.append("OCR_CONFIDENCE_UNAVAILABLE")
   pages.append({"page":no,"status":status,"processed":True,"selected_method":method,"word_count":words,"character_count":chars,"persian_script_ratio":ratio,"ocr_engine":engine,"ocr_mean_confidence":conf,"native_score_heuristic":round(max(score(native1),score(native2)),4),"ocr_score_heuristic":round(score(ocr_text),4),"layout_block_count":len(page.get_text("blocks")),"tables":tables,"images":imgs,"errors":errors,"manual_visual_review":"PENDING"})
   md += [f"<!-- PAGE: {no} -->",f"## صفحه {no}","",chosen or "> متن قابل بازیابی نیست؛ بازبینی انسانی ضروری است.",""]
   for t in tables:
    if t.get("id"):md.append("> نامزد جدول: tables/"+t["id"]+"؛ نیازمند تطبیق بصری")
   for x in imgs:
    if x.get("id"):md.append(f"![تصویر صفحه {no}](images/{x['id']})")
   md += ["","---",""]
   (OUT/"ocr"/f"page-{no:03d}.txt").write_text(f"PAGE: {no}\nSELECTED: {method}\n\n{chosen}\n\n--- OCR CANDIDATE ---\n{ocr_text}\n",encoding="utf-8")
   qa=render(page,100);qa.save(OUT/"qa"/"pages"/f"page-{no:03d}.jpg","JPEG",quality=76);qa.thumbnail((320,240));thumbs.append((no,qa.copy()))
  except Exception as e:
   pages.append({"page":no,"status":"FAIL","processed":False,"word_count":0,"character_count":0,"errors":[f"{type(e).__name__}: {e}"],"manual_visual_review":"PENDING"})
   md += [f"<!-- PAGE: {no} -->",f"## صفحه {no}","","> خطای پردازش صفحه","","---",""]
 for start in range(0,len(thumbs),12):
  batch=thumbs[start:start+12];sheet=Image.new("RGB",(1360,825),"white");draw=ImageDraw.Draw(sheet)
  for i,(n,im) in enumerate(batch):
   x=(i%4)*340+10;y=(i//4)*275+24;sheet.paste(im,(x,y));draw.text((x,y-18),f"PDF page {n}",fill="black")
  sheet.save(OUT/"qa"/"contact-sheets"/f"pages-{start+1:03d}-{start+len(batch):03d}.jpg",quality=85)
 counts=Counter(p["status"] for p in pages)
 report={"source":PDF.name,"source_git_blob_sha1":blob,"source_sha256":source_sha,"page_count":107,"processed_pages":sum(p.get("processed",False) for p in pages),"status_counts":{k:counts.get(k,0) for k in ("PASS","REVIEW","FAIL")},"ocr_engine":"Tesseract 5 fas+eng","ocr_run_on_every_page":True,"pages":pages,"acceptance_note":"PASS withheld until human visual review; heuristic scores are not proof of fidelity."}
 (OUT/"document.md").write_text("\n".join(md),encoding="utf-8")
 (OUT/"page-quality-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
 (OUT/"images"/"manifest.json").write_text(json.dumps(image_manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
 (OUT/"tables"/"manifest.json").write_text(json.dumps(table_manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
 audit=["# گزارش ممیزی تبدیل PDF به Markdown","","PDF: "+PDF.name,"Git blob SHA-1: "+blob,"SHA-256: "+source_sha,"صفحات: 107","OCR: Tesseract 5 با fas+eng روی تمام صفحات","استخراج دیجیتال: PyMuPDF با sort=False و sort=True","انتخاب نامزد: heuristic؛ بدون معکوس‌سازی دستی RTL",f"وضعیت: PASS={counts['PASS']} / REVIEW={counts['REVIEW']} / FAIL={counts['FAIL']}","","## گزارش صفحه‌به‌صفحه","","| صفحه | وضعیت | روش | کلمات | نسبت فارسی | اطمینان OCR | جدول | تصویر | موارد بازبینی |","|---:|---|---|---:|---:|---:|---:|---:|---|"]
 for p in pages:audit.append(f"| {p['page']} | {p['status']} | {p.get('selected_method','—')} | {p.get('word_count',0)} | {p.get('persian_script_ratio','—')} | {p.get('ocr_mean_confidence','—')} | {len(p.get('tables',[]))} | {len(p.get('images',[]))} | {'; '.join(p.get('errors',[])) or 'تطبیق بصری انسانی'} |")
 audit += ["","## محدودیت‌ها","","- امتیاز heuristic معیار صحت معنایی نیست.","- ترتیب RTL، ستون‌ها، جدول‌ها و شکل‌ها نیازمند تطبیق با تصویر صفحه‌اند.","- جدول‌های JSON نامزد استخراج هستند و تا تأیید بصری قطعی نیستند.","- تصاویر معنادار با شناسه صفحه و manifest ذخیره شده‌اند؛ تصاویر تکراری و کوچک حذف شده‌اند.","- تصاویر مرجع در qa/pages و contact sheetها در qa/contact-sheets هستند.","- هیچ صفحه‌ای بدون بازبینی انسانی PASS نمی‌شود؛ صفحات دارای متن REVIEW باقی می‌مانند.","- متن ناخوانا حدس زده نشده است.","","## خروجی‌ها","","- document.md","- page-quality-report.json","- images/ و manifest","- tables/ و manifest","- ocr/","- qa/pages/ و qa/contact-sheets/",""]
 (OUT/"conversion-audit.md").write_text("\n".join(audit),encoding="utf-8")
 print(json.dumps({"sha256":source_sha,"pages":107,"processed":report["processed_pages"],"status_counts":report["status_counts"],"images":len(image_manifest),"tables":len(table_manifest),"output":str(OUT)},ensure_ascii=False))
if __name__=="__main__":main()
