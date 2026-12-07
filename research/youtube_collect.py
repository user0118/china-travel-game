# 《年好！》数据采集：YouTube 上外国人关于“来中国过春节”的视频评论
# 用 YouTube Data API v3（官方接口，免费额度每天 10,000 单位）
#
# 用法：
#   1. 把 API 密钥存进同一个文件夹里的 api_key.txt（只有一行，不要上传到 GitHub）
#   2. 在终端运行：python youtube_collect.py
#   3. 结果在 output/ 文件夹：videos.csv（视频清单）和 comments.csv（评论）
#
# 只用 Python 自带的库，不用另外安装。
# 伦理：不保存评论者的用户名和头像；评论 id 做了不可逆处理，只用来去重。

import csv
import hashlib
import http.client
import json
import os
import sys
import time
import urllib.parse
import urllib.request

# ============ 可以改的设置 ============
# 搜索关键词（英文，面向外国游客）
QUERIES = [
    "Chinese New Year in China travel",
    "Spring Festival China travel",
    "CNY China trip",
    "Lunar New Year China vlog",
    "traveling China during Chinese New Year",
]

# 每个年份的时间窗口：春节前后约 3 个月（前一年 11 月 1 日 ~ 当年 3 月 31 日）
YEARS = {
    2023: ("2022-11-01T00:00:00Z", "2023-03-31T23:59:59Z"),
    2024: ("2023-11-01T00:00:00Z", "2024-03-31T23:59:59Z"),
    2025: ("2024-11-01T00:00:00Z", "2025-03-31T23:59:59Z"),
    2026: ("2025-11-01T00:00:00Z", "2026-03-31T23:59:59Z"),
}

VIDEOS_PER_QUERY = 10      # 每个关键词、每个年份取前几个视频（按相关度）
COMMENTS_PER_VIDEO = 200   # 每个视频最多取多少条评论
# =====================================

API = "https://www.googleapis.com/youtube/v3/"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "output")


def load_key():
    path = os.path.join(HERE, "api_key.txt")
    if not os.path.exists(path):
        sys.exit("找不到 api_key.txt：请在脚本旁边新建这个文件，把 API 密钥粘贴进去。")
    key = open(path, encoding="utf-8").read().strip()
    if not key:
        sys.exit("api_key.txt 是空的。")
    return key


def call(endpoint, params, key):
    params = {**params, "key": key}
    url = API + endpoint + "?" + urllib.parse.urlencode(params)
    for attempt in range(5):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "ignore")
            if e.code == 403 and "commentsDisabled" in body:
                return None  # 这个视频关闭了评论，跳过
            if e.code == 403 and "quotaExceeded" in body:
                sys.exit("今天的免费额度用完了，明天再接着跑（已经存下的数据不会丢）。")
            if e.code in (400, 403):
                sys.exit(f"接口报错 {e.code}：{body[:300]}\n检查 API 密钥是否正确、YouTube Data API v3 是否已启用。")
            time.sleep(2 * (attempt + 1))
        except (urllib.error.URLError, http.client.IncompleteRead, ConnectionError, TimeoutError, OSError) as e:
            print(f"  网络不稳（{type(e).__name__}），{3 * (attempt + 1)} 秒后重试……")
            time.sleep(3 * (attempt + 1))
    return "NETWORK_FAIL"  # 这一页实在取不到：跳过，下次运行会自动补上


def anon(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:12]


def main():
    key = load_key()
    os.makedirs(OUT, exist_ok=True)

    # ---------- 1. 搜视频（已经搜过就直接用 videos.csv，省额度） ----------
    videos = {}
    vpath = os.path.join(OUT, "videos.csv")
    if os.path.exists(vpath):
        with open(vpath, encoding="utf-8-sig") as f:
            for row in csv.DictReader(f):
                videos[row["video_id"]] = row
        print(f"读取已有的视频清单：{len(videos)} 个视频（想重新搜索就删掉 output/videos.csv）")
    for year, (after, before) in ({} if videos else YEARS).items():
        for q in QUERIES:
            print(f"[{year}] 搜索：{q}")
            data = call("search", {
                "part": "snippet", "q": q, "type": "video", "order": "relevance",
                "relevanceLanguage": "en", "maxResults": VIDEOS_PER_QUERY,
                "publishedAfter": after, "publishedBefore": before,
            }, key)
            if data == "NETWORK_FAIL":
                sys.exit("搜索时网络一直不通，检查 VPN 后重新运行。")
            for item in data.get("items", []):
                vid = item["id"]["videoId"]
                if vid not in videos:
                    s = item["snippet"]
                    videos[vid] = {"year": year, "video_id": vid, "title": s["title"],
                                   "channel": s["channelTitle"], "published": s["publishedAt"][:10],
                                   "query": q}
    print(f"共找到 {len(videos)} 个不重复的视频")

    with open(vpath, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=["year", "video_id", "title", "channel", "published", "query"])
        w.writeheader()
        w.writerows(videos.values())

    # ---------- 2. 取评论 ----------
    # ---------- 2. 取评论（断了重新运行，会从断开的地方接着取） ----------
    path = os.path.join(OUT, "comments.csv")
    dpath = os.path.join(OUT, "done_videos.txt")
    fields = ["year", "video_id", "comment_key", "published", "likes", "text"]
    done = set(open(dpath, encoding="utf-8").read().split()) if os.path.exists(dpath) else set()
    if done:
        print(f"已完成 {len(done)} 个视频，接着取剩下的")
    count = 0
    new_file = not os.path.exists(path) or not done
    with open(path, "w" if new_file else "a", newline="", encoding="utf-8-sig") as f, \
         open(dpath, "w" if new_file else "a", encoding="utf-8") as fd:
        w = csv.DictWriter(f, fieldnames=fields)
        if new_file:
            w.writeheader()
        for i, v in enumerate(videos.values(), 1):
            if v["video_id"] in done:
                continue
            print(f"({i}/{len(videos)}) 取评论：{v['title'][:50]}")
            token, got, ok = None, 0, True
            while got < COMMENTS_PER_VIDEO:
                params = {"part": "snippet", "videoId": v["video_id"], "maxResults": 100,
                          "order": "relevance", "textFormat": "plainText"}
                if token:
                    params["pageToken"] = token
                data = call("commentThreads", params, key)
                if data == "NETWORK_FAIL":
                    ok = False
                    break
                if not data:
                    break
                for item in data.get("items", []):
                    c = item["snippet"]["topLevelComment"]["snippet"]
                    w.writerow({"year": v["year"], "video_id": v["video_id"],
                                "comment_key": anon(item["id"]),
                                "published": c["publishedAt"][:10], "likes": c.get("likeCount", 0),
                                "text": c["textDisplay"].replace("\n", " ")})
                    got += 1
                    count += 1
                token = data.get("nextPageToken")
                if not token:
                    break
            if ok:
                fd.write(v["video_id"] + "\n")
                fd.flush()
                f.flush()
            else:
                print("  这个视频网络一直不通，先跳过，下次运行会补上")
    print(f"\n本次新增 {count} 条评论，存在 {path}")
    print("如果中间有视频被跳过，再运行一次就会补上。")
    print("下一步：把 videos.csv 和 comments.csv 发给 Claude 做清洗。")


if __name__ == "__main__":
    main()