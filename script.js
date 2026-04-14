document.addEventListener('DOMContentLoaded', () => {
    // Валідація та Захист (Sanitization)

    /**
     * Функція, яка перетворює символи на звичайний текст, 
     * щоб система не сприймала їх як виконуваний код (захист від XSS).
     * @param {string} str - Вхідний рядок для очищення
     * @returns {string} - Безпечний рядок з HTML-сутностями
     */
    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g,
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag])
        );
    }
    // Системна Консоль Логів

    /**
     * Додає новий запис події у віртуальний "термінал" на сторінці.
     * Автоматично підставляє поточний час та прокручує консоль донизу.
     * @param {string} message - Текст повідомлення для логування
     */
    window.addSystemLog = function (message) {
        const consoleList = document.getElementById('console-list');
        if (!consoleList) return;

        const now = new Date();
        const timeString = now.toTimeString().split(' ')[0];
        const li = document.createElement('li');

        // Використовуємо escapeHTML для безпечного виводу повідомлень
        li.innerHTML = `<span class="text-gray-500">[${timeString}]</span> > ${escapeHTML(message)}`;
        consoleList.appendChild(li);

        const consoleContainer = document.getElementById('system-console');
        consoleContainer.scrollTop = consoleContainer.scrollHeight;
    };

    // Імітація подій при старті
    setTimeout(() => window.addSystemLog("Виявлено помилку: Камера сектора 4 відключена"), 1000);
    setTimeout(() => window.addSystemLog("Виявлено помилку: Сенсор сектора 1 не відповідає"), 2000);

    // Логіка керування (Inputs): Перемикачі
    const toggleDevices = [
        { row: 'cam-a-row', ind: 'cam-a-indicator', stat: 'cam-a-status' },
        { row: 'cam-b-row', ind: 'cam-b-indicator', stat: 'cam-b-status' },
        { row: 'cam-c-row', ind: 'cam-c-indicator', stat: 'cam-c-status' },
        { row: 'sens-2-row', ind: 'sens-2-indicator', stat: 'sens-2-status' }
    ];

    // Призначаємо обробники кліків для кожного пристрою, щоб перемикати статус Online/Offline
    toggleDevices.forEach(device => {
        const rowEl = document.getElementById(device.row);
        const indEl = document.getElementById(device.ind);
        const statEl = document.getElementById(device.stat);

        if (rowEl && indEl && statEl) {
            rowEl.addEventListener('click', () => {
                const currentState = rowEl.getAttribute('data-state');
                const deviceName = rowEl.querySelector('span.font-medium').innerText;

                if (currentState === 'online') {
                    rowEl.setAttribute('data-state', 'offline');
                    indEl.className = 'w-2 h-2 rounded-full bg-orange-500';
                    statEl.className = 'text-sm text-orange-500 bg-orange-50 px-4 py-2 rounded-full border border-orange-100';
                    statEl.innerHTML = 'Offline <i class="fa-solid fa-power-off ml-2"></i>';
                    window.addSystemLog(`Статус змінено: ${deviceName} -> Offline`);
                } else {
                    rowEl.setAttribute('data-state', 'online');
                    indEl.className = 'w-2 h-2 rounded-full bg-green-500';
                    statEl.className = 'text-sm text-gray-500 bg-gray-100 px-4 py-2 rounded-full';
                    statEl.innerHTML = 'Online <i class="fa-solid fa-circle-check ml-2"></i>';
                    window.addSystemLog(`Статус змінено: ${deviceName} -> Online`);
                }
            });
        }
    });

    // Інтерактивність Унікального компонента (Резервування)
    document.addEventListener('click', (e) => {
        const spot = e.target.closest('.spot[data-status="free"]');
        if (spot) {
            // КРОК 1: Робимо місце заброньованим (Жовтим)
            spot.setAttribute('data-status', 'reserved');
            const square = spot.querySelector('div:first-child');
            square.className = 'w-12 h-12 bg-yellow-400 rounded hover:scale-105 transition duration-200';

            const pTags = spot.querySelectorAll('.absolute p');
            const spotName = pTags[0].innerText;
            pTags[1].innerHTML = `Статус: <span class="text-yellow-600 font-bold">Заброньовано</span>`;

            window.addSystemLog(`Ручне втручання: ${spotName} заброньовано оператором.`);
            updateFreeSpotsUI();

            // КРОК 2: Через 5 секунд місце стає зайнятим (Графітовим)
            setTimeout(() => {
                // Перевіряємо, чи місце досі заброньоване
                if (spot.getAttribute('data-status') === 'reserved') {
                    spot.setAttribute('data-status', 'occupied');

                    const randomPlate = carPlates[Math.floor(Math.random() * carPlates.length)];
                    const randomTime = getRandomTime();

                    square.className = 'w-12 h-12 bg-graphite rounded hover:scale-105 transition duration-200';

                    pTags[1].innerHTML = `Статус: <span class="text-graphite font-bold">Зайнято</span>`;
                    pTags[2].innerHTML = `Авто: <span class="font-medium text-graphite">${randomPlate}</span>`;
                    pTags[3].innerHTML = `Час: <span class="font-medium text-graphite">${randomTime}</span>`;

                    window.addSystemLog(`Бронювання підтверджено: ${spotName} тепер зайнято (${randomPlate}).`);
                    addTableLog(randomPlate, spotName.replace('Місце №', 'Стоянка '), randomTime);
                    updateFreeSpotsUI();
                }
            }, 5000); // 5000 мілісекунд = 5 секунд
        }
    });

    // Динаміка паркоматів
    const parkomats = [
        { ind: 'park-1-indicator', stat: 'park-1-status', name: 'Паркомат №1', isOnline: true },
        { ind: 'park-2-indicator', stat: 'park-2-status', name: 'Паркомат №2', isOnline: false },
        { ind: 'park-3-indicator', stat: 'park-3-status', name: 'Паркомат №3', isOnline: true }
    ];

    /**
     * Випадковим чином (з імовірністю 35%) змінює статус паркоматів 
     * між "Online" та "Очікує інкасації". Логує подію у системну консоль.
     */
    function updateParkomats() {
        parkomats.forEach(park => {
            const indEl = document.getElementById(park.ind);
            const statEl = document.getElementById(park.stat);

            if (indEl && statEl) {
                const wantsToBeOnline = Math.random() > 0.35;

                if (wantsToBeOnline !== park.isOnline) {
                    park.isOnline = wantsToBeOnline;
                    indEl.className = 'w-2 h-2 rounded-full bg-green-500 transition-colors';

                    if (!park.isOnline) {
                        statEl.className = 'text-sm text-green-600 bg-green-50 px-4 py-2 rounded-full border border-green-100 transition-colors';
                        statEl.innerHTML = 'Очікує інкасації <i class="fa-solid fa-money-bill-wave ml-2"></i>';
                        window.addSystemLog(`Повідомлення: ${park.name} потребує інкасації.`);
                    } else {
                        statEl.className = 'text-sm text-gray-500 bg-gray-100 px-4 py-2 rounded-full transition-colors';
                        statEl.innerHTML = 'Online <i class="fa-solid fa-circle-check ml-2"></i>';
                        window.addSystemLog(`Повідомлення: Інкасація ${park.name} завершена.`);
                    }
                }
            }
        });
    }

    // Лог Таблиця (Table Logs)

    /**
     * Додає новий рядок з інформацією про зайняте місце у таблицю "Лог номерів".
     * Видаляє найстаріші записи, якщо їх стає більше 10.
     * @param {string} plate - Номер автомобіля
     * @param {string} spotName - Назва паркомісця
     * @param {string} time - Часовий інтервал (наприклад, "12:00 - 14:00")
     */
    function addTableLog(plate, spotName, time) {
        const tbody = document.getElementById('logs-tbody');
        if (!tbody) return;

        const tr = document.createElement('tr');
        tr.className = 'hover:bg-gray-50 transition duration-150 border-l-4 border-l-mint-dark bg-mint/5';

        const timeParts = time.split(' - ');
        const startTime = timeParts[0] || '-';
        const endTime = timeParts[1] || '-';

        tr.innerHTML = `
            <td class="py-4 px-6 font-bold text-graphite">${escapeHTML(plate)}</td>
            <td class="py-4 px-6">${escapeHTML(spotName)}</td>
            <td class="py-4 px-6 text-gray-500">${escapeHTML(startTime)}</td>
            <td class="py-4 px-6 text-gray-500">${escapeHTML(endTime)}</td>
        `;

        tbody.insertBefore(tr, tbody.firstChild);

        if (tbody.children.length > 10) {
            tbody.removeChild(tbody.lastChild);
        }
        setTimeout(() => { tr.classList.remove('bg-mint/5'); }, 1000);
    }

    // Імітація Схеми секторів
    const carPlates = [
        'АА 1234 КА', 'ВХ 3312 АА', 'СВ 0099 КК', 'АЕ 4455 ММ',
        'КА 7766 ОО', 'ВН 1122 ХХ', 'АТ 5544 РР', 'КХ 9090 ВВ',
        'АІ 1111 АІ', 'ВІ 2020 ВІ', 'СЕ 3030 СЕ', 'АХ 4040 АХ'
    ];

    window.maxParkingDuration = 4; // За замовчуванням

    /**
     * Генерує випадковий часовий проміжок для паркування.
     * Враховує глобальну змінну maxParkingDuration.
     * @returns {string} Рядок у форматі "Початок - Кінець" (наприклад, "10:00 - 14:00")
     */
    function getRandomTime() {
        const startHour = Math.floor(Math.random() * (20 - 8 + 1)) + 8;
        const duration = Math.floor(Math.random() * window.maxParkingDuration) + 1;
        let endHour = startHour + duration;
        if (endHour > 24) endHour = 24;
        return `${startHour}:00 - ${endHour}:00`;
    }

    /**
     * Головна функція, яка автоматично звільняє або займає паркувальні місця.
     * Розраховує цільову кількість вільних місць та оновлює класи елементів.
     */
    function simulateParkingDynamics() {
        const allSpots = Array.from(document.querySelectorAll('.spot'));
        if (allSpots.length === 0) return;

        const targetFree = Math.floor(Math.random() * (20 - 4 + 1)) + 4;
        const freeSpots = allSpots.filter(spot => spot.getAttribute('data-status') === 'free');
        const occupiedSpots = allSpots.filter(spot => spot.getAttribute('data-status') === 'occupied');

        const diff = targetFree - freeSpots.length;

        if (diff > 0) {
            const spotsToFree = occupiedSpots.sort(() => 0.5 - Math.random()).slice(0, diff);
            spotsToFree.forEach(spot => {
                spot.setAttribute('data-status', 'free');
                const square = spot.querySelector('div:first-child');
                square.className = 'w-12 h-12 bg-mint rounded shadow-sm hover:scale-105 transition duration-200';

                const pTags = spot.querySelectorAll('.absolute p');
                pTags[1].innerHTML = `Статус: <span class="text-mint font-bold">Вільно</span>`;
                pTags[2].innerHTML = `Авто: -`;
                pTags[3].innerHTML = `Час: -`;
            });
        } else if (diff < 0) {
            const spotsToOccupy = freeSpots.sort(() => 0.5 - Math.random()).slice(0, Math.abs(diff));
            spotsToOccupy.forEach(spot => {
                spot.setAttribute('data-status', 'occupied');
                const randomPlate = carPlates[Math.floor(Math.random() * carPlates.length)];
                const randomTime = getRandomTime();

                const square = spot.querySelector('div:first-child');
                square.className = 'w-12 h-12 bg-graphite rounded hover:scale-105 transition duration-200';

                const pTags = spot.querySelectorAll('.absolute p');
                const spotName = pTags[0].innerText;

                pTags[1].innerHTML = `Статус: <span class="text-graphite font-bold">Зайнято</span>`;
                pTags[2].innerHTML = `Авто: <span class="font-medium text-graphite">${randomPlate}</span>`;
                pTags[3].innerHTML = `Час: <span class="font-medium text-graphite">${randomTime}</span>`;

                addTableLog(randomPlate, spotName.replace('Місце №', 'Стоянка '), randomTime);
            });
        }
        updateFreeSpotsUI();
    }

    /**
     * Рахує всі вільні місця на схемі секторів 
     * і виводить загальну кількість на головний віджет.
     */
    function updateFreeSpotsUI() {
        const freeCount = document.querySelectorAll('.spot[data-status="free"]').length;
        const counterElement = document.getElementById('free-spots-counter');
        if (counterElement) {
            counterElement.innerText = freeCount;
        }
    }

    // Налаштування, Local Storage, Таймери
    const settingsForm = document.getElementById('settings-form');
    let simIntervalId = null;
    let parkIntervalId = null;

    /**
     * Зупиняє всі активні інтервали оновлення даних.
     * Використовується при відкритті вікна налаштувань.
     */
    function stopTimers() {
        if (simIntervalId) clearInterval(simIntervalId);
        if (parkIntervalId) clearInterval(parkIntervalId);
        window.addSystemLog("Увага: Оновлення даних призупинено (відкрито налаштування).");
    }

    /**
     * Запускає інтервали оновлення даних для схеми та паркоматів.
     * @param {number} schemeInt - Інтервал для схеми (в секундах)
     * @param {number} parkInt - Інтервал для паркоматів (в секундах)
     */
    function startTimers(schemeInt, parkInt) {
        if (simIntervalId) clearInterval(simIntervalId);
        if (parkIntervalId) clearInterval(parkIntervalId);

        simIntervalId = setInterval(simulateParkingDynamics, schemeInt * 1000);
        parkIntervalId = setInterval(updateParkomats, parkInt * 1000);
        window.addSystemLog(`Оновлення даних відновлено. Схема: ${schemeInt}с, Паркомати: ${parkInt}с.`);
    }

    /**
     * Завантажує збережені налаштування з Local Storage, 
     * оновлює форму та застосовує параметри до системи.
     */
    function loadSettings() {
        const savedCamName = localStorage.getItem('camName') || "Камера в'їзду А";
        const savedMaxTime = parseInt(localStorage.getItem('maxTime')) || 4;
        const savedSchemeInt = parseInt(localStorage.getItem('schemeInt')) || 5;
        const savedParkInt = parseInt(localStorage.getItem('parkInt')) || 3;

        // Оновлюємо UI поля форми
        document.getElementById('setting-cam-name').value = savedCamName;
        document.getElementById('setting-max-time').value = savedMaxTime;
        document.getElementById('setting-interval-scheme').value = savedSchemeInt;
        document.getElementById('setting-interval-park').value = savedParkInt;

        // Застосовуємо налаштування до інтерфейсу безпечно
        const camASpan = document.querySelector('#cam-a-row span.font-medium');
        if (camASpan) camASpan.innerHTML = escapeHTML(savedCamName);

        window.maxParkingDuration = savedMaxTime;

        // Запускаємо таймери
        startTimers(savedSchemeInt, savedParkInt);
    }

    // Обробник збереження форми
    if (settingsForm) {
        settingsForm.addEventListener('submit', (e) => {
            e.preventDefault(); // Заборона оновлення сторінки

            // Зчитуємо дані
            let newCamName = document.getElementById('setting-cam-name').value.trim();
            let newMaxTime = parseInt(document.getElementById('setting-max-time').value);
            let newSchemeInt = parseInt(document.getElementById('setting-interval-scheme').value);
            let newParkInt = parseInt(document.getElementById('setting-interval-park').value);

            // Валідація числових полів (захист від некоректного вводу)
            if (isNaN(newMaxTime) || newMaxTime < 1 || newMaxTime > 20) newMaxTime = 4;
            if (isNaN(newSchemeInt) || newSchemeInt < 1 || newSchemeInt > 60) newSchemeInt = 5;
            if (isNaN(newParkInt) || newParkInt < 1 || newParkInt > 60) newParkInt = 3;
            if (!newCamName) newCamName = "Камера в'їзду А";

            // Запис в LocalStorage
            localStorage.setItem('camName', newCamName);
            localStorage.setItem('maxTime', newMaxTime);
            localStorage.setItem('schemeInt', newSchemeInt);
            localStorage.setItem('parkInt', newParkInt);

            window.addSystemLog(`Налаштування змінено: Назва камери ("${escapeHTML(newCamName)}"), Макс. час (${newMaxTime} год)`);

            // Індикація успіху
            const successMsg = document.getElementById('settings-success');
            const card = document.getElementById('settings-card');

            successMsg.classList.remove('hidden');
            card.classList.add('border-2', 'border-green-500');

            setTimeout(() => {
                successMsg.classList.add('hidden');
                card.classList.remove('border-2', 'border-green-500');
                closeSettings(true); // Закриваємо із застосуванням налаштувань
            }, 1500);
        });
    }

    // Глобальні функції для модального вікна
    window.openSettings = function () {
        document.getElementById('settings-modal').classList.remove('hidden');
        stopTimers(); // Ставимо на паузу при відкритті
    }

    window.closeSettings = function (saved = false) {
        document.getElementById('settings-modal').classList.add('hidden');
        if (saved) {
            loadSettings(); // Застосовуємо нові дані і стартуємо
        } else {
            // Якщо просто закрили без збереження (Скасувати) - запускаємо зі старими
            const savedSchemeInt = parseInt(localStorage.getItem('schemeInt')) || 5;
            const savedParkInt = parseInt(localStorage.getItem('parkInt')) || 3;
            startTimers(savedSchemeInt, savedParkInt);
        }
    }

    // Темна тема (JS Switch & Local Storage)
    const themeToggleBtn = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');
    const htmlElement = document.documentElement; // Тег <html>

    /**
     * Додає або видаляє клас 'dark' на кореневому елементі сторінки 
     * та відповідно змінює іконку перемикача.
     * @param {string} theme - 'dark' або 'light'
     */
    function applyTheme(theme) {
        if (theme === 'dark') {
            htmlElement.classList.add('dark');
            if (themeIcon) themeIcon.className = 'fa-solid fa-sun w-6 text-center text-yellow-400';
        } else {
            htmlElement.classList.remove('dark');
            if (themeIcon) themeIcon.className = 'fa-solid fa-moon w-6 text-center';
        }
    }

    // При завантаженні сторінки перевіряємо Local Storage
    const savedTheme = localStorage.getItem('appTheme') || 'light';
    applyTheme(savedTheme);

    // Обробник кліку на кнопку перемикання теми
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const isDark = htmlElement.classList.contains('dark');
            const newTheme = isDark ? 'light' : 'dark';

            localStorage.setItem('appTheme', newTheme); // Зберігаємо вибір
            applyTheme(newTheme); // Застосовуємо

            window.addSystemLog(`Тему оформлення змінено на: ${newTheme === 'dark' ? 'Темна' : 'Світла'}`);
        });
    }

    // Первинний запуск системи
    loadSettings();
});