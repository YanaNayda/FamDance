import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

const en = {
  common: {
    save: 'Save', cancel: 'Cancel', confirm: 'Confirm', back: 'Back', loading: 'Loading…', signOut: 'Sign out',
    language: 'Language', retry: 'Try again', none: 'Nothing here yet', add: 'Add',
  },
  login: {
    title: 'Welcome to FAM', subtitle: 'Sign in with your phone number', phone: 'Phone number',
    phonePlaceholder: '050-123-4567', sendCode: 'Send code', code: 'Code from SMS', verify: 'Sign in',
    changePhone: 'Change number', badPhone: 'Enter an Israeli mobile number, e.g. 050-123-4567',
    badCode: 'The code is wrong or expired',
  },
  onboarding: {
    title: 'Your details', firstName: 'First name', lastName: 'Last name', email: 'Email',
    birthDate: 'Date of birth (YYYY-MM-DD)', waiverTitle: 'Before you dance',
    waiverText: 'I understand that I am going to dance. My previous injuries and illnesses are my own responsibility, and the teacher is not responsible for them.',
    waiverAccept: 'I understand and agree', continue: 'Continue', required: 'Please fill in your first and last name',
    badDate: 'Use the format YYYY-MM-DD', mustAccept: 'Please confirm the statement to continue',
  },
  tabs: { schedule: 'Schedule', profile: 'My profile', info: 'Studio', classes: 'My classes', students: 'Students', settings: 'Settings' },
  schedule: {
    title: 'Schedule', allHalls: 'All halls', allStyles: 'All styles', spots: '{{left}} of {{total}} spots left',
    full: 'Full', cancelled: 'Cancelled by the studio', book: 'Book', booked: 'You are booked',
    lateCancelled: 'Cancelled late (lesson used)', cancelBooking: 'Cancel booking',
    freeUntil: 'Free cancellation until {{time}}', lateWarning: 'Less than 24 hours left: if you cancel now, the lesson is used.',
    confirmCancel: 'Cancel this booking?', bookedOk: 'Booked! See you in class.',
    cancelRefund: 'Cancelled. The lesson is back on your subscription.', cancelLate: 'Cancelled late. The lesson was used.',
    substitute: 'Substitute: {{name}}', with: 'with {{name}}', closed: 'Registration closed',
  },
  profile: {
    title: 'My profile', subscriptions: 'My subscriptions', lessonsLeft: '{{count}} lessons left',
    validUntil: 'Valid until {{date}}', activeFrom: 'From {{date}}', pending: 'Starts with your first class, no later than {{date}}',
    expired: 'Expired on {{date}}', noSubs: 'No subscription yet. Talk to the studio to get one.',
    journal: 'Attendance', attended: 'Attended', absent: 'Did not attend', unmarked: 'Not marked yet',
    upcoming: 'Booked', status: { pending_activation: 'Not started', active: 'Active', expired: 'Expired' },
    bookingStatus: { cancelled: 'Cancelled', late_cancelled: 'Cancelled late', studio_cancelled: 'Cancelled by studio' },
  },
  info: {
    title: 'FAM dance studio', halls: 'Our halls', teachers: 'Teachers', rules: 'Studio rules',
    rulesList: [
      'A subscription is for one style in one hall and is valid for 31 calendar days.',
      'It starts with your first class, and no later than 7 days after purchase.',
      'Booking closes 2 hours before the class.',
      'Cancel at least 24 hours before the class to keep the lesson.',
      'If the studio cancels a class, you get the lesson back and 7 more days.',
      '8 classes in a row of one style without missing one: the 9th is free.',
      'Subscription payments are not refunded.',
    ],
  },
  teacher: {
    title: 'My classes', today: 'Today', roster: 'Students', noStudents: 'No one is booked yet',
    attended: 'Came', absent: 'Did not come', balance: '{{count}} left', validUntil: 'until {{date}}',
    notYet: 'Attendance can be marked from the day of the class', substituteFor: 'Substitute',
  },
  admin: {
    schedule: 'Schedule', templates: 'Weekly classes', addTemplate: 'Add weekly class', style: 'Style', hall: 'Hall',
    teacher: 'Teacher', weekday: 'Day', time: 'Start time (HH:MM)', capacity: 'Max students', upcoming: 'Next two weeks',
    cancelClass: 'Cancel class', cancelReason: 'Reason (optional)', cancelConfirm: 'Cancel this class? Booked students get the lesson back and 7 more days.',
    cancelledN: 'Class cancelled. {{count}} students got their lesson back.', roster: 'Students',
    students: 'Students', search: 'Search by name or phone', addSubscription: 'Add subscription (paid in cash/Bit/transfer)',
    plan: 'Subscription', note: 'Note (e.g. paid in cash)', added: 'Subscription added', pickStudent: 'Choose a student',
    halls: 'Halls', styles: 'Styles', staff: 'Teachers and managers', name: 'Name', address: 'Address',
    phone: 'Phone', firstName: 'First name', lastName: 'Last name', role: 'Role', roles: { teacher: 'Teacher', admin: 'Manager' },
    invited: 'Waiting for first sign-in', saved: 'Saved', fillAll: 'Please fill in all fields',
  },
  weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  auth: {
    byPhone: 'SMS code', byEmail: 'Email & password', email: 'Email', password: 'Password',
    registerNew: 'New student? Register', registerHint: 'Teachers: register with the email the studio added you with.',
    signUp: 'Create account', signUpLink: 'New here? Create an account with email', haveAccount: 'I already have an account',
    checkEmail: 'Almost done: open the link we sent to {{email}}, then sign in.',
    signIn: 'Sign in', forgot: 'Forgot your password?', codeSentTo: 'We sent a code to {{phone}}',
    resend: 'Send a new code', resendIn: 'New code in {{seconds}} s',
    noPasswordYet: 'No password yet? Sign in with an SMS code, then add a password in your profile.',
    noPasswordYetStaff: 'No password yet? Sign in with an SMS code, then add a password in your settings.',
    whoAreYou: 'Sign in as',
    entries: { dancer: 'Dancer', teacher: 'Teacher', admin: 'Admin' },
    entryHints: {
      dancer: 'Book classes, see your subscription. New here? Register with your phone.',
      teacher: 'Your classes and attendance.',
      admin: 'Schedule, students and subscriptions.',
    },
    signInAs: 'Sign in: {{entry}}',
    changeEntry: 'Not you? Choose another profile',
    staffSubtitle: 'Use the phone number the studio registered for you.',
    wrongEntry: 'This account is not registered as {{entry}}. Choose the right profile.',
    forgotTitle: 'Reset your password', forgotText: 'Enter the email you use to sign in. We will send you a link to choose a new password.',
    sendLink: 'Send link', linkSent: 'If this email is registered, a reset link is on its way. Check your inbox (and spam).',
    backToSignIn: 'Back to sign in',
    resetTitle: 'Choose a new password', newPassword: 'New password', confirmPassword: 'Repeat the password',
    savePassword: 'Save password', resetDone: 'Your password was changed. You are signed in.', checkingLink: 'Checking the link…',
    linkInvalid: 'This link is invalid or has expired. Ask for a new one.', continue: 'Continue',
    confirmTitle: 'Email confirmation', emailConfirmed: 'Your email is confirmed. You can now sign in with your email and password.',
    backupTitle: 'Sign in with a password too', backupExplain: 'Your main sign-in is an SMS code. Add a password to sign in with your email when SMS is not convenient, and to be able to reset it by email.',
    backupPending: 'We sent a confirmation link to {{email}}. Open it to finish. Until then, use the SMS code.',
    backupActive: 'You can also sign in with {{email}} and your password.', changePassword: 'Change password',
    backupSaved: 'Password saved.', passwordHint: 'At least 8 characters, with letters and digits.',
    errors: {
      otp_expired: 'The code is wrong or expired. Ask for a new one.',
      invalid_credentials: 'Wrong email or password.',
      email_not_confirmed: 'Confirm your email first (check the link we sent), or sign in with an SMS code.',
      over_sms_send_rate_limit: 'Too many codes requested. Please wait a minute and try again.',
      over_email_send_rate_limit: 'Too many emails requested. Please wait and try again.',
      over_request_rate_limit: 'Too many attempts. Please wait a few minutes and try again.',
      weak_password: 'This password is too weak. Use at least 8 characters with letters and digits.',
      same_password: 'The new password must be different from the old one.',
      email_exists: 'This email is already used by another account.',
      sms_send_failed: 'We could not send the SMS. Check the number or try again later.',
      phone_provider_disabled: 'SMS sign-in is not available right now. Use email and password.',
    },
  },
  validation: {
    phone_invalid: 'Enter an Israeli mobile number, e.g. 050-123-4567',
    otp_invalid: 'The code has 6 digits',
    email_required: 'Email is required',
    email_invalid: 'Enter a valid email, e.g. name@example.com',
    password_too_short: 'At least 8 characters',
    password_needs_letter_and_digit: 'Use both letters and digits',
    password_mismatch: 'The passwords do not match',
    name_required: 'Required',
    name_too_long: 'Too long (up to 60 characters)',
    birth_date_required: 'Date of birth is required',
    birth_date_invalid: 'Use the format YYYY-MM-DD, e.g. 1995-05-20',
    birth_date_future: 'The date is in the future',
    birth_date_too_young: 'Please check the date of birth',
  },
  errors: {
    generic: 'Something went wrong. Please try again.',
    BOOKING: {
      session_cancelled: 'This class was cancelled.',
      already_booked: 'You are already booked for this class.',
      registration_closed: 'Booking closes 2 hours before the class.',
      waiver_required: 'Please confirm the studio statement in your profile first.',
      session_full: 'This class is full.',
      no_subscription: 'You have no subscription for this style. Talk to the studio to get one.',
      wrong_hall: 'Your subscription is for another hall.',
      subscription_expired: 'Your subscription is not valid on the date of this class.',
      no_balance: 'No lessons left on your subscription.',
      session_not_found: 'This class no longer exists.',
    },
    CANCEL: { not_allowed: 'The class has already started.', not_booked: 'This booking is no longer active.', not_found: 'Booking not found.' },
    ATTENDANCE: { too_early: 'Attendance can be marked from the day of the class.', forbidden: 'This is not your class.', not_booked: 'This booking was cancelled.' },
    ADMIN: { forbidden: 'Only managers can do this.', already_cancelled: 'This class is already cancelled.' },
  },
};

