
document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // 1. HTML 요소
    // =====================================

    const dateInput = document.getElementById("date");
    const categoryInput = document.getElementById("category");
    const customCategoryInput = document.getElementById("customCategory");
    const amountInput = document.getElementById("amount");

    const addButton = document.getElementById("addButton");
	const deletePeriodButton = document.getElementById("deletePeriodButton");

    const transactionList = document.getElementById("transactionList");
    const emptyMessage = document.getElementById("emptyMessage");
    const emptyTitle = document.getElementById("emptyTitle");
    const emptyDescription = document.getElementById("emptyDescription");
    const transactionCount = document.getElementById("transactionCount");

    const globalBalanceElement = document.getElementById("globalBalance");
    const periodBalanceElement = document.getElementById("periodBalance");
    const periodBalanceLabel = document.getElementById("periodBalanceLabel");
    const periodWarning = document.getElementById("periodWarning");

    const totalIncomeElement = document.getElementById("totalIncome");
    const totalExpenseElement = document.getElementById("totalExpense");

    const periodLabel = document.getElementById("periodLabel");
    const periodNavigation = document.getElementById("periodNavigation");
    const prevPeriodButton = document.getElementById("prevPeriod");
    const nextPeriodButton = document.getElementById("nextPeriod");

    const customPeriod = document.getElementById("customPeriod");
    const startDateInput = document.getElementById("startDate");
    const endDateInput = document.getElementById("endDate");
    const applyCustomPeriodButton = document.getElementById("applyCustomPeriod");

    const memberSelect = document.getElementById("member");
    const typeSelect = document.getElementById("type");
    const toggleInputButton = document.getElementById("toggleInputButton");
    const inputFormContent = document.getElementById("inputFormContent");
    const filterButtons = document.querySelectorAll(".filter-btn");
    const periodButtons = document.querySelectorAll(".period-btn");
    const summaryButtons = document.querySelectorAll(".summary-filter");

    // 거래 등록 영역 접기 / 펼치기
    toggleInputButton.addEventListener("click", function () {
        const isExpanded = this.getAttribute("aria-expanded") === "true";
        inputFormContent.hidden = isExpanded;
        this.setAttribute("aria-expanded", String(!isExpanded));
        this.setAttribute(
            "aria-label",
            isExpanded ? "거래 등록 영역 펼치기" : "거래 등록 영역 접기"
        );
    });


    // =====================================
    // 2. 기본 설정
    // =====================================

    const STORAGE_KEY = "familio_transactions";

    let selectedMember = "husband";
    let selectedType = "income";
    let selectedFilter = "all";
    let selectedTypeFilter = "all";

    let selectedPeriod = "daily";
    let selectedDate = getTodayString();

    let customStartDate = selectedDate;
    let customEndDate = selectedDate;

    let inlineEditingId = null;


    // =====================================
    // 3. 카테고리
    // =====================================

    const categories = {
        income: [
            "급여", "부수입", "이자", "용돈", "기타"
        ],

        expense: [
            "주거비", "식비", "교통비", "통신비",
            "보험료", "쇼핑", "의료비", "여행",
            "경조사", "교육비", "기타"
        ]
    };


    const memberInfo = {
        husband: { name: "남편", emoji: "👨" },
        wife: { name: "아내", emoji: "👩" },
        joint: { name: "공동", emoji: "👨‍👩‍👧" }
    };


    const categoryEmojis = {
        "급여": "💰",
        "부수입": "💵",
        "이자": "🏦",
        "용돈": "🪙",
        "기타": "📦",
        "주거비": "🏠",
        "식비": "🍚",
        "교통비": "🚗",
        "통신비": "📱",
        "보험료": "🛡️",
        "쇼핑": "🛍️",
        "의료비": "🏥",
        "여행": "✈️",
        "경조사": "🎁",
        "교육비": "📚"
    };


    // =====================================
    // 4. 날짜 함수
    // =====================================

    function getTodayString() {
        return formatDate(new Date());
    }


    function formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }


    function parseDate(value) {
        const parts = value.split("-").map(Number);

        return new Date(
            parts[0],
            parts[1] - 1,
            parts[2]
        );
    }


    function addDays(value, amount) {
        const date = parseDate(value);

        date.setDate(date.getDate() + amount);

        return formatDate(date);
    }


    function getMonday(value) {
        const date = parseDate(value);
        const day = date.getDay();

        date.setDate(date.getDate() + (day === 0 ? -6 : 1 - day));

        return formatDate(date);
    }


    function getSunday(value) {
        return addDays(getMonday(value), 6);
    }


    function getMonthStart(value) {
        const date = parseDate(value);

        date.setDate(1);

        return formatDate(date);
    }


    function getMonthEnd(value) {
        const date = parseDate(value);

        date.setMonth(date.getMonth() + 1, 0);

        return formatDate(date);
    }


    function formatKoreanDate(value) {
        const date = parseDate(value);

        return (
            date.getFullYear() + "년 " +
            (date.getMonth() + 1) + "월 " +
            date.getDate() + "일"
        );
    }


    // =====================================
    // 5. 기간 범위 계산
    // =====================================

    function getPeriodRange() {

        if (selectedPeriod === "daily") {
            return {
                start: selectedDate,
                end: selectedDate
            };
        }

        if (selectedPeriod === "weekly") {
            return {
                start: getMonday(selectedDate),
                end: getSunday(selectedDate)
            };
        }

        if (selectedPeriod === "monthly") {
            return {
                start: getMonthStart(selectedDate),
                end: getMonthEnd(selectedDate)
            };
        }

        return {
            start: customStartDate,
            end: customEndDate
        };
    }


    // =====================================
    // 6. 기간 화면 표시
    // =====================================

    function updatePeriodDisplay() {

        const range = getPeriodRange();

        if (selectedPeriod === "daily") {

            periodLabel.textContent =
                formatKoreanDate(range.start);

            periodBalanceLabel.textContent = "일간 잔액";

        } else if (selectedPeriod === "weekly") {

            periodLabel.textContent =
                formatKoreanDate(range.start) +
                " ~ " +
                formatKoreanDate(range.end);

            periodBalanceLabel.textContent = "주간 잔액";

        } else if (selectedPeriod === "monthly") {

            const date = parseDate(selectedDate);

            periodLabel.textContent =
                date.getFullYear() + "년 " +
                (date.getMonth() + 1) + "월";

            periodBalanceLabel.textContent = "월간 잔액";

        } else {

            periodLabel.textContent =
                formatKoreanDate(range.start) +
                " ~ " +
                formatKoreanDate(range.end);

            periodBalanceLabel.textContent = "지정기간 잔액";
        }

        periodNavigation.hidden = selectedPeriod === "custom";
        customPeriod.hidden = selectedPeriod !== "custom";

        periodButtons.forEach(function (button) {
            button.classList.toggle(
                "active",
                button.dataset.period === selectedPeriod
            );
        });
    }


    // =====================================
    // 7. 기간 선택
    // =====================================

    periodButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            selectedPeriod = this.dataset.period;

            inlineEditingId = null;

            if (selectedPeriod === "custom") {
                startDateInput.value = customStartDate;
                endDateInput.value = customEndDate;
            }

            updatePeriodDisplay();
            renderTransactions();
        });
    });


    // =====================================
    // 8. 이전 / 다음 기간
    // =====================================

    prevPeriodButton.addEventListener("click", function () {
        movePeriod(-1);
    });

    nextPeriodButton.addEventListener("click", function () {
        movePeriod(1);
    });


    function movePeriod(direction) {

        if (selectedPeriod === "daily") {

            selectedDate = addDays(selectedDate, direction);

        } else if (selectedPeriod === "weekly") {

            selectedDate = addDays(selectedDate, direction * 7);

        } else if (selectedPeriod === "monthly") {

            const date = parseDate(selectedDate);

            date.setDate(1);
            date.setMonth(date.getMonth() + direction);

            selectedDate = formatDate(date);
        }

        inlineEditingId = null;

        updatePeriodDisplay();
        renderTransactions();
    }


    // =====================================
    // 9. 지정기간 조회
    // =====================================

    applyCustomPeriodButton.addEventListener("click", function () {

        const start = startDateInput.value;
        const end = endDateInput.value;

        if (!start) {
            alert("시작일을 선택해 주세요.");
            startDateInput.focus();
            return;
        }

        if (!end) {
            alert("종료일을 선택해 주세요.");
            endDateInput.focus();
            return;
        }

        if (start > end) {
            alert("종료일은 시작일보다 빠를 수 없습니다.");
            endDateInput.focus();
            return;
        }

        customStartDate = start;
        customEndDate = end;

        selectedPeriod = "custom";
        inlineEditingId = null;

        updatePeriodDisplay();
        renderTransactions();
    });


    // =====================================
    // 10. 사용자 선택
    // =====================================

    memberSelect.addEventListener("change", function () {
        selectedMember = this.value;
    });


    // =====================================
    // 11. 수입 / 지출 선택
    // =====================================

    typeSelect.addEventListener("change", function () {
        selectedType = this.value;
        updateCategories();
        typeSelect.classList.toggle("expense-selected", selectedType === "expense");
    });


    // =====================================
    // 커스텀 드롭다운 (둥근 모서리 / 다크-라임 테마)
    // =====================================

    function createStyledDropdown(selectElement) {
        const wrapper = document.createElement("div");
        wrapper.className = "custom-dropdown";

        selectElement.parentNode.insertBefore(wrapper, selectElement);
        wrapper.appendChild(selectElement);
        selectElement.classList.add("native-select-hidden");

        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "custom-dropdown-trigger";
        trigger.setAttribute("aria-haspopup", "listbox");
        trigger.setAttribute("aria-expanded", "false");

        const valueText = document.createElement("span");
        const arrow = document.createElement("span");
        arrow.className = "custom-dropdown-arrow";
        arrow.textContent = "⌄";
        trigger.append(valueText, arrow);

        const menu = document.createElement("div");
        menu.className = "custom-dropdown-menu";
        menu.setAttribute("role", "listbox");
        menu.hidden = true;

        wrapper.append(trigger, menu);

        function closeMenu() {
            wrapper.classList.remove("open");
            menu.hidden = true;
            trigger.setAttribute("aria-expanded", "false");
        }

        function refresh() {
            const selectedOption = selectElement.options[selectElement.selectedIndex];
            valueText.textContent = selectedOption ? selectedOption.textContent : "선택";
            menu.replaceChildren();

            Array.from(selectElement.options).forEach(function (option) {
                const item = document.createElement("button");
                item.type = "button";
                item.className = "custom-dropdown-option";
                item.textContent = option.textContent;
                item.setAttribute("role", "option");
                item.setAttribute("aria-selected", String(option.value === selectElement.value));

                if (option.value === selectElement.value) {
                    item.classList.add("selected");
                }

                item.addEventListener("click", function () {
                    selectElement.value = option.value;
                    selectElement.dispatchEvent(new Event("change", { bubbles: true }));
                    refresh();
                    closeMenu();
                    trigger.focus();
                });

                menu.appendChild(item);
            });
        }

        trigger.addEventListener("click", function () {
            const willOpen = menu.hidden;
            document.querySelectorAll(".custom-dropdown.open").forEach(function (openDropdown) {
                openDropdown.classList.remove("open");
                const openMenu = openDropdown.querySelector(".custom-dropdown-menu");
                const openTrigger = openDropdown.querySelector(".custom-dropdown-trigger");
                if (openMenu) openMenu.hidden = true;
                if (openTrigger) openTrigger.setAttribute("aria-expanded", "false");
            });

            if (willOpen) {
                refresh();
                wrapper.classList.add("open");
                menu.hidden = false;
                trigger.setAttribute("aria-expanded", "true");
            }
        });

        selectElement.addEventListener("change", refresh);
        document.addEventListener("click", function (event) {
            if (!wrapper.contains(event.target)) closeMenu();
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") closeMenu();
        });

        refresh();
        return refresh;
    }


    // =====================================
    // 12. 카테고리 변경
    // =====================================

    let refreshCategoryDropdown = null;

    function updateCategories() {

        categoryInput.replaceChildren();

        const defaultOption = document.createElement("option");

        defaultOption.value = "";
        defaultOption.textContent = "카테고리 선택";

        categoryInput.appendChild(defaultOption);

        categories[selectedType].forEach(function (category) {

            const option = document.createElement("option");

            option.value = category;
            option.textContent =
                (categoryEmojis[category] || "📌") +
                " " + category;

            categoryInput.appendChild(option);
        });

        const customOption = document.createElement("option");

        customOption.value = "__custom__";
        customOption.textContent = "✏️ 직접 입력";

        categoryInput.appendChild(customOption);

        customCategoryInput.value = "";
        customCategoryInput.hidden = true;

        if (refreshCategoryDropdown) {
            refreshCategoryDropdown();
        }
    }


    categoryInput.addEventListener("change", function () {

        const isCustom = this.value === "__custom__";

        customCategoryInput.hidden = !isCustom;

        if (isCustom) {
            customCategoryInput.focus();
        } else {
            customCategoryInput.value = "";
        }
    });


    updateCategories();

    // 메인 입력창의 사용자 / 거래 구분 / 카테고리 드롭다운 테마 적용
    createStyledDropdown(memberSelect);
    createStyledDropdown(typeSelect);
    refreshCategoryDropdown = createStyledDropdown(categoryInput);

    typeSelect.classList.toggle("expense-selected", selectedType === "expense");


    // =====================================
    // 13. 금액 쉼표 처리
    // =====================================

    amountInput.addEventListener("input", function () {

        const numbers = this.value.replace(/\D/g, "");

        this.value = numbers
            ? Number(numbers).toLocaleString("ko-KR")
            : "";
    });


    // =====================================
    // 14. 사용자 필터
    // =====================================

    filterButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            selectedFilter = this.dataset.filter;

            filterButtons.forEach(function (item) {
                item.classList.remove("active");
            });

            this.classList.add("active");

            inlineEditingId = null;

            renderTransactions();
        });
    });


    // =====================================
    // 15. 수입 / 지출 요약 버튼 필터
    // =====================================

    summaryButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            const clickedType = this.dataset.summaryFilter;

            selectedTypeFilter =
                selectedTypeFilter === clickedType
                    ? "all"
                    : clickedType;

            inlineEditingId = null;

            renderTransactions();
        });
    });


    // =====================================
    // 16. 저장 데이터 불러오기
    // =====================================

    function loadTransactions() {

        try {

            const savedData = localStorage.getItem(STORAGE_KEY);

            if (!savedData) return [];

            const data = JSON.parse(savedData);

            if (!Array.isArray(data)) return [];

            return data.filter(function (item) {

                return (
                    item &&
                    typeof item.id === "string" &&
                    ["husband", "wife", "joint"].includes(item.member) &&
                    ["income", "expense"].includes(item.type) &&
                    typeof item.date === "string" &&
                    /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
                    typeof item.category === "string" &&
                    Number.isSafeInteger(item.amount) &&
                    item.amount > 0
                );
            });

        } catch (error) {

            console.error("저장 데이터 불러오기 오류:", error);

            alert("저장된 거래 내역을 불러오지 못했습니다.");

            return [];
        }
    }


    let transactions = loadTransactions();


    // =====================================
    // 17. 자동 저장
    // =====================================

    function saveTransactions() {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(transactions)
            );

            return true;

        } catch (error) {

            console.error("거래 내역 저장 오류:", error);

            alert("거래 내역을 저장하지 못했습니다.");

            return false;
        }
    }


    // =====================================
    // 18. 입력 오류 처리
    // =====================================

    function alertAndFocus(message, target) {

        alert(message);

        // 커스텀 드롭다운은 실제 select 대신 화면의 버튼에 포커스
        const focusTarget = target.classList.contains("native-select-hidden")
            ? target.parentElement.querySelector(".custom-dropdown-trigger")
            : target;

        focusTarget.focus();
        focusTarget.style.border = "2px solid #C4E65B";

        function removeHighlight() {
            focusTarget.style.border = "";
            focusTarget.removeEventListener("input", removeHighlight);
            focusTarget.removeEventListener("change", removeHighlight);
            focusTarget.removeEventListener("click", removeHighlight);
        }

        focusTarget.addEventListener("input", removeHighlight);
        focusTarget.addEventListener("change", removeHighlight);
        focusTarget.addEventListener("click", removeHighlight);
    }


    // =====================================
    // 19. 전체 잔액 계산
    // =====================================

    function updateGlobalBalance() {

        let income = 0;
        let expense = 0;

        transactions.forEach(function (item) {

            if (item.type === "income") {
                income += item.amount;
            } else {
                expense += item.amount;
            }
        });

        const balance = income - expense;

        globalBalanceElement.textContent =
            (balance > 0 ? "+" : "") +
            balance.toLocaleString("ko-KR") +
            "원";

        globalBalanceElement.classList.toggle(
            "negative",
            balance < 0
        );
    }


    // =====================================
    // 20. 기간별 합계 및 경고
    // =====================================

    function updatePeriodSummary() {

        const range = getPeriodRange();

        let income = 0;
        let expense = 0;

        transactions.forEach(function (item) {

            const dateMatch =
                item.date >= range.start &&
                item.date <= range.end;

            const memberMatch =
                selectedFilter === "all" ||
                item.member === selectedFilter;

            if (!dateMatch || !memberMatch) return;

            if (item.type === "income") {
                income += item.amount;
            } else {
                expense += item.amount;
            }
        });

        const balance = income - expense;

        // 기간별 잔액
        periodBalanceElement.textContent =
            (balance > 0 ? "+" : "") +
            balance.toLocaleString("ko-KR") +
            "원";

        periodBalanceElement.classList.toggle(
            "negative",
            balance < 0
        );

        // 기간별 수입 / 지출
        totalIncomeElement.textContent =
            income.toLocaleString("ko-KR") + "원";

        totalExpenseElement.textContent =
            expense.toLocaleString("ko-KR") + "원";

        // 지출이 수입보다 많은 경우 경고
        periodWarning.hidden = expense <= income;

        // 수입 / 지출 버튼 활성화
        summaryButtons.forEach(function (button) {

            button.classList.toggle(
                "active",
                selectedTypeFilter === button.dataset.summaryFilter
            );
        });
    }


    // =====================================
    // 21. 신규 거래 등록
    // =====================================

    function addTransaction() {

        const date = dateInput.value;

        const category =
            categoryInput.value === "__custom__"
                ? customCategoryInput.value.trim()
                : categoryInput.value;

        const amountText = amountInput.value.replace(/,/g, "");
        const amount = Number(amountText);

        if (!date) {
            alertAndFocus("거래 날짜를 선택해 주세요.", dateInput);
            return;
        }

        if (!category) {

            if (categoryInput.value === "__custom__") {
                alertAndFocus(
                    "카테고리를 직접 입력해 주세요.",
                    customCategoryInput
                );
            } else {
                alertAndFocus(
                    "카테고리를 선택해 주세요.",
                    categoryInput
                );
            }

            return;
        }

        if (
            !amountText ||
            !Number.isSafeInteger(amount) ||
            amount <= 0
        ) {
            alertAndFocus("올바른 금액을 입력해 주세요.", amountInput);
            return;
        }

        const transaction = {

            id: Date.now().toString() +
                Math.random().toString(36).slice(2, 9),

            member: selectedMember,
            type: selectedType,
            date: date,
            category: category,
            amount: amount
        };

        transactions.push(transaction);

        if (!saveTransactions()) {
            transactions.pop();
            return;
        }

        amountInput.value = "";
        categoryInput.value = "";
        customCategoryInput.value = "";
        customCategoryInput.hidden = true;

        // 등록한 거래 날짜의 일간 화면으로 이동
        selectedPeriod = "daily";
        selectedDate = date;

        inlineEditingId = null;

        updatePeriodDisplay();
        renderTransactions();

        amountInput.focus();
    }


    addButton.addEventListener("click", addTransaction);


    amountInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {
            event.preventDefault();
            addButton.click();
        }
    });


    customCategoryInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {
            event.preventDefault();
            amountInput.focus();
        }
    });


    // =====================================
    // 22. 인라인 수정창 생성
    // =====================================

    function createInlineEditor(transaction) {

        const editor = document.createElement("div");

        editor.className = "inline-editor";
        editor.dataset.id = transaction.id;

        const title = document.createElement("div");

        title.className = "inline-editor-title";
        title.textContent = "✏️ 거래 내역 수정";

        const grid = document.createElement("div");

        grid.className = "inline-editor-grid";


        function createField(labelText, fieldName, type, value) {

            const wrapper = document.createElement("div");

            wrapper.className = "inline-field";

            if (fieldName === "amount") {
                wrapper.classList.add("inline-amount");
            }

            const label = document.createElement("label");

            label.textContent = labelText;

            const input = document.createElement(
                type === "select" ? "select" : "input"
            );

            input.dataset.field = fieldName;

            if (type !== "select") {
                input.type = type;
            }

            input.value = value;

            wrapper.appendChild(label);
            wrapper.appendChild(input);

            return wrapper;
        }


        // 사용자
        const memberWrapper = createField(
            "사용자", "member", "select", transaction.member
        );

        const memberSelect = memberWrapper.querySelector("select");

        [
            ["husband", "👨 남편"],
            ["wife", "👩 아내"],
            ["joint", "👨‍👩‍👧 공동"]
        ].forEach(function (item) {

            const option = document.createElement("option");

            option.value = item[0];
            option.textContent = item[1];

            memberSelect.appendChild(option);
        });

        memberSelect.value = transaction.member;


        // 날짜
        const dateWrapper = createField(
            "거래 날짜", "date", "date", transaction.date
        );


        // 거래 구분
        const typeWrapper = createField(
            "거래 구분", "type", "select", transaction.type
        );

        const typeSelect = typeWrapper.querySelector("select");

        [
            ["income", "수입"],
            ["expense", "지출"]
        ].forEach(function (item) {

            const option = document.createElement("option");

            option.value = item[0];
            option.textContent = item[1];

            typeSelect.appendChild(option);
        });

        typeSelect.value = transaction.type;


        // 카테고리
        const categoryWrapper = document.createElement("div");

        categoryWrapper.className = "inline-field";

        const categoryLabel = document.createElement("label");

        categoryLabel.textContent = "카테고리";

        const categorySelect = document.createElement("select");

        categorySelect.dataset.field = "category-select";

        const customCategory = document.createElement("input");

        customCategory.type = "text";
        customCategory.dataset.field = "category-custom";
        customCategory.placeholder = "카테고리 직접 입력";
        customCategory.maxLength = 30;
        customCategory.style.marginTop = "7px";
        customCategory.hidden = true;


        function updateInlineCategories(selectedCategory) {

            categorySelect.replaceChildren();

            const defaultOption = document.createElement("option");

            defaultOption.value = "";
            defaultOption.textContent = "카테고리 선택";

            categorySelect.appendChild(defaultOption);

            categories[typeSelect.value].forEach(function (category) {

                const option = document.createElement("option");

                option.value = category;
                option.textContent =
                    (categoryEmojis[category] || "📌") +
                    " " + category;

                categorySelect.appendChild(option);
            });

            const customOption = document.createElement("option");

            customOption.value = "__custom__";
            customOption.textContent = "✏️ 직접 입력";

            categorySelect.appendChild(customOption);

            if (selectedCategory) {

                if (categories[typeSelect.value].includes(selectedCategory)) {

                    categorySelect.value = selectedCategory;
                    customCategory.hidden = true;
                    customCategory.value = "";

                } else {

                    categorySelect.value = "__custom__";
                    customCategory.value = selectedCategory;
                    customCategory.hidden = false;
                }

            } else {

                categorySelect.value = "";
                customCategory.value = "";
                customCategory.hidden = true;
            }
        }


        categorySelect.addEventListener("change", function () {

            if (this.value === "__custom__") {
                customCategory.hidden = false;
                customCategory.focus();
            } else {
                customCategory.hidden = true;
                customCategory.value = "";
            }
        });


        typeSelect.addEventListener("change", function () {
            updateInlineCategories("");
        });


        updateInlineCategories(transaction.category);

        categoryWrapper.appendChild(categoryLabel);
        categoryWrapper.appendChild(categorySelect);
        categoryWrapper.appendChild(customCategory);


        // 금액
        const amountWrapper = createField(
            "금액",
            "amount",
            "text",
            transaction.amount.toLocaleString("ko-KR")
        );

        const amountField = amountWrapper.querySelector("input");

        amountField.inputMode = "numeric";

        amountField.addEventListener("input", function () {

            const numbers = this.value.replace(/\D/g, "");

            this.value = numbers
                ? Number(numbers).toLocaleString("ko-KR")
                : "";
        });


        grid.appendChild(memberWrapper);
        grid.appendChild(dateWrapper);
        grid.appendChild(typeWrapper);
        grid.appendChild(categoryWrapper);
        grid.appendChild(amountWrapper);


        // 버튼
        const buttons = document.createElement("div");

        buttons.className = "inline-editor-buttons";

        const saveButton = document.createElement("button");

        saveButton.type = "button";
        saveButton.className = "inline-save";
        saveButton.dataset.action = "save-edit";
        saveButton.textContent = "저장";

        const cancelButton = document.createElement("button");

        cancelButton.type = "button";
        cancelButton.className = "inline-cancel";
        cancelButton.dataset.action = "cancel-edit";
        cancelButton.textContent = "취소";

        buttons.appendChild(saveButton);
        buttons.appendChild(cancelButton);


        editor.addEventListener("keydown", function (event) {

            if (
                event.key === "Enter" &&
                event.target.tagName === "INPUT"
            ) {
                event.preventDefault();
                saveButton.click();
            }
        });


        editor.appendChild(title);
        editor.appendChild(grid);
        editor.appendChild(buttons);

        return editor;
    }


    // =====================================
    // 23. 수정 시작
    // =====================================

    function startEdit(id) {

        inlineEditingId = id;

        renderTransactions();

        const editor = Array.from(
            transactionList.querySelectorAll(".inline-editor")
        ).find(function (element) {
            return element.dataset.id === id;
        });

        if (editor) {

            editor.scrollIntoView({
                behavior: "smooth",
                block: "nearest"
            });

            editor.querySelector(
                '[data-field="category-select"]'
            ).focus();
        }
    }


    // =====================================
    // 24. 수정 저장
    // =====================================

    function saveInlineEdit(editor) {

        const id = editor.dataset.id;

        const member = editor.querySelector(
            '[data-field="member"]'
        ).value;

        const date = editor.querySelector(
            '[data-field="date"]'
        ).value;

        const type = editor.querySelector(
            '[data-field="type"]'
        ).value;

        const categorySelect = editor.querySelector(
            '[data-field="category-select"]'
        );

        const customCategoryField = editor.querySelector(
            '[data-field="category-custom"]'
        );

        const category =
            categorySelect.value === "__custom__"
                ? customCategoryField.value.trim()
                : categorySelect.value;

        const amountField = editor.querySelector(
            '[data-field="amount"]'
        );

        const amountText = amountField.value.replace(/,/g, "");
        const amount = Number(amountText);


        if (!date) {
            alert("거래 날짜를 선택해 주세요.");
            editor.querySelector('[data-field="date"]').focus();
            return;
        }

        if (!category) {
            alert("카테고리를 선택하거나 직접 입력해 주세요.");

            if (categorySelect.value === "__custom__") {
                customCategoryField.focus();
            } else {
                categorySelect.focus();
            }

            return;
        }

        if (
            !amountText ||
            !Number.isSafeInteger(amount) ||
            amount <= 0
        ) {
            alert("올바른 금액을 입력해 주세요.");
            amountField.focus();
            return;
        }


        const index = transactions.findIndex(function (item) {
            return item.id === id;
        });

        if (index === -1) {

            alert("수정할 거래를 찾을 수 없습니다.");

            inlineEditingId = null;
            renderTransactions();

            return;
        }


        const previousTransaction = {
            ...transactions[index]
        };

        transactions[index] = {
            ...transactions[index],
            member: member,
            date: date,
            type: type,
            category: category,
            amount: amount
        };


        if (!saveTransactions()) {
            transactions[index] = previousTransaction;
            return;
        }


        selectedPeriod = "daily";
        selectedDate = date;

        inlineEditingId = null;

        updatePeriodDisplay();
        renderTransactions();
    }


    // =====================================
    // 25. 거래 삭제
    // =====================================

    function deleteTransaction(id) {

        const transaction = transactions.find(function (item) {
            return item.id === id;
        });

        if (!transaction) return;

        const memberName = memberInfo[transaction.member].name;

        const confirmDelete = confirm(
            memberName + "의 " +
            transaction.category +
            " 거래를 삭제할까요?\n\n" +
            transaction.amount.toLocaleString("ko-KR") + "원"
        );

        if (!confirmDelete) return;

        const previousTransactions = transactions;

        transactions = transactions.filter(function (item) {
            return item.id !== id;
        });

        if (!saveTransactions()) {
            transactions = previousTransactions;
            return;
        }

        if (inlineEditingId === id) {
            inlineEditingId = null;
        }

        renderTransactions();
    }
