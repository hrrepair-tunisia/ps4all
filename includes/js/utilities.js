// Shared functions used by both index.html and exploit.html.

function sleep(ms) {
    ms = ms || 0;
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

// Taken from Feyzee61's ps4jb
// Pass isModule=true only for ES module scripts (.mjs).
function getScript(source, isModule, devMode) {
    return new Promise(function (resolve, reject) {
        var gs = document.createElement('script');
        gs.src = source;
        gs.type = isModule ? 'module' : 'text/javascript';
        gs.async = false;
        gs.onload = function () { resolve(); };
        gs.onerror = function () { reject(new Error('Script load failed: ' + source)); };
        document.body.appendChild(gs);
        if (devMode) log('[Debug] Script loaded as ' + gs.type + '; ' + source, "grey");
    });
}

// Taken from Feyzee61's ps4jb
// Loads a script and waits for it to signal readiness via window.script_loaded.
// The BadHoist exploit sets window.script_loaded = 1 when it is ready.
function loadScript(script_js, isModule, devMode) {
    window.script_loaded = 0;
    return getScript(script_js, isModule, devMode).then(function () {
        return new Promise(function (resolve) {
            function waitForLoad() {
                if (window.script_loaded >= 1) {
                    resolve();
                } else {
                    setTimeout(waitForLoad, 50);
                }
            }
            waitForLoad();
        });
    });
}

function isHttps() {
    return window.location.protocol === 'https:';
}

// Works in both index.html and exploit.html
function log(message, color, consoleEl) {
    var consoleEl = consoleEl ? consoleEl : ui.consoleElement;
    var consoleEl = (typeof ui !== 'undefined' && ui.consoleElement)
        ? ui.consoleElement
        : document.getElementById('console');

    if (typeof user !== 'undefined' && user.clearLog && consoleEl) {
        consoleEl.textContent = '';
        user.clearLog = false;
    }
    if (!consoleEl) return;

    var span = document.createElement('span');
    // break text into a new line to keep it visible
    span.style.whiteSpace = "pre-wrap";
    span.textContent = message + '\n';
    if (color) span.style.color = color;
    consoleEl.appendChild(span);
    if (typeof window.hrRepairProgressLog === 'function') {
        try { window.hrRepairProgressLog(message, color); } catch (e) {}
    }
}

function getReloadAfterJbValue() {
    return storage.getBoolean('reloadAfterJb', reloadAfterJb);
}

/**
 * Increment jailbreak attempt/success counters in storage and update the UI.
 * @param {boolean} attempt   - true when a new jailbreak attempt starts.
 * @param {boolean} isSuccess - true when the jailbreak succeeds.
 * Passing both false refreshes the UI display without changing stored counts.
 */
function updateJbStats(attempt, isSuccess, revert) {
    var total = storage.getNumber('jbTotal', 0);
    var success = storage.getNumber('jbSuccess', 0);

    if (revert) {
        total--;
        storage.set('jbTotal', total);
        return;
    }

    if (attempt) {
        total++;
        storage.set('jbTotal', total);
    }
    if (isSuccess) {
        success++;
        storage.set('jbSuccess', success);
    }

    if (typeof ui !== 'undefined' && ui.successRateText && window.lang) {
        var rate = total > 0 ? ((success / total) * 100).toFixed(0) : '0';
        var displayRate = total > 0 ? rate + '%' : '-';
        ui.successRateText.textContent =
            (window.lang.successRate || 'Success Rate: ') + displayRate + ' (' + success + '/' + total + ')';
    }
}

// Called by exploit implementations after a successful jailbreak.
function jailbreakSuccess(statusMessage) {
    var isBinLoader = storage.session.getBoolean('binloader', false);
    if (storage.session.getBoolean('jailbreakNow', true)) {
        storage.session.remove('jailbreakNow');
    }
    storage.session.remove('autoJbRetry');
    storage.session.remove('payload_path');
    storage.session.remove('binloader');

    updateJbStats(0, 1);

    // Success toast: called only by the exploit's genuine success callback.
    var toast = document.getElementById('hr-repair-jailbreak-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'hr-repair-jailbreak-toast';
        toast.setAttribute('role', 'status');
        toast.textContent = 'Welcome in HR Repair Exploit';
        document.body.appendChild(toast);
    }
    toast.style.opacity = '1';
    if (toast._hrRepairHideTimer) clearTimeout(toast._hrRepairHideTimer);
    toast._hrRepairHideTimer = setTimeout(function () {
        toast.style.opacity = '0';
    }, 5000);
    if (typeof window.hrRepairProgressSuccess === 'function') {
        try { window.hrRepairProgressSuccess(); } catch (e) {}
    }


    // Show a success notification only after the exploit reports a real success.
    var toast = document.getElementById('hr-repair-jailbreak-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'hr-repair-jailbreak-toast';
        toast.textContent = 'Welcome in HR Repair Jailbreak';
        toast.setAttribute('role', 'status');
        toast.style.cssText = [
            'position:fixed',
            'top:24px',
            'left:50%',
            'transform:translateX(-50%)',
            'z-index:2147483647',
            'padding:14px 24px',
            'max-width:calc(100vw - 32px)',
            'border:1px solid #168cff',
            'border-radius:10px',
            'background:rgba(5,12,24,0.96)',
            'color:#fff',
            'font:600 18px/1.35 Arial,sans-serif',
            'text-align:center',
            'box-shadow:0 6px 24px rgba(0,120,255,0.35)',
            'opacity:0',
            'transition:opacity 180ms ease'
        ].join(';');
        document.body.appendChild(toast);
    } else {
        toast.textContent = 'Welcome in HR Repair Jailbreak';
    }
    toast.style.opacity = '1';
    if (toast._hrRepairHideTimer) {
        clearTimeout(toast._hrRepairHideTimer);
    }
    toast._hrRepairHideTimer = setTimeout(function () {
        toast.style.opacity = '0';
        setTimeout(function () {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 200);
    }, 5000);

    if (getReloadAfterJbValue() && !isBinLoader) {
        setTimeout(function () { window.location.href = mainPage; }, 5000);
    }

    if (typeof ui !== 'undefined' && ui.exploitState) {
        ui.exploitState.textContent = 'تمت العملية بنجاح! / DONE';
    } else {
        var stateEl = document.getElementById('state');
        if (stateEl) {
            stateEl.textContent = 'تمت العملية بنجاح! / DONE';
        }
    }
}

function isLocalIP(ip) {
    if (ip === 'localhost' || ip === '::1' || ip === '::ffff:127.0.0.1') {
        return true;
    }
    return /^(127\.|192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(ip);
}

/**
 * Sets the .hidden class to an element.
 * @param {string} id   - the element ID to hide/show
 * @param {boolean} show - true to show, false to hide. otherwise toggle.
 */
function toggleVisibility(id, show) {
    var el = document.getElementById(id);
    if (devMode) console.info('[Debug] toggleVisibility: ' + id + ' -> ' + show, "grey");

    if (!el) {
        if (devMode) console.warn('[Debug] toggleVisibility: Element not found: ' + id, "grey");
        return;
    }

    if (show === undefined) {
        el.classList.toggle('hidden');
    } else if (show) {
        el.classList.remove('hidden');
    } else {
        el.classList.add('hidden');
    }
}