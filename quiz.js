document.addEventListener('DOMContentLoaded', () => {
    const card = document.getElementById('quiz-card');
    if (!card) return;

    const steps = Array.from(card.querySelectorAll('.quiz-step'));
    const dots = Array.from(card.querySelectorAll('.quiz-dot'));
    const answers = { rooms: '', purpose: '', mortgage: '', budget: '', timeline: '' };
    let channel = 'telegram';
    card.addEventListener("restart", () => {
        card.querySelectorAll(".selected.quiz-option").forEach(b => b.classList.remove("selected"));
        goToStep(1);
    });

    function goToStep(n) {
        steps.forEach((step) => {
            step.classList.toggle('active', Number(step.dataset.step) === n);
        });
        dots.forEach((dot) => {
            dot.classList.toggle('active', Number(dot.dataset.dot) <= n);
        });
    }

    // Клик по варианту ответа — сохраняем и переходим дальше
    card.querySelectorAll('.quiz-option').forEach((btn) => {
        btn.addEventListener('click', () => {
            const { field, value } = btn.dataset;
            answers[field] = value;

            // Подсвечиваем выбранный вариант среди соседей в этом шаге
            const step = btn.closest('.quiz-step');
            step.querySelectorAll('.quiz-option').forEach((b) => b.classList.remove('selected'));
            btn.classList.add('selected');

            const currentStep = Number(step.dataset.step);
            setTimeout(() => goToStep(currentStep + 1), 200);
        });
    });

    // Выбор канала отправки: Telegram или Max
    const channelButtons = card.querySelectorAll('.quiz-channel-option');
    const fineprint = document.getElementById('quiz-fineprint');
    const submitBtn = card.querySelector('.quiz-submit');

    const maxUrl = document.querySelector('.hero-actions a.max').href;
    const manual = document.getElementById('max-manual');
    const draft = manual.querySelector('textarea');
    manual.querySelector('a').href = maxUrl;
    function clearDraft() {
        manual.hidden = true;
        draft.value = '';
    }
    card.addEventListener('input', clearDraft);
    card.addEventListener('restart', clearDraft);
    card.querySelectorAll('.quiz-back').forEach(btn => btn.addEventListener('click', clearDraft));

    function updateChannelUI() {
        clearDraft();
        channelButtons.forEach((b) => b.classList.toggle('selected', b.dataset.channel === channel));
        const consentLink = '<a href="privacy.html" target="_blank">согласие на обработку персональных данных</a>';
        if (channel === 'telegram') {
            fineprint.innerHTML = `Нажимая кнопку, вы даёте ${consentLink}. Сообщение откроется в Telegram — ничего никуда автоматически не отправляется без вашего подтверждения.`;
            submitBtn.textContent = 'Получить подборку →';
        } else {
            fineprint.innerHTML = `Нажимая кнопку, вы даёте ${consentLink}. Сайт скопирует заявку и откроет чат Ольги. В MAX нажмите «Вставить», затем «Отправить».`;
            submitBtn.textContent = 'Скопировать и открыть MAX →';
        }
    }

    channelButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            channel = btn.dataset.channel;
            updateChannelUI();
        });
    });

    updateChannelUI();

    // Кнопки "Назад"
    card.querySelectorAll('.quiz-back').forEach((btn) => {
        btn.addEventListener('click', () => {
            goToStep(Number(btn.dataset.back));
        });
    });

    // Финальная отправка
    const form = document.getElementById('quiz-form');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const name = document.getElementById('quiz-name').value.trim();
            const phone = document.getElementById('quiz-phone').value.trim();

            const lines = [
                'Здравствуйте! Хочу подобрать квартиру. Мои пожелания с сайта blumental-ndv.ru:',
                answers.rooms ? `Интересует: ${answers.rooms}` : '',
                answers.purpose ? `Цель: ${answers.purpose}` : '',
                answers.mortgage ? `Ипотека: ${answers.mortgage}` : '',
                answers.budget ? `Бюджет: ${answers.budget}` : '',
                answers.timeline ? `Сроки получения ключей: ${answers.timeline}` : '',
                name ? `Имя: ${name}` : '',
                phone ? `Телефон: ${phone}` : ''
            ].filter(Boolean).join('\n');

            if (channel === 'telegram') {
                window.open('https://t.me/olya_blume?text=' + encodeURIComponent(lines), '_blank', 'noopener,noreferrer');
                return;
            }

            clearDraft();
            try {
                await navigator.clipboard.writeText(lines);
            } catch {
                draft.value = lines;
                manual.hidden = false;
                draft.focus();
                draft.select();
                return;
            }
            window.location.assign(maxUrl);
        });
    }
});
