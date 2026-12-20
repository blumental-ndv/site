// Номер тестового счётчика. До настройки события остаются в браузере.
const counterId = null;
if (counterId) {
    window.ym = function () { (ym.a ||= []).push(arguments); };
    ym.l = Date.now();
    const script = document.createElement('script');
    script.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.append(script);
    ym(counterId, 'init', {clickmap: false, trackLinks: false, webvisor: false});
}
function goal(name) {
    document.dispatchEvent(new CustomEvent('buyer-goal', {detail: name}));
    if (counterId) ym(counterId, 'reachGoal', name);
}
document.addEventListener('click', e => {
    const el = e.target.closest('a,button,#phone-container');
    if (!el) return;
    if (el.closest('#phone-container')) goal('show_phone');
    if (el.hostname === 't.me') goal('telegram');
    if (el.hostname === 'max.ru') goal('max');
    if (el.hash === '#selection') goal('start_selection');
    if (el.pathname?.endsWith('/cases.html')) goal('cases');
    if (el.pathname?.endsWith('/reviews.html')) goal('reviews');
    if (el.matches('.quiz-option')) goal('quiz_step_' + el.closest('.quiz-step').dataset.step);
    if (el.matches('.expand[aria-expanded=false]')) goal('read_review');
}, true);
document.querySelector('#quiz-form')?.addEventListener('submit', () => goal('prepare_message'));

const calc = document.querySelector('#calc');
if (calc) {
    const money = n => n.toLocaleString('ru-RU') + ' ₽';
    const result = calc.querySelector('output');
    const chosen = document.querySelector('#chosen');
    function calculate() {
        if (!calc.checkValidity()) {
            result.textContent = 'Проверьте значения полей';
            return;
        }
        const {payment, deposit, rate, years} = calc.elements;
        const r = rate.valueAsNumber / 1200;
        const months = years.valueAsNumber * 12;
        const factor = r ? -Math.expm1(-months * Math.log1p(r)) / r : months;
        const budget = money(Math.floor(deposit.valueAsNumber + payment.valueAsNumber * factor));
        result.textContent = 'До ' + budget;
        return budget;
    }
    calculate();
    calc.addEventListener('input', calculate);
    calc.addEventListener('input', () => goal('calculate'), {once:true});
    calc.addEventListener('submit', e => {
        e.preventDefault();
        const budget = calculate();
        if (!budget) return;
        goal('use_budget');
        const option = document.querySelector('#custom-budget');
        option.hidden = false;
        option.dataset.value = option.textContent = 'До ' + budget;
        chosen.hidden = false;
        chosen.textContent = 'Ваш расчёт — до ' + budget + '. Подтвердите или измените бюджет на шаге 4.';
        document.querySelector('#quiz-card').dispatchEvent(new Event('restart'));
        location.hash = 'selection';
        document.querySelector('#selection').scrollIntoView();
    });
}
