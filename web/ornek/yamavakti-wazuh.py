#!/usr/bin/env python3
"""Yama Vakti -> Wazuh 4.x. Prints new urgent flaws as one JSON line each.

Wazuh 4.x için: yeni acil açıkları satır başına bir JSON olarak yazar.
Kurulum / Setup: https://yamavakti.com/api  |  https://yamavakti.com/api-en

  yamavakti-wazuh.py --products "linux,openssh,fortios"   only these / yalnızca bunlar
  yamavakti-wazuh.py                                      everything urgent / bütün acil kayıtlar
"""
import argparse
import datetime
import json
import os
import re
import sys
import urllib.request

URL = "https://yamavakti.com/api/v1/urgent.json"

p = argparse.ArgumentParser()
p.add_argument("--products", default="", help="comma separated product names / virgülle ayrılmış ürün adları")
p.add_argument("--state", default="/var/ossec/var/yamavakti-seen.json", help="file that remembers what was sent / gönderilenleri tutan dosya")
p.add_argument("--first-days", type=int, default=2, help="on the first run, send records this many days old / ilk çalışmada kaç günlük kayıt gönderilsin")
p.add_argument("--url", default=URL, help=argparse.SUPPRESS)
a = p.parse_args()

try:
    req = urllib.request.Request(a.url, headers={"User-Agent": "yamavakti-wazuh/1"})
    with urllib.request.urlopen(req, timeout=30) as r:
        items = json.load(r)["items"]
except Exception as e:  # Ağ kesintisi bir sonraki çalışmada telafi edilir / retried on the next run
    sys.exit("yamavakti: %s" % e)

try:
    with open(a.state, encoding="utf-8") as f:
        seen = json.load(f)
    first = False
except (OSError, ValueError):
    seen, first = [], True

names = [n.strip() for n in a.products.split(",") if n.strip()]
# Ad kelime başında aranır / matched at the start of a word
match = re.compile(r"(?<!\w)(?:%s)" % "|".join(map(re.escape, names)), re.I) if names else None
since = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=a.first_days)).strftime("%Y-%m-%d")

known = set(seen)
keys = []
for i in items:
    # Önceliği yükselen kayıt yeniden bildirilir / sent again when its priority rises
    key = "%s:%s" % (i["id"], i["priority"])
    keys.append(key)
    if key in known or (first and i["date"] < since):
        continue
    if match and not match.search("%s | %s" % (i.get("product") or "", i.get("title") or "")):
        continue
    print(json.dumps({"yamavakti": {k: v for k, v in i.items() if v not in (None, [])}}))
sys.stdout.flush()

# Listeden çıkanlar da bir süre hatırlanır / dropped ones are remembered for a while, so a brief gap does not resend them
now = set(keys)
tmp = a.state + ".tmp"
with open(tmp, "w", encoding="utf-8") as f:
    json.dump(keys + [k for k in seen if k not in now][:5000], f)
os.replace(tmp, a.state)
