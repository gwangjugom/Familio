// =====================================
// 0. Supabase 연결 설정
// =====================================
const SUPABASE_URL = "https://ulgiztazcwawvivejpwq.supabase.co"; // Supabase Project URL 입력
const SUPABASE_KEY = "sb_publishable_5dkGgpEWhpYaUe5AofD0gw_dkkJ9RLA"; // Supabase publishable key 입력
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});


document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // 0-1. 이메일 회원가입 / 로그인 상태 관리
    // =====================================
    const authScreen = document.getElementById("authScreen");
    const appContainer = document.getElementById("appContainer");
    const accountSelectScreen = document.getElementById("accountSelectScreen");
    const accountSelectButtons = document.querySelectorAll("[data-select-account]");
    const accountSelectLogout = document.getElementById("accountSelectLogout");
    const accountSelectMessage = document.getElementById("accountSelectMessage");
    const familyCreateScreen = document.getElementById("familyCreateScreen");
    const familyCreateForm = document.getElementById("familyCreateForm");
    const familyWorkspaceName = document.getElementById("familyWorkspaceName");
    const familyCreatorNickname = document.getElementById("familyCreatorNickname");
    const familyCreateSubmit = document.getElementById("familyCreateSubmit");
    const familyCreateMessage = document.getElementById("familyCreateMessage");
    const familyCreateFormView = document.getElementById("familyCreateFormView");
    const familyCreateSuccessView = document.getElementById("familyCreateSuccessView");
    const familyInviteCode = document.getElementById("familyInviteCode");
    const familyInviteCopy = document.getElementById("familyInviteCopy");
    const familyInviteCopyMessage = document.getElementById("familyInviteCopyMessage");
    const familyCreateContinue = document.getElementById("familyCreateContinue");
    const familyCreateBack = document.getElementById("familyCreateBack");
    const showFamilyJoinButton = document.getElementById("showFamilyJoinButton");
    const familyJoinView = document.getElementById("familyJoinView");
    const familyJoinForm = document.getElementById("familyJoinForm");
    const familyJoinInviteCode = document.getElementById("familyJoinInviteCode");
    const familyJoinNickname = document.getElementById("familyJoinNickname");
    const familyJoinSubmit = document.getElementById("familyJoinSubmit");
    const familyJoinMessage = document.getElementById("familyJoinMessage");
    const familyJoinBackToCreate = document.getElementById("familyJoinBackToCreate");
    const authForm = document.getElementById("authForm");
    const authEmail = document.getElementById("authEmail");
    const authPassword = document.getElementById("authPassword");
    const authTitle = document.getElementById("authTitle");
    const authDescription = document.getElementById("authDescription");
    const authSubmit = document.getElementById("authSubmit");
    const authSignup = document.getElementById("authSignup");
    const authMessage = document.getElementById("authMessage");
    const logoutButton = document.getElementById("logoutButton");
    const settingsButton = document.getElementById("settingsButton");
    const settingsPanel = document.getElementById("settingsPanel");
    const familyInviteSettings = document.getElementById("familyInviteSettings");
    const familyInviteManageButton = document.getElementById("familyInviteManageButton");
    const familyInviteManageView = document.getElementById("familyInviteManageView");
    const familyInviteManageCode = document.getElementById("familyInviteManageCode");
    const familyInviteManageCopy = document.getElementById("familyInviteManageCopy");
    const familyInviteManageExpiry = document.getElementById("familyInviteManageExpiry");
    const familyInviteManageMessage = document.getElementById("familyInviteManageMessage");
    const loggedInEmail = document.getElementById("loggedInEmail");
    const settingsAccountButtons = document.querySelectorAll(".settings-account-btn[data-account-mode]");
    let accountMode = "personal";
    let hasSelectedAccountMode = false;
    let authDataLoaded = false;
    let activeFamilyWorkspaceId = null;
    let activeFamilyNickname = null;
    let activeFamilyRole = null;
    let familyMembers = [];
    let accountSelectionBusy = false;
    let showFamilyCreateScreen = false;
    let pendingCreatedInviteCode = null;

    let authMode = "login";

    function showAuthScreen(isLoggedIn) {
        authScreen.hidden = isLoggedIn;
        accountSelectScreen.hidden = !isLoggedIn || !authDataLoaded || hasSelectedAccountMode || showFamilyCreateScreen;
        familyCreateScreen.hidden = !isLoggedIn || !authDataLoaded || !showFamilyCreateScreen;
        appContainer.hidden = !isLoggedIn || !authDataLoaded || !hasSelectedAccountMode || showFamilyCreateScreen;
        if (!isLoggedIn) {
            loggedInEmail.textContent = "";
            settingsPanel.hidden = true;
            settingsButton.setAttribute("aria-expanded", "false");
            hasSelectedAccountMode = false;
            showFamilyCreateScreen = false;
            pendingCreatedInviteCode = null;
            authDataLoaded = false;
        }
    }

    function setAccountMode(mode) {
        accountMode = mode;
        if (mode === "personal") {
            activeFamilyWorkspaceId = null;
            activeFamilyNickname = null;
            activeFamilyRole = null;
            familyMembers = [];
        }
        hasSelectedAccountMode = true;

        settingsAccountButtons.forEach(function (button) {
            const selected = button.dataset.accountMode === mode;
            button.classList.toggle("active", selected);
            button.setAttribute("aria-pressed", String(selected));
        });

        // 계정 유형을 선택하거나 전환하면 가족 구성원 필터를 전체로 초기화합니다.
        selectedFilter = "all";
        selectedMember = null;
        filterButtons.forEach(function (button) {
            const selected = button.dataset.filter === "all";
            button.classList.toggle("active", selected);
            button.setAttribute("aria-pressed", String(selected));
        });

        familyInviteSettings.hidden = mode !== "family" || activeFamilyRole !== "owner";
        familyInviteManageView.hidden = true;
        familyInviteManageCode.textContent = "새 초대 코드를 만들어 주세요.";
        familyInviteManageCopy.disabled = true;
        familyInviteManageExpiry.textContent = "";
        familyInviteManageMessage.textContent = "";
        showAuthScreen(true);
        renderFamilyMemberOptions();
        applyAccountMode();
    }

    function showAccountSelectMessage(message, isError = false) {
        if (!accountSelectMessage) return;
        accountSelectMessage.textContent = message;
        accountSelectMessage.style.color = isError ? "#a33" : "#68705d";
        accountSelectMessage.hidden = !message;
    }

    async function selectFamilyAccount() {
        if (accountSelectionBusy) return;
        if (!currentUserId) {
            showAccountSelectMessage("로그인 정보를 확인할 수 없습니다. 다시 로그인해 주세요.", true);
            return;
        }

        accountSelectionBusy = true;
        accountSelectButtons.forEach(button => button.disabled = true);
        showAccountSelectMessage("가입된 가족 계정을 확인하고 있습니다.");

        try {
            await saveQueue;
            const { data, error } = await db
                .from("familio_family_members")
                .select("workspace_id, nickname, member_role, joined_at")
                .eq("user_id", currentUserId)
                .order("joined_at", { ascending: false });

            if (error) throw error;

            if (!data || data.length === 0) {
                showAccountSelectMessage("");
                showFamilyCreateScreen = true;
                familyCreateFormView.hidden = false;
                familyJoinView.hidden = true;
                familyCreateSuccessView.hidden = true;
                familyCreateMessage.hidden = true;
                familyJoinMessage.hidden = true;
                showAuthScreen(true);
                return;
            }

            if (data.length > 1) {
                showAccountSelectMessage(
                    "가입된 가족 계정이 여러 개입니다. 가족 계정 선택 기능을 추가해야 합니다. 현재는 자동 진입하지 않습니다.",
                    true
                );
                return;
            }

            const membership = data[0];
            const { data: memberRows, error: memberError } = await db
                .from("familio_family_members")
                .select("user_id, nickname, member_role")
                .eq("workspace_id", membership.workspace_id)
                .order("joined_at", { ascending: true });
            if (memberError) throw memberError;
            familyMembers = Array.isArray(memberRows) ? memberRows : [];

            const { data: familyRows, error: familyError } = await db
                .from("familio_family_data")
                .select("data_type, items")
                .eq("workspace_id", membership.workspace_id);

            if (familyError) throw familyError;

            const collections = { transactions: [], assets: [], debts: [], cards: [] };
            (familyRows || []).forEach(function (row) {
                if (Object.prototype.hasOwnProperty.call(collections, row.data_type) && Array.isArray(row.items)) {
                    collections[row.data_type] = row.items;
                }
            });

            activeFamilyWorkspaceId = membership.workspace_id;
            activeFamilyNickname = membership.nickname;
            activeFamilyRole = membership.member_role;
            accountMode = "family";
            transactions = collections.transactions;
            assets = collections.assets.map(function (item) {
                return { ...item, amount: Number(item.amount) || 0, sourceType: item.sourceType || "manual", institutionId: item.institutionId || null, externalAccountId: item.externalAccountId || null, lastSyncedAt: item.lastSyncedAt || null };
            });
            debts = collections.debts.map(function (item) {
                return { ...item, amount: Number(item.amount) || 0, sourceType: item.sourceType || "manual", institutionId: item.institutionId || null, externalAccountId: item.externalAccountId || null, lastSyncedAt: item.lastSyncedAt || null };
            });
            cards = collections.cards;
            dataReady = true;
            setAccountMode("family");
            showAccountSelectMessage("");
        } catch (error) {
            showAccountSelectMessage(
                "가족 계정 확인 중 오류가 발생했습니다: " + (error.message || String(error)),
                true
            );
        } finally {
            accountSelectionBusy = false;
            accountSelectButtons.forEach(button => button.disabled = false);
        }
    }

    async function handleAccountSelection(mode) {
        if (mode === "family") {
            await selectFamilyAccount();
            return;
        }

        try {
            showAccountSelectMessage("");
            if (currentUserId && accountMode !== "personal") {
                await saveQueue;
                await loadAllUserData(currentUserId);
            }
            setAccountMode("personal");
        } catch (error) {
            if (hasSelectedAccountMode) {
                alert("개인 가계부를 불러오지 못했습니다.\n\n" + (error.message || String(error)));
            } else {
                showAccountSelectMessage(
                    "개인 가계부를 불러오지 못했습니다: " + (error.message || String(error)),
                    true
                );
            }
        }
    }

    function updateLoggedInEmail(user) {
        const email = user && user.email ? user.email : "이메일 정보 없음";
        loggedInEmail.textContent = "👤 " + email;
    }

    settingsButton.addEventListener("click", function (event) {
        event.stopPropagation();
        const isOpening = settingsPanel.hidden;
        settingsPanel.hidden = !isOpening;
        settingsButton.setAttribute("aria-expanded", String(isOpening));
    });

    document.addEventListener("click", function (event) {
        if (!settingsPanel.hidden && !event.target.closest(".settings-wrap")) {
            settingsPanel.hidden = true;
            settingsButton.setAttribute("aria-expanded", "false");
        }
    });

    accountSelectButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            handleAccountSelection(button.dataset.selectAccount);
        });
    });

    function showFamilyCreateMessage(message, isError = false) {
        familyCreateMessage.textContent = message;
        familyCreateMessage.style.color = isError ? "#a33" : "#68705d";
        familyCreateMessage.hidden = !message;
    }

    familyCreateForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (accountSelectionBusy) return;
        const name = familyWorkspaceName.value.trim();
        const nickname = familyCreatorNickname.value.trim();
        if (!name || !nickname) {
            showFamilyCreateMessage("가족 계정 이름과 별명을 모두 입력해 주세요.", true);
            return;
        }
        if (!currentUserId) {
            showFamilyCreateMessage("로그인 정보를 확인할 수 없습니다. 다시 로그인해 주세요.", true);
            return;
        }

        accountSelectionBusy = true;
        familyCreateSubmit.disabled = true;
        showFamilyCreateMessage("가족 계정을 생성하고 있습니다.");
        try {
            const { data, error } = await db.rpc("create_familio_family_workspace", {
                p_name: name,
                p_nickname: nickname
            });
            if (error) throw error;
            const result = Array.isArray(data) ? data[0] : data;
            if (!result || !result.workspace_id || !result.invite_code) {
                throw new Error("가족 계정 생성 결과를 확인할 수 없습니다.");
            }

            activeFamilyWorkspaceId = result.workspace_id;
            activeFamilyNickname = nickname;
            activeFamilyRole = "owner";
            pendingCreatedInviteCode = result.invite_code;
            familyInviteCode.textContent = result.invite_code;
            familyInviteCopyMessage.textContent = "";
            familyCreateFormView.hidden = true;
            familyCreateSuccessView.hidden = false;
            showFamilyCreateMessage("");
        } catch (error) {
            showFamilyCreateMessage("가족 계정을 생성하지 못했습니다: " + (error.message || String(error)), true);
        } finally {
            accountSelectionBusy = false;
            familyCreateSubmit.disabled = false;
        }
    });

    function showFamilyJoinMessage(message, isError = false) {
        familyJoinMessage.textContent = message;
        familyJoinMessage.style.color = isError ? "#a33" : "#68705d";
        familyJoinMessage.hidden = !message;
    }

    showFamilyJoinButton.addEventListener("click", function () {
        familyCreateFormView.hidden = true;
        familyJoinView.hidden = false;
        familyCreateSuccessView.hidden = true;
        showFamilyCreateMessage("");
        showFamilyJoinMessage("");
        familyJoinInviteCode.focus();
    });

    familyJoinBackToCreate.addEventListener("click", function () {
        familyJoinView.hidden = true;
        familyCreateFormView.hidden = false;
        showFamilyJoinMessage("");
    });

    familyJoinForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (accountSelectionBusy) return;
        const inviteCode = familyJoinInviteCode.value.trim().replace(/\s+/g, "").toUpperCase();
        const nickname = familyJoinNickname.value.trim();
        if (!inviteCode || !nickname) {
            showFamilyJoinMessage("초대 코드와 별명을 모두 입력해 주세요.", true);
            return;
        }
        if (!currentUserId) {
            showFamilyJoinMessage("로그인 정보를 확인할 수 없습니다. 다시 로그인해 주세요.", true);
            return;
        }

        accountSelectionBusy = true;
        familyJoinSubmit.disabled = true;
        showFamilyJoinMessage("초대 코드를 확인하고 가족 계정에 가입하고 있습니다.");
        try {
            const { data: joined, error: joinError } = await db.rpc("join_familio_family_workspace", {
                p_invite_code: inviteCode,
                p_nickname: nickname
            });
            if (joinError) throw joinError;

            // RPC 반환 형식에 관계없이 실제 멤버십을 다시 조회해 workspace_id를 확정합니다.
            const { data: memberships, error: memberError } = await db
                .from("familio_family_members")
                .select("workspace_id, nickname, member_role, joined_at")
                .eq("user_id", currentUserId)
                .order("joined_at", { ascending: false });
            if (memberError) throw memberError;

            let membership = null;
            const joinedRow = Array.isArray(joined) ? joined[0] : joined;
            const returnedWorkspaceId = joinedRow && (joinedRow.workspace_id || joinedRow.join_familio_family_workspace);
            if (returnedWorkspaceId) {
                membership = (memberships || []).find(item => item.workspace_id === returnedWorkspaceId) || null;
            }
            if (!membership && memberships && memberships.length) {
                membership = memberships.find(item => item.nickname === nickname) || memberships[0];
            }
            if (!membership) throw new Error("가입은 처리됐지만 가족 구성원 정보를 확인하지 못했습니다. 가족 계정 선택에서 다시 확인해 주세요.");

            const { data: familyRows, error: familyError } = await db
                .from("familio_family_data")
                .select("data_type, items")
                .eq("workspace_id", membership.workspace_id);
            if (familyError) throw familyError;

            const collections = { transactions: [], assets: [], debts: [], cards: [] };
            (familyRows || []).forEach(function (row) {
                if (Object.prototype.hasOwnProperty.call(collections, row.data_type) && Array.isArray(row.items)) {
                    collections[row.data_type] = row.items;
                }
            });

            activeFamilyWorkspaceId = membership.workspace_id;
            activeFamilyNickname = membership.nickname;
            activeFamilyRole = membership.member_role;
            transactions = collections.transactions;
            assets = collections.assets.map(function (item) {
                return { ...item, amount: Number(item.amount) || 0, sourceType: item.sourceType || "manual", institutionId: item.institutionId || null, externalAccountId: item.externalAccountId || null, lastSyncedAt: item.lastSyncedAt || null };
            });
            debts = collections.debts.map(function (item) {
                return { ...item, amount: Number(item.amount) || 0, sourceType: item.sourceType || "manual", institutionId: item.institutionId || null, externalAccountId: item.externalAccountId || null, lastSyncedAt: item.lastSyncedAt || null };
            });
            cards = collections.cards;
            dataReady = true;
            showFamilyCreateScreen = false;
            familyJoinForm.reset();
            setAccountMode("family");
            showFamilyJoinMessage("");
        } catch (error) {
            showFamilyJoinMessage("가족 계정 가입에 실패했습니다: " + (error.message || String(error)), true);
        } finally {
            accountSelectionBusy = false;
            familyJoinSubmit.disabled = false;
        }
    });

    familyInviteCopy.addEventListener("click", async function () {
        if (!pendingCreatedInviteCode) return;
        try {
            await navigator.clipboard.writeText(pendingCreatedInviteCode);
            familyInviteCopyMessage.textContent = "초대 코드를 복사했습니다.";
        } catch (error) {
            familyInviteCopyMessage.textContent = "복사할 수 없습니다. 코드를 직접 선택해 복사해 주세요.";
        }
    });

    familyCreateContinue.addEventListener("click", async function () {
        if (!activeFamilyWorkspaceId || !currentUserId) return;
        try {
            const { error } = await db.from("familio_family_data").upsert([
                { workspace_id: activeFamilyWorkspaceId, data_type: "transactions", items: [], updated_by: currentUserId },
                { workspace_id: activeFamilyWorkspaceId, data_type: "assets", items: [], updated_by: currentUserId },
                { workspace_id: activeFamilyWorkspaceId, data_type: "debts", items: [], updated_by: currentUserId },
                { workspace_id: activeFamilyWorkspaceId, data_type: "cards", items: [], updated_by: currentUserId }
            ], { onConflict: "workspace_id,data_type" });
            if (error) throw error;

            transactions = [];
            assets = [];
            debts = [];
            cards = [];
            dataReady = true;
            showFamilyCreateScreen = false;
            pendingCreatedInviteCode = null;
            setAccountMode("family");
        } catch (error) {
            familyInviteCopyMessage.textContent = "가족 가계부 초기화에 실패했습니다: " + (error.message || String(error));
        }
    });

    let currentFamilyInviteCode = null;

    familyInviteManageButton.addEventListener("click", async function () {
        if (accountMode !== "family" || !activeFamilyWorkspaceId || !currentUserId) {
            familyInviteManageView.hidden = false;
            familyInviteManageMessage.textContent = "가족 계정 정보를 확인할 수 없습니다. 가족 계정으로 다시 진입해 주세요.";
            familyInviteManageMessage.style.color = "#a33";
            return;
        }

        const confirmed = window.confirm(
            "새 초대 코드를 발급할까요?\n\n새 코드를 발급하면 기존에 발급한 초대 코드 중 아직 사용되지 않은 코드는 모두 만료됩니다."
        );
        if (!confirmed) return;

        familyInviteManageButton.disabled = true;
        familyInviteManageView.hidden = false;
        familyInviteManageCode.textContent = "초대 코드를 생성하고 있습니다...";
        familyInviteManageCopy.disabled = true;
        familyInviteManageMessage.textContent = "";
        familyInviteManageExpiry.textContent = "";

        try {
            const { data, error } = await db.rpc("create_familio_family_invite", {
                p_workspace_id: activeFamilyWorkspaceId
            });
            if (error) throw error;
            const result = Array.isArray(data) ? data[0] : data;
            if (!result || !result.invite_code) {
                throw new Error("초대 코드 발급 결과를 확인할 수 없습니다.");
            }

            currentFamilyInviteCode = result.invite_code;
            familyInviteManageCode.textContent = currentFamilyInviteCode;
            familyInviteManageCopy.disabled = false;
            if (result.expires_at) {
                const expiry = new Date(result.expires_at);
                familyInviteManageExpiry.textContent = "사용 기한: " + expiry.toLocaleString("ko-KR");
            } else {
                familyInviteManageExpiry.textContent = "초대 코드는 발급일로부터 30일간 유효합니다.";
            }
            familyInviteManageMessage.style.color = "#287a35";
            familyInviteManageMessage.textContent = "새 초대 코드가 발급되었습니다. 이 코드를 가족에게 전달해 주세요.";
        } catch (error) {
            currentFamilyInviteCode = null;
            familyInviteManageCode.textContent = "초대 코드를 발급하지 못했습니다.";
            familyInviteManageMessage.style.color = "#a33";
            familyInviteManageMessage.textContent = error.message || String(error);
        } finally {
            familyInviteManageButton.disabled = false;
        }
    });

    familyInviteManageCopy.addEventListener("click", async function () {
        if (!currentFamilyInviteCode) return;
        try {
            await navigator.clipboard.writeText(currentFamilyInviteCode);
            familyInviteManageMessage.style.color = "#287a35";
            familyInviteManageMessage.textContent = "초대 코드를 복사했습니다.";
        } catch (error) {
            familyInviteManageMessage.style.color = "#a33";
            familyInviteManageMessage.textContent = "복사할 수 없습니다. 코드를 직접 선택해 복사해 주세요.";
        }
    });

    familyCreateBack.addEventListener("click", function () {
        showFamilyCreateScreen = false;
        showFamilyCreateMessage("");
        familyCreateForm.reset();
        familyJoinForm.reset();
        familyCreateFormView.hidden = false;
        familyJoinView.hidden = true;
        familyCreateSuccessView.hidden = true;
        showFamilyJoinMessage("");
        showAuthScreen(true);
    });

    accountSelectLogout.addEventListener("click", async function () {
        try {
            await saveQueue;
            const { error } = await db.auth.signOut();
            if (error) throw error;
        } catch (error) {
            alert("로그아웃 오류\n\n" + (error.message || String(error)));
        }
    });

    settingsAccountButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            handleAccountSelection(button.dataset.accountMode);
            settingsPanel.hidden = true;
            settingsButton.setAttribute("aria-expanded", "false");
        });
    });

    function setAuthMode(mode) {
        authMode = mode;
        authMessage.textContent = "";
        authMessage.style.color = "#a33";

        if (authMode === "signup") {
            authTitle.textContent = "회원가입";
            authDescription.textContent = "FAMILIO 계정을 만들어 가계부를 시작해 보세요.";
            authSubmit.textContent = "회원가입 완료";
            authSignup.textContent = "로그인 화면으로";
            authPassword.autocomplete = "new-password";
        } else {
            authTitle.textContent = "로그인";
            authDescription.textContent = "이메일과 비밀번호를 입력해 주세요.";
            authSubmit.textContent = "로그인";
            authSignup.textContent = "회원가입";
            authPassword.autocomplete = "current-password";
        }
    }

    function getFriendlyAuthError(error, mode) {
        const message = String(error?.message || "").toLowerCase();
        const code = String(error?.code || "").toLowerCase();

        if (message.includes("invalid login credentials") || code === "invalid_credentials") {
            return "이메일 또는 비밀번호가 올바르지 않습니다. 다시 확인해 주세요.";
        }
        if (message.includes("email not confirmed")) {
            return "이메일 인증이 아직 완료되지 않았습니다. 받은 편지함에서 인증을 완료해 주세요.";
        }
        if (message.includes("user already registered") || message.includes("already been registered") || code === "user_already_exists") {
            return "이미 가입된 이메일입니다. 로그인해 주세요.";
        }
        if (message.includes("password") && (message.includes("at least") || message.includes("least"))) {
            return "비밀번호는 6자 이상 입력해 주세요.";
        }
        if (message.includes("weak password")) {
            return "비밀번호가 너무 간단합니다. 다른 비밀번호를 입력해 주세요.";
        }
        if (message.includes("invalid email") || message.includes("email address is invalid")) {
            return "이메일 주소 형식이 올바르지 않습니다.";
        }
        if (message.includes("rate limit") || message.includes("too many requests")) {
            return "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
        }
        if (message.includes("signup is disabled") || message.includes("signups not allowed")) {
            return "현재 회원가입을 사용할 수 없습니다. 관리자에게 문의해 주세요.";
        }
        if (message.includes("fetch") || message.includes("network") || message.includes("failed to fetch")) {
            return "인터넷 연결을 확인한 뒤 다시 시도해 주세요.";
        }
        return mode === "signup"
            ? "회원가입 중 문제가 발생했습니다. 입력 정보를 확인한 뒤 다시 시도해 주세요."
            : "로그인 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.";
    }

    authSignup.addEventListener("click", function () {
        setAuthMode(authMode === "login" ? "signup" : "login");
    });

    authForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        authMessage.textContent = "";
        if (!authForm.reportValidity()) return;

        try {
            authSubmit.disabled = true;
            authSignup.disabled = true;

            if (authMode === "signup") {
                const { data, error } = await db.auth.signUp({
                    email: authEmail.value.trim(),
                    password: authPassword.value
                });
                if (error) throw error;

                authMessage.style.color = "#287a35";
                authMessage.textContent = data.session
                    ? "회원가입이 완료되었습니다. 로그인되었습니다."
                    : "가입 확인 이메일을 보냈습니다. 이메일을 확인하고 인증 링크를 눌러 주세요.";
                if (!data.session) {
                    authPassword.value = "";
                    setAuthMode("login");
                    authMessage.style.color = "#287a35";
                    authMessage.textContent = "가입 확인 이메일을 보냈습니다. 이메일 인증 후 로그인해 주세요.";
                }
            } else {
                const { error } = await db.auth.signInWithPassword({
                    email: authEmail.value.trim(),
                    password: authPassword.value
                });
                if (error) throw error;
            }
        } catch (error) {
            authMessage.style.color = "#a33";
            authMessage.textContent = getFriendlyAuthError(error, authMode);
        } finally {
            authSubmit.disabled = false;
            authSignup.disabled = false;
        }
    });

    logoutButton.addEventListener("click", async function () {
        try {
            await saveQueue;
            const { error } = await db.auth.signOut();
            if (error) throw error;
        } catch (error) {
            alert("로그아웃 오류\n\n" + (error.message || String(error)));
        }
    });

    // 인증 상태 감시와 사용자 데이터 로딩은 모든 앱 변수/함수 선언 뒤에서 연결합니다.


    // =====================================
    // 1. HTML 요소
    // =====================================

    const dateInput = document.getElementById("date");
    const categoryInput = document.getElementById("category");
    const customCategoryInput = document.getElementById("customCategory");
    const amountInput = document.getElementById("amount");
    const paymentMethodInput = document.getElementById("paymentMethod");
    const memoInput = document.getElementById("memo");

    const addButton = document.getElementById("addButton");
	const deletePeriodButton = document.getElementById("deletePeriodButton");

    const transactionList = document.getElementById("transactionList");
    const emptyMessage = document.getElementById("emptyMessage");
    const emptyTitle = document.getElementById("emptyTitle");
    const emptyDescription = document.getElementById("emptyDescription");
    const emptyAddButton = document.getElementById("emptyAddButton");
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

    const typeSelect = document.getElementById("type");
    const toggleInputButton = document.getElementById("toggleInputButton");
    const inputFormContent = document.getElementById("inputFormContent");
    let filterButtons = document.querySelectorAll(".filter-btn");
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

    // 빈 목록의 거래 등록하기 버튼: 입력창 펼치기 → 화면 이동 → 금액 포커스
    emptyAddButton.addEventListener("click", function () {
        if (inputFormContent.hidden) {
            toggleInputButton.click();
        }

        document.querySelector(".input-section").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        window.setTimeout(function () {
            amountInput.focus({ preventScroll: true });
        }, 450);
    });


    // =====================================
    // 2. 기본 설정
    // =====================================

    const STORAGE_KEY = "familio_transactions";

    let selectedMember = null;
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

    function getMemberInfo(memberId) {
        if (accountMode === "family") {
            if (memberId === "joint") return { name: "공동", emoji: "👨‍👩‍👧" };
            const familyMember = familyMembers.find(item => item.user_id === memberId);
            if (familyMember) return { name: familyMember.nickname, emoji: "👤" };
        }
        return memberInfo[memberId] || { name: "알 수 없음", emoji: "👤" };
    }

    function getOwnerName(ownerId) {
        const info = getMemberInfo(ownerId);
        return info.emoji + " " + info.name;
    }

    function renderFamilyMemberOptions() {
        const accountFilter = document.querySelector(".account-options");
        if (!accountFilter) return;
        accountFilter.replaceChildren();

        const options = [{ value: "all", label: "전체" }];
        if (accountMode === "family") {
            familyMembers.forEach(member => options.push({
                value: member.user_id,
                label: "👤 " + member.nickname
            }));
            options.push({ value: "joint", label: "👨‍👩‍👧 공동" });
        } else {
            options.push(
                { value: "husband", label: "👨 남편" },
                { value: "wife", label: "👩 아내" },
                { value: "joint", label: "👨‍👩‍👧 공동" }
            );
        }

        options.forEach((item, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "filter-btn" + ((selectedFilter || "all") === item.value ? " active" : "");
            button.dataset.filter = item.value;
            button.setAttribute("aria-pressed", String((selectedFilter || "all") === item.value));
            button.textContent = item.label;
            accountFilter.appendChild(button);
        });
        filterButtons = accountFilter.querySelectorAll(".filter-btn");

        ["assetOwner", "debtOwner", "cardOwner"].forEach(id => {
            const select = document.getElementById(id);
            if (!select) return;
            const previous = select.value;
            select.replaceChildren();
            options.slice(1).forEach(item => {
                const option = document.createElement("option");
                option.value = item.value;
                option.textContent = item.label;
                select.appendChild(option);
            });
            if ([...select.options].some(option => option.value === previous)) select.value = previous;
        });
    }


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

    // 메인 입력창의 거래 구분 / 카테고리 드롭다운 테마 적용
    createStyledDropdown(typeSelect);
    refreshCategoryDropdown = createStyledDropdown(categoryInput);
    createStyledDropdown(paymentMethodInput);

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

    document.querySelector(".account-options").addEventListener("click", function (event) {
        const button = event.target.closest(".filter-btn");
        if (!button) return;
        selectedFilter = button.dataset.filter;
        selectedMember = selectedFilter === "all" ? null : selectedFilter;
        filterButtons.forEach(function (item) {
            const selected = item === button;
            item.classList.toggle("active", selected);
            item.setAttribute("aria-pressed", String(selected));
        });
        inlineEditingId = null;
        renderTransactions();
        renderManagedData();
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
        // Supabase에서 로그인 직후 비동기로 불러옵니다.
        return [];
    }

    let transactions = loadTransactions();

    // Supabase 데이터 저장 큐: 빠르게 연속 수정해도 저장 순서가 뒤섞이지 않도록 합니다.
    let currentUserId = null;
    let saveQueue = Promise.resolve();
    let dataReady = false;

    const DATA_TABLE = "familio_user_data";
    const DATA_TYPES = {
        transactions: "transactions",
        assets: "assets",
        debts: "debts",
        cards: "cards"
    };

    function showDatabaseError(action, error) {
        const detail = error && (error.message || error.details || error.hint)
            ? (error.message || error.details || error.hint)
            : String(error || "알 수 없는 오류");
        console.error(action, error);
        alert(action + "\n\n" + detail);
    }

    function applyCollection(type, items) {
        const safeItems = Array.isArray(items) ? items : [];
        if (type === "transactions") transactions = safeItems;
        if (type === "assets") assets = safeItems;
        if (type === "debts") debts = safeItems;
        if (type === "cards") cards = safeItems;
    }

    async function fetchCollection(type, userId = currentUserId, mode = accountMode, workspaceId = activeFamilyWorkspaceId) {
        if (mode === "family") {
            if (!workspaceId) throw new Error("가족 계정 정보를 확인할 수 없습니다.");
            const { data, error } = await db
                .from("familio_family_data")
                .select("items")
                .eq("workspace_id", workspaceId)
                .eq("data_type", type)
                .maybeSingle();
            if (error) throw error;
            return data && Array.isArray(data.items) ? data.items : [];
        }

        const { data, error } = await db
            .from(DATA_TABLE)
            .select("items")
            .eq("user_id", userId)
            .eq("data_type", type)
            .maybeSingle();
        if (error) throw error;
        return data && Array.isArray(data.items) ? data.items : [];
    }

    function queueCollectionSave(type, items) {
        if (!currentUserId || !dataReady) {
            alert("로그인한 사용자 정보를 확인할 수 없습니다. 다시 로그인해 주세요.");
            return false;
        }

        const snapshot = JSON.parse(JSON.stringify(items || []));
        const ownerId = currentUserId;
        const saveMode = accountMode;
        const workspaceId = activeFamilyWorkspaceId;
        saveQueue = saveQueue.then(async function () {
            let error;
            if (saveMode === "family") {
                if (!workspaceId) throw new Error("가족 계정 정보를 확인할 수 없습니다.");
                ({ error } = await db.from("familio_family_data").upsert({
                    workspace_id: workspaceId,
                    data_type: type,
                    items: snapshot,
                    updated_by: ownerId,
                    updated_at: new Date().toISOString()
                }, { onConflict: "workspace_id,data_type" }));
            } else {
                ({ error } = await db.from(DATA_TABLE).upsert({
                    user_id: ownerId,
                    data_type: type,
                    items: snapshot,
                    updated_at: new Date().toISOString()
                }, { onConflict: "user_id,data_type" }));
            }
            if (error) throw error;

            // 저장 직후 서버에서 다시 읽어 화면 데이터와 DB를 동기화합니다.
            const refreshed = await fetchCollection(type, ownerId, saveMode, workspaceId);
            if (currentUserId !== ownerId || accountMode !== saveMode || activeFamilyWorkspaceId !== workspaceId) return;
            applyCollection(type, refreshed);
            if (type === "transactions") renderTransactions();
            if (["assets", "debts", "cards"].includes(type)) renderManagedData();
        }).catch(async function (error) {
            showDatabaseError("Supabase 저장/불러오기 오류", error);
            try {
                const refreshed = await fetchCollection(type, ownerId);
                if (currentUserId !== ownerId) return;
                applyCollection(type, refreshed);
                if (type === "transactions") renderTransactions();
                if (["assets", "debts", "cards"].includes(type)) renderManagedData();
            } catch (reloadError) {
                showDatabaseError("서버 데이터 복구 중 오류", reloadError);
            }
        });
        return true;
    }

    function saveTransactions() {
        return queueCollectionSave(DATA_TYPES.transactions, transactions);
    }

    // 거래 삭제 전용 저장: 기존 JSONB 저장 구조를 유지하고,
    // 로그인 사용자 컬렉션만 갱신한 뒤 서버에서 다시 읽어 목록을 동기화합니다.
    async function saveDeletedTransactionsAndReload() {
        if (!currentUserId || !dataReady) {
            throw new Error("로그인한 사용자 정보를 확인할 수 없습니다. 다시 로그인해 주세요.");
        }

        const ownerId = currentUserId;
        const saveMode = accountMode;
        const workspaceId = activeFamilyWorkspaceId;
        const snapshot = JSON.parse(JSON.stringify(transactions || []));
        await saveQueue;

        if (currentUserId !== ownerId || accountMode !== saveMode || activeFamilyWorkspaceId !== workspaceId) {
            throw new Error("계정이 변경되었습니다. 다시 시도해 주세요.");
        }

        let error;
        if (saveMode === "family") {
            if (!workspaceId) throw new Error("가족 계정 정보를 확인할 수 없습니다.");
            ({ error } = await db.from("familio_family_data").upsert({
                workspace_id: workspaceId,
                data_type: DATA_TYPES.transactions,
                items: snapshot,
                updated_by: ownerId,
                updated_at: new Date().toISOString()
            }, { onConflict: "workspace_id,data_type" }));
        } else {
            ({ error } = await db.from(DATA_TABLE).upsert({
                user_id: ownerId,
                data_type: DATA_TYPES.transactions,
                items: snapshot,
                updated_at: new Date().toISOString()
            }, { onConflict: "user_id,data_type" }));
        }
        if (error) throw error;

        const refreshed = await fetchCollection(DATA_TYPES.transactions, ownerId, saveMode, workspaceId);
        if (currentUserId !== ownerId || accountMode !== saveMode || activeFamilyWorkspaceId !== workspaceId) {
            throw new Error("계정이 변경되어 목록을 갱신하지 못했습니다.");
        }

        applyCollection(DATA_TYPES.transactions, refreshed);
        renderTransactions();
    }

    async function loadAllUserData(userId) {
        currentUserId = userId;
        dataReady = false;
        const { data, error } = await db
            .from(DATA_TABLE)
            .select("data_type, items")
            .eq("user_id", userId);
        if (error) throw error;

        const collections = { transactions: [], assets: [], debts: [], cards: [] };
        (data || []).forEach(function (row) {
            if (Object.prototype.hasOwnProperty.call(collections, row.data_type) && Array.isArray(row.items)) {
                collections[row.data_type] = row.items;
            }
        });

        transactions = collections.transactions;
        assets = collections.assets.map(function (item) {
            return { ...item, amount: Number(item.amount) || 0, sourceType: item.sourceType || "manual", institutionId: item.institutionId || null, externalAccountId: item.externalAccountId || null, lastSyncedAt: item.lastSyncedAt || null };
        });
        debts = collections.debts.map(function (item) {
            return { ...item, amount: Number(item.amount) || 0, sourceType: item.sourceType || "manual", institutionId: item.institutionId || null, externalAccountId: item.externalAccountId || null, lastSyncedAt: item.lastSyncedAt || null };
        });
        cards = collections.cards;
        dataReady = true;
        renderTransactions();
        renderManagedData();
    }

    function clearUserData() {
        currentUserId = null;
        activeFamilyWorkspaceId = null;
        activeFamilyNickname = null;
        familyMembers = [];
        accountMode = "personal";
        hasSelectedAccountMode = false;
        dataReady = false;
        transactions = [];
        assets = [];
        debts = [];
        cards = [];
        inlineEditingId = null;
        renderTransactions();
        renderManagedData();
        // 입력 중이던 값도 로그아웃 시 화면에 남지 않도록 비웁니다.
        if (typeof dateInput !== "undefined") dateInput.value = getTodayString();
        if (typeof amountInput !== "undefined") amountInput.value = "";
        if (typeof memoInput !== "undefined") memoInput.value = "";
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
        const savedAssets = Array.isArray(assets) ? assets : [];
        const savedDebts = Array.isArray(debts) ? debts : [];

        // 개인 계정은 현재 로그인 사용자에게 저장된 자료 전체를 합산합니다.
        const ownerFilter = accountMode === "personal" ? "all" : (selectedFilter || "all");
        const filteredAssets = savedAssets.filter(function (item) {
            return item && (ownerFilter === "all" || item.owner === ownerFilter);
        });
        const filteredDebts = savedDebts.filter(function (item) {
            return item && (ownerFilter === "all" || item.owner === ownerFilter);
        });

        const totalAssets = filteredAssets.reduce(function (sum, item) {
            return sum + (Number(item.amount) || 0);
        }, 0);
        const totalDebts = filteredDebts.reduce(function (sum, item) {
            return sum + (Number(item.amount) || 0);
        }, 0);

        // 입출금 통장과 현금은 바로 사용할 수 있는 보유 현금으로 분류합니다.
        const cashAssets = filteredAssets.reduce(function (sum, item) {
            return sum + (item.type === "checking" || item.type === "cash"
                ? (Number(item.amount) || 0) : 0);
        }, 0);
        const otherAssets = totalAssets - cashAssets;
        const netWorth = totalAssets - totalDebts;

        globalBalanceElement.textContent =
            (netWorth > 0 ? "+" : "") + netWorth.toLocaleString("ko-KR") + "원";
        globalBalanceElement.classList.toggle("negative", netWorth < 0);

        document.getElementById("globalTotalAssets").textContent =
            totalAssets.toLocaleString("ko-KR") + "원";
        document.getElementById("globalTotalDebts").textContent =
            totalDebts.toLocaleString("ko-KR") + "원";
        document.getElementById("globalCashAssets").textContent =
            cashAssets.toLocaleString("ko-KR") + "원";
        document.getElementById("globalOtherAssets").textContent =
            otherAssets.toLocaleString("ko-KR") + "원";
    }


    function applyAccountMode() {
        const personal = accountMode === "personal";
        const accountFilter = document.querySelector(".account-options");
        if (accountFilter) accountFilter.hidden = personal;

        const balanceTitle = document.querySelector(".global-balance-heading > span");
        if (balanceTitle) balanceTitle.textContent = personal ? "내 순자산" : "우리 가족 순자산";

        // 개인 계정은 로그인한 사용자의 거래·자산·결제수단·부채 자료만 표시합니다.
        renderTransactions();
        renderManagedData();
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

    async function addTransaction() {

        if (!selectedMember) {
            alert("거래를 등록하려면 상단에서 사용자 또는 공동을 선택해 주세요.");
            return;
        }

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

            schemaVersion: 2,
            member: selectedMember,
            type: selectedType,
            date: date,
            category: category,
            amount: amount,

            // 계좌·결제수단·메모 확장 필드
            accountId: null,
            paymentMethod: paymentMethodInput.value || null,
            paymentAccountId: /^(asset|debt|card):/.test(paymentMethodInput.value)
                ? paymentMethodInput.value.split(":")[1] : null,
            memo: memoInput.value.trim(),
            transferGroupId: null,

            // 거래 생성 및 수정 이력
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        transactions.push(transaction);

        if (!saveTransactions()) {
            transactions.pop();
            return;
        }

        // 등록된 입출금 통장 또는 현금을 선택한 거래만 해당 자산 잔액에 반영
        transaction.balanceApplied = updateLinkedAssetBalance(transaction, 1);
        if (transaction.balanceApplied) {
            saveAndRenderAssetBalances();
            saveTransactions();
        }

        amountInput.value = "";
        paymentMethodInput.value = "";
        paymentMethodInput.dispatchEvent(new Event("change", { bubbles: true }));
        memoInput.value = "";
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
                type === "select" ? "select" :
                type === "textarea" ? "textarea" : "input"
            );

            input.dataset.field = fieldName;

            if (type !== "select" && type !== "textarea") {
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

        (accountMode === "family"
            ? familyMembers.map(item => [item.user_id, "👤 " + item.nickname]).concat([["joint", "👨‍👩‍👧 공동"]])
            : [["husband", "👨 남편"], ["wife", "👩 아내"], ["joint", "👨‍👩‍👧 공동"]]
        ).forEach(function (item) {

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

        // 결제 수단
        const paymentWrapper = createField(
            "결제 수단", "paymentMethod", "select", transaction.paymentMethod || ""
        );
        const paymentSelect = paymentWrapper.querySelector("select");
        [
            ["", "선택 안 함"],
            ["cash", "현금"],
            ["debit", "체크카드"],
            ["credit", "신용카드"],
            ["transfer", "계좌이체"]
        ].forEach(function (item) {
            const option = document.createElement("option");
            option.value = item[0];
            option.textContent = item[1];
            paymentSelect.appendChild(option);
        });
        // 자산 관리에 등록한 통장·현금 및 부채 관리에 등록한 신용카드를 선택지로 추가
        const accountGroup = document.createElement("optgroup");
        accountGroup.label = "등록된 통장 / 현금";
        assets.filter(item => item.type === "checking" || item.type === "cash").forEach(item => {
            const option = document.createElement("option");
            option.value = "asset:" + item.id;
            option.textContent = (item.type === "cash" ? "현금" : item.institution + " " + item.name) + " · " + getOwnerName(item.owner);
            accountGroup.appendChild(option);
        });
        if (accountGroup.children.length) paymentSelect.appendChild(accountGroup);
        const cardGroup = document.createElement("optgroup");
        cardGroup.label = "등록된 신용카드";
        debts.filter(item => item.type === "cardBalance").forEach(item => {
            const option = document.createElement("option");
            option.value = "debt:" + item.id;
            option.textContent = (item.institution ? item.institution + " " : "") + item.name + " · " + getOwnerName(item.owner);
            cardGroup.appendChild(option);
        });
        if (cardGroup.children.length) paymentSelect.appendChild(cardGroup);
        paymentSelect.value = transaction.paymentMethod || (transaction.paymentAccountId ?
            ((debts.some(item => item.id === transaction.paymentAccountId) ? "debt:" : "asset:") + transaction.paymentAccountId) : "");

        // 메모 (선택 입력)
        const memoWrapper = createField(
            "메모 (선택)", "memo", "textarea", transaction.memo || ""
        );
        memoWrapper.classList.add("inline-memo-field");
        memoWrapper.querySelector("textarea").maxLength = 100;
        memoWrapper.querySelector("textarea").placeholder = "거래 관련 메모를 입력하세요";

        grid.appendChild(memberWrapper);
        grid.appendChild(dateWrapper);
        grid.appendChild(typeWrapper);
        grid.appendChild(categoryWrapper);
        grid.appendChild(amountWrapper);
        grid.appendChild(paymentWrapper);
        grid.appendChild(memoWrapper);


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
        const paymentMethod = editor.querySelector(
            '[data-field="paymentMethod"]'
        ).value || null;
        const memo = editor.querySelector(
            '[data-field="memo"]'
        ).value.trim();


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
            amount: amount,
            paymentMethod: paymentMethod,
            paymentAccountId: paymentMethod && /^(asset|debt|card):/.test(paymentMethod)
                ? paymentMethod.split(":")[1] : null,
            memo: memo,
            updatedAt: new Date().toISOString()
        };


        if (!saveTransactions()) {
            transactions[index] = previousTransaction;
            return;
        }

        // 수정 전 거래의 잔액 반영을 취소한 뒤, 수정된 거래를 다시 반영
        if (previousTransaction.balanceApplied) {
            updateLinkedAssetBalance(previousTransaction, -1);
        }
        transactions[index].balanceApplied = updateLinkedAssetBalance(transactions[index], 1);
        if (previousTransaction.balanceApplied || transactions[index].balanceApplied) {
            saveAndRenderAssetBalances();
            saveTransactions();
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

    async function deleteTransaction(id) {
        const transaction = transactions.find(function (item) {
            return item.id === id;
        });
        if (!transaction) return;

        const memberName = getMemberInfo(transaction.member).name || "내";
        const confirmDelete = confirm(
            memberName + "의 " + transaction.category +
            " 거래를 삭제할까요?\n\n" +
            transaction.amount.toLocaleString("ko-KR") + "원"
        );
        if (!confirmDelete) return;

        const previousTransactions = transactions;
        transactions = transactions.filter(function (item) {
            return item.id !== id;
        });

        try {
            await saveDeletedTransactionsAndReload();
        } catch (error) {
            transactions = previousTransactions;
            renderTransactions();
            showDatabaseError("거래 삭제 중 오류가 발생했습니다.", error);
            return;
        }

        if (transaction.balanceApplied && updateLinkedAssetBalance(transaction, -1)) {
            saveAndRenderAssetBalances();
        }
        if (inlineEditingId === id) inlineEditingId = null;
        renderTransactions();
    }

// =====================================
// 선택 기간 전체 삭제
// =====================================

deletePeriodButton.addEventListener("click", async function () {
    const range = getPeriodRange();
    const periodTransactions = transactions.filter(function (item) {
        return item.date >= range.start && item.date <= range.end;
    });

    if (periodTransactions.length === 0) {
        alert("선택한 기간에 삭제할 거래 내역이 없습니다.");
        return;
    }

    const confirmDelete = confirm(
        "⚠️ 선택한 기간의 거래 내역을 모두 삭제할까요?\n\n" +
        "기간: " + periodLabel.textContent + "\n" +
        "삭제 대상: " + periodTransactions.length + "건\n\n" +
        "삭제한 내역은 복구할 수 없습니다."
    );
    if (!confirmDelete) return;

    const previousTransactions = transactions;
    transactions = transactions.filter(function (item) {
        return item.date < range.start || item.date > range.end;
    });

    deletePeriodButton.disabled = true;
    try {
        await saveDeletedTransactionsAndReload();
    } catch (error) {
        transactions = previousTransactions;
        renderTransactions();
        showDatabaseError("전체 거래 삭제 중 오류가 발생했습니다.", error);
        return;
    } finally {
        deletePeriodButton.disabled = false;
    }

    let assetBalanceChanged = false;
    periodTransactions.forEach(function (item) {
        if (item.balanceApplied && updateLinkedAssetBalance(item, -1)) {
            assetBalanceChanged = true;
        }
    });
    if (assetBalanceChanged) saveAndRenderAssetBalances();

    inlineEditingId = null;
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
                "첫 번째 거래를 기록해 보세요";

            emptyDescription.textContent =
                "수입과 지출을 기록하면 가족의 자산 흐름이 시작됩니다.";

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

            const member = getMemberInfo(transaction.member);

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


            const metaRow = document.createElement("div");
            metaRow.className = "transaction-meta-row";

            const dateLabel = document.createElement("span");
            dateLabel.className = "transaction-date";
            dateLabel.textContent = transaction.date;
            metaRow.appendChild(dateLabel);

            // 결제 수단이 등록된 거래에만 목록에 표시
            const paymentMethodNames = {
                cash: "현금",
                debit: "체크카드",
                credit: "신용카드",
                transfer: "계좌이체"
            };

            if (transaction.paymentMethod && paymentMethodNames[transaction.paymentMethod]) {
                const paymentLabel = document.createElement("span");
                paymentLabel.className = "transaction-payment-method";
                paymentLabel.textContent = "💳 " + paymentMethodNames[transaction.paymentMethod];
                metaRow.appendChild(paymentLabel);
            }

            left.appendChild(top);
            left.appendChild(metaRow);

            if (transaction.memo) {
                const memoLabel = document.createElement("div");
                memoLabel.className = "transaction-memo";
                memoLabel.textContent = "메모 · " + transaction.memo;
                left.appendChild(memoLabel);
            }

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

    // =====================================
    // 3단계. 자산 및 부채 관리 (거래 데이터와 별도 저장)
    // =====================================
    const ASSET_STORAGE_KEY = "familio_assets";
    const DEBT_STORAGE_KEY = "familio_debts";
    const CARD_STORAGE_KEY = "familio_cards";
    const assetTypes = { checking: "입출금 통장", savings: "예금·적금", cash: "현금", investment: "투자자산", other: "기타 자산" };
    const debtTypes = { creditLoan: "신용대출", mortgage: "주택담보대출", carInstallment: "자동차 할부", cardBalance: "신용카드 미결제금", other: "기타 부채" };
    const ownerNames = { husband: "👨 남편", wife: "👩 아내", joint: "👨‍👩‍👧 공동" };
    let assets = loadManagedItems(ASSET_STORAGE_KEY);
    let debts = loadManagedItems(DEBT_STORAGE_KEY);
    // 카드 데이터는 잔액(amount) 필드가 없으므로 자산·부채 로더와 분리해서 불러옵니다.
    let cards = loadCards();

    function loadCards() { return []; }

    function loadManagedItems(_key) { return []; }

    function saveManagedItems(key, items) {
        const type = key === ASSET_STORAGE_KEY ? DATA_TYPES.assets
            : key === DEBT_STORAGE_KEY ? DATA_TYPES.debts
            : DATA_TYPES.cards;
        return queueCollectionSave(type, items);
    }

    // 등록된 입출금 통장·현금 계좌의 잔액을 거래 내역과 연결합니다.
    // direction: 1이면 거래 반영, -1이면 기존 거래 반영분 취소
    function updateLinkedAssetBalance(transaction, direction) {
        if (!transaction) return false;
        const amount = Number(transaction.amount) || 0;
        const now = new Date().toISOString();

        // 별도 계좌를 연결하지 않고 결제수단에서 '현금'을 선택한 경우에도
        // 해당 사용자의 보유 현금 자산에 수입·지출을 반영합니다.
        if (!transaction.paymentAccountId && transaction.paymentMethod === "cash") {
            let cashAsset = assets.find(item => item.type === "cash" && item.owner === transaction.member);
            if (!cashAsset && direction === 1) {
                cashAsset = {
                    id: "a_cash_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
                    type: "cash",
                    owner: transaction.member || "joint",
                    institution: "",
                    name: "보유 현금",
                    amount: 0,
                    memo: "거래 내역의 현금 수입·지출 자동 반영",
                    sourceType: "transaction",
                    institutionId: null,
                    externalAccountId: null,
                    lastSyncedAt: null,
                    createdAt: now,
                    updatedAt: now
                };
                assets.push(cashAsset);
            }
            if (!cashAsset) return false;
            transaction.paymentAccountId = cashAsset.id;
        }

        if (!transaction.paymentAccountId) return false;

        // 카드 선택: 체크카드는 연결 통장, 신용카드는 카드별 미결제 부채에 반영
        const card = cards.find(item => item.id === transaction.paymentAccountId);
        if (card) {
            if (transaction.type !== "expense") return false;
            if (card.type === "debit") {
                const linkedAsset = assets.find(item => item.id === card.linkedAccountId && item.type === "checking");
                if (!linkedAsset) return false;
                linkedAsset.amount -= amount * direction;
                linkedAsset.updatedAt = now;
                return true;
            }
            const linkedDebt = debts.find(item => item.id === card.debtId && item.type === "cardBalance");
            if (!linkedDebt) return false;
            linkedDebt.amount += amount * direction;
            linkedDebt.updatedAt = now;
            return true;
        }

        const asset = assets.find(item => item.id === transaction.paymentAccountId && (item.type === "checking" || item.type === "cash"));
        if (!asset) return false;
        const incomeDelta = transaction.type === "income" ? amount : -amount;
        asset.amount += incomeDelta * direction;
        asset.updatedAt = now;
        return true;
    }

    function saveAndRenderAssetBalances() {
        saveManagedItems(ASSET_STORAGE_KEY, assets);
        saveManagedItems(DEBT_STORAGE_KEY, debts);
        renderManagedData();
    }

    function won(value) { return Number(value || 0).toLocaleString("ko-KR") + "원"; }
    function visibleItems(items) {
        return items.filter(item => accountMode === "personal" || selectedFilter === "all" || item.owner === selectedFilter);
    }
    function updateManagedTotals() {
        const visibleAssets = visibleItems(assets); const visibleDebts = visibleItems(debts);
        const assetTotal = visibleAssets.reduce((sum, x) => sum + x.amount, 0);
        const debtTotal = visibleDebts.reduce((sum, x) => sum + x.amount, 0);
        document.getElementById("totalAssetsValue").textContent = won(assetTotal);
        document.getElementById("totalDebtsValue").textContent = won(debtTotal);
        document.getElementById("netWorthValue").textContent = won(assetTotal - debtTotal);
        document.getElementById("debtTotalOnly").textContent = won(debtTotal);
        document.getElementById("assetCount").textContent = visibleAssets.length + "건";
        document.getElementById("debtCount").textContent = visibleDebts.length + "건";
        updateGlobalBalance();
    }
    function renderManagedList(items, targetId, labels, kind) {
        const target = document.getElementById(targetId); target.innerHTML = "";
        const filtered = visibleItems(items).sort((a,b) => (b.updatedAt || b.createdAt || "").localeCompare(a.updatedAt || a.createdAt || ""));
        if (!filtered.length) { const empty = document.createElement("div"); empty.className = "management-empty"; empty.textContent = kind === "asset" ? "등록된 자산이 없습니다." : "등록된 부채가 없습니다."; target.appendChild(empty); return; }
        filtered.forEach(item => {
            const card = document.createElement("article"); card.className = "management-item" + (kind === "debt" ? " debt-item" : "");
            const main = document.createElement("div"); main.className = "management-item-main";
            const title = document.createElement("div"); title.className = "management-item-title"; title.textContent = item.name;
            const meta = document.createElement("div"); meta.className = "management-item-meta"; meta.textContent = labels[item.type] + " · " + getOwnerName(item.owner) + (item.institution ? " · " + item.institution : "") + (item.memo ? "\n메모 · " + item.memo : "");
            const amount = document.createElement("div"); amount.className = "management-item-amount"; amount.textContent = won(item.amount);
            const actions = document.createElement("div"); actions.className = "management-item-actions";
            const edit = document.createElement("button"); edit.type = "button"; edit.textContent = "수정"; edit.addEventListener("click", () => editManagedItem(item.id, kind));
            const del = document.createElement("button"); del.type = "button"; del.textContent = "삭제"; del.addEventListener("click", () => deleteManagedItem(item.id, kind));
            actions.append(edit, del); main.append(title, meta, actions); card.append(main, amount); target.appendChild(card);
        });
    }
    function refreshPaymentMethodOptions() {
        const selected = paymentMethodInput.value;
        paymentMethodInput.innerHTML = "";
        [["", "선택"]].forEach(([value, label]) => { const option = document.createElement("option"); option.value = value; option.textContent = label; paymentMethodInput.appendChild(option); });
        const accounts = assets.filter(item => item.type === "checking" || item.type === "cash");
        if (accounts.length) {
            const group = document.createElement("optgroup"); group.label = "등록된 통장 / 현금 계좌";
            accounts.forEach(item => { const option = document.createElement("option"); option.value = "asset:" + item.id; option.textContent = (item.institution ? item.institution + " " : "") + item.name + " · " + getOwnerName(item.owner); group.appendChild(option); });
            paymentMethodInput.appendChild(group);
        }
        ["debit", "credit"].forEach(type => {
            const matching = cards.filter(item => item.type === type);
            if (!matching.length) return;
            const group = document.createElement("optgroup"); group.label = type === "debit" ? "등록된 체크카드" : "등록된 신용카드";
            matching.forEach(item => { const option = document.createElement("option"); option.value = "card:" + item.id; option.textContent = item.name + " · " + getOwnerName(item.owner); group.appendChild(option); });
            paymentMethodInput.appendChild(group);
        });
        // 현금은 결제수단 목록의 마지막 항목
        const cash = document.createElement("option"); cash.value = "cash"; cash.textContent = "현금"; paymentMethodInput.appendChild(cash);
        if ([...paymentMethodInput.options].some(option => option.value === selected)) paymentMethodInput.value = selected;
    }
    function refreshCardAccountOptions() {
        const select = document.getElementById("cardLinkedAccount");
        // 연결 통장 항목을 화면에서 제거한 경우에도 나머지 초기화와 카드 등록이 동작하도록 처리
        if (!select) return;

        const selected = select.value;
        select.innerHTML = '<option value="">통장을 선택하세요</option>';
        assets.filter(item => item.type === "checking").forEach(item => {
            const option = document.createElement("option"); option.value = item.id;
            option.textContent = (item.institution ? item.institution + " " : "") + item.name + " · " + getOwnerName(item.owner);
            select.appendChild(option);
        });
        if ([...select.options].some(option => option.value === selected)) select.value = selected;
    }
    function renderCards() {
        const target = document.getElementById("cardList"); target.innerHTML = "";
        const visible = cards.filter(item => accountMode === "personal" || selectedFilter === "all" || item.owner === selectedFilter);
        document.getElementById("cardCount").textContent = visible.length + "건";
        if (!visible.length) { const empty = document.createElement("div"); empty.className = "management-empty"; empty.textContent = "등록된 카드가 없습니다."; target.appendChild(empty); return; }
        visible.forEach(cardData => {
            const row = document.createElement("article"); row.className = "management-item";
            const main = document.createElement("div"); main.className = "management-item-main";
            const title = document.createElement("div"); title.className = "management-item-title"; title.textContent = cardData.name;
            const linked = cardData.type === "debit" ? assets.find(x => x.id === cardData.linkedAccountId) : null;
            const meta = document.createElement("div"); meta.className = "management-item-meta";
            meta.textContent = (cardData.type === "debit" ? "체크카드" : "신용카드") + " · " + getOwnerName(cardData.owner) + " · " + cardData.institution + (linked ? " · 연결 통장: " + linked.name : "");
            const actions = document.createElement("div"); actions.className = "management-item-actions";
            const del = document.createElement("button"); del.type = "button"; del.textContent = "삭제"; del.addEventListener("click", () => deleteCard(cardData.id));
            actions.append(del); main.append(title, meta, actions); row.append(main); target.appendChild(row);
        });
    }
    function deleteCard(id) {
        const cardData = cards.find(item => item.id === id); if (!cardData) return;
        if (transactions.some(t => t.paymentAccountId === id)) { alert("이 카드로 등록된 거래가 있어 삭제할 수 없습니다. 먼저 해당 거래의 결제수단을 변경하거나 거래를 삭제해 주세요."); return; }
        if (!confirm("카드를 삭제할까요?")) return;
        cards = cards.filter(item => item.id !== id); saveManagedItems(CARD_STORAGE_KEY, cards);
        if (cardData.debtId) { debts = debts.filter(item => item.id !== cardData.debtId); saveManagedItems(DEBT_STORAGE_KEY, debts); }
        renderManagedData();
    }
    function renderManagedData() { refreshPaymentMethodOptions(); refreshCardAccountOptions(); updateManagedTotals(); renderManagedList(assets, "assetList", assetTypes, "asset"); renderManagedList(debts, "debtList", debtTypes, "debt"); renderCards(); }
    function editManagedItem(id, kind) {
        const isAsset = kind === "asset"; const items = isAsset ? assets : debts; const item = items.find(x => x.id === id); if (!item) return;
        const name = prompt("이름", item.name); if (name === null) return;
        const amountText = prompt("현재 금액(원)", String(item.amount)); if (amountText === null) return;
        const amount = Number(amountText.replace(/[^0-9]/g, "")); if (!name.trim() || !Number.isSafeInteger(amount) || amount < 0) { alert("이름과 올바른 금액을 입력해 주세요."); return; }
        const memo = prompt("메모 (선택)", item.memo || ""); if (memo === null) return;
        item.name = name.trim(); item.amount = amount; item.memo = memo.trim(); item.updatedAt = new Date().toISOString();
        saveManagedItems(isAsset ? ASSET_STORAGE_KEY : DEBT_STORAGE_KEY, items); renderManagedData();
    }
    function deleteManagedItem(id, kind) {
        const isAsset = kind === "asset"; if (!confirm("이 항목을 삭제할까요?")) return;
        if (isAsset) { assets = assets.filter(x => x.id !== id); saveManagedItems(ASSET_STORAGE_KEY, assets); }
        else { debts = debts.filter(x => x.id !== id); saveManagedItems(DEBT_STORAGE_KEY, debts); }
        renderManagedData();
    }
    function bindAmountFormatting(id) { const input = document.getElementById(id); input.addEventListener("input", function () { const digits = this.value.replace(/\D/g, ""); this.value = digits ? Number(digits).toLocaleString("ko-KR") : ""; }); }
    bindAmountFormatting("assetAmount"); bindAmountFormatting("debtAmount");
    document.getElementById("assetForm").addEventListener("submit", function(event) {
        event.preventDefault(); const amount = Number(document.getElementById("assetAmount").value.replace(/[^0-9]/g, "")); const name = document.getElementById("assetName").value.trim();
        if (!name || !Number.isSafeInteger(amount) || amount < 0) { alert("자산명과 올바른 금액을 입력해 주세요."); return; }
        const now = new Date().toISOString(); assets.push({ id: "a_" + Date.now() + "_" + Math.random().toString(36).slice(2,7), type: document.getElementById("assetType").value, owner: document.getElementById("assetOwner").value, institution: document.getElementById("assetInstitution").value.trim(), name, amount, memo: document.getElementById("assetMemo").value.trim(), sourceType: "manual", institutionId: null, externalAccountId: null, lastSyncedAt: null, createdAt: now, updatedAt: now });
        saveManagedItems(ASSET_STORAGE_KEY, assets); this.reset(); renderManagedData();
    });
    function updateCardAccountRequirement() {
        const field = document.getElementById("cardLinkedAccountField");
        const select = document.getElementById("cardLinkedAccount");
        const typeInput = document.getElementById("cardType");
        const isDebit = typeInput && typeInput.value === "debit";

        // 체크카드에만 연결 통장을 표시하고 필수로 설정
        if (field) field.hidden = !isDebit;
        if (select) {
            select.required = isDebit;
            select.disabled = !isDebit;
            if (!isDebit) select.value = "";
        }
    }

    document.getElementById("cardType").addEventListener("change", updateCardAccountRequirement);
    updateCardAccountRequirement();

    document.getElementById("cardForm").addEventListener("submit", function(event) {
        event.preventDefault();

        const type = document.getElementById("cardType").value;
        const owner = document.getElementById("cardOwner").value;
        const institution = document.getElementById("cardInstitution").value.trim();
        const name = document.getElementById("cardName").value.trim();
        const accountSelect = document.getElementById("cardLinkedAccount");
        const linkedAccountId = accountSelect ? accountSelect.value : "";

        if (!institution || !name) {
            alert("카드사와 카드 이름을 입력해 주세요.");
            return;
        }

        // 체크카드에 연결 통장 입력란이 존재하면 통장 선택을 확인
        if (type === "debit" && (!linkedAccountId ||
            !assets.some(x => x.id === linkedAccountId && x.type === "checking"))) {
            alert("체크카드는 연결 통장을 선택해 주세요.");
            return;
        }

        const now = new Date().toISOString();
        const id = "c_" + Date.now() + "_" + Math.random().toString(36).slice(2,7);
        let debtId = null;

        // 신용카드는 카드별 미결제 부채를 자동 생성
        if (type === "credit") {
            debtId = "d_card_" + id;
            debts.push({
                id: debtId,
                type: "cardBalance",
                owner,
                institution,
                name,
                amount: 0,
                memo: "카드 사용 거래에서 자동 반영",
                sourceType: "card",
                cardId: id,
                createdAt: now,
                updatedAt: now
            });
            saveManagedItems(DEBT_STORAGE_KEY, debts);
        }

        cards.push({
            id,
            type,
            owner,
            institution,
            name,
            linkedAccountId: type === "debit" ? (linkedAccountId || null) : null,
            debtId,
            createdAt: now,
            updatedAt: now
        });

        saveManagedItems(CARD_STORAGE_KEY, cards);
        this.reset();
        updateCardAccountRequirement();
        renderManagedData();
    });

    document.getElementById("debtForm").addEventListener("submit", function(event) {
        event.preventDefault(); const amount = Number(document.getElementById("debtAmount").value.replace(/[^0-9]/g, "")); const name = document.getElementById("debtName").value.trim();
        if (!name || !Number.isSafeInteger(amount) || amount < 0) { alert("부채명과 올바른 금액을 입력해 주세요."); return; }
        const now = new Date().toISOString(); debts.push({ id: "d_" + Date.now() + "_" + Math.random().toString(36).slice(2,7), type: document.getElementById("debtType").value, owner: document.getElementById("debtOwner").value, institution: document.getElementById("debtInstitution").value.trim(), name, amount, memo: document.getElementById("debtMemo").value.trim(), sourceType: "manual", institutionId: null, externalAccountId: null, lastSyncedAt: null, createdAt: now, updatedAt: now });
        saveManagedItems(DEBT_STORAGE_KEY, debts); this.reset(); renderManagedData();
    });
    document.querySelectorAll(".main-tab").forEach(button => button.addEventListener("click", function() {
        document.querySelectorAll(".main-tab").forEach(tab => tab.classList.toggle("active", tab === this));
        document.querySelectorAll(".main-view").forEach(view => view.hidden = view.id !== this.dataset.view + "View");
        if (this.dataset.view !== "transactions") renderManagedData();
    }));
    // 기존 사용자 필터를 자산·부채 합계에도 동일하게 적용
    filterButtons.forEach(button => button.addEventListener("click", renderManagedData));
    // 최초 화면은 인증 세션이 확인된 뒤에만 데이터로 채웁니다.
    renderManagedData();
    renderTransactions();
    applyAccountMode();

    db.auth.onAuthStateChange(async function (_event, session) {
        if (session && session.user) {
            showAuthScreen(true);
            updateLoggedInEmail(session.user);
            try {
                await loadAllUserData(session.user.id);
                authDataLoaded = true;
                showAuthScreen(true);
            } catch (error) {
                dataReady = false;
                showDatabaseError("로그인한 사용자의 데이터를 불러오지 못했습니다.", error);
            }
        } else {
            clearUserData();
            showAuthScreen(false);
        }
    });

    // onAuthStateChange의 INITIAL_SESSION이 늦게 도착하는 경우를 대비해 세션도 확인합니다.
    db.auth.getSession().then(async function ({ data, error }) {
        if (error) {
            showDatabaseError("로그인 상태 확인 오류", error);
            clearUserData();
            showAuthScreen(false);
            return;
        }
        if (data.session && data.session.user && currentUserId !== data.session.user.id) {
            showAuthScreen(true);
            updateLoggedInEmail(data.session.user);
            try {
                await loadAllUserData(data.session.user.id);
                authDataLoaded = true;
                showAuthScreen(true);
            } catch (loadError) {
                dataReady = false;
                showDatabaseError("로그인한 사용자의 데이터를 불러오지 못했습니다.", loadError);
            }
        } else if (!data.session) {
            clearUserData();
            showAuthScreen(false);
        }
    });

});
