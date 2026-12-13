// permissions.js - محرك تقييد صلاحيات المشرفين حسب اختيارات الأدمن
(function () {
    const role = sessionStorage.getItem("userRole");
    if (role !== "supervisor") return; // صاحب السنتر له كامل الصلاحيات

    let rawPerms = {};
    try {
        rawPerms = JSON.parse(sessionStorage.getItem("supervisorPermissions") || "{}");
    } catch (e) {
        rawPerms = {};
    }

    // توحيد الصلاحيات مع دعم المشرفين القدامى
    const perms = {
        groups: !!(rawPerms.groups ?? rawPerms.manage_attendance),
        students: !!(rawPerms.students ?? rawPerms.manage_students),
        grades: !!rawPerms.grades,
        behavior: !!rawPerms.behavior,
        finance: !!(rawPerms.finance ?? rawPerms.view_finance),
        reports: !!rawPerms.reports,
        maintenance: !!rawPerms.maintenance,
        delete_records: !!rawPerms.delete_records
    };

    window.isSupervisorUser = true;
    window.supervisorPerms = perms;

    // 1) منع الدخول المباشر للصفحات غير المصرح بها
    const page = (window.location.pathname.split("/").pop() || "").toLowerCase();
    const pageRules = {
        "groups.html": perms.groups,
        "students.html": perms.students,
        "grades.html": perms.grades,
        "behavior.html": perms.behavior,
        "financial.html": perms.finance
    };

    if (page in pageRules && !pageRules[page]) {
        window.location.replace("dashboard.html");
        return;
    }

    // 2) إخفاء فوري بالـ CSS للأزرار والقوائم غير المصرح بها (يشتغل حتى مع الكروت المتجددة)
    const hideSelectors = [];

    if (!perms.groups) {
        hideSelectors.push(
            '.bottom-nav a[href="groups.html"]',
            'button[onclick*="openFastCameraScanner"]',
            '.today-classes-btn[onclick*="showTodaySchedule"]',
            'button[onclick*="openScanner"]'
        );
    }

    if (!perms.students) {
        hideSelectors.push(
            '.bottom-nav a[href="students.html"]',
            'a[href="students.html"]',
            'button[onclick*="openQuickRegister"]',
            'button[onclick*="openBulkRegister"]'
        );
    }

    if (!perms.grades) {
        hideSelectors.push('.bottom-nav a[href="grades.html"]');
    }

    if (!perms.behavior) {
        hideSelectors.push('.bottom-nav a[href="behavior.html"]');
    }

    if (!perms.finance) {
        hideSelectors.push(
            '.bottom-nav a[href="financial.html"]',
            '.financial-filters-nav',
            '.financial-toggles',
            '.room-pricing',
            '.room-total-badge'
        );
    }

    if (!perms.reports) {
        hideSelectors.push(
            'button[onclick*="openComprehensiveReport"]',
            'button[onclick*="openSmartRadar"]',
            '.search-box-wrap',
            '#dashSearchResults',
            '.btn-icon.report',
            '.btn-icon.copy',
            '.btn-report',
            '.btn-report-comprehensive'
        );
    }

    if (!perms.maintenance) {
        hideSelectors.push(
            '.maintenance-section',
            '.bio-edit-btn',
            '.support-fab',
            '.settings-cert-btn',
            'button[onclick*="exportToJSON"]',
            'button[onclick*="jsonFileInput"]',
            '.btn-excel',
            '.btn-import'
        );
    }

    if (!perms.delete_records) {
        hideSelectors.push(
            'button[onclick*="resetSystem"]',
            'button[onclick*="clearStudentReport"]',
            '.cr-btn-danger',
            '.btn-icon.delete',
            '.btn-icon.freeze',
            'button[onclick*="bulkDeleteStudents"]',
            'button[onclick*="deleteExpense"]',
            'button[onclick*="resetWallet"]',
            'button[onclick*="resetAbsence"]',
            '.btn-delete',
            '.btn-empty',
            '.btn-history',
            '.clear-records-btn',
            '.btn-reset',
            'button[onclick*="deleteGradeRecord"]',
            'button[onclick*="deleteBehaviorRecord"]'
        );
    }

    let cssText = hideSelectors.length > 0
        ? `${hideSelectors.join(", ")} { display: none !important; }\n`
        : "";

    if (!perms.maintenance) {
        cssText += `.profile-wrapper[onclick*="editCenterProfile"] { pointer-events: none !important; }\n`;
    }

    const styleEl = document.createElement("style");
    styleEl.id = "supervisorPermissionsStyle";
    styleEl.textContent = cssText;
    document.head.appendChild(styleEl);

    // 3) إظهار شريط صغير باسم المشرف + حماية النقر على الكارت لو التقارير مقفولة
    document.addEventListener("DOMContentLoaded", () => {
        const supName = sessionStorage.getItem("supervisorName") || "مشرف";
        const bar = document.createElement("div");
        bar.style.cssText = "background:rgba(139,92,246,0.18); border-bottom:1px solid #8b5cf6; color:#e9d5ff; text-align:center; padding:5px 10px; font-size:11px; font-weight:800;";
        bar.innerHTML = `<i class="fa-solid fa-user-shield" style="color:#c084fc; margin-left:5px;"></i> وضع المشرف: ${supName}`;
        document.body.insertBefore(bar, document.body.firstChild);

        if (!perms.reports && page === "students.html") {
            setTimeout(() => {
                window.openReportModal = function () {
                    if (typeof Swal !== "undefined") {
                        Swal.fire({ toast: true, position: "top", icon: "warning", title: "ليس لديك صلاحية عرض التقارير", showConfirmButton: false, timer: 1800 });
                    }
                };
            }, 600);
        }
    });
})();