type Resource = typeof en;

const ru: Resource = {
  common: {
    save: 'Сохранить', cancel: 'Отмена', confirm: 'Подтвердить', back: 'Назад', loading: 'Загрузка…', signOut: 'Выйти',
    language: 'Язык', retry: 'Повторить', none: 'Пока ничего нет', add: 'Добавить',
  },
  login: {
    title: 'Добро пожаловать в FAM', subtitle: 'Войдите по номеру телефона', phone: 'Номер телефона',
    phonePlaceholder: '050-123-4567', sendCode: 'Получить код', code: 'Код из SMS', verify: 'Войти',
    changePhone: 'Изменить номер', badPhone: 'Введите израильский мобильный номер, например 050-123-4567',
    badCode: 'Неверный или просроченный код',
  },
  onboarding: {
    title: 'Ваши данные', firstName: 'Имя', lastName: 'Фамилия', email: 'Email',
    birthDate: 'Дата рождения (ГГГГ-ММ-ДД)', waiverTitle: 'Перед танцами',
    waiverText: 'Я понимаю, что иду танцевать. Мои прошлые травмы и болезни — моя ответственность, и преподаватель не несёт за них ответственности.',
    waiverAccept: 'Понимаю и согласна', continue: 'Продолжить', required: 'Заполните имя и фамилию',
    badDate: 'Формат: ГГГГ-ММ-ДД', mustAccept: 'Подтвердите заявление, чтобы продолжить',
  },
  tabs: { schedule: 'Расписание', profile: 'Мой профиль', info: 'Студия', classes: 'Мои занятия', students: 'Ученицы', settings: 'Настройки' },
  schedule: {
    title: 'Расписание', allHalls: 'Все залы', allStyles: 'Все стили', spots: 'Свободно {{left}} из {{total}}',
    full: 'Мест нет', cancelled: 'Отменено студией', book: 'Записаться', booked: 'Вы записаны',
    lateCancelled: 'Поздняя отмена (занятие списано)', cancelBooking: 'Отменить запись',
    freeUntil: 'Бесплатная отмена до {{time}}', lateWarning: 'До занятия меньше 24 часов: при отмене занятие спишется.',
    confirmCancel: 'Отменить запись?', bookedOk: 'Вы записаны! До встречи на занятии.',
    cancelRefund: 'Запись отменена. Занятие вернулось на абонемент.', cancelLate: 'Поздняя отмена. Занятие списано.',
    substitute: 'Замена: {{name}}', with: 'ведёт {{name}}', closed: 'Запись закрыта',
  },
  profile: {
    title: 'Мой профиль', subscriptions: 'Мои абонементы', lessonsLeft: 'Осталось занятий: {{count}}',
    validUntil: 'Действует до {{date}}', activeFrom: 'С {{date}}', pending: 'Начнётся с первого занятия, но не позже {{date}}',
    expired: 'Закончился {{date}}', noSubs: 'Абонемента пока нет. Обратитесь в студию.',
    journal: 'Посещения', attended: 'Была', absent: 'Не пришла', unmarked: 'Ещё не отмечено',
    upcoming: 'Запись', status: { pending_activation: 'Не начат', active: 'Активен', expired: 'Закончился' },
    bookingStatus: { cancelled: 'Отменено', late_cancelled: 'Поздняя отмена', studio_cancelled: 'Отменено студией' },
  },
  info: {
    title: 'FAM dance studio', halls: 'Наши залы', teachers: 'Преподаватели', rules: 'Правила студии',
    rulesList: [
      'Абонемент действует на один стиль в одном зале, 31 календарный день.',
      'Он начинается с первого занятия, но не позже 7 дней после покупки.',
      'Запись закрывается за 2 часа до занятия.',
      'Отменяйте запись не позже чем за 24 часа, чтобы занятие не списалось.',
      'Если студия отменила занятие, оно возвращается, а абонемент продлевается на 7 дней.',
      '8 занятий подряд одного стиля без пропусков — 9-е бесплатно.',
      'Деньги за абонемент не возвращаются.',
    ],
  },
  teacher: {
    title: 'Мои занятия', today: 'Сегодня', roster: 'Ученицы', noStudents: 'Пока никто не записан',
    attended: 'Была', absent: 'Не пришла', balance: 'осталось {{count}}', validUntil: 'до {{date}}',
    notYet: 'Отмечать посещение можно с дня занятия', substituteFor: 'Замена',
  },
  admin: {
    schedule: 'Расписание', templates: 'Еженедельные занятия', addTemplate: 'Добавить занятие', style: 'Стиль', hall: 'Зал',
    teacher: 'Преподаватель', weekday: 'День', time: 'Начало (ЧЧ:ММ)', capacity: 'Макс. учениц', upcoming: 'Ближайшие две недели',
    cancelClass: 'Отменить занятие', cancelReason: 'Причина (необязательно)', cancelConfirm: 'Отменить занятие? Записанным вернётся занятие и +7 дней.',
    cancelledN: 'Занятие отменено. Занятие вернулось {{count}} ученицам.', roster: 'Ученицы',
    students: 'Ученицы', search: 'Поиск по имени или телефону', addSubscription: 'Добавить абонемент (оплата наличными/Bit/переводом)',
    plan: 'Абонемент', note: 'Заметка (например, оплата наличными)', added: 'Абонемент добавлен', pickStudent: 'Выберите ученицу',
    halls: 'Залы', styles: 'Стили', staff: 'Преподаватели и менеджеры', name: 'Название', address: 'Адрес',
    phone: 'Телефон', firstName: 'Имя', lastName: 'Фамилия', role: 'Роль', roles: { teacher: 'Преподаватель', admin: 'Менеджер' },
    invited: 'Ещё не входил(а)', saved: 'Сохранено', fillAll: 'Заполните все поля',
  },
  weekdays: ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'],
  auth: {
    byPhone: 'Код по SMS', byEmail: 'Email и пароль', email: 'Email', password: 'Пароль',
    registerNew: 'Впервые у нас? Регистрация', registerHint: 'Преподавателям: регистрируйтесь с email, который указала студия.',
    signUp: 'Создать аккаунт', signUpLink: 'Впервые у нас? Создайте аккаунт по email', haveAccount: 'У меня уже есть аккаунт',
    checkEmail: 'Почти готово: откройте ссылку из письма на {{email}}, потом войдите.',
    signIn: 'Войти', forgot: 'Забыли пароль?', codeSentTo: 'Мы отправили код на {{phone}}',
    resend: 'Отправить новый код', resendIn: 'Новый код через {{seconds}} с',
    noPasswordYet: 'Ещё нет пароля? Войдите по коду из SMS и добавьте пароль в профиле.',
    noPasswordYetStaff: 'Ещё нет пароля? Войдите по коду из SMS и добавьте пароль в настройках.',
    whoAreYou: 'Войти как',
    entries: { dancer: 'Танцовщица', teacher: 'Преподаватель', admin: 'Администратор' },
    entryHints: {
      dancer: 'Запись на занятия и абонемент. Впервые здесь? Зарегистрируйтесь по телефону.',
      teacher: 'Ваши занятия и посещаемость.',
      admin: 'Расписание, ученицы и абонементы.',
    },
    signInAs: 'Вход: {{entry}}',
    changeEntry: 'Не вы? Выбрать другой профиль',
    staffSubtitle: 'Используйте номер телефона, который студия зарегистрировала для вас.',
    wrongEntry: 'Этот аккаунт не зарегистрирован как «{{entry}}». Выберите правильный профиль.',
    forgotTitle: 'Сброс пароля', forgotText: 'Введите email, с которым вы входите. Мы пришлём ссылку для нового пароля.',
    sendLink: 'Отправить ссылку', linkSent: 'Если этот email зарегистрирован, ссылка для сброса уже в пути. Проверьте почту (и спам).',
    backToSignIn: 'Назад ко входу',
    resetTitle: 'Новый пароль', newPassword: 'Новый пароль', confirmPassword: 'Повторите пароль',
    savePassword: 'Сохранить пароль', resetDone: 'Пароль изменён. Вы вошли в приложение.', checkingLink: 'Проверяем ссылку…',
    linkInvalid: 'Ссылка недействительна или устарела. Запросите новую.', continue: 'Продолжить',
    confirmTitle: 'Подтверждение email', emailConfirmed: 'Email подтверждён. Теперь можно входить по email и паролю.',
    backupTitle: 'Вход также по паролю', backupExplain: 'Основной вход — код по SMS. Добавьте пароль, чтобы входить по email, когда SMS неудобно, и иметь возможность сбросить его по email.',
    backupPending: 'Мы отправили ссылку для подтверждения на {{email}}. Откройте её, чтобы закончить. А пока входите по коду из SMS.',
    backupActive: 'Вы также можете входить с {{email}} и паролем.', changePassword: 'Сменить пароль',
    backupSaved: 'Пароль сохранён.', passwordHint: 'Не меньше 8 символов, буквы и цифры.',
    errors: {
      otp_expired: 'Неверный или просроченный код. Запросите новый.',
      invalid_credentials: 'Неверный email или пароль.',
      email_not_confirmed: 'Сначала подтвердите email (ссылка в письме) или войдите по коду из SMS.',
      over_sms_send_rate_limit: 'Слишком много запросов кода. Подождите минуту и попробуйте снова.',
      over_email_send_rate_limit: 'Слишком много писем. Подождите и попробуйте снова.',
      over_request_rate_limit: 'Слишком много попыток. Подождите несколько минут.',
      weak_password: 'Слишком простой пароль. Минимум 8 символов, буквы и цифры.',
      same_password: 'Новый пароль должен отличаться от старого.',
      email_exists: 'Этот email уже используется другим аккаунтом.',
      sms_send_failed: 'Не удалось отправить SMS. Проверьте номер или попробуйте позже.',
      phone_provider_disabled: 'Вход по SMS сейчас недоступен. Используйте email и пароль.',
    },
  },
  validation: {
    phone_invalid: 'Введите израильский мобильный номер, например 050-123-4567',
    otp_invalid: 'Код состоит из 6 цифр',
    email_required: 'Укажите email',
    email_invalid: 'Введите корректный email, например name@example.com',
    password_too_short: 'Не меньше 8 символов',
    password_needs_letter_and_digit: 'Используйте и буквы, и цифры',
    password_mismatch: 'Пароли не совпадают',
    name_required: 'Обязательное поле',
    name_too_long: 'Слишком длинно (до 60 символов)',
    birth_date_required: 'Укажите дату рождения',
    birth_date_invalid: 'Формат ГГГГ-ММ-ДД, например 1995-05-20',
    birth_date_future: 'Дата в будущем',
    birth_date_too_young: 'Проверьте дату рождения',
  },
  errors: {
    generic: 'Что-то пошло не так. Попробуйте ещё раз.',
    BOOKING: {
      session_cancelled: 'Это занятие отменено.',
      already_booked: 'Вы уже записаны на это занятие.',
      registration_closed: 'Запись закрывается за 2 часа до занятия.',
      waiver_required: 'Сначала подтвердите заявление студии в профиле.',
      session_full: 'На занятии нет мест.',
      no_subscription: 'У вас нет абонемента на этот стиль. Обратитесь в студию.',
      wrong_hall: 'Ваш абонемент — для другого зала.',
      subscription_expired: 'В день этого занятия абонемент не действует.',
      no_balance: 'На абонементе не осталось занятий.',
      session_not_found: 'Этого занятия больше нет.',
    },
    CANCEL: { not_allowed: 'Занятие уже началось.', not_booked: 'Эта запись уже не активна.', not_found: 'Запись не найдена.' },
    ATTENDANCE: { too_early: 'Отмечать посещение можно с дня занятия.', forbidden: 'Это не ваше занятие.', not_booked: 'Эта запись отменена.' },
    ADMIN: { forbidden: 'Это может делать только менеджер.', already_cancelled: 'Занятие уже отменено.' },
  },
};

