import asyncio, os, subprocess, json
import edge_tts
from PIL import Image

VOICE = "zh-CN-XiaoyiNeural"
RATE = "+36%"
PITCH = "+3Hz"
OUT = "vo"

LINES = [
    (0.45,  "天啊，我挖到个宝藏软件！"),
    (3.05,  "把二十五分钟，坐成一段旅程。"),
    (5.85,  "专注越久，车窗外走得越远。"),
    (8.80,  "没有排行榜，也完全免费。"),
    (11.95, "十二套手绘窗景，随时换一扇。"),
    (14.80, "走过的每一程，都留在手账里。"),
    (17.55, "雨声炉火，自己调。"),
    (20.30, "下一班，正在等你。"),
]

async def synth(text, path):
    c = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH)
    await c.save(path)

def dur(path):
    r = subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",path],
                       capture_output=True, text=True)
    return float(r.stdout.strip())

async def main():
    plan = []
    for i,(t0,text) in enumerate(LINES):
        mp3 = os.path.join(OUT, f"line{i}.mp3")
        await synth(text, mp3)
        wav = os.path.join(OUT, f"line{i}.wav")
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",mp3,"-ac","1","-ar","48000",wav], check=True)
        d = dur(wav)
        plan.append({"i":i,"t0":t0,"text":text,"dur":round(d,2),"wav":wav})
    # pack: keep the intended start unless the previous line is still talking
    prev_end = -1
    for p in plan:
        p["start"] = round(max(p["t0"], prev_end + 0.12), 2)
        prev_end = p["start"] + p["dur"]
    json.dump(plan, open(os.path.join(OUT,"plan.json"),"w"), ensure_ascii=False, indent=1)
    for p in plan:
        print(f'{p["i"]} start {p["start"]:>5} dur {p["dur"]:>5} end {p["start"]+p["dur"]:>5}  {p["text"]}')
    print("last end", round(prev_end,2))

asyncio.run(main())
