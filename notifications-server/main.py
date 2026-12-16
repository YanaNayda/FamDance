from datetime import datetime
import os

import requests
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# הגדרות טלגרם
TELEGRAM_TOKEN = os.environ.get("TELEGRAM_TOKEN")
if not TELEGRAM_TOKEN and os.path.exists("telegram_token.txt"):
    TELEGRAM_TOKEN = open("telegram_token.txt", encoding="utf-8").read().strip() # ה-token נטען מהטרמינל, לא כתוב בקוד
TELEGRAM_CHAT = 380735221               # להחליף לשם הקבוצה שלך

# ההתראות (נשמרות בזיכרון)
notifications = [
    {"id": 1, "title": "שינוי שעה", "body": "השיעור של יום שלישי עבר ל-19:00", "created_at": "2026-12-16 10:00"},
    {"id": 2, "title": "חג", "body": "ביום שישי אין שיעורים", "created_at": "2026-12-16 11:00"},
]


class NewNotification(BaseModel):
    title: str
    body: str


def send_telegram(title: str, body: str):
    """שולח את ההתראה לקבוצת הטלגרם"""
    if not TELEGRAM_TOKEN:
        print("telegram: חסר TELEGRAM_TOKEN, לא נשלח")
        return
    try:
        r = requests.post(
            f"https://api.telegram.org/bot{TELEGRAM_TOKEN}/sendMessage",
            json={"chat_id": TELEGRAM_CHAT, "text": f"🔔 {title}\n{body}"},
            timeout=5,
        )
        print("Telegram:", r.json())
    except Exception as e:
        print("telegram error:", e)


@app.get("/notifications")
def get_notifications():
    return list(reversed(notifications))


@app.post("/notifications")
def add_notification(item: NewNotification):
    new = {
        "id": len(notifications) + 1,
        "title": item.title,
        "body": item.body,
        "created_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
    }
    notifications.append(new)
    send_telegram(item.title, item.body)
    return new


@app.get("/")
def admin_page():
    return FileResponse("admin.html")