const burger = document.querySelector(".header__burger");
const menu = document.querySelector(".header__nav");
const header = document.querySelector(".header");

if (burger && menu) {
  function closeMenu() {
    menu.classList.remove("header__nav_open");
    burger.classList.remove("header__burger_active");
    document.body.classList.remove("no-scroll");
    burger.setAttribute("aria-expanded", "false");
  }

  function openMenu() {
    menu.classList.add("header__nav_open");
    burger.classList.add("header__burger_active");
    document.body.classList.add("no-scroll");
    burger.setAttribute("aria-expanded", "true");
  }

  burger.addEventListener("click", () => {
    if (menu.classList.contains("header__nav_open")) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("header__nav_open")) {
      closeMenu();
    }
  });

  menu.addEventListener("click", (e) => {
    if (e.target.tagName === "A") {
      closeMenu();
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const validators = {
    name(value) {
      const v = value.trim();
      if (!v) return "Введите имя.";
      if (v.length < 2 || v.length > 30) return "Имя должно содержать от 2 до 30 символов.";
      return "";
    },
    email(value) {
      const v = value.trim();
      if (!v) return "Введите электронную почту.";
      const atPosition = v.indexOf("@");
      const dotPosition = v.lastIndexOf(".");
      if (atPosition <= 0 || dotPosition < atPosition + 2 || dotPosition === v.length - 1 || v.includes(" ")) {
        return "Введите email в формате user@example.com.";
      }
      return "";
    },
    phone(value) {
      const v = value.trim();
      const cleanPhone = v.replace(/[()\s-]/g, "");
      const phoneRegex = /^\+7\d{10}$/;
      if (!phoneRegex.test(cleanPhone)) {
        return "Введите российский номер в формате +7XXXXXXXXXX.";
      }
      return "";
    },
    password(value) {
      if (!value) return "Введите пароль.";
      if (value.length < 8) return "Пароль должен содержать не менее 8 символов.";
      let hasDigit = false;
      let hasUppercase = false;
      for (let i = 0; i < value.length; i += 1) {
        const code = value.charCodeAt(i);
        if (code >= 48 && code <= 57) hasDigit = true;
        if (code >= 65 && code <= 90) hasUppercase = true;
      }
      if (!hasDigit) return "Добавьте хотя бы одну цифру.";
      if (!hasUppercase) return "Добавьте хотя бы одну заглавную латинскую букву.";
      return "";
    }
  };

  const USERS_KEY = "pravoDemoUsers";
  const SESSION_KEY = "pravoDemoSession";
  const REQUESTS_KEY = "pravoDemoRequests";

  function readUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); }
    catch { return []; }
  }
  function readSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); }
    catch { return null; }
  }
  async function hashPassword(password) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("Открой сайт через VS Code Live Server (localhost), чтобы проверить регистрацию.");
    }
    const bytes = new TextEncoder().encode(password);
    const digest = await window.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  }
  async function registerAccount(form) {
    const get = name => form.querySelector(`[name="${name}"]`);
    const name = get("name").value.trim();
    const email = get("email").value.trim().toLowerCase();
    const phone = get("phone").value.trim();
    const password = get("password").value;
    const repeated = get("passwordRepeat").value;
    let status = form.querySelector(".form__success");
    if (!status) {
      status = document.createElement("p");
      status.className = "form__success";
      status.setAttribute("role", "status");
      form.appendChild(status);
    }
    if (!get("consent").checked) {
      status.textContent = "Необходимо принять условия и согласиться на обработку данных.";
      return;
    }
    if (password !== repeated) {
      status.textContent = "Пароли не совпадают.";
      return;
    }
    const users = readUsers();
    if (users.some(user => user.email === email)) {
      status.textContent = "Этот Email уже зарегистрирован. Перейдите во вкладку «Вход».";
      return;
    }
    try {
      const user = {name, email, phone, passwordHash: await hashPassword(password), createdAt: new Date().toISOString()};
      users.push(user);
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      localStorage.setItem(SESSION_KEY, JSON.stringify({name, email, phone}));
      window.location.href = "dashboard.html";
    } catch (error) {
      status.textContent = error.message || "Не удалось создать аккаунт.";
    }
  }

  function getErrorElement(input) {
    let error = input.parentElement.querySelector(".form__error");
    if (!error) {
      error = document.createElement("small");
      error.className = "form__error";
      error.setAttribute("aria-live", "polite");
      input.insertAdjacentElement("afterend", error);
    }
    return error;
  }

  function showFieldState(input, message) {
    const error = getErrorElement(input);
    error.textContent = message;
    input.classList.toggle("is-invalid", Boolean(message));
    input.classList.toggle("is-valid", !message && input.value.trim() !== "");
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function attachForm(form, rules, extraCheck) {
    const submitButton = form.querySelector('[type="submit"]');
    const fields = Array.from(form.querySelectorAll("input:not([type='checkbox']), textarea"));
    const touched = new Set();

    function validateField(input) {
      const rule = rules[input.name];
      let message = rule ? rule(input.value) : "";
      if (extraCheck) message = extraCheck(input, message) || message;
      showFieldState(input, message);
      return !message;
    }

    function formIsValid(showErrors) {
      let valid = true;
      fields.forEach((input) => {
        const shouldShow = showErrors || touched.has(input);
        const rule = rules[input.name];
        let message = rule ? rule(input.value) : "";
        if (extraCheck) message = extraCheck(input, message) || message;
        if (message) valid = false;
        if (shouldShow) showFieldState(input, message);
      });
      const checkboxes = Array.from(form.querySelectorAll('input[type="checkbox"]'));
      checkboxes.forEach((checkbox) => {
        if (checkbox.dataset.requiredCheck === "true" && !checkbox.checked) valid = false;
      });
      if (submitButton) submitButton.disabled = !valid;
      return valid;
    }

    fields.forEach((input) => {
      input.addEventListener("blur", () => {
        touched.add(input);
        validateField(input);
        formIsValid(false);
      });
      input.addEventListener("input", () => {
        if (touched.has(input)) validateField(input);
        formIsValid(false);
      });
    });

    form.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
      checkbox.addEventListener("change", () => formIsValid(false));
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      fields.forEach((input) => touched.add(input));
      if (!formIsValid(true)) {
        const firstInvalid = form.querySelector(".is-invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      if (form.classList.contains("js-validate-registration")) {
        registerAccount(form);
        return;
      }
      const success = form.querySelector(".form__success") || document.createElement("p");
      success.className = "form__success";
      success.setAttribute("role", "status");
      success.textContent = form.classList.contains("js-validate-registration")
        ? "Проверка пройдена. Регистрационная форма готова к отправке."
        : "Проверка пройдена. Спасибо! Форма заполнена корректно.";
      if (!success.parentElement) form.appendChild(success);
      form.reset();
      fields.forEach((input) => {
        input.classList.remove("is-valid", "is-invalid");
        input.removeAttribute("aria-invalid");
      });
      form.querySelectorAll(".form__error").forEach((error) => error.textContent = "");
      touched.clear();
      if (submitButton) submitButton.disabled = true;
    });

    formIsValid(false);
  }

  const registration = document.querySelector(".js-validate-registration");
  if (registration) {
    attachForm(registration, {
      name: validators.name,
      email: validators.email,
      phone: validators.phone,
      password: validators.password,
      passwordRepeat(value) {
        const password = registration.querySelector('[name="password"]').value;
        if (!value) return "Повторите пароль.";
        if (value !== password) return "Пароли не совпадают.";
        return "";
      }
    }, (input, message) => {
      if (input.name === "password" && !message) {
        const repeat = registration.querySelector('[name="passwordRepeat"]');
        if (repeat && repeat.value && repeat.value !== input.value) {
          showFieldState(repeat, "Пароли не совпадают.");
        }
      }
      return message;
    });
    const consent = registration.querySelector('input[type="checkbox"]');
    if (consent) {
      consent.dataset.requiredCheck = "true";
      const submit = registration.querySelector('[type="submit"]');
      const updateConsent = () => {
        if (!consent.checked) {
          let hint = registration.querySelector(".form__consent-error");
          if (!hint) {
            hint = document.createElement("small");
            hint.className = "form__error form__consent-error";
            consent.closest("label").insertAdjacentElement("afterend", hint);
          }
          hint.textContent = "Необходимо принять условия.";
        } else {
          const hint = registration.querySelector(".form__consent-error");
          if (hint) hint.textContent = "";
        }
        const allValid = Array.from(registration.querySelectorAll("input:not([type='checkbox'])"))
          .every((input) => {
            const rule = ({
              name: validators.name,
              email: validators.email,
              phone: validators.phone,
              password: validators.password,
              passwordRepeat: (v) => v && v === registration.querySelector('[name="password"]').value ? "" : "Пароли не совпадают."
            })[input.name];
            return rule ? !rule(input.value) : true;
          });
        if (submit) submit.disabled = !(allValid && consent.checked);
      };
      consent.addEventListener("change", updateConsent);
      registration.addEventListener("input", updateConsent);
      updateConsent();
    }
  }

  document.querySelectorAll(".js-validate-contact").forEach((form) => {
    const nameInput = form.querySelector('input[name="name"]');
    const phoneInput = form.querySelector('input[name="phone"]');
    const emailInput = form.querySelector('input[name="email"]');
    const messageInput = form.querySelector('textarea[name="message"]');
    const serviceInput = form.querySelector('select[name="service"]');
    const consent = form.querySelector('input[name="consent"], input[type="checkbox"]');
    const submit = form.querySelector('button[type="submit"], input[type="submit"]');

    let consentError = form.querySelector(".form__consent-error");
    if (consent && !consentError) {
      consentError = document.createElement("small");
      consentError.className = "form__error form__consent-error";
      consentError.textContent = "Пожалуйста, отметьте согласие на обработку персональных данных.";
      consent.closest("label").insertAdjacentElement("afterend", consentError);
      consentError.hidden = true;
    }

    function clearSuccess() {
      const oldSuccess = form.querySelector(".form__success");
      if (oldSuccess) oldSuccess.remove();
    }

    function validateContact(showErrors) {
      let valid = true;
      const checks = [
        [nameInput, (value) => validators.name(value)],
        [phoneInput, (value) => validators.phone(value)],
        // Email необязателен; если введён, проверяем обычными строковыми методами.
        [emailInput, (value) => value.trim() ? validators.email(value) : ""],
        // Сообщение необязательно.
        [messageInput, (value) => ""]
      ];

      checks.forEach(([input, validator]) => {
        if (!input) return;
        const error = validator(input.value);
        if (error) valid = false;
        if (showErrors || input.value.trim()) showFieldState(input, error);
        else {
          input.classList.remove("is-invalid", "is-valid");
          input.removeAttribute("aria-invalid");
          const errorNode = input.parentElement.querySelector(".form__error");
          if (errorNode) errorNode.textContent = "";
        }
      });

      // Согласие проверяется отдельно при отправке, чтобы пользователь мог нажать
      // кнопку и увидеть понятное объяснение, если забыл отметить флажок.
      return valid;
    }

    [nameInput, phoneInput, emailInput, messageInput].filter(Boolean).forEach((input) => {
      input.addEventListener("input", () => {
        clearSuccess();
        validateContact(false);
      });
      input.addEventListener("blur", () => validateContact(true));
    });

    if (consent) {
      consent.addEventListener("change", () => {
        clearSuccess();
        if (consentError) consentError.hidden = consent.checked;
        consent.closest("label").classList.toggle("is-invalid", !consent.checked);
      });
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      clearSuccess();

      // Сначала проверяем обязательное согласие. До этой проверки localStorage не меняется.
      if (!consent || !consent.checked) {
        if (consentError) consentError.hidden = false;
        if (consent) {
          consent.closest("label").classList.add("is-invalid");
          consent.focus();
          consent.closest("label").scrollIntoView({ behavior: "smooth", block: "center" });
        }
        return;
      }
      if (consentError) consentError.hidden = true;
      consent.closest("label").classList.remove("is-invalid");

      if (!validateContact(true)) {
        const invalidInput = form.querySelector(".is-invalid");
        if (invalidInput) invalidInput.focus();
        return;
      }

      const currentSession = readSession();
      const requestEmail = currentSession && currentSession.email
        ? currentSession.email.toLowerCase()
        : (emailInput ? emailInput.value.trim().toLowerCase() : "");
      const request = {
        id: "PR-" + Date.now(),
        email: requestEmail,
        name: nameInput ? nameInput.value.trim() : (currentSession ? currentSession.name : ""),
        phone: phoneInput ? phoneInput.value.trim() : (currentSession ? currentSession.phone : ""),
        service: serviceInput && serviceInput.value ? serviceInput.value : "Не выбрана",
        message: messageInput && messageInput.value.trim() ? messageInput.value.trim() : "Заявка на консультацию",
        date: new Date().toLocaleString("ru-RU"),
        status: "Новая",
        page: window.location.pathname.split("/").pop() || "index.html"
      };

      try {
        let savedRequests = JSON.parse(localStorage.getItem(REQUESTS_KEY) || "[]");
        if (!Array.isArray(savedRequests)) savedRequests = [];
        savedRequests.push(request);
        localStorage.setItem(REQUESTS_KEY, JSON.stringify(savedRequests));
      } catch (error) {
        let errorNode = form.querySelector(".form__success");
        if (!errorNode) {
          errorNode = document.createElement("p");
          errorNode.className = "form__success";
          form.appendChild(errorNode);
        }
        errorNode.textContent = "Не удалось сохранить обращение. Попробуйте ещё раз.";
        return;
      }

      const success = document.createElement("p");
      success.className = "form__success";
      success.setAttribute("role", "status");
      success.textContent = "Спасибо! Обращение сохранено. Выбранная услуга добавлена в заявку.";
      form.appendChild(success);
      form.reset();
      if (consentError) consentError.hidden = true;
      consent.closest("label").classList.remove("is-invalid");
      [nameInput, phoneInput, emailInput, messageInput].filter(Boolean).forEach((input) => {
        input.classList.remove("is-valid", "is-invalid");
        input.removeAttribute("aria-invalid");
        const errorNode = input.parentElement.querySelector(".form__error");
        if (errorNode) errorNode.textContent = "";
      });
    });
  });

  const loginForm = document.querySelector(".js-validate-login");
  if (loginForm) {
    const email = loginForm.querySelector('[name="email"]');
    const password = loginForm.querySelector('[name="password"]');
    const button = loginForm.querySelector('[type="submit"]');
    let status = loginForm.querySelector(".form__success");
    if (!status) {
      status = document.createElement("p");
      status.className = "form__success";
      status.setAttribute("role", "status");
      loginForm.appendChild(status);
    }
    const validate = () => {
      const emailValue = email.value.trim();
      const atPosition = emailValue.indexOf("@");
      const dotPosition = emailValue.lastIndexOf(".");
      const emailOk = atPosition > 0 && dotPosition > atPosition + 1 && dotPosition < emailValue.length - 1 && !emailValue.includes(" ");
      const ok = emailOk && password.value.length > 0;
      button.disabled = !ok;
      return ok;
    };
    [email, password].forEach(input => input.addEventListener("input", validate));
    loginForm.addEventListener("submit", async event => {
      event.preventDefault();
      if (!validate()) return;
      try {
        const digest = await hashPassword(password.value);
        const user = readUsers().find(item => item.email === email.value.trim().toLowerCase() && item.passwordHash === digest);
        if (!user) {
          status.textContent = "Неверный Email или пароль. Проверьте данные или зарегистрируйтесь.";
          return;
        }
        localStorage.setItem(SESSION_KEY, JSON.stringify({name:user.name,email:user.email,phone:user.phone||""}));
        window.location.href = "dashboard.html";
      } catch (error) {
        status.textContent = error.message || "Не удалось выполнить вход.";
      }
    });
    validate();
  }

  const session = readSession();
  if (session) {
    document.querySelectorAll(".header__profile").forEach(link => {
      link.href = "dashboard.html";
      link.setAttribute("aria-label", "Личный кабинет");
    });
  }

  const dashboard = document.querySelector("[data-dashboard]");
  if (dashboard) {
    if (!session) {
      window.location.replace("login.html");
      return;
    }
    dashboard.querySelectorAll("[data-user-name]").forEach(el => el.textContent = session.name);
    const emailNode = dashboard.querySelector("[data-user-email]");
    const phoneNode = dashboard.querySelector("[data-user-phone]");
    if (emailNode) emailNode.textContent = session.email;
    if (phoneNode) phoneNode.textContent = session.phone || "Не указан";
    const list = dashboard.querySelector("[data-request-list]");
    if (list) {
      let allRequests = [];
      try {
        allRequests = JSON.parse(localStorage.getItem(REQUESTS_KEY) || "[]");
        if (!Array.isArray(allRequests)) allRequests = [];
      } catch (error) {
        allRequests = [];
      }
      const requests = allRequests.filter(item => item.email && item.email.toLowerCase() === session.email.toLowerCase());
      list.innerHTML = requests.length
        ? requests.map(item => `<article class="dashboard__request"><strong>${item.id}</strong><p class="dashboard__request-service">Услуга: ${String(item.service || "Не указана").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}</p><p>${String(item.message||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}</p><span>${item.date} · ${item.status}</span></article>`).join("")
        : '<p class="dashboard__empty">Пока обращений нет.</p>';
    }
  }

  const ADMIN_SESSION_KEY = "pravoDemoAdminSession";
  const ADMIN_EMAIL = "admin@pravo.ru";
  const ADMIN_PASSWORD = "Pravo2026!";

  const adminLoginForm = document.querySelector("[data-admin-login-form]");
  if (adminLoginForm) {
    const emailInput = adminLoginForm.querySelector('[name="email"]');
    const passwordInput = adminLoginForm.querySelector('[name="password"]');
    const status = adminLoginForm.querySelector("[data-admin-login-status]");
    adminLoginForm.addEventListener("submit", event => {
      event.preventDefault();
      const emailValue = emailInput.value.trim().toLowerCase();
      if (emailValue === ADMIN_EMAIL && passwordInput.value === ADMIN_PASSWORD) {
        localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({
          name: "Администратор PRAVO",
          email: ADMIN_EMAIL,
          role: "admin"
        }));
        window.location.href = "admin.html";
      } else if (status) {
        status.textContent = "Неверный Email или пароль администратора.";
      }
    });
  }

  const adminRoot = document.querySelector("[data-admin]");
  if (adminRoot) {
    let adminSession = null;
    try { adminSession = JSON.parse(localStorage.getItem(ADMIN_SESSION_KEY) || "null"); }
    catch (error) { adminSession = null; }
    if (!adminSession || adminSession.role !== "admin") {
      window.location.replace("admin-login.html");
      return;
    }
    const adminName = adminRoot.querySelector("[data-admin-name]");
    const adminEmail = adminRoot.querySelector("[data-admin-email]");
    if (adminName) adminName.textContent = adminSession.name;
    if (adminEmail) adminEmail.textContent = adminSession.email;

    const adminList = adminRoot.querySelector("[data-admin-list]");
    const countNode = adminRoot.querySelector("[data-admin-count]");

    function escapeHtml(value) {
      return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      }[character]));
    }

    function renderAdminRequests() {
      let requests = [];
      try {
        requests = JSON.parse(localStorage.getItem(REQUESTS_KEY) || "[]");
        if (!Array.isArray(requests)) requests = [];
      } catch (error) {
        requests = [];
      }

      if (countNode) countNode.textContent = String(requests.length);
      if (!adminList) return;
      if (!requests.length) {
        adminList.innerHTML = '<p class="admin__empty">Заявок пока нет.</p>';
        return;
      }

      adminList.innerHTML = requests.slice().reverse().map(request => `
        <article class="admin__request" data-request-id="${escapeHtml(request.id)}">
          <div class="admin__request-top">
            <strong>${escapeHtml(request.id)}</strong>
            <span>${escapeHtml(request.date || "")}</span>
          </div>
          <div class="admin__request-grid">
            <p><b>Клиент:</b> ${escapeHtml(request.name || "Не указано")}</p>
            <p><b>Телефон:</b> ${escapeHtml(request.phone || "Не указан")}</p>
            <p><b>Email:</b> ${escapeHtml(request.email || "Не указан")}</p>
            <p><b>Услуга:</b> ${escapeHtml(request.service || "Не указана")}</p>
          </div>
          <p class="admin__message">${escapeHtml(request.message || "Без сообщения")}</p>
          <div class="admin__actions">
            <label>Статус
              <select class="form__input admin__status" data-status>
                ${["Новая", "В работе", "Завершена"].map(status => `<option value="${status}" ${request.status === status ? "selected" : ""}>${status}</option>`).join("")}
              </select>
            </label>
            <button class="button button_outline admin__delete" type="button" data-delete>Удалить</button>
          </div>
        </article>
      `).join("");
    }

    adminList?.addEventListener("change", event => {
      const select = event.target.closest("[data-status]");
      if (!select) return;
      const card = select.closest("[data-request-id]");
      const id = card?.dataset.requestId;
      const requests = JSON.parse(localStorage.getItem(REQUESTS_KEY) || "[]");
      const request = requests.find(item => item.id === id);
      if (request) {
        request.status = select.value;
        localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
      }
    });

    adminList?.addEventListener("click", event => {
      const button = event.target.closest("[data-delete]");
      if (!button) return;
      const card = button.closest("[data-request-id]");
      const id = card?.dataset.requestId;
      const requests = JSON.parse(localStorage.getItem(REQUESTS_KEY) || "[]");
      localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests.filter(item => item.id !== id)));
      renderAdminRequests();
    });

    adminRoot.querySelector("[data-admin-refresh]")?.addEventListener("click", renderAdminRequests);
    renderAdminRequests();
  }

  const logout = document.querySelector("[data-logout]");
  if (logout) logout.addEventListener("click", () => {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = "index.html";
  });

  const adminLogout = document.querySelector("[data-admin-logout]");
  if (adminLogout) adminLogout.addEventListener("click", () => {
    localStorage.removeItem(ADMIN_SESSION_KEY);
    window.location.href = "index.html";
  });

});
