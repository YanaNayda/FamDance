// Все строки интерфейса на трёх языках. Добавить язык = добавить колонку.
// {name}, {n} — подстановки: t('alert.expiring', { n: 3 }).

export const LANGS = ['en', 'ru', 'he'] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_LABEL: Record<Lang, string> = { en: 'English', ru: 'Русский', he: 'עברית' };
export const RTL_LANGS: Lang[] = ['he'];

type Entry = Record<Lang, string>;

const dict = {
  // вкладки
  'tabs.overview': { en: 'Overview', ru: 'Обзор', he: 'סקירה' },
  'tabs.schedule': { en: 'Schedule', ru: 'Расписание', he: 'מערכת' },
  'tabs.students': { en: 'Students', ru: 'Ученицы', he: 'תלמידות' },
  'tabs.reports': { en: 'Reports', ru: 'Отчёты', he: 'דוחות' },
  'tabs.settings': { en: 'Settings', ru: 'Настройки', he: 'הגדרות' },

  // вход
  'role.title': { en: 'Sign in as', ru: 'Войти как', he: 'כניסה בתור' },
  'role.admin': { en: 'Administrator', ru: 'Администратор', he: 'מנהלת' },
  'role.teacher': { en: 'Teacher', ru: 'Преподаватель', he: 'מורה' },
  'role.student': { en: 'Student', ru: 'Ученица', he: 'תלמידה' },
  'role.soon': { en: 'soon', ru: 'скоро', he: 'בקרוב' },

  // язык
  'lang.label': { en: 'Language', ru: 'Язык', he: 'שפה' },
  'lang.system': { en: 'Phone language', ru: 'Как в телефоне', he: 'שפת הטלפון' },

  // общее
  'common.all': { en: 'All', ru: 'Все', he: 'הכול' },
  'hall.BY': { en: 'Bat Yam', ru: 'Бат-Ям', he: 'בת ים' },
  'hall.PT': { en: 'Petah Tikva', ru: 'Петах-Тиква', he: 'פתח תקווה' },
  'day.wed': { en: 'Wednesday', ru: 'Среда', he: 'יום רביעי' },
  'day.thu': { en: 'Thursday', ru: 'Четверг', he: 'יום חמישי' },

  // A01 обзор
  'overview.date': { en: 'Wednesday, 16 December', ru: 'Среда, 16 декабря', he: 'יום רביעי, 16 בדצמבר' },
  'overview.revenue': { en: 'REVENUE · DECEMBER', ru: 'ВЫРУЧКА · ДЕКАБРЬ', he: 'הכנסות · דצמבר' },
  'overview.activeMemberships': { en: 'active memberships', ru: 'активных абонементов', he: 'מנויים פעילים' },
  'overview.classesToday': { en: 'classes today', ru: 'занятия сегодня', he: 'שיעורים היום' },
  'overview.bookedToday': { en: 'booked today', ru: 'записей сегодня', he: 'הרשמות היום' },
  'overview.attention': { en: 'Needs attention', ru: 'Требует внимания', he: 'דורש טיפול' },
  'alert.freeze': { en: 'Freeze request — {name} (medical certificate)', ru: 'Заморозка — {name} (справка)', he: 'בקשת הקפאה — {name} (אישור רפואי)' },
  'alert.expiring': { en: '{n} memberships expire in 3 days', ru: '{n} абонемента истекают через 3 дня', he: '{n} מנויים מסתיימים בעוד 3 ימים' },
  'alert.unmarked': { en: 'Attendance not marked: Tue 20:00 Girly Hip-Hop', ru: 'Не отмечено: вт 20:00 Girly Hip-Hop', he: 'לא סומנה נוכחות: ג׳ 20:00 Girly Hip-Hop' },
  'alert.sms': { en: 'Auto SMS today: 2 birthdays · 4 “we miss you”', ru: 'Авто-SMS сегодня: 2 ДР · 4 «скучаем»', he: 'SMS אוטומטי היום: 2 ימי הולדת · 4 „מתגעגעות”' },
  'alert.review': { en: 'Review', ru: 'Проверить', he: 'לבדיקה' },

  // A02/A03 расписание
  'schedule.week': { en: 'Week 14–20 Dec', ru: 'Неделя 14–20 дек', he: 'שבוע 14–20.12' },
  'schedule.thisWeek': { en: 'This week', ru: 'Эта неделя', he: 'השבוע' },
  'schedule.template': { en: 'Weekly template', ru: 'Шаблон недели', he: 'תבנית שבועית' },
  'schedule.instead': { en: '(for {name})', ru: '(вместо {name})', he: '(במקום {name})' },
  'schedule.replaced': { en: 'Teacher replaced', ru: 'Замена', he: 'החלפה' },
  'schedule.cancelled': { en: 'Cancelled · {n} × +{k}', ru: 'Отменено · {n} × +{k}', he: 'בוטל · {n} × +{k}' },
  'schedule.moved': { en: 'Moved', ru: 'Перенесено', he: 'הועבר' },
  'schedule.rental': { en: 'Hall rental', ru: 'Аренда зала', he: 'השכרת אולם' },
  'schedule.rentalNote': { en: 'private client · paid', ru: 'частный клиент · оплачено', he: 'לקוח פרטי · שולם' },
  'schedule.blocksHall': { en: 'Blocks hall', ru: 'Зал занят', he: 'האולם חסום' },
  'change.booked': { en: '{n} booked', ru: '{n} записей', he: '{n} רשומות' },
  'change.replace': { en: 'Replace teacher', ru: 'Заменить тренера', he: 'החלפת מורה' },
  'change.replaceSub': { en: 'Class counts as normal. Students are notified.', ru: 'Занятие проходит как обычно. Ученицам придёт уведомление.', he: 'השיעור נספר כרגיל. התלמידות יקבלו הודעה.' },
  'change.move': { en: 'Move to another time', ru: 'Перенести', he: 'העברה לשעה אחרת' },
  'change.moveSub': { en: 'Bookings move with the class.', ru: 'Записи переносятся вместе с занятием.', he: 'ההרשמות עוברות יחד עם השיעור.' },
  'change.cancel': { en: 'Cancel class', ru: 'Отменить занятие', he: 'ביטול שיעור' },
  'change.cancelSub': {
    en: '{n} students get +{k} lesson and membership +{d} days automatically.',
    ru: '{n} ученицам автоматически +{k} занятие и +{d} дней к абонементу.',
    he: '{n} תלמידות יקבלו אוטומטית +{k} שיעור ו־{d} ימים למנוי.',
  },
  'change.push': { en: 'Send push to booked students', ru: 'Отправить push записавшимся', he: 'שליחת Push לרשומות' },
  'change.confirmCancel': { en: 'Cancel class & notify', ru: 'Отменить и уведомить', he: 'ביטול ושליחת הודעה' },
  'change.confirmMove': { en: 'Move class', ru: 'Перенести', he: 'העברה' },
  'change.confirmReplace': { en: 'Replace teacher', ru: 'Заменить', he: 'החלפה' },

  // A04 ученицы
  'students.summary': { en: '{total} total · {active} active', ru: 'всего {total} · активных {active}', he: '{total} סה״כ · {active} פעילות' },
  'students.search': { en: 'Search by name or phone', ru: 'Поиск по имени или телефону', he: 'חיפוש לפי שם או טלפון' },
  'students.expiring': { en: 'Expiring', ru: 'Истекают', he: 'מסתיימים' },
  'students.none': { en: 'No membership', ru: 'Без абонемента', he: 'ללא מנוי' },
  'students.empty': { en: 'No one found', ru: 'Никого не нашли', he: 'לא נמצאו תוצאות' },
  'badge.expiring': { en: 'Expiring', ru: 'Истекает', he: 'מסתיים' },
  'badge.freeze': { en: 'Freeze', ru: 'Заморозка', he: 'הקפאה' },
  'badge.noPlan': { en: 'No plan', ru: 'Нет абон.', he: 'ללא מנוי' },
  'badge.veteran': { en: 'Veteran', ru: 'Старый прайс', he: 'ותיקה' },
  'badge.trial': { en: 'Trial', ru: 'Пробное', he: 'ניסיון' },

  // A07 посещаемость
  'reports.title': { en: 'Attendance', ru: 'Посещаемость', he: 'נוכחות' },
  'reports.week': { en: 'Week', ru: 'Неделя', he: 'שבוע' },
  'reports.month': { en: 'Month', ru: 'Месяц', he: 'חודש' },
  'reports.rate': { en: 'attendance', ru: 'посещаемость', he: 'נוכחות' },
  'reports.visits': { en: 'visits', ru: 'посещений', he: 'ביקורים' },
  'reports.noShows': { en: 'no-shows', ru: 'неявок', he: 'אי־הגעות' },
  'reports.trend': { en: 'Last 4 weeks', ru: 'Последние 4 недели', he: '4 שבועות אחרונים' },
  'reports.byClass': { en: 'By class', ru: 'По занятиям', he: 'לפי שיעור' },
  'reports.byTeacher': { en: 'Lessons by teacher (for payroll)', ru: 'Занятия преподавателей (для оплаты)', he: 'שיעורים לפי מורה (לתשלום)' },
  'reports.lessons': { en: '{n} lessons', ru: '{n} зан.', he: '{n} שיעורים' },
  'reports.weekN': { en: 'W{n}', ru: 'Н{n}', he: 'ש{n}' },

  // A08 настройки
  'settings.over': { en: 'Studio rules & prices', ru: 'Правила и цены студии', he: 'כללי הסטודיו ומחירים' },
  'settings.rules': { en: 'Studio rules', ru: 'Правила студии', he: 'כללי הסטודיו' },
  'settings.prices': { en: 'Prices, ₪', ru: 'Цены, ₪', he: 'מחירים, ₪' },
  'settings.save': { en: 'Save changes', ru: 'Сохранить', he: 'שמירה' },
  'settings.saved': { en: 'Saved ✓', ru: 'Сохранено ✓', he: 'נשמר ✓' },
  'settings.unsaved': { en: 'Unsaved changes', ru: 'Есть несохранённые изменения', he: 'יש שינויים שלא נשמרו' },
  'settings.reset': { en: 'Reset to defaults', ru: 'Вернуть по умолчанию', he: 'איפוס לברירת מחדל' },
  'rule.membershipDays': { en: 'Membership length, days', ru: 'Срок абонемента, дней', he: 'תוקף מנוי, ימים' },
  'rule.activationMaxDays': { en: 'Activate within, days after purchase', ru: 'Активация не позже, дней после покупки', he: 'הפעלה עד, ימים מהרכישה' },
  'rule.cancelBeforeHours': { en: 'Free cancellation, hours before', ru: 'Отмена без списания, за часов', he: 'ביטול ללא חיוב, שעות לפני' },
  'rule.bookingClosesHours': { en: 'Booking closes, hours before', ru: 'Запись закрывается, за часов', he: 'ההרשמה נסגרת, שעות לפני' },
  'rule.bonusStreak': { en: 'Classes in a row for a free one', ru: 'Занятий подряд для бесплатного', he: 'שיעורים ברצף לשיעור חינם' },
  'rule.freezeMaxDays': { en: 'Max freeze, days', ru: 'Заморозка, максимум дней', he: 'הקפאה, מקסימום ימים' },
  'rule.studioCancelBonusLessons': { en: 'Studio cancels: bonus lessons', ru: 'Отмена студией: +занятий', he: 'ביטול ע״י הסטודיו: +שיעורים' },
  'rule.studioCancelExtendDays': { en: 'Studio cancels: extra days', ru: 'Отмена студией: +дней', he: 'ביטול ע״י הסטודיו: +ימים' },
  'rule.teacherReplacementCounts': { en: 'Teacher replacement counts as held', ru: 'Замена тренера = занятие состоялось', he: 'החלפת מורה נחשבת כשיעור' },
  'rule.unmarkedBookingIsCharged': { en: 'Unmarked booking is charged', ru: 'Неотмеченная запись списывается', he: 'הרשמה לא מסומנת מחויבת' },
  'rule.refundsAllowed': { en: 'Refunds allowed', ru: 'Возврат денег', he: 'החזר כספי' },
  'price.veteran8': { en: 'Veteran · 8 classes', ru: 'Ветеран · 8 занятий', he: 'ותיקה · 8 שיעורים' },
  'price.veteran4': { en: 'Veteran · 4 classes', ru: 'Ветеран · 4 занятия', he: 'ותיקה · 4 שיעורים' },
  'price.new8': { en: 'New · 8 classes', ru: 'Новый прайс · 8 занятий', he: 'חדשה · 8 שיעורים' },
  'price.new4': { en: 'New · 4 classes', ru: 'Новый прайс · 4 занятия', he: 'חדשה · 4 שיעורים' },
  'price.trial': { en: 'Trial class', ru: 'Пробное занятие', he: 'שיעור ניסיון' },
  'price.single': { en: 'Single class', ru: 'Разовое занятие', he: 'שיעור בודד' },
  'price.second88': { en: '2nd style, 8+8', ru: 'Второй стиль, 8+8', he: 'סגנון שני, 8+8' },
  'price.second84': { en: '2nd style, 8+4', ru: 'Второй стиль, 8+4', he: 'סגנון שני, 8+4' },
  'price.second44': { en: '2nd style, 4+4', ru: 'Второй стиль, 4+4', he: 'סגנון שני, 4+4' },

  // дни недели для шаблона
  'day.sun': { en: 'Sunday', ru: 'Воскресенье', he: 'יום ראשון' },
  'day.mon': { en: 'Monday', ru: 'Понедельник', he: 'יום שני' },
  'day.tue': { en: 'Tuesday', ru: 'Вторник', he: 'יום שלישי' },
  'day.fri': { en: 'Friday', ru: 'Пятница', he: 'יום שישי' },
  'schedule.templateHint': {
    en: 'Regular week. Changes here apply to every future week.',
    ru: 'Обычная неделя. Изменения здесь действуют на все будущие недели.',
    he: 'שבוע רגיל. שינויים כאן חלים על כל השבועות הבאים.',
  },
  'schedule.capacity': { en: 'up to {n}', ru: 'до {n} чел.', he: 'עד {n}' },

  // кто вошёл
  'admin.role': { en: 'Administrator', ru: 'Администратор', he: 'מנהלת' },
  'settings.profile': { en: 'Administrator', ru: 'Администратор', he: 'מנהלת' },
  'settings.adminName': { en: 'Name', ru: 'Имя', he: 'שם' },
  'settings.studioName': { en: 'Studio', ru: 'Студия', he: 'סטודיו' },

  // уведомления
  'notif.title': { en: 'Notifications', ru: 'Уведомления', he: 'התראות' },
  'notif.empty': { en: 'No notifications yet', ru: 'Пока нет уведомлений', he: 'אין התראות עדיין' },
  'notif.cancelled': { en: 'Push sent to {n} students: {cls} cancelled, +1 lesson added', ru: 'Push {n} ученицам: {cls} отменено, начислено +1 занятие', he: 'Push נשלח ל־{n} תלמידות: {cls} בוטל, נוסף שיעור' },
  'notif.moved': { en: 'Push sent to {n} students: {cls} moved', ru: 'Push {n} ученицам: {cls} перенесено', he: 'Push נשלח ל־{n} תלמידות: {cls} הועבר' },
  'notif.replaced': { en: 'Push sent to {n} students: {cls} — teacher {name}', ru: 'Push {n} ученицам: {cls} — ведёт {name}', he: 'Push נשלח ל־{n} תלמידות: {cls} — מורה {name}' },
  'notif.freezeApproved': { en: 'Freeze approved for {name}', ru: 'Заморозка одобрена: {name}', he: 'ההקפאה אושרה: {name}' },
  'notif.freezeDeclined': { en: 'Freeze declined for {name}', ru: 'Заморозка отклонена: {name}', he: 'ההקפאה נדחתה: {name}' },
  'notif.attendance': { en: 'Attendance saved: {cls} — {n} came', ru: 'Посещаемость сохранена: {cls} — пришло {n}', he: 'הנוכחות נשמרה: {cls} — הגיעו {n}' },
  'notif.sms': { en: 'SMS sent: {n} messages', ru: 'SMS отправлены: {n} сообщений', he: 'נשלחו {n} הודעות SMS' },
  'notif.settings': { en: 'Studio settings updated', ru: 'Настройки студии обновлены', he: 'הגדרות הסטודיו עודכנו' },
  'notif.reminder': { en: 'Reminder sent to {name}', ru: 'Напоминание отправлено: {name}', he: 'נשלחה תזכורת ל־{name}' },
  'notif.justNow': { en: 'just now', ru: 'только что', he: 'עכשיו' },

  // окна из «Требует внимания»
  'freeze.title': { en: 'Freeze request', ru: 'Запрос на заморозку', he: 'בקשת הקפאה' },
  'freeze.details': { en: 'Membership: Girly Hip-Hop · 4 classes · 3 left\nRequested: 14 days · medical certificate attached', ru: 'Абонемент: Girly Hip-Hop · 4 занятия · осталось 3\nЗапрос: 14 дней · приложена справка', he: 'מנוי: Girly Hip-Hop · 4 שיעורים · נותרו 3\nבקשה: 14 ימים · צורף אישור רפואי' },
  'freeze.approve': { en: 'Approve', ru: 'Одобрить', he: 'אישור' },
  'freeze.decline': { en: 'Decline', ru: 'Отклонить', he: 'דחייה' },
  'mark.title': { en: 'Mark attendance', ru: 'Отметить посещаемость', he: 'סימון נוכחות' },
  'mark.came': { en: 'came', ru: 'пришла', he: 'הגיעה' },
  'mark.missed': { en: 'missed', ru: 'не пришла', he: 'לא הגיעה' },
  'mark.save': { en: 'Save attendance', ru: 'Сохранить отметки', he: 'שמירת נוכחות' },
  'sms.title': { en: 'Automatic SMS today', ru: 'Авто-SMS на сегодня', he: 'SMS אוטומטי להיום' },
  'sms.birthday': { en: 'Happy birthday', ru: 'С днём рождения', he: 'יום הולדת שמח' },
  'sms.miss': { en: 'We miss you', ru: 'Скучаем', he: 'מתגעגעות' },
  'sms.send': { en: 'Send now', ru: 'Отправить сейчас', he: 'שליחה עכשיו' },
  'expiring.remind': { en: 'Remind', ru: 'Напомнить', he: 'תזכורת' },
  // преподаватели
  'tabs.teachers': { en: 'Teachers', ru: 'Преподаватели', he: 'מורים' },
  'teachers.count': { en: '{n} teachers', ru: 'преподавателей: {n}', he: '{n} מורים' },
  'teachers.add': { en: 'Add teacher', ru: 'Добавить преподавателя', he: 'הוספת מורה' },
  'teachers.edit': { en: 'Edit teacher', ru: 'Данные преподавателя', he: 'עריכת מורה' },
  'teachers.name': { en: 'Name', ru: 'Имя', he: 'שם' },
  'teachers.phone': { en: 'Phone', ru: 'Телефон', he: 'טלפון' },
  'teachers.email': { en: 'Email', ru: 'Email', he: 'אימייל' },
  'teachers.styles': { en: 'Styles', ru: 'Стили', he: 'סגנונות' },
  'teachers.photo': { en: 'Choose photo', ru: 'Выбрать фото', he: 'בחירת תמונה' },
  'teachers.save': { en: 'Save', ru: 'Сохранить', he: 'שמירה' },
  'teachers.remove': { en: 'Remove teacher', ru: 'Удалить преподавателя', he: 'הסרת מורה' },
  'teachers.removeConfirm': { en: 'Remove {name}? Their classes will be left without a teacher.', ru: 'Удалить {name}? Его занятия останутся без преподавателя.', he: 'להסיר את {name}? השיעורים יישארו ללא מורה.' },
  'teachers.classes': { en: '{n} classes a week', ru: '{n} занятий в неделю', he: '{n} שיעורים בשבוע' },
  'teachers.nameRequired': { en: 'Enter a name', ru: 'Введите имя', he: 'יש להזין שם' },
  'teachers.manage': { en: 'Teachers', ru: 'Преподаватели', he: 'מורים' },
  'common.cancel': { en: 'Cancel', ru: 'Отмена', he: 'ביטול' },
  'common.close': { en: 'Close', ru: 'Закрыть', he: 'סגירה' },
  'common.done': { en: 'Done', ru: 'Готово', he: 'בוצע' },
} satisfies Record<string, Entry>;

export type TKey = keyof typeof dict;
export const translations: Record<TKey, Entry> = dict;
