// notifier.js - محرك الإرسال الصامت والفوري لولي الأمر (SMS عبر MacroDroid)

window.SMS_QUEUE = [];
window.IS_PROCESSING_SMS = false;
const DEFAULT_WEBHOOK_URL = "https://trigger.macrodroid.com/3b9bb490-74e0-4894-a810-a79957216096/fayrooz_sms";

window.getSmsWebhookUrl = function() {
    return localStorage.getItem('fayrooz_webhook_url') || DEFAULT_WEBHOOK_URL;
};

window.isAutoSmsEnabled = function() {
    const val = localStorage.getItem('fayrooz_auto_sms');
    return val === null ? true : val === 'true';
};

window.updateAutoSmsUI = function() {
    const btn = document.getElementById('autoSmsToggleBtn');
    if (!btn) return;
    const enabled = window.isAutoSmsEnabled();
    const hasUrl = !!window.getSmsWebhookUrl();
    if (enabled && hasUrl) {
        btn.style.background = 'rgba(16, 185, 129, 0.15)';
        btn.style.borderColor = '#10b981';
        btn.style.color = '#34d399';
        btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> الإرسال الصامت: مفعل 🟢';
    } else if (enabled && !hasUrl) {
        btn.style.background = 'rgba(245, 158, 11, 0.15)';
        btn.style.borderColor = '#f59e0b';
        btn.style.color = '#fbbf24';
        btn.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> اضبط رابط MacroDroid ⚙️';
    } else {
        btn.style.background = 'rgba(239, 68, 68, 0.15)';
        btn.style.borderColor = '#ef4444';
        btn.style.color = '#f87171';
        btn.innerHTML = '<i class="fa-solid fa-bell-slash"></i> الإرسال الصامت: متوقف 🔴';
    }
};

window.toggleAutoSms = function() {
    if (!window.getSmsWebhookUrl()) {
        window.configureSmsWebhook();
        return;
    }
    const nextState = !window.isAutoSmsEnabled();
    localStorage.setItem('fayrooz_auto_sms', String(nextState));
    window.updateAutoSmsUI();
    if (typeof Swal !== 'undefined') {
        Swal.fire({
            toast: true, position: 'top',
            icon: nextState ? 'success' : 'info',
            title: nextState ? 'تم تفعيل الإرسال الصامت 🟢' : 'تم إيقاف الإرسال الصامت 🔴',
            showConfirmButton: false, timer: 1500
        });
    }
};

window.configureSmsWebhook = async function() {
    const currentUrl = window.getSmsWebhookUrl();
    const { value: url } = await Swal.fire({
        title: '⚙️ ربط جسر الإرسال (MacroDroid)',
        html: '<p style="font-size:11px; color:#64748b; margin-bottom:8px;">الصق رابط الـ Webhook من تطبيق MacroDroid:</p>',
        input: 'url',
        inputValue: currentUrl,
        inputPlaceholder: 'https://trigger.macrodroid.com/xxxx/fayrooz_sms',
        showCancelButton: true,
        confirmButtonText: 'حفظ وتفعيل',
        cancelButtonText: 'إلغاء',
        confirmButtonColor: '#10b981'
    });
    if (url !== undefined) {
        const cleanUrl = url.trim();
        localStorage.setItem('fayrooz_webhook_url', cleanUrl);
        if (cleanUrl) localStorage.setItem('fayrooz_auto_sms', 'true');
        window.updateAutoSmsUI();
        Swal.fire({ toast: true, position: 'top', icon: 'success', title: 'تم حفظ الرابط بنجاح!', showConfirmButton: false, timer: 1500 });
    }
};

async function processSmsQueue() {
    if (window.IS_PROCESSING_SMS || window.SMS_QUEUE.length === 0) return;
    window.IS_PROCESSING_SMS = true;

    while (window.SMS_QUEUE.length > 0) {
        const item = window.SMS_QUEUE.shift();
        try {
            const fullUrl = `${item.webhookUrl}?phone=${encodeURIComponent(item.phone)}&msg=${encodeURIComponent(item.msg)}`;
            fetch(fullUrl, { mode: 'no-cors' }).catch(() => {});
        } catch (e) {
            console.error("Silent SMS Error:", e);
        }
        if (window.SMS_QUEUE.length > 0) {
            await new Promise(resolve => setTimeout(resolve, 2500));
        }
    }
    window.IS_PROCESSING_SMS = false;
}

window.sendSilentParentAlert = function(student, status, isoDate) {
    if (!window.isAutoSmsEnabled()) return false;

    const webhookUrl = window.getSmsWebhookUrl();
    if (!webhookUrl) return false;

    // يرسل فقط لتاريخ اليوم بالتوقيت المحلي (لا يرسل عند تعديل تواريخ قديمة)
    const nowLocal = new Date();
    const todayIso = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;
    if (isoDate !== todayIso) return false;

    let phone = (student.parent_phone || student.phone || "").replace(/[\s\-]/g, '');
    if (!phone) return false;
    if (phone.length === 10 && phone.startsWith('1')) phone = '0' + phone;

    const centerName = (document.getElementById("headerTeacherName")?.innerText || document.getElementById("teacherName")?.innerText || "الفيروز").trim();

    const timeNow = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

    let msg = "";
    if (status === 'present') {
        msg = `ولي أمر الطالب/ة ${student.student_name}: تم تسجيل الحضور اليوم الساعة ${timeNow}. (${centerName})`;
    } else if (status === 'absent') {
        msg = `ولي أمر الطالب/ة ${student.student_name}: نود إعلامكم بتغيب الطالب عن حصة اليوم، برجاء المتابعة. (${centerName})`;
    } else if (status === 'late') {
        msg = `ولي أمر الطالب/ة ${student.student_name}: تم تسجيل حضور الطالب متأخراً اليوم الساعة ${timeNow}. (${centerName})`;
    } else {
        return false;
    }

    window.SMS_QUEUE.push({ webhookUrl, phone, msg });
    processSmsQueue();
    return true;
};

document.addEventListener("DOMContentLoaded", () => {
    window.updateAutoSmsUI();
});