// =====================================
// 선택 기간 전체 삭제
// =====================================

deletePeriodButton.addEventListener("click", function () {

    const range = getPeriodRange();

    // 선택 기간 내 모든 거래 찾기
    // 사용자 필터 및 수입/지출 필터와 무관하게 전체 검색
    const periodTransactions = transactions.filter(function (item) {

        return (
            item.date >= range.start &&
            item.date <= range.end
        );

    });

    // 삭제할 거래가 없는 경우
    if (periodTransactions.length === 0) {

        alert("선택한 기간에 삭제할 거래 내역이 없습니다.");

        return;
    }

    // 삭제 확인
    const confirmDelete = confirm(
        "⚠️ 선택한 기간의 거래 내역을 모두 삭제할까요?\n\n" +
        "기간: " + periodLabel.textContent + "\n" +
        "삭제 대상: " + periodTransactions.length + "건\n\n" +
        "삭제한 내역은 복구할 수 없습니다."
    );

    if (!confirmDelete) return;

    // 기존 데이터 백업
    const previousTransactions = transactions;

    // 선택 기간 외의 거래만 유지
    transactions = transactions.filter(function (item) {

        return (
            item.date < range.start ||
            item.date > range.end
        );

    });

    // 저장
    if (!saveTransactions()) {

        transactions = previousTransactions;

        return;
    }

    // 수정창 초기화
    inlineEditingId = null;

    // 화면 갱신
    renderTransactions();

    alert("선택한 기간의 거래 내역을 모두 삭제했습니다.");

});

    // =====================================
    // 26. 수정 / 삭제 이벤트
    // =====================================

    transactionList.addEventListener("click", function (event) {

        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (action === "edit") {
            startEdit(id);
            return;
        }

        if (action === "delete") {
            deleteTransaction(id);
            return;
        }

        const editor = button.closest(".inline-editor");

        if (!editor) return;

        if (action === "save-edit") {
            saveInlineEdit(editor);
            return;
        }

        if (action === "cancel-edit") {
            inlineEditingId = null;
            renderTransactions();
        }
    });


    // =====================================
    // 27. 거래 목록 출력
    // =====================================

    function renderTransactions() {

        const range = getPeriodRange();

        const filteredTransactions = transactions.filter(
            function (transaction) {

                const dateMatch =
                    transaction.date >= range.start &&
                    transaction.date <= range.end;

                const memberMatch =
                    selectedFilter === "all" ||
                    transaction.member === selectedFilter;

                const typeMatch =
                    selectedTypeFilter === "all" ||
                    transaction.type === selectedTypeFilter;

                return dateMatch && memberMatch && typeMatch;
            }
        );


        // 최신 거래 우선
        filteredTransactions.sort(function (a, b) {

            if (a.date !== b.date) {
                return b.date.localeCompare(a.date);
            }

            return b.id.localeCompare(a.id);
        });


        // 선택 기간 및 사용자 기준 거래 건수 계산
		const rangeTransactions = transactions.filter(function (item) {

			const dateMatch =
				item.date >= range.start &&
				item.date <= range.end;

			const memberMatch =
				selectedFilter === "all" ||
				item.member === selectedFilter;

			return dateMatch && memberMatch;
		});

		const allCount = rangeTransactions.length;

		const incomeCount = rangeTransactions.filter(function (item) {
			return item.type === "income";
		}).length;

		const expenseCount = rangeTransactions.filter(function (item) {
			return item.type === "expense";
		}).length;

		transactionCount.textContent =
			`전체 ${allCount}건 · 수입 ${incomeCount}건 · 지출 ${expenseCount}건`;


        // 잔액과 기간 합계
        updateGlobalBalance();
        updatePeriodSummary();


        // 기존 목록 삭제
        transactionList
            .querySelectorAll(".transaction-card, .inline-editor")
            .forEach(function (element) {
                element.remove();
            });


        // 빈 목록
        if (filteredTransactions.length === 0) {

            emptyMessage.hidden = false;

            emptyTitle.textContent =
                "해당 기간에 거래 내역이 없습니다.";

            emptyDescription.textContent =
                "다른 기간을 선택하거나 거래를 등록해 보세요.";

            if (
                inlineEditingId &&
                !transactions.some(function (item) {
                    return item.id === inlineEditingId;
                })
            ) {
                inlineEditingId = null;
            }

            return;
        }


        emptyMessage.hidden = true;


        // 거래 카드 생성
        filteredTransactions.forEach(function (transaction, index) {

            const card = document.createElement("div");

            card.className =
                "transaction-card member-" + transaction.member;

            if (inlineEditingId === transaction.id) {
                card.classList.add("editing");
            }


            // 왼쪽 영역
            const left = document.createElement("div");

            left.className = "transaction-left";

            const top = document.createElement("div");

            top.className = "transaction-top";


            const numberLabel = document.createElement("span");

            numberLabel.className = "transaction-number";
            numberLabel.textContent = index + 1;


            const memberLabel = document.createElement("span");

            memberLabel.className = "transaction-member";

            const member = memberInfo[transaction.member];

            memberLabel.textContent =
                member.emoji + " " + member.name;


            const categoryLabel = document.createElement("span");

            categoryLabel.className = "transaction-category";

            categoryLabel.textContent =
                (categoryEmojis[transaction.category] || "📌") +
                " " + transaction.category;


            top.appendChild(numberLabel);
            top.appendChild(memberLabel);
            top.appendChild(categoryLabel);


            const dateLabel = document.createElement("span");

            dateLabel.className = "transaction-date";
            dateLabel.textContent = transaction.date;


            left.appendChild(top);
            left.appendChild(dateLabel);


            // 오른쪽 영역
            const right = document.createElement("div");

            right.className = "transaction-right";


            const amountLabel = document.createElement("div");

            amountLabel.className =
                "transaction-amount " + transaction.type;

            const sign =
                transaction.type === "income" ? "+" : "-";

            amountLabel.textContent =
                sign +
                transaction.amount.toLocaleString("ko-KR") +
                "원";


            const actions = document.createElement("div");

            actions.className = "transaction-actions";


            const editButton = document.createElement("button");

            editButton.type = "button";
            editButton.className = "action-btn edit-btn";
            editButton.textContent = "수정";
            editButton.dataset.action = "edit";
            editButton.dataset.id = transaction.id;


            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.className = "action-btn delete-btn";
            deleteButton.textContent = "삭제";
            deleteButton.dataset.action = "delete";
            deleteButton.dataset.id = transaction.id;


            actions.appendChild(editButton);
            actions.appendChild(deleteButton);

            right.appendChild(amountLabel);
            right.appendChild(actions);


            card.appendChild(left);
            card.appendChild(right);

            transactionList.appendChild(card);


            // 해당 거래 바로 아래 수정창
            if (inlineEditingId === transaction.id) {

                const editor = createInlineEditor(transaction);

                transactionList.appendChild(editor);
            }
        });
    }


    // =====================================
    // 28. 최초 실행
    // =====================================

    dateInput.value = getTodayString();

    selectedDate = getTodayString();

    customStartDate = selectedDate;
    customEndDate = selectedDate;

    selectedPeriod = "daily";

    updatePeriodDisplay();
    renderTransactions();

});
