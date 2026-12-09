(() => {
  // ===============================
  // Footer year
  // ===============================
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // ===============================
  // Mobile nav toggle
  // ===============================
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("mobileNav");

  if (toggle && nav) {
    const navBreakpoint = document.body.matches(".home-page, .site-page") ? 1080 : 768;
    const isMobileViewport = () => window.matchMedia(`(max-width: ${navBreakpoint}px)`).matches;

    const syncNavState = (isOpen) => {
      nav.classList.toggle("open", isOpen);
      document.body.classList.toggle("mobile-nav-open", isOpen && isMobileViewport());
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
    };

    const closeNav = () => {
      if (nav.classList.contains("open")) {
        syncNavState(false);
      }
    };

    toggle.addEventListener("click", () => {
      const shouldOpen = !nav.classList.contains("open");
      syncNavState(shouldOpen);
    });

    document.addEventListener("click", (event) => {
      if (!isMobileViewport()) {
        return;
      }

      if (!nav.contains(event.target) && !toggle.contains(event.target)) {
        closeNav();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeNav();
      }
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (isMobileViewport()) {
          closeNav();
        }
      });
    });

    window.addEventListener("resize", () => {
      if (!isMobileViewport()) {
        syncNavState(false);
      }
    });
  }

  // ===============================
  // Dropdown support for touch devices
  // ===============================
  const dropdowns = Array.from(document.querySelectorAll(".dropdown"));

  if (dropdowns.length) {
    const closeDropdown = (dropdown) => {
      dropdown.classList.remove("open");
      const btn = dropdown.querySelector(".dropbtn");
      if (btn) {
        btn.setAttribute("aria-expanded", "false");
      }
    };

    const openDropdown = (dropdown) => {
      dropdowns.forEach((item) => {
        if (item !== dropdown) {
          closeDropdown(item);
        }
      });
      dropdown.classList.add("open");
      const btn = dropdown.querySelector(".dropbtn");
      if (btn) {
        btn.setAttribute("aria-expanded", "true");
      }
    };

    dropdowns.forEach((dropdown) => {
      const btn = dropdown.querySelector(".dropbtn");
      if (!btn) {
        return;
      }

      btn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();

        if (dropdown.classList.contains("open")) {
          closeDropdown(dropdown);
        } else {
          openDropdown(dropdown);
        }
      });
    });

    document.addEventListener("click", (event) => {
      dropdowns.forEach((dropdown) => {
        if (!dropdown.contains(event.target)) {
          closeDropdown(dropdown);
        }
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        dropdowns.forEach(closeDropdown);
      }
    });
  }

  // ===============================
  // Quote form handler
  // ===============================
  const form = document.getElementById("quoteForm");
  const statusEl = document.getElementById("formStatus");
  const formEndpoint = "/api/send-lead";
  const maxAttachments = 3;
  const maxAttachmentMb = 4;
  const maxAttachmentBytes = maxAttachmentMb * 1024 * 1024;

  const fileToAttachment = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const content = result.includes(",") ? result.split(",")[1] : "";
      if (!content) {
        reject(new Error("attachment-read-failed"));
        return;
      }
      resolve({
        filename: file.name,
        content,
        content_type: file.type || "application/octet-stream"
      });
    });
    reader.addEventListener("error", () => reject(new Error("attachment-read-failed")));
    reader.readAsDataURL(file);
  });

  const getAttachmentError = (files) => {
    if (files.length > maxAttachments) {
      return "Please attach no more than 3 files.";
    }

    if (files.some((file) => file.size > maxAttachmentBytes)) {
      return `Each attachment must be ${maxAttachmentMb} MB or smaller.`;
    }

    return "";
  };

  if (form) {
    const fileInput = form.querySelector('input[type="file"][name="attachments"]');

    if (fileInput) {
      fileInput.addEventListener("change", () => {
        const files = Array.from(fileInput.files || []);
        const attachmentError = getAttachmentError(files);

        if (attachmentError) {
          fileInput.value = "";
          if (statusEl) {
            statusEl.textContent = attachmentError;
          }
          return;
        }

        if (files.length > 0 && statusEl) {
          statusEl.textContent = `${files.length} file${files.length === 1 ? "" : "s"} ready to attach.`;
        }
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (window.LeadGen) {
        window.LeadGen.trackEvent("lead_form_submit_attempt", { form_name: "Website quote form" });
      }

      const data = new FormData(form);
      const name = (data.get("name") || "").toString().trim();
      const phone = (data.get("phone") || "").toString().trim();
      const email = (data.get("email") || "").toString().trim();
      const postcode = (data.get("postcode") || "").toString().trim();
      const service = (data.get("service") || "").toString().trim();
      const message = (data.get("message") || "").toString().trim();
      const website = (data.get("website") || "").toString().trim();
      const files = fileInput ? Array.from(fileInput.files || []) : [];

      if (!name || !phone || !service || !message || (form.elements.postcode?.required && !postcode)) {
        if (window.LeadGen) {
          window.LeadGen.trackEvent("lead_form_error", { form_name: "Website quote form", error_type: "validation" });
        }
        if (statusEl) {
          statusEl.textContent = form.classList.contains("home-quote-form")
            ? "Please add your name, phone, postcode, service and project details."
            : "Please fill in all fields.";
        }
        return;
      }

      if (form.classList.contains("home-quote-form") && email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (statusEl) statusEl.textContent = "Please enter a valid email address or leave it blank.";
        if (window.LeadGen) window.LeadGen.trackEvent("lead_form_error", { form_name: "Website quote form", error_type: "validation" });
        return;
      }

      const attachmentError = getAttachmentError(files);
      if (attachmentError) {
        if (window.LeadGen) {
          window.LeadGen.trackEvent("lead_form_error", { form_name: "Website quote form", error_type: "attachment" });
        }
        if (statusEl) {
          statusEl.textContent = attachmentError;
        }
        return;
      }

      const subjectText = `Bryant Construction Group quote request: ${service}`;
      if (statusEl) {
        statusEl.textContent = "Sending your quote request...";
      }

      const submitButton = form.querySelector('button[type="submit"]');
      if (submitButton) {
        submitButton.disabled = true;
      }

      try {
        const attachments = await Promise.all(files.map(fileToAttachment));
        const attribution = window.LeadGen ? window.LeadGen.getAttribution() : {};
        const response = await fetch(formEndpoint, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            ...attribution,
            name,
            phone,
            email,
            postcode,
            service,
            message,
            attachments,
            website,
            form_name: "Website quote form"
          })
        });
        const result = await response.json().catch(() => null);

        if (!response.ok || !result || result.ok !== true) {
          throw new Error(result?.message || "quote-submit-failed");
        }

        form.reset();
        if (statusEl) {
          statusEl.textContent = "Thanks. Your quote request has been sent.";
        }
        if (window.LeadGen) {
          window.LeadGen.trackLead("Website quote form");
        }
      } catch (error) {
        if (window.LeadGen) {
          window.LeadGen.trackEvent("lead_form_error", { form_name: "Website quote form", error_type: "delivery" });
        }
        if (statusEl) {
          statusEl.textContent = error?.message && error.message !== "quote-submit-failed"
            ? error.message
            : "We could not send your request right now. Please call or try again shortly.";
        }
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
        }
      }
    });
  }

  // ===============================
  // Lead chat assistant
  // ===============================
  const phoneDisplay = "07843 969254";
  const phoneHref = "tel:+447843969254";
  const whatsappHref = "https://wa.me/447843969254";
  const quoteHref = "contact.html";

  const chatResponses = [
    {
      match: ["quote", "price", "cost", "estimate", "how much"],
      text: "For a clear quote, send a few details about the job, where you are based, and any photos if you have them. The fastest route is WhatsApp or the quote form.",
      actions: [
        { label: "Request a quote", href: quoteHref },
        { label: "WhatsApp", href: whatsappHref }
      ]
    },
    {
      match: ["repair", "maintenance", "fix", "snag", "door", "lock", "hinge"],
      text: "Yes, repairs and maintenance are covered. This includes doors, hinges, trim, patch repairs, snagging lists and general property upkeep.",
      actions: [
        { label: "Repairs page", href: "repairs-maintenance.html" },
        { label: "Call now", href: phoneHref }
      ]
    },
    {
      match: ["carpentry", "joinery", "wood", "skirting", "shelving", "storage"],
      text: "Carpentry and joinery work includes doors, frames, skirting, architraves, stud walls, fitted storage, shelving and second fix carpentry.",
      actions: [
        { label: "Carpentry page", href: "carpentry-joinery.html" },
        { label: "Get a quote", href: quoteHref }
      ]
    },
    {
      match: ["decorate", "decorating", "painting", "paint", "painter"],
      text: "Decorating services include interior and exterior painting, surface preparation, woodwork, doors, skirting and clean finishing.",
      actions: [
        { label: "Decorating page", href: "decorating.html" },
        { label: "Get a quote", href: quoteHref }
      ]
    },
    {
      match: ["plaster", "plastering", "skim", "ceiling", "wall"],
      text: "Plastering and finishing work includes skimming, wall and ceiling repairs, crack repairs and smooth paint-ready finishes.",
      actions: [
        { label: "Plastering page", href: "plastering-finishing.html" },
        { label: "Get a quote", href: quoteHref }
      ]
    },
    {
      match: ["phone", "call", "number", "contact", "speak"],
      text: `You can call Bryant Construction Group on ${phoneDisplay} or 01202 161355, message on WhatsApp, or send a quote request through the contact page.`,
      actions: [
        { label: "Call now", href: phoneHref },
        { label: "WhatsApp", href: whatsappHref }
      ]
    },
    {
      match: ["area", "where", "bournemouth", "poole", "christchurch", "cover"],
      text: "Bryant Construction Group covers Bournemouth, Poole, Christchurch and nearby areas for building work, repairs, maintenance, carpentry, decorating and plastering."
    }
  ];

  const defaultResponse = {
    text: "I can help with quotes, service areas, repairs, carpentry, decorating, plastering and the best way to contact Bryant Construction Group. For anything specific, send a quick quote request.",
    actions: [
      { label: "Request a quote", href: quoteHref },
      { label: "Call now", href: phoneHref }
    ]
  };

  const createChatAction = (action) => {
    const link = document.createElement("a");
    link.className = "chat-action";
    link.href = action.href;
    link.textContent = action.label;

    if (action.href.startsWith("http")) {
      link.target = "_blank";
      link.rel = "noopener";
    }

    return link;
  };

  const addChatMessage = (messages, text, type, actions = []) => {
    const message = document.createElement("div");
    message.className = `chat-message chat-message-${type}`;
    message.textContent = text;
    messages.appendChild(message);

    if (actions.length) {
      const actionRow = document.createElement("div");
      actionRow.className = "chat-actions";
      actions.forEach((action) => actionRow.appendChild(createChatAction(action)));
      messages.appendChild(actionRow);
    }

    messages.scrollTop = messages.scrollHeight;
  };

  const getChatResponse = (input) => {
    const normalised = input.toLowerCase();
    return chatResponses.find((response) =>
      response.match.some((keyword) => normalised.includes(keyword))
    ) || defaultResponse;
  };

  const initLeadChat = () => {
    if (document.getElementById("leadChat")) {
      return;
    }

    document.body.classList.add("has-sticky-cta");

    const widget = document.createElement("section");
    widget.id = "leadChat";
    widget.className = "lead-chat";
    widget.setAttribute("aria-label", "Bryant Construction Group chat assistant");

    widget.innerHTML = `
      <div class="sticky-cta-bar" aria-label="Quick contact actions">
        <a class="sticky-cta sticky-cta-whatsapp" href="${whatsappHref}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="sticky-cta sticky-cta-email" href="mailto:info@bryantconstructiongroup.co.uk">Email Us</a>
        <a class="sticky-cta sticky-cta-call" href="${phoneHref}">Call Now</a>
        <a class="sticky-cta sticky-cta-quote" href="contact.html#quoteForm">Get Quote</a>
      </div>

      <button class="floating-ai-launcher chat-launcher" type="button" aria-expanded="false" aria-controls="chatPanel">
        <span class="chat-launcher-icon" aria-hidden="true">AI</span>
        <span>AI Help</span>
      </button>

      <div class="chat-panel" id="chatPanel" hidden>
        <div class="chat-header">
          <div>
            <strong>Bryant Assistant</strong>
            <span>Fast help with quotes and services</span>
          </div>
          <button class="chat-close" type="button" aria-label="Close chat">x</button>
        </div>

        <div class="chat-messages" aria-live="polite"></div>

        <div class="chat-prompts" aria-label="Quick questions">
          <button type="button" data-chat-prompt="Can I get a quote?">Quote</button>
          <button type="button" data-chat-prompt="What areas do you cover?">Areas</button>
          <button type="button" data-chat-prompt="Do you do repairs and maintenance?">Repairs</button>
        </div>

        <form class="chat-form">
          <label class="sr-only" for="chatInput">Ask a question</label>
          <input id="chatInput" type="text" autocomplete="off" placeholder="Ask about a job..." />
          <button type="submit">Send</button>
        </form>
      </div>
    `;

    document.body.appendChild(widget);

    const launcher = widget.querySelector(".chat-launcher");
    const panel = widget.querySelector(".chat-panel");
    const close = widget.querySelector(".chat-close");
    const messages = widget.querySelector(".chat-messages");
    const chatForm = widget.querySelector(".chat-form");
    const chatInput = widget.querySelector("#chatInput");
    const promptButtons = widget.querySelectorAll("[data-chat-prompt]");

    const openChat = () => {
      panel.hidden = false;
      launcher.setAttribute("aria-expanded", "true");
      chatInput.focus();
    };

    const closeChat = () => {
      panel.hidden = true;
      launcher.setAttribute("aria-expanded", "false");
      launcher.focus();
    };

    const submitChat = (value) => {
      const trimmed = value.trim();
      if (!trimmed) {
        return;
      }

      addChatMessage(messages, trimmed, "user");
      const response = getChatResponse(trimmed);
      addChatMessage(messages, response.text, "bot", response.actions);
      chatInput.value = "";
      openChat();
    };

    launcher.addEventListener("click", () => {
      if (panel.hidden) {
        openChat();
      } else {
        closeChat();
      }
    });

    close.addEventListener("click", closeChat);

    chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      submitChat(chatInput.value);
    });

    promptButtons.forEach((button) => {
      button.addEventListener("click", () => {
        submitChat(button.dataset.chatPrompt || "");
      });
    });

    addChatMessage(
      messages,
      "Hi, I can help with quotes, service areas and the best way to contact Bryant Construction Group.",
      "bot",
      [
        { label: "Request a quote", href: quoteHref },
        { label: "WhatsApp", href: whatsappHref }
      ]
    );
  };

  initLeadChat();
})();
