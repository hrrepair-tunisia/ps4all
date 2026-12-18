/* HR Repair progress UI. ES5-compatible for the PS4 browser. */
(function () {
    var box = document.getElementById('hr-jb-progress');
    if (!box || window.hrRepairProgressReady) return;
    window.hrRepairProgressReady = true;

    var lang = 'en';
    try {
        var saved = localStorage.getItem('hrProgressLanguage');
        if (saved === 'ar' || saved === 'en') lang = saved;
    } catch (e) {}
    var state = 'idle';
    var step = -1;
    var lastMessageKey = 'ready';
    var labels = {
        en: {
            title:'HR Repair — Jailbreak Progress', ready:'Ready — waiting to start',
            prepare:'Preparing exploit…', userland:'Running userland stage…',
            kernel:'Running kernel stage…', payload:'Executing payload / verification…',
            success:'Jailbreak completed successfully!', failed:'Jailbreak failed',
            stalled:'No new stage reported. The process may be stalled.',
            detail:'The stages follow messages reported by the exploit.',
            foot:'The bar is a stage indicator, not an exact percentage.',
            steps:['1. Prepare','2. Userland','3. Kernel','4. Payload / Verify']
        },
        ar: {
            title:'HR Repair — تقدم الجيلبريك', ready:'جاهز — في انتظار بدء العملية',
            prepare:'جارٍ تحضير الاستغلال…', userland:'جارٍ تنفيذ مرحلة Userland…',
            kernel:'جارٍ تنفيذ مرحلة Kernel…', payload:'جارٍ تنفيذ Payload والتحقق…',
            success:'تمت عملية الجيلبريك بنجاح!', failed:'فشلت عملية الجيلبريك',
            stalled:'لم تصل رسالة مرحلة جديدة؛ قد تكون العملية متوقفة.',
            detail:'تتحدث المراحل وفق رسائل الاستغلال الفعلية.',
            foot:'الشريط يوضح المرحلة وليس نسبة مئوية دقيقة.',
            steps:['1. التحضير','2. Userland','3. Kernel','4. Payload / التحقق']
        }
    };
    var msg = document.getElementById('hrp-message');
    var detail = document.getElementById('hrp-detail');
    var fill = document.getElementById('hrp-fill');
    var title = document.getElementById('hrp-title');
    var foot = document.getElementById('hrp-foot');
    var stepEls = box.querySelectorAll('.hrp-step');
    var widths = ['10%','34%','62%','86%'];

    function render() {
        var t = labels[lang];
        box.dir = lang === 'ar' ? 'rtl' : 'ltr';
        title.textContent = t.title;
        foot.textContent = t.foot;
        for (var i=0; i<stepEls.length; i++) {
            stepEls[i].textContent = t.steps[i];
            stepEls[i].className = 'hrp-step' + (i < step ? ' done' : (i === step && state === 'running' ? ' active' : ''));
        }
        document.getElementById('hrp-en').setAttribute('aria-pressed', lang === 'en' ? 'true' : 'false');
        document.getElementById('hrp-ar').setAttribute('aria-pressed', lang === 'ar' ? 'true' : 'false');
        if (state === 'success' || state === 'failed' || state === 'stalled') msg.textContent = t[state];
        else msg.textContent = t[lastMessageKey] || t.ready;
        detail.textContent = t.detail;
    }
    function setLanguage(next) {
        lang = next;
        try { localStorage.setItem('hrProgressLanguage', lang); } catch (e) {}
        render();
    }
    function start() {
        state = 'running'; step = 0; lastMessageKey = 'prepare';
        box.className = 'visible'; box.setAttribute('data-state','running');
        fill.style.width = widths[0]; render();
    }
    function stage(n, key) {
        if (state === 'success' || state === 'failed') return;
        if (state !== 'running') start();
        step = Math.max(step, n);
        lastMessageKey = key;
        box.setAttribute('data-state','running');
        fill.style.width = widths[step] || '86%';
        render();
    }
    function finish(result) {
        state = result;
        box.className = 'visible';
        box.setAttribute('data-state', result);
        if (result === 'success') {
            step = 3; fill.style.width = '100%';
        }
        render();
    }
    window.hrRepairProgressStart = start;
    window.hrRepairProgressLog = function (text, color) {
        var s = String(text || '').toLowerCase();
        if (/checking userland exploit status|loading .*psfree|loading .*exploit chain|loading .*implementation/.test(s)) stage(1,'userland');
        if (/bad hoist entrypoint succeeded|exploit setup complete|userland exploit succeeded/.test(s)) stage(1,'userland');
        if (/starting kernel exploit|running the kernel stage|kernel exploit/.test(s)) stage(2,'kernel');
        if (/injecting payload|sending the elf payload|payload sent successfully|payload-loader send success|payload running/.test(s)) stage(3,'payload');
        if (/invalid exploit chain selected|failed to load bundle script|dojailbreak is not defined|an error occured during bad hoist|an error occured during exploit setup|an error occured during kernel exploit|failed to connect to elfldr/.test(s)) finish('failed');
        if (color === 'red' && /fatal|exploit failed|kernel exploit failed/.test(s)) finish('failed');
    };
    window.hrRepairProgressSuccess = function () { finish('success'); };
    window.hrRepairProgressFailure = function () { finish('failed'); };
    document.getElementById('hrp-en').addEventListener('click', function(){setLanguage('en');});
    document.getElementById('hrp-ar').addEventListener('click', function(){setLanguage('ar');});
    var startButton = document.getElementById('pslogo');
    var runButton = document.getElementById('exploitRun');
    if (startButton) startButton.addEventListener('click', start);
    if (runButton) runButton.addEventListener('click', start);
    render();
    msg.textContent = labels[lang].ready;
})();