const deviceLang = getLocales()[0]?.languageCode === 'ru' ? 'ru' : 'en';

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ru: { translation: ru } },
  lng: deviceLang,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnObjects: true,
});

export type Lang = 'en' | 'ru';
export default i18n;

/** Server errors look like "BOOKING:no_balance"; show the matching translated text. */
export function errorText(message: string | undefined | null): string {
  const m = message?.match(/^([A-Z]+):([a-z_]+)$/);
  if (m && i18n.exists(`errors.${m[1]}.${m[2]}`)) return i18n.t(`errors.${m[1]}.${m[2]}`);
  // Registration checks in the database use the same codes as the app's validation.
  if (m && m[1] === 'REGISTRATION' && i18n.exists(`validation.${m[2]}`)) return i18n.t(`validation.${m[2]}`);
  return i18n.t('errors.generic');
}

/** Supabase Auth errors carry a code (e.g. "invalid_credentials"); show the translated text. */
export function authErrorText(error: { code?: string; status?: number; message?: string } | null | undefined): string {
  if (!error) return '';
  const code = error.code ?? (error.status === 429 ? 'over_request_rate_limit' : undefined);
  if (code && i18n.exists(`auth.errors.${code}`)) return i18n.t(`auth.errors.${code}`);
  return i18n.t('errors.generic');
}

/** Text for a validation code from @fam/rules, or null. */
export function validationText(code: string | null | undefined): string | null {
  return code ? i18n.t(`validation.${code}`) : null;
}

const locale = () => (i18n.language === 'ru' ? 'ru-RU' : 'en-GB');
const TZ = 'Asia/Jerusalem';

export const fmt = {
  time: (iso: string) => new Intl.DateTimeFormat(locale(), { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(iso)),
  dayHeader: (iso: string) =>
    new Intl.DateTimeFormat(locale(), { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso)),
  dateTime: (iso: string | Date) =>
    new Intl.DateTimeFormat(locale(), { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)),
  /** A plain calendar date (YYYY-MM-DD) from the database. */
  date: (ymd: string) => new Intl.DateTimeFormat(locale(), { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${ymd}T00:00:00Z`)),
};

/** Экраны входа (i18next) говорят на том же языке, что и всё приложение. Иврита в них пока нет → английский. */
export function syncAuthLanguage(lang: string) {
  const next = lang === 'ru' ? 'ru' : 'en';
  if (i18n.language !== next) i18n.changeLanguage(next);
}
