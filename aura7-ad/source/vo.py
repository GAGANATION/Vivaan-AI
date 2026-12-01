import json,base64,urllib.request
text=("Today is Gagan's birthday... and the day AURA 7 goes live. "
"Your phone, finally listening. Hey Aura... what's this? Done. Remind me at seven? Done. "
"Forty-seven notifications... just the one that matters. "
"And then, call anyone, in any language. Emergency? Locked down, in a second. "
"Messages, calendar, photos, maps... all of it. Just ask. It's done. AURA 7.")
body=json.dumps({"text":text,"model_id":"eleven_multilingual_v2",
 "voice_settings":{"stability":0.5,"similarity_boost":0.8,"style":0.25,"use_speaker_boost":True}}).encode()
req=urllib.request.Request("https://api.elevenlabs.io/v1/text-to-speech/EXAVITQu4vr4xnSDxMaL/with-timestamps?output_format=mp3_44100_128",
 data=body,headers={"xi-api-key":"dummy","Content-Type":"application/json"})
d=json.load(urllib.request.urlopen(req))
open("vo.mp3","wb").write(base64.b64decode(d["audio_base64"]))
a=d["alignment"];chars=a["characters"];st=a["character_start_times_seconds"];en=a["character_end_times_seconds"]
words=[];cur="";s=None
for c,t0,t1 in zip(chars,st,en):
    if c.isspace():
        if cur: words.append((cur,s,e)); cur=""
        continue
    if not cur: s=t0
    cur+=c; e=t1
if cur: words.append((cur,s,e))
json.dump(words,open("words.json","w"))
for w in words: print(f"{w[1]:6.2f} {w[2]:6.2f} {w[0]}")
