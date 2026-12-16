# שרת התראות – FAM

שרת קטן בפייתון (FastAPI) שמנהלת הסטודיו שולחת ממנו התראות לתלמידות.
כל התראה נשמרת ברשימה, ונשלחת גם לקבוצת הטלגרם של הסטודיו.

## הרצה
```
python -m pip install -r requirements.txt
$env:TELEGRAM_TOKEN = "ה-token של הבוט"
python -m uvicorn main:app --reload
```
- דף מנהלת: http://localhost:8000
- תיעוד API: http://localhost:8000/docs

## API
- `GET /notifications`: כל ההתראות, החדשה ראשונה
- `POST /notifications`: `{ "title": "...", "body": "..." }`, שומר ושולח לטלגרם

## השלב הבא
בגרסה המלאה ההתראה תישלח גם כ-Push מאפליקציית FAM עצמה (Expo Notifications + Firebase).